"use client";

// The 3D film: the same after-choice story as the 2D film (game/film.ts), acted by the 3D cast. You walk into the
// place, say your choice, the other person answers (a split-screen call when it's family far away), the result lands,
// you reply and it closes. Loaded only when the player picks 3D animations, so three.js never slows the 2D game.
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { FastForward } from "lucide-react";
import type { Delta } from "@/game/cinematic";
import { PACE, type FilmScript } from "@/game/film";
import { DEFAULT_AVATAR, familyFor, type Avatar } from "@/game/profile";
import { isSpeaking, speak, stopSpeech, type VoiceRole } from "../../audio/voice";
import type { CinematicRequest } from "../Cinematic";
import { theirVoice, theirSet, yourSet } from "../film/FilmPlayer";
import { relativeAvatar } from "../Person";
import { usePlayer } from "../Player";
import { loadModel, makeActor, type Actor3D, type CastModel, type Clip } from "./actors";
import { buildSet, disposeSet, type Mark, type Set3D } from "./sets";

type BeatKind = "arrive" | "say" | "hear" | "pov" | "react" | "reply" | "close";
const BEATS: { kind: BeatKind; ms: number }[] = [
  { kind: "arrive", ms: 4500 }, { kind: "say", ms: 5000 }, { kind: "hear", ms: 4500 }, { kind: "pov", ms: 5000 },
  { kind: "react", ms: 4500 }, { kind: "reply", ms: 4500 }, { kind: "close", ms: 4200 },
].map((b) => ({ kind: b.kind as BeatKind, ms: Math.round((b.ms * PACE) / 100) * 100 }));

const MODEL: Record<FilmScript["circle"], CastModel> = {
  family: "player", friend: "roommate", official: "officer", boss: "kovacs", hustler: "agent", faith: "pastor", stranger: "stranger",
};

function fmt(d: Delta) {
  const sign = d.value > 0 ? "+" : "−";
  const abs = Math.abs(d.value);
  if (d.format === "ngn") return `${sign}₦${abs.toLocaleString("en-NG")}`;
  if (d.format === "cad") return `${sign}CAD $${abs.toLocaleString("en-CA")}`;
  return `${sign}${abs}`;
}

function Words({ text, span }: { text: string; span: number }) {
  return (
    <>
      {text.split(" ").map((w, i, all) => (
        <Fragment key={i}>
          <span className="word" style={{ ["--delay" as string]: `${0.35 + (i / all.length) * span}s` }}>{w}</span>{" "}
        </Fragment>
      ))}
    </>
  );
}

/** What the camera looks at: a point, how much must fit around it, and from which side. */
interface Framing { x: number; y: number; z: number; halfW: number; halfH: number; yaw: number }
const FOV = 35;

function place(cam: THREE.PerspectiveCamera, f: Framing, aspect: number, push: number) {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const dist = Math.max(f.halfH / tan, f.halfW / (tan * aspect)) * push;
  cam.aspect = aspect;
  cam.fov = FOV;
  cam.position.set(f.x + Math.sin(f.yaw) * dist, f.y + dist * 0.12, f.z + Math.cos(f.yaw) * dist);
  cam.lookAt(f.x, f.y, f.z);
  cam.updateProjectionMatrix();
}

function stand(a: Actor3D, m: Mark) {
  a.root.position.set(m[0], 0, m[1]);
  a.root.rotation.y = m[2];
}

export interface Film3DProps {
  req: CinematicRequest;
  script: FilmScript;
  speaker: string;
  particles: ReactNode;
  /** The result lands (sounds, once). */
  onReact: () => void;
  onDone: () => void;
  /** 3D can't run here (no WebGL, or the models didn't load): play the 2D film instead. */
  onFallback: () => void;
}

