import { useState } from "react";
import { Check, ChevronDown, Pencil } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, clock, diffDays, isoDate, longDate, parseIso, shortDate } from "../lib/dates";
import { CHECKPOINTS, isRamadan, PHASES, phaseIndex, rhythm, START, TEMPLATE_HINT, TEMPLATE_LABEL, versionFor, WEEKS, weekIndex } from "../lib/plan";
import { WEEK_GOAL_POINTS } from "../lib/points";
import type { TemplateId } from "../lib/types";
import { CountUp } from "../components/CountUp";
import { Seg } from "../components/Seg";
import { Tick } from "../components/Tick";
import { ScheduleEditor } from "../components/ScheduleEditor";

export default function Journey() {
  const { state, today, toggleWeek } = useStore();
  const [tpl, setTpl] = useState<TemplateId>(isRamadan(state, today) ? "ramadan" : today.getDay() === 5 ? "friday" : today.getDay() === 0 ? "sunday" : "full");
  const [editing, setEditing] = useState(false);
  const exam = parseIso(state.examDate);
  const daysLeft = Math.max(0, diffDays(exam, today));
  const cur = phaseIndex(today);
  const span = diffDays(PHASES[3].to, START);
  const youAt = Math.min(100, Math.max(0, (diffDays(today, START) / span) * 100));
  const week = WEEKS[weekIndex(today)];
  const weekDone = !!state.weeks[week.n];
  const doneCount = Object.values(state.weeks).filter(Boolean).length;
  const cols = PHASES.map((p) => `${diffDays(p.to, p.from)}fr`).join(" ");
  const blocks = versionFor(state, isoDate(today))[tpl];
  const ramadanWeek = (start: Date) => state.ramadan.on && isoDate(addDays(start, 6)) >= state.ramadan.from && isoDate(start) <= state.ramadan.to;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Journey</h1>
          <p>Four phases, forty weeks, one exam.</p>
        </div>
      </header>

      <section className="card count-hero" aria-label="Countdown">
        <div className="count-big">
          <b><CountUp value={daysLeft} /></b>
          <span>days until {longDate(exam)}</span>
        </div>
        <div className="phase-track">
          <div className="phase-bar" style={{ gridTemplateColumns: cols }} aria-hidden="true">
            {PHASES.map((p, i) => <span key={p.name} className={i < cur ? "past" : i === cur ? "cur" : ""} style={{ ["--d" as string]: `${i * 90}ms` }} />)}
            <i className="you" style={{ left: `${youAt}%` }} />
          </div>
          <div className="phase-labels" style={{ gridTemplateColumns: cols }}>
            {PHASES.map((p, i) => (
              <div key={p.name} className={i === cur ? "cur" : ""}>
                <b>{p.short}</b>
                <span>{shortDate(p.from)}</span>
              </div>
            ))}
          </div>
          <p className="muted small">{PHASES[cur].name}: {PHASES[cur].blurb}</p>
        </div>
      </section>

      <div className="grid">
        <section className="card span-7 week-card" aria-labelledby="week-title">
          <div className="card-head">
            <span className="eyebrow" id="week-title">Week {week.n} of 40 · {shortDate(week.start)} – {shortDate(addDays(week.start, 6))}</span>
            <span className="tag peach">{PHASES[week.phase].name}{ramadanWeek(week.start) ? " · Ramadan" : ""}</span>
          </div>
          <p className="week-goal">{week.goal.replace(/; /g, " · ")}</p>
          <div className="week-meta">
            <span className="muted small">{weekDone ? "Done. The next goal unlocks on Monday." : "Finish it by Sunday night."}</span>
            <button className={weekDone ? "btn secondary" : "btn"} type="button" aria-pressed={weekDone} onClick={() => toggleWeek(week.n)}>
              {weekDone ? <><Check aria-hidden="true" /> Completed</> : <>Mark week done · +{WEEK_GOAL_POINTS}</>}
            </button>
          </div>
        </section>

        <section className="card span-5" aria-labelledby="cp-title">
          <div className="card-head"><h2 id="cp-title">Checkpoints</h2></div>
          <ul className="cp">
            {CHECKPOINTS.map((c) => (
              <li key={c.what} className={c.what.startsWith("Register") && state.registered ? "done" : ""}>
                <span className="when">{c.when}</span>
                <div><b>{c.what}</b><span>{c.detail}</span></div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card" aria-labelledby="day-title">
        <div className="card-head wrap">
          <div className="head-stack">
            <h2 id="day-title">Your day</h2>
            <span className="muted small">{TEMPLATE_HINT[tpl]}</span>
          </div>
          <div className="head-actions">
            <Seg label="Day type" value={tpl} onChange={setTpl} options={(["full", "friday", "sunday", "ramadan"] as TemplateId[]).map((id) => ({ id, label: TEMPLATE_LABEL[id] }))} />
            <button className="btn secondary sm" type="button" onClick={() => setEditing(true)}><Pencil aria-hidden="true" /> Edit</button>
          </div>
        </div>
        <ol className="rhythm" key={tpl}>
          {rhythm(blocks).map((r, i) => (
            <li key={r.time + r.what} className={r.kind ? (r.kind === "code" ? "code" : "study") : ""} style={{ ["--i" as string]: i }}>
              <span className="tm">{clock(r.time)}</span>
              <span className="rail" aria-hidden="true" />
              <div className="what"><b>{r.what}</b>{r.detail && <span>{r.detail}{r.minutes ? ` · ${r.minutes} min` : ""}</span>}</div>
            </li>
          ))}
        </ol>
        <div className="rules">
          <div className="rule"><b>Weeks 1–2: ramp up</b>Reading and gym listening start in week 3.</div>
          <div className="rule"><b>Hard day</b>Anki plus 15 minutes keeps the streak. Two a week, max.</div>
          <div className="rule"><b>Coding</b>Tracked in hours, kept out of N3 points so it can't hide a skipped Japanese day.</div>
          <div className="rule"><b>Ramadan</b>{state.ramadan.on ? `${shortDate(parseIso(state.ramadan.from))} – ${shortDate(parseIso(state.ramadan.to))}: a lighter set right after Fajr.` : "Off. Turn it on in Settings."}</div>
        </div>
      </section>

      <details className="fold">
        <summary>
          <h3>All 40 weeks</h3>
          <span className="sum-meta"><span className="tag">{doneCount}/40 done</span><ChevronDown className="chev" aria-hidden="true" /></span>
        </summary>
        <div className="fold-body">
          {PHASES.map((p, pi) => (
            <div className="phase-group" key={p.name}>
              <h4>{p.name}</h4>
              {WEEKS.filter((w) => w.phase === pi).map((w) => {
                const d = !!state.weeks[w.n];
                return (
                  <div key={w.n} className={`wk${w.n === week.n ? " cur" : ""}${d ? " done" : ""}`}>
                    <span className="n">W{w.n}</span>
                    <span className="d">{shortDate(w.start)}</span>
                    <span className="g">{w.goal.replace(/; /g, " · ")}{ramadanWeek(w.start) && <span className="tag">Ramadan</span>}</span>
                    <button className="check" type="button" aria-pressed={d} aria-label={d ? `Undo week ${w.n}` : `Mark week ${w.n} done`} onClick={() => toggleWeek(w.n)}>
                      <Tick />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </details>

      {editing && <ScheduleEditor initial={tpl} onClose={() => setEditing(false)} />}
    </div>
  );
}
