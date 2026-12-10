import { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store";
import { addDays, isoDate, MONTHS, shortDate } from "../lib/dates";
import { FOOD, START, TOTAL_WEEKS, WEEK0, weekIndex } from "../lib/plan";
import { FULL_DAY_BONUS, MISSED_PENALTY, MISTAKE_POINTS, RANKS, rankOf, STREAK_CAP, WEEK_GOAL_POINTS } from "../lib/points";
import { BOOK_POINTS, LESSON_POINTS } from "../lib/books";
import { CountUp } from "../components/CountUp";
import { Sticker } from "../components/Sticker";
import { useTooltip } from "../components/Toasts";

const COLS = TOTAL_WEEKS + 1;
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
        tip += ` · ${r.done}/${r.total} tasks · ${r.points} pts${r.hard ? " · hard day" : ""}${r.codeMin ? ` · ${fmtH(r.codeMin)} security` : ""}`;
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
        <div className="card kpi"><span className="eyebrow">Lessons + modules</span><b><CountUp value={ledger.lessonsMastered} /></b><span>every step ticked, Japanese and security</span></div>
        <div className="card kpi code"><span className="eyebrow">Security this week</span><b>{fmtH(ledger.weekCode.get(cw + 1) ?? 0)}</b><span>{fmtH(ledger.codeTotal)} total since 10 Dec</span></div>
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
            <span>Security block</span><b>+40</b>
            <span>Japanese block or weekly review</span><b>+30</b>
            <span>Reading, reader or mock</span><b>+25</b>
            <span>Anki, output, gym</span><b>+20</b>
            <span>Planning, 15-minute minimum</span><b>+15</b>
            <span>Listening</span><b>+10</b>
            <span>Meal on plan</span><b>+5</b>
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

      <Body />
    </div>
  );
}

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const kg = (n: number) => `${n.toFixed(1)} kg`;

/** Morning weigh-ins: the weekly average is the number that matters, not any single day. */
function Body() {
  const { state, today, update, toast } = useStore();
  const iso = isoDate(today);
  const [val, setVal] = useState(state.weights[iso] ? String(state.weights[iso]) : "");
  const entries = Object.entries(state.weights).sort(([a], [b]) => (a < b ? -1 : 1));
  const recent = entries.filter(([d]) => d > isoDate(addDays(today, -7))).map(([, v]) => v);
  const first = entries.slice(0, 7).filter(([d]) => d <= isoDate(addDays(parseIsoSafe(entries[0]?.[0]) ?? today, 6))).map(([, v]) => v);
  const weekAvg = recent.length ? avg(recent) : null;
  const startAvg = first.length ? avg(first) : null;
  const change = weekAvg !== null && startAvg !== null && entries.length > 7 ? weekAvg - startAvg : null;

  const save = () => {
    const n = Number(val.replace(",", "."));
    if (!(n > 20 && n < 400)) { toast("That doesn't look like a weight in kg.", "bad"); return; }
    update((s) => ({ ...s, weights: { ...s.weights, [iso]: Math.round(n * 10) / 10 } }));
    toast("Logged. Watch the weekly average, not today.", "good");
  };

  // Chart: the last 60 days of weigh-ins against the goal line
  const pts = entries.filter(([d]) => d > isoDate(addDays(today, -60)));
  const W = 640, H = 140;
  const ys = [...pts.map(([, v]) => v), state.goalWeight];
  const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
  const x = (d: string) => ((60 - Math.max(0, Math.round((today.getTime() - new Date(d + "T00:00:00").getTime()) / 864e5))) / 60) * W;
  const y = (v: number) => H - ((v - lo) / Math.max(1, hi - lo)) * H;
  const line = pts.map(([d, v], i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join("");

  return (
    <section className="card body-card" data-tab="Body · 体" data-color="green" aria-labelledby="body-title">
      <Sticker name="eat" size={96} className="card-sticker" tilt={-6} />
      <div className="card-head wrap">
        <div className="head-stack">
          <h2 id="body-title">Cut to {state.goalWeight} kg</h2>
          <span className="muted small">Weigh in after waking, before food, 3–4 mornings a week.</span>
        </div>
        <div className="add-row weigh">
          <input className="field" inputMode="decimal" aria-label="Today's weight in kg" placeholder="Today, kg" value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} />
          <button className="btn sm" type="button" onClick={save}>Log</button>
        </div>
      </div>
      <div className="body-stats">
        <div><span className="eyebrow">7-day average</span><b>{weekAvg !== null ? kg(weekAvg) : "—"}</b></div>
        <div><span className="eyebrow">Since you started</span><b>{change !== null ? `${change > 0 ? "+" : ""}${change.toFixed(1)} kg` : "—"}</b></div>
        <div><span className="eyebrow">To goal</span><b>{weekAvg !== null ? kg(Math.max(0, weekAvg - state.goalWeight)) : "—"}</b></div>
        <div><span className="eyebrow">Daily target</span><b>{FOOD.kcal.toLocaleString()} kcal</b><span className="small muted">{FOOD.protein} protein · {FOOD.water} water</span></div>
      </div>
      {pts.length > 1 && (
        <svg className="weight-chart" viewBox={`0 -8 ${W} ${H + 16}`} role="img" aria-label={`Weight over the last 60 days, latest ${kg(pts[pts.length - 1][1])}`}>
          <line className="goal" x1={0} x2={W} y1={y(state.goalWeight)} y2={y(state.goalWeight)} />
          <text className="axis" x={W} y={y(state.goalWeight) - 6} textAnchor="end">goal {state.goalWeight}</text>
          <path className="wline" d={line} />
          {pts.map(([d, v]) => <circle key={d} cx={x(d)} cy={y(v)} r={3.5} />)}
        </svg>
      )}
      <p className="muted small body-note">Aim for about 0.5 kg a week. If the average drops faster than 1 kg a week for three weeks, eat a little more. If it stalls for two weeks, trim about 150 kcal.
        {" "}<label className="inline goal-edit">Goal <input className="field" inputMode="decimal" aria-label="Goal weight in kg" defaultValue={state.goalWeight} onBlur={(e) => { const n = Number(e.target.value); if (n > 20 && n < 400) update((s) => ({ ...s, goalWeight: n })); }} /> kg</label>
      </p>
    </section>
  );
}

function parseIsoSafe(d?: string) { return d ? new Date(d + "T00:00:00") : null; }
