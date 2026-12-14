import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarCheck, Clock, ExternalLink, Flame, PencilLine, Play, RefreshCw, RotateCcw, Shield, Timer, Trophy } from "lucide-react";
import { useStore } from "../lib/store";
import { addDays, clock, diffDays, isoDate, longDate, nowMinutes, parseIso, toMinutes } from "../lib/dates";
import { dayBudget, isAdjusted, isStudy, MODE_LABEL, modeFor, REG_OPEN, START, TRACK, WEEKS, weekIndex, type Task } from "../lib/plan";
import { DayEditor } from "../components/DayEditor";
import { FULL_DAY_BONUS, rankOf } from "../lib/points";
import { currentLesson, stepHint, stepLabel, type Current } from "../lib/books";
import { describeTasks, isLate, kanjiOfDay, pace, senseiLine } from "../lib/describe";
import { Ring } from "../components/Ring";
import { CountUp } from "../components/CountUp";
import { Tick } from "../components/Tick";
import { Seg } from "../components/Seg";
import { HeroArt } from "../components/HeroArt";
import { MOOD_STICKER, Sticker } from "../components/Sticker";
import type { Route } from "../App";

function greeting(h: number) {
  if (h < 11) return "おはよう";
  if (h < 17) return "こんにちは";
  return "こんばんは";
}

