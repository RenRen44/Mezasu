import { useEffect, useMemo, useRef } from "react";
import { useStore } from "../lib/store";
import { LINES, seeded } from "../lib/content";
import { isoDate } from "../lib/dates";
import { STICKERS } from "./Sticker";

/** Full-day and finished-book celebration, with falling petals. */
export function Celebration() {
  const { celebration, closeCelebration, state, today } = useStore();
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!celebration) return;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeCelebration(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [celebration, closeCelebration]);

  const petals = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const r = (n: number) => (seeded(`p${i}${n}`) % 1000) / 1000;
    return { left: `${r(1) * 100}%`, delay: `${r(2) * 1.6}s`, dur: `${3.6 + r(3) * 2.8}s`, size: `${8 + r(4) * 9}px`, drift: `${(r(5) - 0.5) * 160}px`, spin: `${(r(6) - 0.5) * 720}deg` };
  }), []);

  if (!celebration) return null;
  const lines = LINES[state.tone].full;
  const line = celebration.line ?? lines[seeded(isoDate(today)) % lines.length];

  return (
    <div className="scrim celebrate-scrim" onClick={(e) => { if (e.target === e.currentTarget) closeCelebration(); }}>
      <div className="petals" aria-hidden="true">
        {petals.map((p, i) => (
          <i key={i} style={{ left: p.left, width: p.size, height: p.size, animationDelay: p.delay, animationDuration: p.dur, ["--drift" as string]: p.drift, ["--spin" as string]: p.spin }} />
        ))}
      </div>
      <div className="card celebrate" role="dialog" aria-modal="true" aria-labelledby="cele-title">
        <div className="celebrate-art sticker-art"><img src={STICKERS.love} alt="" /></div>
        <div className="celebrate-body">
          <span className="tag good">+{celebration.bonus} {celebration.kind === "book" ? "book bonus" : "full-day bonus"}</span>
          <h2 id="cele-title">{celebration.title}</h2>
          <p>{line}</p>
          <button ref={btn} className="btn" type="button" onClick={closeCelebration}>Keep going</button>
        </div>
      </div>
    </div>
  );
}