export default function Film3D({ req, script, speaker, particles, onReact, onDone, onFallback }: Film3DProps) {
  const { t, profile } = usePlayer();
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [beat, setBeat] = useState(0);
  const beatRef = useRef(0);
  const startedAt = useRef(0);
  const goRef = useRef<(i: number) => void>(() => {});
  const cb = useRef({ onReact, onDone, onFallback });
  useEffect(() => { cb.current = { onReact, onDone, onFallback }; });

  const spec = req.spec;
  const canada = !!req.canada;
  const mine = yourSet(req.stage, canada);
  const theirs = theirSet(script.circle, req.stage, canada);
  const together = mine === theirs;
  const call = !together && script.circle === "family";
  const up = script.mood === "up";
  const down = script.mood === "down";
  const name = profile?.username ?? t("You");
  const line = spec.line.length > 140 ? `${spec.line.slice(0, 137)}…` : spec.line;
  const yourVoice: VoiceRole = profile?.avatar?.gender === "female" ? "you-f" : "you-m";
  const voiceThem: VoiceRole = script.moment?.giverName ? "official" : theirVoice(script.circle, familyFor(profile));

  const subs: Partial<Record<BeatKind, { who?: string; text: string; thought?: boolean; voice: VoiceRole }>> = {
    arrive: { who: name, text: t(script.think), thought: true, voice: yourVoice },
    say: { who: name, text: `“${line}”`, voice: yourVoice },
    hear: { who: speaker, text: t(script.hear), voice: voiceThem },
    pov: { who: speaker, text: t(script.pov), voice: voiceThem },
    reply: { who: name, text: t(script.reply), voice: yourVoice },
    close: { text: t(script.close), voice: "narrator" },
  };
  const subsRef = useRef(subs);
  useEffect(() => { subsRef.current = subs; });

  // --- the scene: built once per film ---------------------------------------------------------------------------
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      cb.current.onFallback();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setScissorTest(false);
    renderer.domElement.className = "film-3d-canvas";
    el.prepend(renderer.domElement);

    const yourAvatar: Avatar = profile?.avatar ?? DEFAULT_AVATAR;
    const rel = familyFor(profile);
    const relAvatar: Avatar = { ...relativeAvatar(rel), gender: rel.relation === "brother" || (rel.relation === "friend" && rel.male) ? "male" : "female" };
    const setA: Set3D = buildSet(mine);
    const setB: Set3D = together ? setA : buildSet(theirs);
    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    let you: Actor3D | null = null;
    let them: Actor3D | null = null;
    let alive = true;
    let raf = 0;
    const clock = new THREE.Clock();

    Promise.all([loadModel("player"), loadModel(MODEL[script.circle])])
      .then(([p, o]) => {
        if (!alive) return;
        you = makeActor(p, yourAvatar);
        them = makeActor(o, script.circle === "family" ? relAvatar : undefined);
        stand(you, setA.enter);
        stand(them, together ? setB.them : call ? [0, 0.4, 0] : [setB.them[0] - 0.3, setB.them[1], -0.35]);
        setA.scene.add(you.root);
        setB.scene.add(them.root);
        renderer.compile(setA.scene, cam);
        if (!together) renderer.compile(setB.scene, cam);
        setReady(true);
        clock.start();
        startedAt.current = performance.now();
        loop();
      })
      .catch(() => { if (alive) cb.current.onFallback(); });

    /** Which way you face, once you've stopped walking: toward them, or the camera on a call. */
    const settle = () => {
      if (!you) return;
      const m = setA.you;
      you.root.position.set(m[0], 0, m[1]);
      you.root.rotation.y = together ? m[2] : call ? 0 : 0.35;
    };

    const size = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      return { w, h };
    };

    let lastBeat = -1;
    const resultYou: Clip = up ? "cheer" : down ? "slump" : "idle";
    const resultThem: Clip = up ? "cheer" : down ? (script.circle === "hustler" ? "cheer" : script.circle === "official" || script.circle === "boss" ? "talk" : "slump") : "idle";

    function loop() {
      if (!alive || !you || !them) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;
      const b = beatRef.current;
      const kind = BEATS[b].kind;
      const k = Math.min(1, (performance.now() - startedAt.current) / BEATS[b].ms);

      // Each beat starts its animations once.
      if (b !== lastBeat) {
        lastBeat = b;
        if (kind !== "arrive") settle();
        const sub = subsRef.current[kind];
        if (sub) speak(sub.text, sub.voice, sub.thought);
        if (kind === "arrive") { you.play("walk", 0); them.play(together && script.circle === "friend" ? "wave" : "idle"); }
        if (kind === "say") { you.play("talk"); them.play("idle"); }
        if (kind === "hear" || kind === "pov") { you.play("idle"); them.play("talk"); }
        if (kind === "react") { them.play(resultThem); you.play(together || call ? resultYou : "idle"); cb.current.onReact(); }
        if (kind === "reply") { you.play("talk"); them.play(up ? "cheer" : "idle"); }
        if (kind === "close") { you.play(resultYou); them.play("idle"); }
      }

      // Walking in: from the door or the end of the street to your mark, then turn to them.
      if (kind === "arrive") {
        const from = setA.enter;
        const to = setA.you;
        const walkK = Math.min(1, k / 0.75);
        you.root.position.set(from[0] + (to[0] - from[0]) * walkK, 0, from[1] + (to[1] - from[1]) * walkK);
        if (walkK >= 1) {
          you.play("idle");
          you.root.rotation.y += ((together ? to[2] : 0.35) - you.root.rotation.y) * Math.min(1, dt * 6);
        } else {
          you.root.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]);
        }
      }

      you.mixer.update(dt);
      if (them !== you) them.mixer.update(dt);
      setA.update(time, dt);
      if (setB !== setA) setB.update(time, dt);

      const { w, h } = size();
      const push = 1 - 0.08 * k; // a slow push-in on every beat
      const yx = you.root.position.x;
      const yz = you.root.position.z;
      const tx = them.root.position.x;
      const tz = them.root.position.z;
      const wide = setA.outdoors ? 2.3 : 1.9;
      const onYou = (halfH: number, yaw = 0.25): Framing => ({ x: yx + 0.2, y: 1.0, z: yz, halfW: 0.75, halfH, yaw });
      const onThem = (halfH: number, yaw = -0.25): Framing => ({ x: tx - 0.15, y: 1.05, z: tz, halfW: 0.7, halfH, yaw });
      const both: Framing = { x: (yx + tx) / 2, y: 0.95, z: (yz + tz) / 2, halfW: Math.abs(tx - yx) / 2 + 0.75, halfH: 1.0, yaw: 0 };

      const split = call && (kind === "hear" || kind === "pov" || kind === "react");
      renderer.setScissorTest(split);
      if (split) {
        const tall = h > w;
        const hw = tall ? w : Math.floor(w / 2);
        const hh = tall ? Math.floor(h / 2) : h;
        // You on top (or left), them below (or right).
        const halves: [THREE.Scene, Framing, number, number][] = [
          // Head and shoulders, raised clear of the letterbox bars.
          [setA.scene, { ...onYou(0.62, 0.15), y: 1.3 }, 0, tall ? h - hh : 0],
          [setB.scene, { ...onThem(kind === "pov" ? 0.5 : 0.62, -0.15), y: 1.3 }, tall ? 0 : hw, 0],
        ];
        for (const [scene, f, x, y] of halves) {
          renderer.setViewport(x, y, hw, hh);
          renderer.setScissor(x, y, hw, hh);
          place(cam, f, hw / hh, push);
          renderer.render(scene, cam);
        }
        return;
      }
      renderer.setViewport(0, 0, w, h);
      let scene = setA.scene;
      let f: Framing;
      switch (kind) {
        case "arrive": f = { x: yx * 0.6 + setA.you[0] * 0.4, y: 1.0, z: 0.2, halfW: wide, halfH: 1.25, yaw: 0 }; break;
        case "say": f = together ? { ...both, x: yx + 0.35, halfW: 1.05, yaw: 0.3 } : onYou(0.8); break;
        case "hear": scene = setB.scene; f = together ? both : onThem(0.8); break;
        case "pov": scene = setB.scene; f = onThem(0.55); break;
        case "react": scene = together ? setA.scene : setB.scene; f = together ? both : onThem(0.8); break;
        case "reply": f = onYou(0.75); break;
        default: f = { x: yx + 0.3, y: 1.0, z: yz, halfW: wide * 0.8, halfH: 1.15, yaw: 0.1 }; break;
      }
      place(cam, f, w / h, kind === "close" ? 1 + 0.1 * k : push);
      renderer.render(scene, cam);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      you?.dispose();
      them?.dispose();
      disposeSet(setA);
      if (setB !== setA) disposeSet(setB);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    // Built once per film: the props of a playing film don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- the beats: cut when the beat is over and nobody is still talking (like the 2D film) ------------------------
  useEffect(() => {
    if (!ready) return;
    let timer = 0;
    const go = (i: number) => {
      window.clearTimeout(timer);
      if (i >= BEATS.length) { stopSpeech(); cb.current.onDone(); return; }
      beatRef.current = i;
      startedAt.current = performance.now();
      setBeat(i);
      const cutWhenQuiet = (waited: number) => {
        if (isSpeaking() && waited < 8000) timer = window.setTimeout(() => cutWhenQuiet(waited + 150), 150);
        else go(i + 1);
      };
      timer = window.setTimeout(() => cutWhenQuiet(0), BEATS[i].ms);
    };
    goRef.current = go;
    go(0);
    return () => window.clearTimeout(timer);
  }, [ready]);

  // Enter or Space: next beat.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goRef.current(beatRef.current + 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const kind = BEATS[beat].kind;
  const sub = ready ? subs[kind] : undefined;
  const slug = !ready ? null
    : kind === "arrive" ? (req.location ?? null)
    : (kind === "hear" || kind === "pov") ? (call ? t("On the phone") : !together ? `${t("Their side")} · ${speaker}` : null)
    : null;
  const ms = BEATS[beat].ms;
  return (
    <div className="cine-backdrop film-backdrop" role="dialog" aria-modal="true" aria-label="Choice film in 3D">
      <div className="film-card first">
        <div ref={host} className={`film-frame film-3d tone-${spec.tone}`} style={{ ["--ms" as string]: `${ms}ms` }}>
          {!ready ? <div className="film-3d-loading">Loading 3D…</div> : null}
          {slug ? <div className="film-slug" key={`s${beat}`}>{slug}</div> : null}
          {ready && kind === "react" ? (
            <Fragment>
              {particles}
              {spec.label ? <div className="lower-third"><b>{spec.label.replace(/_/g, " ")}</b></div> : null}
              <div className="stat-thirds">
                {spec.deltas.slice(0, 4).map((d, i) => (
                  <span className={d.good ? "up" : "down"} style={{ ["--i" as string]: i }} key={d.key}>
                    {fmt(d)} <small>{d.label}</small>
                  </span>
                ))}
              </div>
            </Fragment>
          ) : null}
          {sub ? (
            <p className={`film-sub ${sub.thought ? "thought" : ""}`} key={`t${beat}`}>
              {sub.who ? <b>{sub.who}</b> : null}
              <Words text={sub.text} span={Math.min(1.8, ms / 1000 / 2.4)} />
            </p>
          ) : null}
          <div className="film-bars" />
          {kind === "close" ? <div className="film-fadeout" /> : null}
        </div>
        <div className="film-controls">
          <span>3D · {beat + 1} / {BEATS.length}</span>
          <span className="flex items-center gap-2">
            <button type="button" onClick={() => goRef.current(beatRef.current + 1)} disabled={!ready}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 font-semibold text-zinc-300 hover:text-white disabled:opacity-40">
              Next shot ›
            </button>
            <button type="button" onClick={() => { stopSpeech(); onDone(); }}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 font-semibold text-zinc-300 hover:text-white">
              <FastForward className="h-3 w-3" /> Skip film
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
