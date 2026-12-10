import { clock, diffDays, isoDate, nowMinutes, parseIso, toMinutes } from "./dates";
import { addDays } from "./dates";
import { isStudy, lessonTarget, PACE_WEEKS, phaseIndex, SPLIT, START, tasksFor, weekIndex, WEEKS, type Task } from "./plan";
import { currentLesson, mnnMastered, stepHint, stepLabel } from "./books";
import { BOOK_LINES, fillLine, KANJI, LINES, seeded, type Mood } from "./content";
import type { AppState } from "./types";
import type { Ledger } from "./points";

export const kanjiOfDay = (d: Date) => KANJI[Math.max(0, diffDays(d, START)) % KANJI.length];

/** Adds the live details (current lesson, what you're listening to) to a day's tasks. */
/** Which day of the push/pull/legs split is next: counts gym sessions ticked before this date. */
export function splitFor(d: Date, state: AppState): string {
  let n = 0;
  for (let x = START; x < d; x = addDays(x, 1)) {
    const log = state.days[isoDate(x)];
    if (log && tasksFor(x, state).some((t) => t.kind === "gym" && log[t.id])) n++;
  }
  return SPLIT[n % SPLIT.length];
}

export function describeTasks(d: Date, state: AppState): Task[] {
  const cur = currentLesson(state);
  const sec = currentLesson(state, "sec");
  const wk = WEEKS[weekIndex(d)];
  const listen = state.listening.find((l) => l.id === state.nowListening);
  const phase = phaseIndex(d);
  const k = kanjiOfDay(d);
  return tasksFor(d, state).map((t) => {
    if (t.kind === "sec" || t.id === "secmin") {
      const where = sec ? `${sec.book.short} module ${sec.lesson} · ${stepLabel(sec.book, sec.step)}` : wk.sec;
      return { ...t, detail: t.id === "secmin" ? `${where}. One task counts.` : t.id === "s1" ? `${where}. ${t.detail}` : t.detail };
    }
    if (t.kind === "gym") return { ...t, name: `${t.name} · ${splitFor(d, state)}` };
    if ((t.kind === "deep" || t.kind === "min") && cur) {
      return { ...t, detail: `${cur.book.short} ${cur.book.unit} ${cur.lesson} · ${stepLabel(cur.book, cur.step)}: ${stepHint(cur.book, cur.step)}` };
    }
    if (t.kind === "deep" && !cur) return { ...t, detail: WEEKS[weekIndex(d)].goal.split(";")[0] };
    if (t.kind === "listen" && listen) return { ...t, detail: `Now playing: ${listen.name}` };
    if (t.kind === "reader" && phase >= 2) return { ...t, name: "Mock section", detail: "One timed section, like the real thing" };
    if (t.kind === "anki") return { ...t, detail: `${t.detail.replace(/\.$/, "")} · today's kanji ${k[0]}` };
    return t;
  });
}

export const isLate = (t: Task) => nowMinutes() > toMinutes(t.time) + t.minutes + 45;

export interface Pace { expected: number; mastered: number; behind: number }
export function pace(state: AppState, today: Date): Pace | null {
  const w = weekIndex(today) + 1;
  if (w > PACE_WEEKS) return null;
  const expected = lessonTarget(w - 1);
  const mastered = mnnMastered(state);
  return { expected, mastered, behind: Math.max(0, expected - mastered) };
}

function ago(iso: string, today: Date): string {
  const n = diffDays(today, parseIso(iso));
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
}

/** Picks what Sensei says right now. */
export function senseiLine(state: AppState, ledger: Ledger, today: Date, now: Date, shuffle: number) {
  const iso = isoDate(today);
  const tasks = describeTasks(today, state).filter(isStudy);
  const log = state.days[iso] ?? {};
  const done = tasks.filter((t) => log[t.id]).length;
  const yesterday = ledger.days.length > 1 ? ledger.days[ledger.days.length - 2] : null;
  const late = tasks.filter((t) => !log[t.id] && isLate(t));
  const next = tasks.find((t) => !log[t.id]);
  const hard = !!state.hard[iso];

  let mood: Mood;
  if (tasks.length && done === tasks.length) mood = "full";
  else if (done === 0 && yesterday?.missed) mood = "missed";
  else if (hard) mood = "hard";
  else if (late.length) mood = "overdue";
  else if (done === 0 && now.getHours() >= 9) mood = "idle";
  else if (done > 0) mood = "progress";
  else mood = "early";

  const h = now.getHours();
  const vars = {
    task: late[0]?.name ?? "", time: late[0] ? clock(late[0].time) : "",
    hour: `${h % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`,
    next: tasks[0] ? clock(tasks[0].time) : "", nextTask: next?.name ?? "the next one",
    done, total: tasks.length, name: state.name,
  };
  const pick = (pool: string[], salt: string) => pool[(seeded(iso + salt) + shuffle) % pool.length];

  // Lesson nags replace the gentler moods, so the book never gets forgotten.
  if (mood === "early" || mood === "progress" || mood === "idle") {
    const cur = currentLesson(state);
    const p = pace(state, today);
    const book = BOOK_LINES[state.tone];
    if (cur?.since && diffDays(today, parseIso(cur.since)) >= 2) {
      return { mood: "roast" as const, text: fillLine(pick(book.stalled, "stalled"), { book: cur.book.short, lesson: cur.lesson, step: stepLabel(cur.book, cur.step).toLowerCase(), ago: ago(cur.since, today) }) };
    }
    if (p && p.behind >= 2 && (shuffle + seeded(iso)) % 2 === 0) {
      return { mood: "roast" as const, text: fillLine(pick(book.behind, "behind"), { behind: `${p.behind} lessons` }) };
    }
  }
  const tone = mood === "full" ? "praise" : mood === "early" || mood === "hard" || mood === "progress" ? "calm" : "roast";
  return { mood: tone as "praise" | "calm" | "roast", text: fillLine(pick(LINES[state.tone][mood], mood), vars) };
}