export default function Today({ go }: { go: (r: Route) => void }) {
  const store = useStore();
  const { state, now, today, ledger, backend, toggleTask, toggleStep, startTimer, setFocusOpen, setHard, update, toast, shiftRest, resetDay } = store;
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState<"today" | "yesterday">("today");
  const [shuffle, setShuffle] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [burst, setBurst] = useState<{ id: string; pts: number } | null>(null);
  const burstTimer = useRef<number>();
  useEffect(() => () => clearTimeout(burstTimer.current), []);

  const logDate = day === "today" ? today : addDays(today, -1);
  const logIso = isoDate(logDate);
  const tasks = describeTasks(logDate, state);
  const log = state.days[logIso] ?? {};
  const study = tasks.filter(isStudy);
  const doneCount = study.filter((t) => log[t.id]).length;
  const budget = dayBudget(logDate, state);
  const earned = Math.min(budget.planned, study.reduce((n, t) => n + (log[t.id] ? t.points : 0), 0));
  const possible = budget.cap;
  const mode = modeFor(state, logDate);
  const hard = mode === "hard";
  const adjusted = isAdjusted(logDate, state);
  const anyLeft = day === "today" && tasks.some((t) => !log[t.id] && toMinutes(t.time) + t.minutes > nowMinutes());

  // Today's numbers for the banner (always today, not the day being logged)
  const todayRow = ledger.days[ledger.days.length - 1];
  const todayBudget = dayBudget(today, state);
  const todayPossible = todayBudget.cap + (state.hard[isoDate(today)] || !todayBudget.keepsPlan ? 0 : FULL_DAY_BONUS);
  const todayPts = Math.max(0, todayRow?.points ?? 0);
  const rank = rankOf(ledger.total);

  const week = WEEKS[weekIndex(today)];
  const dayNumber = Math.max(0, diffDays(today, START)) + 1;
  const sensei = senseiLine(state, ledger, today, now, shuffle);
  const cur = currentLesson(state);
  const sec = currentLesson(state, "sec");
  const p = pace(state, today);
  const kanji = kanjiOfDay(today);
  const timer = state.timer;
  const exam = parseIso(state.examDate);
  const showReg = !state.registered && today >= REG_OPEN && today < exam;
  const staleBackup = backend === "This browser" && today.getDay() === 0 && dayNumber >= 7
    && (!state.lastBackup || diffDays(today, parseIso(state.lastBackup)) >= 7);

  // Where the "now" line sits in today's timeline
  const nowMin = nowMinutes();
  const nowIndex = day === "today" ? (() => { const i = tasks.findIndex((t) => toMinutes(t.time) > nowMin); return i === -1 ? tasks.length : i; })() : -1;

  const tick = (t: Task) => {
    const becomingDone = !log[t.id];
    toggleTask(logDate, t);
    if (becomingDone && isStudy(t)) {
      clearTimeout(burstTimer.current);
      setBurst({ id: t.id, pts: t.points });
      burstTimer.current = window.setTimeout(() => setBurst(null), 900);
    }
  };

  const row = (t: Task, i: number) => {
    const on = !!log[t.id];
    const start = toMinutes(t.time);
    const live = day === "today" && !on && nowMin >= start && nowMin < start + t.minutes;
    const late = day === "today" && !on && isLate(t);
    const code = !isStudy(t);
    return (
      <li key={t.id} className={`task trk-${TRACK[t.kind]}${on ? " done" : ""}${live ? " live" : ""}${late ? " late" : ""}${code ? " code" : ""}`} style={{ ["--n" as string]: i }}>
        <span className="t-time">{clock(t.time)}</span>
        <span className="t-node">
          <button className="check" type="button" aria-pressed={on} aria-label={on ? `Undo ${t.name}` : `Mark ${t.name} done`} onClick={() => tick(t)}>
            <Tick />
          </button>
          {burst?.id === t.id && <span className="burst" aria-hidden="true">+{burst.pts}</span>}
        </span>
        <div className="t-body">
          <span className="t-name">
            <span className="strike">{t.name}</span>
            {live && <span className="tag accent">now</span>}
            {late && <span className="tag accent">late</span>}
            {code && <span className="tag">side quest</span>}
          </span>
          <span className="t-detail">{t.detail}</span>
        </div>
        <div className="t-side">
          <span className="t-meta"><span>{t.minutes} min</span><b>{code ? "—" : `+${t.points}`}</b></span>
          {day === "today" && !on && !timer ? (
            <button className="focus-btn" type="button" onClick={() => startTimer(t)} aria-label={`Start a ${t.minutes}-minute focus timer for ${t.name}`}>
              <Play aria-hidden="true" /><span>Focus</span>
            </button>
          ) : (
            <span className="focus-btn placeholder" aria-hidden="true"><Play /><span>Focus</span></span>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="page">
      <section className="banner" aria-labelledby="hello">
        <HeroArt days={Math.max(0, diffDays(exam, today))} />
        <div className="banner-body">
          <div className="banner-text">
            <span className="eyebrow">{longDate(today)} · Day {dayNumber}</span>
            <h1 id="hello">{greeting(now.getHours())}、{state.name}</h1>
            <div className="banner-focus">
              <p><span className="track-dot jp" aria-hidden="true" />Week {week.n} · <b>{week.goal.split(";")[0]}</b></p>
              <p><span className="track-dot sec" aria-hidden="true" /><b>{week.sec}</b></p>
            </div>
          </div>
          <div className="banner-stats">
            <Ring size={84} stroke={5} progress={todayPts / Math.max(1, todayPossible)} className="ring on-dark">
              <div className="ring-label"><b><CountUp value={todayPts} /></b><span>/ {todayPossible}</span></div>
            </Ring>
            <dl className="banner-dl">
              <div><dt><Flame aria-hidden="true" /> Streak</dt><dd><CountUp value={ledger.streak} /></dd></div>
              <div><dt><Trophy aria-hidden="true" /> Total</dt><dd><CountUp value={ledger.total} /></dd></div>
              <div><dt><span className="jp">{rank.rank.jp}</span> Rank</dt><dd>{rank.rank.en}</dd></div>
            </dl>
          </div>
        </div>
        {timer && (
          <button type="button" className="glass live banner-live" onClick={() => setFocusOpen(true)}><Timer aria-hidden="true" /> Back to focus</button>
        )}
      </section>

      <div className="grid">
        <section className="card span-8 today-tasks" data-tab="今日 · Today" aria-labelledby="set-title">
          <div className="card-head">
            <div className="head-stack">
              <h2 id="set-title">{day === "today" ? "Today" : "Yesterday"}</h2>
              <span className={`mode-chip mode-${mode}`}>{MODE_LABEL[mode]}{adjusted && " · adjusted"}</span>
            </div>
            <Seg label="Day to log" value={day} onChange={setDay}
              options={[{ id: "today", label: "Today" }, { id: "yesterday", label: "Yesterday", disabled: addDays(today, -1) < START }]} />
          </div>
          {!hard && (
            <div className="day-tools">
              {anyLeft && (
                <div className="day-shift" role="group" aria-label="Running late? Move the rest of today later">
                  <span><Clock aria-hidden="true" /> Running late?</span>
                  {[15, 30, 60].map((m) => (
                    <button key={m} className="btn quiet sm" type="button" onClick={() => shiftRest(logDate, m)}>+{m < 60 ? `${m}m` : "1h"}</button>
                  ))}
                </div>
              )}
              <span className="spacer" />
              {adjusted && (
                <button className="btn quiet sm" type="button" onClick={() => resetDay(logDate)}><RotateCcw aria-hidden="true" /> Back to plan</button>
              )}
              <button className="btn secondary sm" type="button" onClick={() => setEditing(true)}><PencilLine aria-hidden="true" /> Adjust {day === "today" ? "today" : "yesterday"}</button>
            </div>
          )}
          <ol className="timeline">
            {tasks.map((t, i) => (
              <FragmentWithNow key={t.id} show={i === nowIndex} label={clock(`${String(Math.floor(nowMin / 60)).padStart(2, "0")}:${String(nowMin % 60).padStart(2, "0")}`)}>
                {row(t, i)}
              </FragmentWithNow>
            ))}
            {nowIndex === tasks.length && <NowMark label={clock(`${String(Math.floor(nowMin / 60)).padStart(2, "0")}:${String(nowMin % 60).padStart(2, "0")}`)} />}
          </ol>
          <div className="tasks-foot">
            <div className="foot-progress">
              <span><b>{doneCount}/{study.length}</b> done · <b>{earned}</b> of {possible} pts</span>
              <div className="meter" aria-hidden="true"><i style={{ width: `${possible ? (earned / possible) * 100 : 0}%` }} /></div>
            </div>
            {hard ? (
              <button className="btn quiet sm" type="button" onClick={() => setHard(logDate, false)}>Back to the full set</button>
            ) : (
              <button className="btn quiet sm" type="button" onClick={() => setHard(logDate, true)}>Rough day? Switch to minimum</button>
            )}
          </div>
          {staleBackup && (
            <div className="nudge">
              <span>Your progress only lives in this browser. Take a backup.</span>
              <button className="btn quiet sm" type="button" onClick={() => go("settings")}>Settings <ArrowRight aria-hidden="true" /></button>
            </div>
          )}
        </section>

        <div className="stack span-4 today-rail">
          {showReg && (
            <section className="card reg" aria-labelledby="reg-title">
              <span className="eyebrow">Don't forget</span>
              <h2 id="reg-title">Register for the JLPT</h2>
              <p>July registration opens around now. Check your test centre's dates and register this week.</p>
              <div className="btn-row">
                <a className="btn sm" href="https://www.jlpt.jp/e/" target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" /> jlpt.jp</a>
                <button className="btn secondary sm" type="button" onClick={() => { update((s) => ({ ...s, registered: true })); toast("Registered. Now the exam is real.", "good"); }}>
                  <CalendarCheck aria-hidden="true" /> I've registered
                </button>
              </div>
            </section>
          )}

          <section className={`card sensei ${sensei.mood}`} data-tab="先生" data-color="pink" aria-labelledby="sensei-title">
            <div className="sensei-head">
              <Sticker name={MOOD_STICKER[sensei.mood] ?? "calm"} size={72} className="sensei-mark" />
              <div><b id="sensei-title">Sensei</b><span>{sensei.mood === "roast" ? (state.tone === "savage" ? "no mercy" : "not impressed") : sensei.mood === "praise" ? "proud of you" : "watching"}</span></div>
              <button className="icon-btn sm" type="button" onClick={() => setShuffle((n) => n + 1)} aria-label="Another line"><RefreshCw aria-hidden="true" /></button>
            </div>
            <p className="sensei-msg" aria-live="polite" key={sensei.text}>{sensei.text}</p>
          </section>

          <section className="card lesson" data-tab="日本語" data-color="pink" aria-labelledby="lesson-title">
            <Sticker name="study" size={84} className="card-sticker" tilt={-5} />
            <div className="card-head">
              <span className="eyebrow" id="lesson-title">Now studying</span>
              {p && <span className={`tag ${p.behind ? "accent" : "good"}`}>{p.behind ? `${p.behind} behind plan` : "On pace"}</span>}
            </div>
            {cur ? (
              <>
                <div className="lesson-title">
                  <span className="lesson-n"><small>{cur.book.unit}</small>{cur.lesson}</span>
                  <div><b>{cur.book.title}</b><span>{stepHint(cur.book, cur.step)}</span></div>
                </div>
                <div className="steps" role="group" aria-label={`${cur.book.unit} ${cur.lesson} steps`}>
                  {cur.book.steps.map((s) => {
                    const on = !!state.lessons[cur.book.id]?.[String(cur.lesson)]?.[s];
                    return (
                      <button key={s} type="button" className="step" aria-pressed={on} onClick={() => toggleStep(cur.book, cur.lesson, s)}>
                        <span className="check small"><Tick /></span>{stepLabel(cur.book, s)}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="muted">No book in progress. Mark the books you own on your shelf.</p>
            )}
            <button className="link-btn" type="button" onClick={() => go("shelf")}>Open shelf <ArrowRight aria-hidden="true" /></button>
          </section>

          <SecCard cur={sec} goal={week.sec} onStep={(c, s) => toggleStep(c.book, c.lesson, s)} onShelf={() => go("shelf")} lessons={state.lessons} />

          <section className="card kanji" data-tab="漢字" data-color="green" aria-labelledby="kanji-title">
            <div className="card-head"><span className="eyebrow" id="kanji-title">今日の漢字 · Kanji of the day</span></div>
            <div className="kanji-row">
              <span className="kanji-big" lang="ja">{kanji[0]}</span>
              <div className="kanji-side">
                <span className="kanji-mean">{kanji[3]}</span>
                <button className="btn secondary sm" type="button" aria-expanded={reveal} aria-controls="kanji-ans" onClick={() => setReveal((v) => !v)}>{reveal ? "Hide readings" : "Show readings"}</button>
              </div>
            </div>
            <div className={`kanji-ans${reveal ? " open" : ""}`} id="kanji-ans" aria-hidden={!reveal}>
              <div className="kanji-ans-inner">
                <dl>
                  <div><dt>On</dt><dd lang="ja">{kanji[1] || "—"}</dd></div>
                  <div><dt>Kun</dt><dd lang="ja">{kanji[2] || "—"}</dd></div>
                </dl>
                <p><span lang="ja" className="jp">{kanji[4]}</span> <span lang="ja">{kanji[5]}</span> · {kanji[6]}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
      {editing && <DayEditor key={logIso} date={logDate} onClose={() => setEditing(false)} />}
    </div>
  );
}

function NowMark({ label }: { label: string }) {
  return <li className="now-mark" aria-label={`Now, ${label}`}><span>{label}</span></li>;
}

function FragmentWithNow({ show, label, children }: { show: boolean; label: string; children: React.ReactNode }) {
  return <>{show && <NowMark label={label} />}{children}</>;
}

function SecCard({ cur, goal, lessons, onStep, onShelf }: {
  cur: Current | null; goal: string; lessons: Record<string, Record<string, Partial<Record<string, string>>>>;
  onStep: (c: Current, s: Current["step"]) => void; onShelf: () => void;
}) {
  return (
    <section className="card lesson sec-card" data-tab="Security" data-color="blue" aria-labelledby="sec-title">
      <div className="card-head">
        <span className="eyebrow" id="sec-title"><Shield className="sec-icon" aria-hidden="true" /> Now hacking</span>
      </div>
      <Sticker name="calm" size={84} className="card-sticker" tilt={6} />
      {cur ? (
        <>
          <div className="lesson-title">
            <span className="lesson-n"><small>{cur.book.unit}</small>{cur.lesson}</span>
            <div><b>{cur.book.title}</b><span>{stepHint(cur.book, cur.step)}</span></div>
          </div>
          <div className="steps" role="group" aria-label={`${cur.book.unit} ${cur.lesson} steps`}>
            {cur.book.steps.map((s) => {
              const on = !!lessons[cur.book.id]?.[String(cur.lesson)]?.[s];
              return (
                <button key={s} type="button" className="step" aria-pressed={on} onClick={() => onStep(cur, s)}>
                  <span className="check small"><Tick /></span>{stepLabel(cur.book, s)}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <p className="muted">{goal}. Mark the path you're on as started on your shelf.</p>
      )}
      <p className="sec-goal small"><b>This week</b> {goal}</p>
      <button className="link-btn" type="button" onClick={onShelf}>Open shelf <ArrowRight aria-hidden="true" /></button>
    </section>
  );
}
