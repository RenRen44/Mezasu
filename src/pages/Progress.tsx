import { useEffect, useRef } from "react";
import { useStore } from "../lib/store";
import { addDays, isoDate, MONTHS, shortDate } from "../lib/dates";
import { START, WEEK0, weekIndex } from "../lib/plan";
import { FULL_DAY_BONUS, MISSED_PENALTY, MISTAKE_POINTS, RANKS, rankOf, STREAK_CAP, WEEK_GOAL_POINTS } from "../lib/points";
import { BOOK_POINTS, LESSON_POINTS } from "../lib/books";
import { CountUp } from "../components/CountUp";
import { useTooltip } from "../components/Toasts";

const COLS = 41;
const fmtH = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`;

export default function Progress() {
  const { ledger, today } = useStore();
  const heatRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heatTip = useTooltip(heatRef);
  const barsTip = useTooltip(barsRef);
  const rank = rankOf(ledger.total);
  const byIso = new Map(ledger.days.map((d) => [isoDate(d.date), d]));
  const cw = weekIndex(today);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = Math.max(0, cw * 22 - el.clientWidth / 2);
  }, [cw]);

  // Heatmap cells, one column per week from the plan's first Monday
  const cells = [];
  const months: { col: number; label: string }[] = [];
  for (let i = 0; i < COLS * 7; i++) {
    const d = addDays(WEEK0, i);
    const col = Math.floor(i / 7);
    if (d.getDate() <= 7 && i % 7 === 0) months.push({ col, label: MONTHS[d.getMonth()] });
    let cls = "", tip = shortDate(d);
    if (d < START) cls = "pre";
    else if (d > today) cls = "future";
    else {
      const r = byIso.get(isoDate(d));
      if (r?.missed) { cls = "miss"; tip += ` · missed · ${r.points} pts`; }
      else if (r) {
        const f = r.done / r.total;
        cls = r.full ? "l4" : f >= 0.66 ? "l3" : f >= 0.34 ? "l2" : f > 0 ? "l1" : "";
        tip += ` · ${r.done}/${r.total} tasks · ${r.points} pts${r.hard ? " · hard day" : ""}${r.codeMin ? ` · ${fmtH(r.codeMin)} coding` : ""}`;
      }
    }
    if (isoDate(d) === isoDate(today)) cls += " today";
    cells.push(<i key={i} className={cls} style={{ ["--c" as string]: col }} data-tip={cls === "pre" ? undefined : tip} />);
  }

  // Weekly points, 8 slots ending at the current week
  const first = Math.max(0, cw - 7);
  const weeks = Array.from({ length: 8 }, (_, k) => {
    const n = first + k + 1;
    return { n, pts: ledger.weekPoints.get(n) ?? 0, future: n > cw + 1, current: n === cw + 1 };
  });
  const W = 640, H = 200, gap = 20, bw = (W - gap * 7) / 8;
  const max = Math.max(100, ...weeks.map((w) => w.pts));
  const niceMax = Math.ceil(max / 100) * 100;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Progress</h1>
          <p>Every point is recalculated from what you ticked, so this is always honest.</p>
        </div>
      </header>

      <div className="kpis">
        <div className="card kpi"><span className="eyebrow">Total points</span><b><CountUp value={ledger.total} /></b><span>{ledger.missed ? `${ledger.missed} missed day${ledger.missed > 1 ? "s" : ""} cost ${ledger.missed * MISSED_PENALTY}` : "No missed days yet"}</span></div>
        <div className="card kpi"><span className="eyebrow">Streak</span><b><CountUp value={ledger.streak} /></b><span>best {ledger.best} · {ledger.studied} of {ledger.days.length} days studied</span></div>
        <div className="card kpi"><span className="eyebrow">Lessons mastered</span><b><CountUp value={ledger.lessonsMastered} /></b><span>read, workbook and review done</span></div>
        <div className="card kpi code"><span className="eyebrow">Coding this week</span><b>{fmtH(ledger.weekCode.get(cw + 1) ?? 0)}</b><span>{fmtH(ledger.codeTotal)} total · not in N3 points</span></div>
      </div>

      <section className="card" aria-labelledby="heat-title">
        <div className="card-head"><h2 id="heat-title">Every day until July</h2><span className="eyebrow">Tasks done per day</span></div>
        <div className="heat-scroll" ref={scrollRef}>
          <div className="heat-months" aria-hidden="true">
            {Array.from({ length: COLS }, (_, c) => <span key={c}>{months.find((m) => m.col === c)?.label ?? ""}</span>)}
          </div>
          <div className="heat" ref={heatRef} role="img" aria-label={`${ledger.studied} days studied, ${ledger.missed} missed, current streak ${ledger.streak}`}>{cells}</div>
        </div>
        <div className="legend">
          <span>None</span>
          <i style={{ background: "var(--surface-2)" }} />
          <i style={{ background: "color-mix(in srgb, var(--accent) 25%, var(--surface-2))" }} />
          <i style={{ background: "color-mix(in srgb, var(--accent) 50%, var(--surface-2))" }} />
          <i style={{ background: "color-mix(in srgb, var(--accent) 75%, var(--surface-2))" }} />
          <i style={{ background: "var(--accent)" }} />
          <span>Full day</span>
          <i style={{ boxShadow: "inset 0 0 0 1.5px var(--accent)", marginLeft: 12 }} />
          <span>Missed</span>
        </div>
        {heatTip}
      </section>

      <div className="grid">
        <section className="card span-7 bars" aria-labelledby="bars-title">
          <div className="card-head"><h2 id="bars-title">Points per week</h2><span className="eyebrow">Last 8 weeks</span></div>
          <div ref={barsRef}>
            <svg viewBox={`0 -24 ${W} ${H + 56}`} role="img" aria-label="Points per week">
              {[0.5, 1].map((f) => (
                <g key={f}>
                  <line className="grid-line" x1={0} x2={W} y1={H - f * H} y2={H - f * H} />
                  <text className="axis" x={W} y={H - f * H - 6} textAnchor="end">{niceMax * f}</text>
                </g>
              ))}
              {weeks.map((w, i) => {
                const x = i * (bw + gap);
                const label = <text key={`l${w.n}`} className="axis" x={x + bw / 2} y={H + 24} textAnchor="middle">W{w.n}</text>;
                if (w.future) return label;
                const v = Math.max(0, w.pts);
                const h = Math.max(3, (v / niceMax) * H);
                const y = H - h, r = Math.min(4, h / 2);
                const d = `M${x},${H}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${H}Z`;
                return (
                  <g key={w.n}>
                    <path className={`bar${w.current ? "" : " past"}`} d={d} style={{ animationDelay: `${i * 50}ms` }} tabIndex={0} data-tip={`Week ${w.n} · ${w.pts} pts`} aria-label={`Week ${w.n}: ${w.pts} points`} />
                    {w.current && <text className="val" x={x + bw / 2} y={y - 8} textAnchor="middle">{w.pts}</text>}
                    {label}
                  </g>
                );
              })}
              <line className="base" x1={0} x2={W} y1={H} y2={H} />
            </svg>
          </div>
          {barsTip}
        </section>

        <section className="card span-5" aria-labelledby="rank-title">
          <div className="card-head"><h2 id="rank-title">Rank</h2><span className="tag accent">{rank.next ? `${rank.toNext.toLocaleString()} to ${rank.next.en}` : "Top rank"}</span></div>
          <ol className="ladder">
            {RANKS.map((r, i) => (
              <li key={r.en} className={`${i <= rank.index ? "got" : ""}${i === rank.index ? " cur" : ""}`}>
                <span className="jp">{r.jp}</span><span>{r.en}</span><span className="pts">{r.min.toLocaleString()}</span>
              </li>
            ))}
          </ol>
          <hr className="divider" />
          <div className="rules-list">
            <span>Deep study or weekly review</span><b>+30</b>
            <span>Reading, reader or mock</span><b>+25</b>
            <span>Anki, output</span><b>+20</b>
            <span>Planning, 15-minute minimum</span><b>+15</b>
            <span>Listening</span><b>+10</b>
            <span>Lesson mastered</span><b>+{LESSON_POINTS}</b>
            <span>Whole book finished</span><b>+{BOOK_POINTS}</b>
            <span>Full day bonus (not on hard days)</span><b>+{FULL_DAY_BONUS}</b>
            <span>Streak bonus per day (max {STREAK_CAP})</span><b>+2×</b>
            <span>Weekly goal</span><b>+{WEEK_GOAL_POINTS}</b>
            <span>Mistake reviewed</span><b>+{MISTAKE_POINTS}</b>
            <span>Missed day (no Anki)</span><b className="neg">−{MISSED_PENALTY}</b>
          </div>
        </section>
      </div>
    </div>
  );
}
