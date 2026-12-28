"use client";

// Plays one shot of the after-choice film: a drawn set, actors, a camera move, subtitles and inserts.
import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { CinematicSpec, Delta } from "@/game/cinematic";
import { DEFAULT_AVATAR, familyFor, type Avatar } from "@/game/profile";
import type { FilmScript, ShotKind } from "@/game/film";
import type { StageKind } from "@/game/types";
import { NOTES } from "@/game/moments";
import { speak, type VoiceRole } from "../../audio/voice";
import { relativeAvatar } from "../Person";
import { usePlayer } from "../Player";
import { Actor, type ActorAction, type ActorFace, type ActorPose, type Look } from "./Actor";
import { BoardInsert, DialInsert, ItemInsert, NotesInsert, PropSvg, ScreenInsert } from "./Props";
import { setLayers, type SetKind } from "./Sets";

/** A camera position: where it looks (x, y on the 1600 x 900 set) and how close (z). */
interface Cam {
  x: number;
  y: number;
  z: number;
}

/** The player's avatar as a film look; the beard only for men who chose one. */
const toLook = (e: Avatar): Look => ({
  skin: e.skin,
  hair: e.hair,
  hairColor: e.hairColor,
  outfit: e.outfit,
  outfitColor: e.outfitColor,
  headwear: e.headwear,
  headwearColor: e.headwearColor,
  glasses: e.glasses,
  body: e.body,
  beard: e.gender === "male" && e.beard && e.beard !== "none" ? e.beard : undefined,
});
/** The cast, by who they are to you; the family member is replaced by the player's own relative. */
const CAST: Record<FilmScript["circle"], Look> = {
  family: toLook(DEFAULT_AVATAR),
  friend: {
    skin: "#a16207",
    hair: "afro",
    hairColor: "#1c1917",
    outfit: "tee-jeans",
    outfitColor: "#2563eb",
  },
  official: {
    skin: "#c68863",
    hair: "low-cut",
    hairColor: "#1c1917",
    outfit: "uniform",
    outfitColor: "#1e3a8a",
    glasses: true,
  },
  boss: {
    skin: "#e5b48f",
    hair: "low-cut",
    hairColor: "#57534e",
    outfit: "suit",
    outfitColor: "#334155",
    tie: "#a16207",
    beard: true,
    body: "plus",
  },
  hustler: {
    skin: "#92400e",
    hair: "low-cut",
    hairColor: "#0f172a",
    outfit: "senator",
    outfitColor: "#e2e8f0",
    glasses: true,
  },
  faith: {
    skin: "#5b3410",
    hair: "bald",
    hairColor: "#0b0b0b",
    outfit: "cassock",
    outfitColor: "#111827",
    body: "plus",
  },
  stranger: {
    skin: "#7c3a12",
    hair: "low-cut",
    hairColor: "#1c1917",
    outfit: "tee-jeans",
    outfitColor: "#f59e0b",
    headwear: "fila",
    headwearColor: "#b45309",
  },
};
const ROOMMATE = CAST.friend;
/** Where you are, drawn: from the game's stage for this scene; once you've landed, rooms and streets are Canadian. */
export function yourSet(e: StageKind, a = false): SetKind {
  if (e === "cafe") {
    return "cafe";
  } else if (e === "agent") {
    return "agent-office";
  } else if (e === "warehouse") {
    return "warehouse";
  } else if (e === "boardroom" || e === "pitch-room" || e === "video-job") {
    return "boardroom";
  } else if (/airport|pearson|pr-landing/.test(e)) {
    return "airport";
  } else if (/room-night|call-sister|whatsapp|phone-text|ircc-portal|stay|basement/.test(e)) {
    if (a || e === "basement") {
      return "canada-room";
    } else {
      return "bedroom";
    }
  } else if (/annex|embassy|bank|registry|ielts|french|service-canada|cbsa|irb|legal|lecture|library/.test(e)) {
    return "office";
  } else if (/toronto|campus|tim-hortons|job-fair|graduation|shelter/.test(e) || a) {
    return "toronto-street";
  } else {
    return "lagos-street";
  }
}
/** Their side: where the other person is when your choice reaches them. */
export function theirSet(e: FilmScript["circle"], a: StageKind, t = false): SetKind {
  switch (e) {
    case "family":
      return "living-room";
    case "friend":
      return "bedroom";
    case "official":
      return "office";
    case "boss":
      if (a === "warehouse") {
        return "warehouse";
      } else {
        return "boardroom";
      }
    case "hustler":
      return "agent-office";
    case "faith":
      return "church";
    default:
      return yourSet(a, t);
  }
}
/** What your hands do with each prop. */
const HANDS: Record<string, ActorAction> = {
  letter: "open",
  envelope: "open",
  passport: "open",
  laptop: "type",
  phone: "tap",
  cash: "count",
  notebook: "write",
  notepad: "write",
  keys: "jingle",
  box: "lift",
  document: "glance",
  receipt: "read",
  payslip: "read",
  bag: "read",
};
/** How you take the news once you've read it. */
const TAKE_NEWS: Record<FilmScript["mood"], ActorAction> = {
  up: "fistpump",
  down: "headhands",
  even: "shrug",
};
const NARROW = "(max-width: 640px)";
/** On a phone the frame is tall and narrow, so shots pull back and actors stand closer. */
function useNarrow() {
  return useSyncExternalStore(
    (e) => {
      const a = window.matchMedia(NARROW);
      a.addEventListener("change", e);
      return () => a.removeEventListener("change", e);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}
const camT = (e: Cam) => `translate(${800 - e.x * e.z}px, ${450 - e.y * e.z}px) scale(${e.z})`;
/** Where feet touch the ground on the set. */
const FLOOR = 800;
const headAt = (e: number, a = 1, t = FLOOR): Cam => ({
  x: e,
  y: t - a * 395,
  z: 1,
});
/** A medium shot on someone at x, from zoom t to o. */
const mediumOn = (e: number, a: number, t: number, o: number): [Cam, Cam] => {
  const r = headAt(e, a);
  return [
    {
      x: r.x,
      y: r.y + a * 40,
      z: t / a,
    },
    {
      x: r.x,
      y: r.y + a * 30,
      z: o / a,
    },
  ];
};
/** A close-up on someone's face at x, from zoom t to o. */
const closeOn = (e: number, a: number, t: number, o: number): [Cam, Cam] => [
  {
    x: e,
    y: FLOOR - a * 290,
    z: t / a,
  },
  {
    x: e,
    y: FLOOR - a * 300,
    z: o / a,
  },
];
function fmt(e: Delta) {
  const a = e.value > 0 ? "+" : "−";
  const t = Math.abs(e.value);
  if (e.format === "ngn") {
    return `${a}\u20A6${t.toLocaleString("en-NG")}`;
  } else if (e.format === "cad") {
    return `${a}CAD $${t.toLocaleString("en-CA")}`;
  } else {
    return `${a}${t}`;
  }
}
/** Your words, revealed one after another over `span` seconds starting at `from`. */
function Words({ text, from = 0.3, span = 1.4 }: { text: string; from?: number; span?: number }) {
  const o = text.split(" ");
  return (
    <Fragment>
      {o.map((r, n) => (
        <Fragment key={n}>
          <span
            className="word"
            style={{
              ["--delay" as string]: `${from + (n / o.length) * span}s`,
            }}
          >
            {r}
          </span>{" "}
        </Fragment>
      ))}
    </Fragment>
  );
}
function WalletInsert({ deltas }: { deltas: Delta[] }) {
  const a = deltas.filter((o) => o.key === "walletNgn" || o.key === "walletCad");
  const t = a.some((o) => o.value < 0);
  return (
    <div className={`ins ins-wallet ${t ? "out" : "in"}`}>
      <div className="ins-wallet-body">
        {Array.from(
          {
            length: 6,
          },
          (o, r) => (
            <i
              className="note"
              style={{
                ["--i" as string]: r,
              }}
              key={r}
            />
          ),
        )}
        <span className="ins-wallet-flap" />
      </div>
      <div className="ins-amount">
        {a.map((o) => (
          <b className={o.good ? "up" : "down"} key={o.key}>
            {fmt(o)}
          </b>
        ))}
      </div>
    </div>
  );
}
function DocumentsInsert() {
  const { t: e } = usePlayer();
  return (
    <div className="ins ins-docs">
      {["Passport", "Transcript", "Bank statement", "Reference letter"].map((t, o) => (
        <div
          className="paper"
          style={{
            ["--i" as string]: o,
          }}
          key={t}
        >
          <b>{e(t)}</b>
          {Array.from(
            {
              length: 5,
            },
            (r, n) => (
              <i
                style={{
                  width: `${60 + (((o + n) * 13) % 35)}%`,
                }}
                key={n}
              />
            ),
          )}
        </div>
      ))}
    </div>
  );
}
function ClockInsert({ deltas }: { deltas: Delta[] }) {
  const a = deltas.find((t) => t.key === "timeRemainingDays");
  return (
    <div className="ins ins-clock">
      <div className="clock-face">
        <i className="hand-h" />
        <i className="hand-m" />
        {Array.from(
          {
            length: 12,
          },
          (t, o) => (
            <b
              style={{
                transform: `rotate(${o * 30}deg) translateY(-118px)`,
              }}
              key={o}
            />
          ),
        )}
      </div>
      <div className="calendar">
        {[3, 2, 1].map((t) => (
          <span
            style={{
              ["--i" as string]: 3 - t,
            }}
            key={t}
          >
            {a ? Math.abs(a.value) + t : t}
          </span>
        ))}
      </div>
    </div>
  );
}
function PhoneInsert({ messages, title }: { messages: { from: string; text: string }[]; title: string }) {
  return (
    <div className="ins ins-phone">
      <div className="phone">
        <div className="phone-head">{title}</div>
        <div className="phone-body">
          {messages.map((t, o) => (
            <div
              className="bubble"
              style={{
                ["--i" as string]: o,
              }}
              key={o}
            >
              <b>{t.from}</b>
              {t.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
/** Everybody has an opinion. */
const ADVICE = [
  {
    from: "Uncle Femi",
    text: "Why not try Germany instead?",
  },
  {
    from: "Pastor",
    text: "Have you prayed about it?",
  },
  {
    from: "Class of 2015",
    text: "Who has a good agent? Asking for a friend.",
  },
];
function StampInsert({ word, tone }: { word: string; tone: string }) {
  const { t } = usePlayer();
  return (
    <div className="ins ins-stamp">
      <div className="paper big">
        <b>{t("Decision")}</b>
        {Array.from(
          {
            length: 7,
          },
          (o, r) => (
            <i
              style={{
                width: `${55 + ((r * 17) % 40)}%`,
              }}
              key={r}
            />
          ),
        )}
        <span className={`stamp tone-${tone}`}>{word}</span>
      </div>
    </div>
  );
}
/** A danfo (or a streetcar in Canada) with you in the window. */
function BusSvg({ look, canada }: { look: Look; canada?: boolean }) {
  const t = canada ? "#dc2626" : "#facc15";
  return (
    <g transform="translate(0 470)">
      <rect x="-20" y="0" width="520" height="290" rx="34" fill={t} />
      <rect x="10" y="30" width="460" height="120" rx="10" fill="#1f2937" />
      <g transform="translate(170 300)">
        <Actor look={look} pose="idle" face="neutral" x={0} y={0} scale={0.62} />
      </g>
      <rect x="-20" y="150" width="520" height="140" rx="20" fill={t} />
      <rect x="-20" y="180" width="520" height="16" fill="#111" />
      {[150, 310].map((o) => (
        <rect x={o} y="30" width="10" height="120" fill={t} key={o} />
      ))}
      <g fill="#111">
        <circle cx="80" cy="290" r="44" />
        <circle cx="400" cy="290" r="44" />
      </g>
      <g fill="#6b7280">
        <circle cx="80" cy="290" r="18" />
        <circle cx="400" cy="290" r="18" />
      </g>
    </g>
  );
}
function CarSvg({ look }: { look: Look }) {
  return (
    <g transform="translate(560 560)">
      <path d="M0 120 L40 40 Q60 10 110 10 L300 10 Q340 10 370 40 L430 120 Z" fill="#1f2937" />
      <path d="M70 110 L95 45 L190 45 L190 110 Z" fill="#93c5fd" />
      <g transform="translate(140 230)">
        <Actor look={look} pose="idle" face="neutral" x={0} y={0} scale={0.42} />
      </g>
      <rect x="-20" y="110" width="480" height="110" rx="26" fill="#334155" />
      <rect x="380" y="140" width="40" height="18" rx="6" fill="#fde68a" />
      <g fill="#111">
        <circle cx="80" cy="220" r="40" />
        <circle cx="360" cy="220" r="40" />
      </g>
    </g>
  );
}
/** People who walk past in the background. */
const PASSERS: Look[] = [
  {
    skin: "#7c3a12",
    hair: "low-cut",
    hairColor: "#111",
    outfit: "tee-jeans",
    outfitColor: "#0ea5e9",
  },
  {
    skin: "#a16207",
    hair: "braids",
    hairColor: "#1c1917",
    outfit: "ankara-dress",
    outfitColor: "#db2777",
    headwear: "headwrap",
    headwearColor: "#f59e0b",
  },
  {
    skin: "#5b3410",
    hair: "low-cut",
    hairColor: "#111",
    outfit: "senator",
    outfitColor: "#e2e8f0",
    headwear: "fila",
    headwearColor: "#7c2d12",
  },
  {
    skin: "#e5b48f",
    hair: "low-cut",
    hairColor: "#57534e",
    outfit: "hoodie",
    outfitColor: "#475569",
    headwear: "beanie",
    headwearColor: "#dc2626",
  },
];
const INDOORS: ReadonlySet<SetKind> = new Set(["office", "airport", "warehouse", "cafe", "church"]);
/** Life in the background: people walking past, an okada, a car. */
function Extras({ set }: { set: SetKind }) {
  const a = set === "lagos-street" || set === "toronto-street";
  const t = INDOORS.has(set);
  if (!a && !t) {
    return null;
  }
  const o = set === "toronto-street" || set === "airport";
  return (
    <g className="extras" aria-hidden={true}>
      {(a ? [0, 1, 2] : [0, 1]).map((n) => (
        <g
          className={`extra-walk ${n % 2 ? "rtl" : ""}`}
          style={{
            ["--d" as string]: `${9 + n * 3}s`,
            ["--delay" as string]: `${-n * 4}s`,
          }}
          key={n}
        >
          <Actor
            look={PASSERS[(n + (o ? 2 : 0)) % PASSERS.length]}
            pose="walk"
            x={0}
            y={t ? 600 : 770}
            scale={t ? 0.5 : 0.55}
            flip={n % 2 === 1}
          />
        </g>
      ))}
      {set === "lagos-street" ? (
        <g
          className="extra-ride"
          style={{
            ["--d" as string]: "7s",
          }}
        >
          <OkadaSvg />
        </g>
      ) : null}
      {set === "toronto-street" ? (
        <g
          className="extra-ride rtl"
          style={{
            ["--d" as string]: "8s",
          }}
        >
          <g transform="translate(0 -40) scale(0.6)">
            <CarSvg look={PASSERS[3]} />
          </g>
        </g>
      ) : null}
    </g>
  );
}
/** An okada with a rider and a passenger. */
function OkadaSvg() {
  return (
    <g transform="translate(0 700)">
      <circle cx="0" cy="80" r="30" fill="#111" />
      <circle cx="150" cy="80" r="30" fill="#111" />
      <path d="M0 80 L60 40 L130 40 L150 80" stroke="#b91c1c" strokeWidth="14" fill="none" />
      <rect x="40" y="26" width="80" height="16" rx="8" fill="#111" />
      <g transform="translate(70 40)">
        <Actor look={PASSERS[0]} pose="idle" x={0} y={0} scale={0.36} />
      </g>
      <g transform="translate(110 40)">
        <Actor look={PASSERS[1]} pose="idle" x={0} y={0} scale={0.34} />
      </g>
    </g>
  );
}
function PlaneSvg() {
  return (
    <g>
      <rect x="-240" y="-34" width="480" height="68" rx="34" fill="#f8fafc" />
      <path d="M-40 -10 L80 -150 L130 -150 L60 -10 Z M-40 20 L80 150 L130 150 L60 20 Z" fill="#e2e8f0" />
      <path d="M-220 -20 L-280 -120 L-230 -120 L-170 -20 Z" fill="#dc2626" />
      {[-140, -100, -60, -20, 20, 60, 100, 140].map((e) => (
        <rect x={e} y="-14" width="22" height="14" rx="4" fill="#1e3a8a" key={e} />
      ))}
      <path d="M200 -30 Q250 -20 240 10 L200 10 Z" fill="#1e3a8a" />
      <g fill="#111">
        <circle cx="-60" cy="44" r="14" />
        <circle cx="120" cy="44" r="14" />
      </g>
    </g>
  );
}
/** A phone call, split screen: you on the left, them on the right. */
function SplitCall({
  ms,
  you,
  them,
  mine,
  theirs,
  speaker,
  line,
  up,
  down,
}: {
  ms: number;
  you: Look;
  them: Look;
  mine: SetKind;
  theirs: SetKind;
  speaker: string;
  line: string;
  up: boolean;
  down: boolean;
}) {
  const half = (set: SetKind, look: Look, talking: boolean) => {
    const d = setLayers(set);
    return (
      <svg className="film-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden={true}>
        <g
          className="film-cam"
          style={{
            ["--c0" as string]: camT({
              x: 800,
              y: 470,
              z: 1.5,
            }),
            ["--c1" as string]: camT({
              x: 800,
              y: 460,
              z: 1.62,
            }),
          }}
        >
          <g className="film-set">
            {d.far}
            {d.mid}
            {d.near}
          </g>
          <Actor
            look={look}
            pose="phone"
            face={talking ? "neutral" : up ? "smile" : down ? "worried" : "neutral"}
            talking={talking}
            x={800}
            y={FLOOR}
          />
        </g>
      </svg>
    );
  };
  return (
    <div
      className="film-frame shot-split"
      style={{
        ["--ms" as string]: `${ms}ms`,
      }}
    >
      <div className="split-half left">{half(mine, you, false)}</div>
      <div className="split-half right">{half(theirs, them, true)}</div>
      <p className="film-sub">
        <b>{speaker}</b>
        <Words text={line} from={0.5} span={1.8} />
      </p>
      <div className="film-bars" />
      <div className="film-grain" />
    </div>
  );
}
/** Says the shot's line out loud once, as the shot starts (each shot is a fresh mount). */
function Speak({ text, role, quiet }: { text: string; role: VoiceRole; quiet?: boolean }) {
  useEffect(() => {
    speak(text, role, quiet);
  }, [text, role, quiet]);
  return null;
}
/** The other person's voice: by who they are (the family member's sex, a deep voice for officials). */
export function theirVoice(e: FilmScript["circle"], a: { relation: string; male?: boolean }): VoiceRole {
  if (e === "family") {
    if (a.relation === "brother" || (a.relation === "friend" && a.male)) {
      return "them-m";
    } else {
      return "them-f";
    }
  } else if (e === "official" || e === "boss") {
    return "official";
  } else {
    return "them-m";
  }
}
export interface ShotProps {
  kind: ShotKind;
  ms: number;
  spec: CinematicSpec;
  stage: StageKind;
  location?: string;
  script: FilmScript;
  /** The other person's name on screen (from the set, or "The officer", "Sister Ada"...). */
  speaker: string;
  particles: ReactNode;
  /** Which angle, when the same kind of shot plays more than once. */
  v?: number;
  /** You've landed: Canadian rooms and streets, never the Lagos bedroom. */
  canada?: boolean;
}

export function FilmShot({ kind, ms, spec, stage, location, script, speaker, particles, v = 0, canada = false }: ShotProps) {
  const { t: t, profile: profile } = usePlayer();
  const narrow = useNarrow();
  const tone = spec.tone;
  const you = profile?.avatar ? toLook(profile.avatar) : toLook(DEFAULT_AVATAR);
  const them = script.circle === "family" ? toLook(relativeAvatar(familyFor(profile))) : CAST[script.circle];
  const mine = yourSet(stage, canada);
  const theirs = theirSet(script.circle, stage, canada);
  const together = mine === theirs;
  const up = script.mood === "up";
  const down = script.mood === "down";
  const resultFace: ActorFace = up ? "grin" : down ? (tone === "danger" ? "shock" : "sad") : "neutral";
  const theirFace: ActorFace = up ? "smile" : down ? (script.circle === "hustler" ? "grin" : "angry") : "neutral";
  const resultPose: ActorPose = up ? "cheer" : down ? "slump" : "idle";
  const name = profile?.username ?? t("You");
  const line = spec.line.length > 140 ? `${spec.line.slice(0, 137)}\u2026` : spec.line;
  const money = spec.deltas.find((mo) => mo.key === "walletNgn" || mo.key === "walletCad");
  const amount = money ? fmt(money) : "";
  const m = script.moment;
  const here =
    canada && m?.set === "bedroom" ? "canada-room" : canada && m?.set === "lagos-street" ? "toronto-street" : (m?.set ?? mine);
  let set = mine;
  let cam = [
    {
      x: 800,
      y: 450,
      z: 1,
    },
    {
      x: 800,
      y: 450,
      z: 1,
    },
  ];
  let actors = null;
  let overlay = null;
  let sub = null;
  let slug = null;
  let title = null;
  let blurSet = false;
  switch (kind) {
    case "establish":
      cam = narrow
        ? [
            {
              x: 860,
              y: 540,
              z: 1.1,
            },
            {
              x: 820,
              y: 520,
              z: 0.95,
            },
          ]
        : [
            {
              x: 900,
              y: 540,
              z: 1.25,
            },
            {
              x: 760,
              y: 520,
              z: 1.08,
            },
          ];
      actors = (
        <Fragment>
          <g className="walk-in">
            <Actor look={you} pose="walk" x={narrow ? 660 : 560} y={FLOOR} />
          </g>
          {together ? <Actor look={them} pose="idle" x={narrow ? 1000 : 1120} y={FLOOR} scale={0.95} flip={true} /> : null}
        </Fragment>
      );
      title = location ?? null;
      break;
    case "journey":
      cam = [
        {
          x: 420,
          y: 540,
          z: 1.45,
        },
        {
          x: 980,
          y: 540,
          z: 1.45,
        },
      ];
      actors = (
        <g className="walk-across">
          <Actor look={you} pose="walk" x={420} y={FLOOR} />
        </g>
      );
      slug = t("On the way");
      break;
    case "think":
      cam = closeOn(600, 1, 1.7, 1.9);
      actors = (
        <Fragment>
          {together ? (
            <g className="soft">
              <Actor look={them} pose="idle" x={1050} y={FLOOR} scale={0.95} flip={true} />
            </g>
          ) : null}
          <Actor look={you} pose="listen" face="worried" x={600} y={FLOOR} />
        </Fragment>
      );
      sub = {
        who: name,
        text: t(script.think),
        thought: true,
      };
      break;
    case "insert":
      blurSet = true;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.3,
        },
        {
          x: 760,
          y: 450,
          z: 1.4,
        },
      ];
      overlay =
        script.insert === "wallet" ? (
          <WalletInsert deltas={spec.deltas} />
        ) : script.insert === "documents" ? (
          <DocumentsInsert />
        ) : script.insert === "clock" ? (
          <ClockInsert deltas={spec.deltas} />
        ) : (
          <PhoneInsert
            title={t("Everybody has an opinion")}
            messages={ADVICE.map((mo) => ({
              from: mo.from,
              text: t(mo.text),
            }))}
          />
        );
      slug = t(script.insertCaption);
      break;
    case "say":
      cam = mediumOn(640, 1, 2.5, 2.75);
      actors = <Actor look={you} pose="talk" face="neutral" talking={true} x={640} y={FLOOR} />;
      sub = {
        who: name,
        text: `\u201C${line}\u201D`,
      };
      break;
    case "hear":
      set = theirs;
      cam = [
        {
          x: 860,
          y: 520,
          z: 1.12,
        },
        {
          x: 940,
          y: 500,
          z: 1.3,
        },
      ];
      actors = (
        <Fragment>
          <Actor
            look={them}
            pose={script.circle === "family" ? "phone" : "listen"}
            face="worried"
            talking={true}
            x={980}
            y={FLOOR}
            flip={true}
          />
          {together ? (
            <g className="soft">
              <Actor look={you} pose="talk" x={430} y={FLOOR + 260} scale={1.45} />
            </g>
          ) : null}
        </Fragment>
      );
      sub = {
        who: speaker,
        text: t(script.hear),
      };
      slug = `${t("Their side")} \xB7 ${speaker}`;
      break;
    case "pov":
      set = theirs;
      cam = closeOn(980, 1, 1.55, 1.75);
      actors = (
        <Fragment>
          <Actor look={them} pose="listen" face="neutral" talking={true} x={980} y={FLOOR} flip={true} />
          {together ? (
            <g className="soft">
              <Actor look={you} pose="idle" x={430} y={FLOOR + 260} scale={1.45} />
            </g>
          ) : null}
        </Fragment>
      );
      sub = {
        who: speaker,
        text: t(script.pov),
      };
      slug = `${t("Their side")} \xB7 ${speaker}`;
      break;
    case "react":
      set = theirs;
      cam = mediumOn(980, 1, 2.3, 2.9);
      actors = (
        <Actor look={them} pose={up ? "cheer" : down ? "point" : "listen"} face={theirFace} x={980} y={FLOOR} flip={true} />
      );
      overlay = (
        <Fragment>
          {particles}
          {spec.label ? (
            <div className="lower-third">
              <b>{spec.label.replace(/_/g, " ")}</b>
            </div>
          ) : null}
        </Fragment>
      );
      break;
    case "verdict":
      if (script.verdict === "stamp") {
        blurSet = true;
        set = theirs;
        cam = [
          {
            x: 800,
            y: 450,
            z: 1.3,
          },
          {
            x: 800,
            y: 450,
            z: 1.36,
          },
        ];
        overlay = <StampInsert word={t(script.stamp)} tone={tone} />;
      } else {
        cam = mediumOn(640, 1, 2.6, 2.9);
        actors = <Actor look={you} pose={resultPose} face={resultFace} x={640} y={FLOOR} />;
      }
      break;
    case "reply":
      cam = mediumOn(640, 1, 2.45, 2.65);
      actors = <Actor look={you} pose="talk" face={up ? "smile" : down ? "sad" : "neutral"} talking={true} x={640} y={FLOOR} />;
      sub = {
        who: name,
        text: t(script.reply),
      };
      break;
    case "consequence":
      cam = narrow
        ? [
            {
              x: 760,
              y: 500,
              z: 1.4,
            },
            {
              x: 820,
              y: 520,
              z: 0.95,
            },
          ]
        : [
            {
              x: 700,
              y: 500,
              z: 1.6,
            },
            {
              x: 800,
              y: 520,
              z: 1.08,
            },
          ];
      actors = (
        <Fragment>
          <Actor look={you} pose={resultPose} face={resultFace} x={narrow ? 680 : 620} y={FLOOR} />
          {together ? (
            <Actor
              look={them}
              pose={up ? "idle" : "listen"}
              face={theirFace}
              x={narrow ? 1000 : 1100}
              y={FLOOR}
              scale={0.95}
              flip={true}
            />
          ) : null}
        </Fragment>
      );
      overlay = (
        <div className="stat-thirds">
          {spec.deltas.slice(0, 4).map((d, i) => (
            <span
              className={d.good ? "up" : "down"}
              style={{
                ["--i" as string]: i,
              }}
              key={d.key}
            >
              {fmt(d)} <small>{d.label}</small>
            </span>
          ))}
        </div>
      );
      if (spec.feedback) {
        sub = {
          text: spec.feedback,
        };
      }
      break;
    case "ripple":
      if (script.ripple.kind === "chat") {
        blurSet = true;
        set = "living-room";
        cam = [
          {
            x: 800,
            y: 450,
            z: 1.25,
          },
          {
            x: 840,
            y: 450,
            z: 1.35,
          },
        ];
        overlay = (
          <PhoneInsert
            title={t("The family group chat")}
            messages={script.ripple.messages.map((mo) => ({
              from: t(mo.from),
              text: t(mo.text),
            }))}
          />
        );
        slug = t("Meanwhile");
      } else {
        set = "bedroom";
        cam = closeOn(800, 1, 1.5, 1.62);
        actors = <Actor look={ROOMMATE} pose="phone" face={up ? "grin" : down ? "sad" : "neutral"} x={800} y={FLOOR} />;
        sub = {
          text: t(script.ripple.line),
        };
        slug = t("Meanwhile");
      }
      break;
    case "night":
      set = canada ? "canada-room" : "bedroom";
      cam = closeOn(820, 1, 1.35, 1.55);
      actors = <Actor look={you} pose="phone" face={up ? "smile" : down ? "sad" : "neutral"} x={820} y={FLOOR} />;
      sub = {
        text: t(script.night),
      };
      slug = t("Later that night");
      break;
    case "handover": {
      const mo = script.moment;
      set = here;
      const [mx, gx] = narrow ? [560, 1040] : [500, 1100];
      cam = narrow
        ? [
            {
              x: 800,
              y: 500,
              z: 1,
            },
            {
              x: 800,
              y: 490,
              z: 1.1,
            },
          ]
        : [
            {
              x: 800,
              y: 520,
              z: 1.4,
            },
            {
              x: 800,
              y: 500,
              z: 1.6,
            },
          ];
      const giver = CAST[mo.giver ?? "official"];
      const toThem = !!mo.toThem;
      const [yourHand, theirHand] = [mx + 204, gx - 204];
      actors = (
        <Fragment>
          <Actor look={giver} pose="reach" face={toThem ? "grin" : "smile"} x={gx} y={FLOOR} flip={true} />
          <Actor
            look={you}
            pose="reach"
            face={toThem ? "worried" : "smile"}
            action={mo.kind === "shady" || toThem ? "glance" : "nod"}
            x={mx}
            y={FLOOR}
          />
          <g
            className={`pass-prop ${toThem ? "to-them" : "to-you"}`}
            style={{
              ["--you" as string]: `${yourHand}px`,
              ["--them" as string]: `${theirHand}px`,
            }}
          >
            <PropSvg kind={mo.prop} />
          </g>
        </Fragment>
      );
      slug = t(mo.caption);
      break;
    }
    case "item":
      blurSet = true;
      set = here;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.3,
        },
        {
          x: 800,
          y: 450,
          z: 1.38,
        },
      ];
      overlay = <ItemInsert moment={script.moment} mood={script.mood} choice={line} amount={amount} />;
      break;
    case "look": {
      const mo = script.moment;
      set = here;
      cam = [
        {
          x: 640,
          y: FLOOR - 250,
          z: 1.65,
        },
        {
          x: 640,
          y: FLOOR - 262,
          z: 1.8,
        },
      ];
      const face: ActorFace = up ? "grin" : down ? (tone === "danger" ? "shock" : "sad") : "worried";
      if (mo.style === "rest") {
        actors = (
          <Fragment>
            <g className="phase-a">
              <Actor look={you} pose="idle" face="sleep" action="yawn" x={640} y={FLOOR} />
            </g>
            <g className="phase-b">
              <Actor
                look={you}
                pose="hold"
                face="reading"
                action="tap"
                x={640}
                y={FLOOR}
                prop={<PropSvg kind="phone" live={true} />}
              />
            </g>
          </Fragment>
        );
        sub = {
          who: name,
          text: t(mo.look),
        };
        break;
      }
      actors = (
        <Fragment>
          <g className="phase-a">
            <Actor look={you} pose="hold" face="reading" action="read" x={640} y={FLOOR} prop={<PropSvg kind={mo.prop} />} />
          </g>
          <g className="phase-b">
            <Actor look={you} pose="idle" face={face} action={TAKE_NEWS[script.mood]} x={640} y={FLOOR} />
          </g>
        </Fragment>
      );
      sub = {
        who: name,
        text: t(mo.look),
      };
      break;
    }
    case "showoff": {
      const mo = script.moment;
      set = mo.style === "handover" || mo.style === "landing" ? mine : here;
      cam = closeOn(640, 1, 1.35, 1.5);
      actors = <Actor look={you} pose="raise" face="grin" x={640} y={FLOOR} prop={<PropSvg kind={mo.prop} />} />;
      overlay = <div className="camera-flash" />;
      sub = {
        text: t(mo.showoff ?? ""),
      };
      break;
    }
    case "screen":
      blurSet = true;
      set = here;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.25,
        },
        {
          x: 800,
          y: 450,
          z: 1.35,
        },
      ];
      overlay = <ScreenInsert moment={script.moment} mood={script.mood} choice={line} amount={amount} />;
      slug = t(script.moment.caption);
      break;
    case "plane":
      set = "airport";
      cam = [
        {
          x: 800,
          y: 380,
          z: 1.15,
        },
        {
          x: 860,
          y: 420,
          z: 1.25,
        },
      ];
      actors = (
        <g className="landing-plane">
          <PlaneSvg />
        </g>
      );
      slug = t(script.moment.caption);
      sub = {
        text: t("Wheels down."),
      };
      break;
    case "dial":
      blurSet = true;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.25,
        },
        {
          x: 800,
          y: 450,
          z: 1.3,
        },
      ];
      overlay = <DialInsert name={speaker} />;
      break;
    case "act": {
      const mo = script.moment;
      set = mo.style === "handover" || mo.style === "landing" ? mine : here;
      cam = [
        {
          x: 640,
          y: FLOOR - 250,
          z: 2.7,
        },
        {
          x: 640,
          y: FLOOR - 240,
          z: 3.1,
        },
      ];
      actors = (
        <Actor
          look={you}
          pose="hold"
          face="reading"
          action={HANDS[mo.prop]}
          x={640}
          y={FLOOR}
          prop={<PropSvg kind={mo.prop} live={true} />}
        />
      );
      break;
    }
    case "desk": {
      const mo = script.moment;
      set = here;
      cam = [
        {
          x: 640,
          y: FLOOR - 270,
          z: 1.5,
        },
        {
          x: 640,
          y: FLOOR - 280,
          z: 1.7,
        },
      ];
      actors = (
        <Actor
          look={you}
          pose="hold"
          face="reading"
          action={HANDS[mo.prop]}
          x={640}
          y={FLOOR}
          prop={<PropSvg kind={mo.prop} live={true} />}
        />
      );
      overlay = (
        <div className="mini-clock">
          <i />
          <i />
        </div>
      );
      slug = t(mo.caption);
      break;
    }
    case "listen":
      set = theirs;
      cam = closeOn(980, 1, 1.5, 1.7);
      actors = (
        <Fragment>
          <Actor look={them} pose="hold" face="reading" x={980} y={FLOOR} flip={true} prop={<PropSvg kind="notepad" />} />
          {together ? (
            <g className="soft">
              <Actor look={you} pose="talk" talking={true} x={430} y={FLOOR + 260} scale={1.45} />
            </g>
          ) : null}
        </Fragment>
      );
      slug = `${t("Their side")} \xB7 ${speaker}`;
      break;
    case "notes":
      blurSet = true;
      set = theirs;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.3,
        },
        {
          x: 800,
          y: 450,
          z: 1.36,
        },
      ];
      overlay = <NotesInsert who={speaker} note={t(NOTES[script.circle]?.[script.mood] ?? "")} />;
      break;
    case "work": {
      set = here;
      if (here === "toronto-street") {
        cam =
          v === 1
            ? mediumOn(800, 0.8, 2.2, 2.4)
            : [
                {
                  x: 700,
                  y: 560,
                  z: 1.3,
                },
                {
                  x: 900,
                  y: 560,
                  z: 1.3,
                },
              ];
        actors = (
          <g className={v === 1 ? "" : "drive-across"}>
            <CarSvg look={you} />
          </g>
        );
      } else {
        cam =
          v === 0
            ? [
                {
                  x: 700,
                  y: 520,
                  z: 1.2,
                },
                {
                  x: 760,
                  y: 520,
                  z: 1.3,
                },
              ]
            : v === 1
              ? [
                  {
                    x: 640,
                    y: FLOOR - 220,
                    z: 2.2,
                  },
                  {
                    x: 640,
                    y: FLOOR - 230,
                    z: 2.4,
                  },
                ]
              : mediumOn(640, 1, 2.3, 2.5);
        actors = (
          <g className={v === 0 ? "walk-across short" : ""}>
            <Actor
              look={you}
              pose="hold"
              face={v === 2 ? "worried" : "neutral"}
              action={v === 2 ? "wipe" : "lift"}
              x={v === 0 ? 420 : 640}
              y={FLOOR}
              prop={v === 2 ? undefined : <PropSvg kind={here === "cafe" ? "receipt" : "box"} />}
            />
          </g>
        );
      }
      if (v === 2) {
        overlay = (
          <div className="sweat">
            <i />
            <i />
          </div>
        );
      }
      slug = v === 0 ? t(script.moment.caption) : null;
      break;
    }
    case "clock":
    case "calendar":
      blurSet = true;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.25,
        },
        {
          x: 800,
          y: 450,
          z: 1.3,
        },
      ];
      overlay = <ClockInsert deltas={spec.deltas} />;
      slug = kind === "calendar" ? t("Days pass") : null;
      break;
    case "ride": {
      set = mine;
      cam = [
        {
          x: 500,
          y: 560,
          z: 1.25,
        },
        {
          x: 1100,
          y: 560,
          z: 1.25,
        },
      ];
      actors = (
        <g className="ride-across">
          <BusSvg look={you} canada={mine === "toronto-street"} />
        </g>
      );
      slug = t(script.moment.caption);
      break;
    }
    case "arrive":
      set = mine;
      cam = [
        {
          x: 700,
          y: 540,
          z: 1.35,
        },
        {
          x: 760,
          y: 530,
          z: 1.45,
        },
      ];
      actors = (
        <g className="walk-in">
          <Actor look={you} pose="walk" x={640} y={FLOOR} />
        </g>
      );
      slug = location ?? null;
      break;
    case "sleep":
      set = "bedroom";
      cam = [
        {
          x: 560,
          y: 560,
          z: 1.45,
        },
        {
          x: 540,
          y: 560,
          z: 1.55,
        },
      ];
      actors = (
        <Fragment>
          <g transform="translate(560 545) rotate(-90)">
            <Actor look={you} pose="idle" face="sleep" x={0} y={0} scale={0.9} />
          </g>
          <text className="zzz" x="200" y="420" fontSize="64" fontWeight="900" fill="#e0e7ff">
            Z z z
          </text>
        </Fragment>
      );
      break;
    case "board":
      blurSet = true;
      set = here;
      cam = [
        {
          x: 800,
          y: 450,
          z: 1.25,
        },
        {
          x: 800,
          y: 450,
          z: 1.32,
        },
      ];
      overlay = <BoardInsert choice={line} caption={t(script.moment.title)} />;
      slug = t(script.moment.caption);
      break;
    case "crowd": {
      set = here;
      cam = [
        {
          x: 820,
          y: 520,
          z: 1.12,
        },
        {
          x: 760,
          y: 520,
          z: 1.3,
        },
      ];
      const crowd: Look[] = [
        CAST.family,
        CAST.friend,
        CAST.stranger,
        CAST.faith,
        {
          ...CAST.friend,
          outfitColor: "#db2777",
          hair: "braids" as const,
        },
      ];
      actors = (
        <Fragment>
          {crowd.map((look, i) => (
            <Actor
              look={look}
              pose={up || i % 2 ? "cheer" : "idle"}
              face={down ? "neutral" : "grin"}
              x={180 + i * 300}
              y={FLOOR - (i % 2) * 20}
              scale={0.85}
              flip={i > 2}
              key={i}
            />
          ))}
          <Actor look={you} pose={down ? "idle" : "cheer"} face={down ? "sad" : "grin"} x={800} y={FLOOR + 30} />
        </Fragment>
      );
      overlay = up ? particles : null;
      slug = t(script.moment.caption);
      break;
    }
    case "split":
      return (
        <Fragment>
          <Speak text={t(script.hear)} role={theirVoice(script.circle, familyFor(profile))} />
          <SplitCall
            ms={ms}
            you={you}
            them={them}
            mine={mine}
            theirs={theirs}
            speaker={speaker}
            line={t(script.hear)}
            up={up}
            down={down}
          />
        </Fragment>
      );
    case "close":
      cam = mediumOn(640, 1, 2.2, 2.45);
      actors = <Actor look={you} pose={resultPose} face={resultFace} x={640} y={FLOOR} />;
      sub = {
        text: t(script.close),
      };
      break;
  }
  const layers = setLayers(set);
  const pan = cam[1].x - cam[0].x;
  const yourVoice: VoiceRole = profile?.avatar?.gender === "female" ? "you-f" : "you-m";
  const voice: VoiceRole = sub
    ? sub.thought || sub.who === name
      ? yourVoice
      : sub.who
        ? m?.giverName && sub.who === speaker
          ? "official"
          : theirVoice(script.circle, familyFor(profile))
        : "narrator"
    : "narrator";
  return (
    <div
      className={`film-frame shot-${kind} tone-${tone}`}
      style={{
        ["--ms" as string]: `${ms}ms`,
      }}
    >
      <svg className="film-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden={true}>
        <g
          className="film-cam"
          style={{
            ["--c0" as string]: camT(cam[0]),
            ["--c1" as string]: camT(cam[1]),
          }}
        >
          <g className={blurSet ? "film-set blurred" : "film-set"}>
            <g
              className="px-far"
              style={{
                ["--p" as string]: `${pan * 0.35}px`,
              }}
            >
              {layers.far}
            </g>
            {kind !== "act" && INDOORS.has(set) ? <Extras set={set} /> : null}
            <g className="px-mid">{layers.mid}</g>
            {kind !== "act" && !INDOORS.has(set) ? <Extras set={set} /> : null}
            {layers.near ? (
              <g
                className="px-near"
                style={{
                  ["--p" as string]: `${-pan * 0.25}px`,
                }}
              >
                {layers.near}
              </g>
            ) : null}
          </g>
          {actors}
        </g>
      </svg>
      <div className="film-flash" />
      {overlay}
      {title ? <div className="film-title">{title}</div> : null}
      {slug ? <div className="film-slug">{slug}</div> : null}
      {sub ? <Speak text={sub.text} role={voice} quiet={sub.thought} /> : null}
      {sub ? (
        <p className={`film-sub ${sub.thought ? "thought" : ""}`}>
          {sub.who ? <b>{sub.who}</b> : null}
          <Words text={sub.text} from={0.35} span={Math.min(1.8, ms / 1000 / 2.4)} />
        </p>
      ) : null}
      <div className="film-bars" />
      <div className="film-grain" />
      {kind === "close" ? <div className="film-fadeout" /> : null}
    </div>
  );
}
