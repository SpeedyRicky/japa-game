// Props and inserts for the film's big moments: the passport, the laptop, the cash, the envelope; and the close-ups
// drawn over the set (the document itself, the screen, the dial, the notepad, the corkboard).
import type { ReactNode } from "react";
import type { Mood } from "@/game/film";
import type { Moment, MomentProp } from "@/game/moments";
import { usePlayer } from "../Player";

/** A prop held in a hand. "live" ones move (the letter slides out, the laptop types, the cash flicks). */
export function PropSvg({ kind, live = false }: { kind: MomentProp; live?: boolean }): ReactNode {
  if (live) {
    const t = LiveProp(kind);
    if (t) {
      return t;
    }
  }
  switch (kind) {
    case "passport":
      return (
        <g>
          <rect x="-42" y="-56" width="84" height="112" rx="8" fill="#14532d" />
          <circle cx="0" cy="-10" r="20" fill="none" stroke="#facc15" strokeWidth="5" />
          <rect x="-26" y="26" width="52" height="7" rx="3" fill="#facc15" />
        </g>
      );
    case "laptop":
      return (
        <g>
          <rect x="-80" y="-70" width="160" height="100" rx="8" fill="#1f2937" />
          <rect x="-70" y="-62" width="140" height="84" fill="#93c5fd" />
          <rect x="-96" y="30" width="192" height="14" rx="6" fill="#9ca3af" />
        </g>
      );
    case "phone":
      return (
        <g>
          <rect x="-26" y="-48" width="52" height="96" rx="10" fill="#111827" />
          <rect x="-20" y="-38" width="40" height="72" rx="4" fill="#60a5fa" />
        </g>
      );
    case "cash":
      return (
        <g>
          {[0, 1, 2].map((t) => (
            <rect
              x={-60 + t * 4}
              y={-30 - t * 8}
              width="120"
              height="56"
              rx="4"
              fill="#4d7c0f"
              stroke="#a3e635"
              strokeWidth="4"
              key={t}
            />
          ))}
        </g>
      );
    case "envelope":
      return (
        <g>
          <rect x="-70" y="-46" width="140" height="92" rx="4" fill="#d6b98c" />
          <path d="M-70 -46 L0 8 L70 -46" fill="none" stroke="#a07a4a" strokeWidth="5" />
          <circle cx="0" cy="8" r="13" fill="#b91c1c" />
        </g>
      );
    case "payslip":
    case "receipt":
      return (
        <g>
          <rect x="-36" y="-60" width="72" height="120" fill="#fafaf9" />
          {[-40, -24, -8, 8, 24].map((t) => (
            <rect x="-26" y={t} width={t === 24 ? 34 : 52} height="6" fill="#a8a29e" key={t} />
          ))}
        </g>
      );
    case "notebook":
      return (
        <g>
          <rect x="-60" y="-44" width="120" height="88" rx="6" fill="#1e3a8a" />
          <rect x="-52" y="-38" width="104" height="76" rx="4" fill="#fafaf9" />
          {[-24, -10, 4, 18].map((t) => (
            <rect x="-40" y={t} width="80" height="4" fill="#93c5fd" key={t} />
          ))}
          <rect x="-4" y="-44" width="8" height="88" fill="#1e3a8a" />
        </g>
      );
    case "notepad":
      return (
        <g>
          <rect x="-40" y="-54" width="80" height="108" rx="4" fill="#fef9c3" />
          <rect x="-40" y="-54" width="80" height="14" fill="#a16207" />
          {[-26, -12, 2, 16, 30].map((t) => (
            <rect x="-30" y={t} width={t === 30 ? 30 : 60} height="4" fill="#78716c" key={t} />
          ))}
        </g>
      );
    case "box":
      return (
        <g>
          <rect x="-70" y="-60" width="140" height="110" fill="#c08a5a" stroke="#8b5e34" strokeWidth="5" />
          <rect x="-70" y="-60" width="140" height="20" fill="#a16207" opacity="0.5" />
        </g>
      );
    case "keys":
      return (
        <g fill="none" stroke="#facc15" strokeWidth="7">
          <circle cx="-20" cy="-10" r="18" />
          <path d="M-4 -4 L44 14 M30 9 L26 22 M40 13 L36 26" />
        </g>
      );
    case "document":
      return (
        <g>
          <rect x="-48" y="-62" width="96" height="124" fill="#e7e5e4" />
          {[-40, -26, -12, 2, 16].map((t) => (
            <rect x="-36" y={t} width="72" height="6" fill="#a8a29e" key={t} />
          ))}
          <circle cx="26" cy="38" r="14" fill="none" stroke="#b91c1c" strokeWidth="4" />
        </g>
      );
    case "bag":
      return (
        <g>
          <rect x="-56" y="-40" width="112" height="96" rx="8" fill="#b45309" />
          <path d="M-30 -40 Q-30 -76 0 -76 Q30 -76 30 -40" fill="none" stroke="#78350f" strokeWidth="8" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="-50" y="-66" width="100" height="132" fill="#fafaf9" />
          <rect x="-50" y="-66" width="100" height="22" fill="#b91c1c" />
          {[-30, -16, -2, 12, 26].map((t) => (
            <rect x="-38" y={t} width={t === 26 ? 40 : 76} height="6" fill="#a8a29e" key={t} />
          ))}
        </g>
      );
  }
}
/** Fills {choice} and {amount} in a moment's lines, and translates the rest. */
function useFill(choice: string, amount: string) {
  const { t } = usePlayer();
  return (o: string) => (o === "{choice}" ? choice : o === "{amount}" ? amount : t(o));
}
/** The thing itself, close: the passport open on its visa page, or the letter, receipt or pay stub. */
export function ItemInsert({ moment, mood, choice, amount }: { moment: Moment; mood: Mood; choice: string; amount: string }) {
  const { t: r } = usePlayer();
  const n = useFill(choice, amount);
  if (moment.prop === "passport") {
    return (
      <div className="ins ins-passport">
        <div className="passport-open">
          <div className="pp-page pp-left">
            <b>{r(moment.title)}</b>
            {moment.lines.map((s) => (
              <span key={s}>{r(s)}</span>
            ))}
          </div>
          <div className="pp-page pp-right">
            <span className={`pp-stamp ${mood === "down" ? "bad" : ""}`}>
              {moment.kind === "landing" ? r("Admitted") : "VISA"}
            </span>
          </div>
        </div>
      </div>
    );
  }
  const i = moment.prop === "payslip" || moment.prop === "receipt" || moment.prop === "bag" || moment.prop === "phone";
  return (
    <div className="ins ins-item">
      <div className={`paper big item-${moment.prop} ${i ? "narrow" : ""}`}>
        <b>{r(moment.title)}</b>
        {moment.lines.map((s, l) =>
          n(s) ? (
            <span
              className="item-line"
              style={{
                ["--i" as string]: l,
              }}
              key={s}
            >
              {n(s)}
            </span>
          ) : null,
        )}
        {moment.prop === "envelope" ? <span className="seal">SEALED</span> : null}
        {moment.prop === "cash" ? <span className="stamp tone-bad">{r("No receipt.")}</span> : null}
      </div>
    </div>
  );
}
/** The screen: loading, then the result. */
export function ScreenInsert({ moment, mood, choice, amount }: { moment: Moment; mood: Mood; choice: string; amount: string }) {
  const { t: r } = usePlayer();
  const n = useFill(choice, amount);
  return (
    <div className="ins ins-screen">
      <div className={moment.prop === "phone" ? "f-laptop as-phone" : "f-laptop"}>
        <div className="f-laptop-screen">
          <div className="screen-loading">
            <i className="spinner" />
            {r("Loading…")}
          </div>
          <div className={`screen-result ${mood}`}>
            <b>{r(moment.title)}</b>
            {moment.lines.map((i) => (n(i) ? <span key={i}>{n(i)}</span> : null))}
          </div>
        </div>
        {moment.prop === "phone" ? null : <div className="f-laptop-base" />}
      </div>
    </div>
  );
}
/** Calling… */
export function DialInsert({ name }: { name: string }) {
  const { t: a } = usePlayer();
  return (
    <div className="ins ins-dial">
      <div className="phone dial">
        <div className="dial-avatar">{name.slice(0, 1)}</div>
        <b>{name}</b>
        <span>{a("Calling…")}</span>
        <i className="ring r1" />
        <i className="ring r2" />
      </div>
    </div>
  );
}
/** What they write on their notepad while you talk. */
export function NotesInsert({ note, who }: { note: string; who: string }) {
  return (
    <div className="ins ins-notes">
      <div className="notepad">
        <small>{who}</small>
        <i />
        <i />
        <i />
        <b>{note}</b>
      </div>
    </div>
  );
}
/** The plan pinned to the corkboard: home, the pick, and the string between them. */
export function BoardInsert({ choice, caption }: { choice: string; caption: string }) {
  return (
    <div className="ins ins-board">
      <div className="corkboard">
        <span className="pin-card home">🇳🇬</span>
        <span className="pin-card pick">
          <b>{caption}</b>
          {choice}
        </span>
        <svg className="string" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden={true}>
          <path d="M18 70 Q50 30 74 34" />
        </svg>
      </div>
    </div>
  );
}
function LiveProp(kind: MomentProp): ReactNode {
  switch (kind) {
    case "letter":
    case "envelope":
      return (
        <g className="live-envelope">
          <g className="env-letter">
            <rect x="-50" y="-66" width="100" height="132" fill="#fafaf9" />
            <rect x="-50" y="-66" width="100" height="22" fill="#b91c1c" />
            {[-30, -16, -2, 12, 26].map((a) => (
              <rect x="-38" y={a} width={a === 26 ? 40 : 76} height="6" fill="#a8a29e" key={a} />
            ))}
          </g>
          <g className="env-body">
            <rect x="-70" y="-20" width="140" height="92" rx="4" fill="#d6b98c" />
            <path d="M-70 -20 L0 30 L70 -20" fill="none" stroke="#a07a4a" strokeWidth="4" />
          </g>
          <path className="env-flap" d="M-70 -20 L0 30 L70 -20 Z" fill="#c9a776" />
        </g>
      );
    case "passport":
      return (
        <g className="live-passport">
          <rect x="-84" y="-56" width="168" height="112" rx="8" fill="#14532d" />
          <rect x="-78" y="-50" width="76" height="100" fill="#ecfccb" />
          <rect x="2" y="-50" width="76" height="100" fill="#ecfccb" />
          <rect x="12" y="-36" width="56" height="70" rx="4" fill="#bfdbfe" stroke="#1d4ed8" strokeWidth="3" />
          <text x="40" y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1d4ed8">
            VISA
          </text>
          <g className="pp-cover">
            <rect x="0" y="-56" width="84" height="112" rx="8" fill="#166534" />
            <circle cx="42" cy="-6" r="18" fill="none" stroke="#facc15" strokeWidth="4" />
          </g>
        </g>
      );
    case "laptop":
      return (
        <g>
          <rect x="-80" y="-70" width="160" height="100" rx="8" fill="#1f2937" />
          <rect x="-70" y="-62" width="140" height="84" fill="#f8fafc" />
          {[-52, -38, -24, -10, 4].map((a, t) => (
            <rect
              className="type-line"
              x="-62"
              y={a}
              width="110"
              height="7"
              fill="#64748b"
              style={{
                ["--i" as string]: t,
              }}
              key={a}
            />
          ))}
          <rect x="-96" y="30" width="192" height="14" rx="6" fill="#9ca3af" />
        </g>
      );
    case "phone":
      return (
        <g>
          <rect x="-26" y="-48" width="52" height="96" rx="10" fill="#111827" />
          <clipPath id="phone-screen">
            <rect x="-20" y="-38" width="40" height="72" rx="4" />
          </clipPath>
          <rect x="-20" y="-38" width="40" height="72" rx="4" fill="#e0f2fe" />
          <g clipPath="url(#phone-screen)">
            <g className="scroll">
              {[-34, -20, -6, 8, 22, 36, 50, 64].map((a, t) => (
                <rect x={t % 2 ? -4 : -16} y={a} width="20" height="9" rx="4" fill={t % 2 ? "#86efac" : "#cbd5e1"} key={a} />
              ))}
            </g>
          </g>
        </g>
      );
    case "cash":
      return (
        <g>
          {[0, 1, 2].map((a) => (
            <rect
              x={-60 + a * 4}
              y={-30 - a * 8}
              width="120"
              height="56"
              rx="4"
              fill="#4d7c0f"
              stroke="#a3e635"
              strokeWidth="4"
              key={a}
            />
          ))}
          {[0, 1, 2, 3].map((a) => (
            <rect
              className="flick-note"
              x="-52"
              y="-46"
              width="120"
              height="56"
              rx="4"
              fill="#65a30d"
              stroke="#bef264"
              strokeWidth="4"
              style={{
                ["--i" as string]: a,
              }}
              key={`f${a}`}
            />
          ))}
        </g>
      );
    case "notebook":
    case "notepad":
      return (
        <g>
          <rect x="-60" y="-44" width="120" height="88" rx="6" fill={kind === "notepad" ? "#a16207" : "#1e3a8a"} />
          <rect x="-52" y="-38" width="104" height="76" rx="4" fill={kind === "notepad" ? "#fef9c3" : "#fafaf9"} />
          {[-24, -10, 4, 18].map((a, t) => (
            <rect
              className="ink-line"
              x="-40"
              y={a}
              width="80"
              height="4"
              fill="#1e3a8a"
              style={{
                ["--i" as string]: t,
              }}
              key={a}
            />
          ))}
          <g className="pen">
            <rect x="-4" y="-60" width="8" height="54" rx="3" fill="#f59e0b" transform="rotate(30)" />
          </g>
        </g>
      );
    case "keys":
      return (
        <g className="swing">
          <g fill="none" stroke="#facc15" strokeWidth="7">
            <circle cx="-20" cy="-10" r="18" />
            <path d="M-4 -4 L44 14 M30 9 L26 22 M40 13 L36 26" />
          </g>
        </g>
      );
    default:
      return null;
  }
}
