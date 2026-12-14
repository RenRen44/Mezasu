import { addDays, isoDate, parseIso } from "./dates";
import { dayBudget, isStudy, START, tasksFor, weekIndex } from "./plan";
import { BOOK_POINTS, bookStats, LESSON_POINTS, lessonNumbers, masteredOn } from "./books";
import type { AppState } from "./types";

export const FULL_DAY_BONUS = 25;
export const MISSED_PENALTY = 30;
export const WEEK_GOAL_POINTS = 50;
export const MISTAKE_POINTS = 5;
export const STREAK_STEP = 2;
export const STREAK_CAP = 20;

export interface DayResult {
  date: Date;
  points: number;
  done: number;
  total: number;
  full: boolean;
  missed: boolean;
  hard: boolean;
  codeMin: number;
}

export interface Ledger {
  days: DayResult[];
  total: number;
  streak: number;
  best: number;
  studied: number;
  missed: number;
  weekPoints: Map<number, number>;
  weekCode: Map<number, number>;
  codeTotal: number;
  lessonsMastered: number;
}

/** Recomputes every point from the raw logs, so nothing can double count. */
export function buildLedger(state: AppState, today: Date): Ledger {
  const days: DayResult[] = [];
  const weekPoints = new Map<number, number>();
  const weekCode = new Map<number, number>();
  const bump = (m: Map<number, number>, w: number, v: number) => m.set(w, (m.get(w) ?? 0) + v);
  let streak = 0, best = 0, studied = 0, missed = 0, total = 0, codeTotal = 0;

  for (let d = START; d <= today; d = addDays(d, 1)) {
    const iso = isoDate(d);
    const tasks = tasksFor(d, state);
    const study = tasks.filter(isStudy);
    const log = state.days[iso] ?? {};
    const hard = !!state.hard[iso];
    let points = 0, done = 0, codeMin = 0;
    for (const t of study) if (log[t.id]) { points += t.points; done++; }
    // A rearranged day can't earn more than its plan, and only earns the bonus if it kept the plan's worth.
    const budget = dayBudget(d, state);
    points = Math.min(points, budget.planned);
    // Hours of security work (and any old side-work blocks), tracked on top of points.
    for (const t of tasks) if ((t.kind === "sec" || t.kind === "code") && log[t.id]) codeMin += t.minutes;
    const full = study.length > 0 && done === study.length;
    if (full && !hard && budget.keepsPlan) points += FULL_DAY_BONUS;

    const ankiId = study.find((t) => t.kind === "anki")?.id ?? "anki";
    let isMissed = false;
    if (log[ankiId]) {
      streak++; studied++;
      points += Math.min(streak * STREAK_STEP, STREAK_CAP);
      best = Math.max(best, streak);
    } else if (d < today) {
      points -= MISSED_PENALTY; streak = 0; isMissed = true; missed++;
    }
    total += points;
    codeTotal += codeMin;
    const w = weekIndex(d) + 1;
    bump(weekPoints, w, points);
    bump(weekCode, w, codeMin);
    days.push({ date: d, points, done, total: study.length, full, missed: isMissed, hard, codeMin });
  }

  // One-off points: lessons and whole books, counted in the week they were finished.
  let lessonsMastered = 0;
  for (const b of state.books) {
    for (const n of lessonNumbers(b)) {
      const on = masteredOn(state, b, n);
      if (!on) continue;
      lessonsMastered++;
      total += LESSON_POINTS;
      bump(weekPoints, weekIndex(parseIso(on)) + 1, LESSON_POINTS);
    }
    const stats = bookStats(state, b);
    if (stats.finishedOn) { total += BOOK_POINTS; bump(weekPoints, weekIndex(parseIso(stats.finishedOn)) + 1, BOOK_POINTS); }
  }

  const weeksDone = Object.values(state.weeks).filter(Boolean).length;
  const reviewed = state.mistakes.filter((m) => m.reviewed).length;
  total += weeksDone * WEEK_GOAL_POINTS + reviewed * MISTAKE_POINTS;

  return { days, total, streak, best, studied, missed, weekPoints, weekCode, codeTotal, lessonsMastered };
}

export const RANKS = [
  { min: 0, jp: "卵", en: "Egg" },
  { min: 300, jp: "雛", en: "Hatchling" },
  { min: 1000, jp: "見習い", en: "Apprentice" },
  { min: 2500, jp: "学生", en: "Student" },
  { min: 5000, jp: "努力家", en: "Grinder" },
  { min: 9000, jp: "達人", en: "Adept" },
  { min: 14000, jp: "先輩", en: "Senpai" },
  { min: 20000, jp: "名人", en: "Master" },
  { min: 27000, jp: "合格", en: "N4 Ready" },
];

export function rankOf(points: number) {
  const p = Math.max(0, points);
  let i = 0;
  RANKS.forEach((r, j) => { if (p >= r.min) i = j; });
  const next = RANKS[i + 1];
  const progress = next ? (p - RANKS[i].min) / (next.min - RANKS[i].min) : 1;
  return { index: i, rank: RANKS[i], next, progress, toNext: next ? next.min - p : 0 };
}
