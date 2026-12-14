import { addDays, diffDays, isoDate, parseIso, toMinutes } from "./dates";
import type { AppState, Block, Kind, ScheduleVersion, TemplateId } from "./types";

/** Day one of the N4 plan and the Monday of its first week. The first (N3) plan started 29 Sep 2026. */
export const START = new Date(2026, 11, 10);
export const WEEK0 = new Date(2026, 11, 7);
export const TOTAL_WEEKS = 30;
/** JLPT July registration usually opens in early March. The app nags from this day until you tick it. */
export const REG_OPEN = new Date(2027, 2, 1);
export const DECEMBER_EXAM = "2027-12-05";

/** Daily food targets. Estimates for a slow cut; adjust after two weeks of weigh-ins. */
export const FOOD = { kcal: 2300, protein: "140–150 g", water: "3 L" };
/** The gym split, in order. A missed day doesn't skip ahead. */
export const SPLIT = ["Push", "Pull", "Legs"] as const;

export interface Phase {
  name: string;
  short: string;
  from: Date;
  to: Date; // exclusive
  blurb: string;
}

export const PHASES: Phase[] = [
  { name: "N5 redo", short: "N5", from: new Date(2026, 11, 10), to: new Date(2027, 0, 25), blurb: "Minna no Nihongo I, lessons 1–25, from scratch. Four to five lessons a week, then the official N5 sample test." },
  { name: "N4", short: "N4", from: new Date(2027, 0, 25), to: new Date(2027, 4, 3), blurb: "Minna no Nihongo II, lessons 26–50, about two a week. One a week during Ramadan." },
  { name: "Review", short: "Rev", from: new Date(2027, 4, 3), to: new Date(2027, 5, 7), blurb: "N4 grammar, kanji and vocab sweep, the first full mock, and fixing weak points." },
  { name: "Mocks", short: "Mocks", from: new Date(2027, 5, 7), to: new Date(2027, 6, 5), blurb: "Timed mocks, weak-point drills, then a calm exam week." },
];

export function phaseIndex(d: Date): number {
  const i = PHASES.findIndex((p) => d < p.to);
  return i === -1 ? PHASES.length - 1 : i;
}

/** Last Minna no Nihongo lesson that should be mastered by the end of each week (index = week - 1). */
const TARGETS = [2, 6, 10, 14, 18, 22, 25, 27, 29, 30, 31, 32, 33, 35, 37, 39, 41, 43, 45, 47, 50];
export const PACE_WEEKS = TARGETS.length;
export function lessonTarget(week: number): number {
  return week < 1 ? 0 : TARGETS[Math.min(week, TARGETS.length) - 1];
}

const LATE_GOALS: Record<number, string> = {
  22: "N4 grammar review (Bunpro or your notes); one N4 reading set a day",
  23: "N4 kanji + vocab sweep; listening drills",
  24: "Full N4 mock #1 (timed); log every weak point",
  25: "Fix mock #1 weak points; reading + listening sets",
  26: "Targeted drills on weak sections; N4 mock #2",
  27: "Fix weak points; official JLPT sample paper",
  28: "N4 mock #3 (timed, full)",
  29: "Light review: Anki + your grammar list",
  30: "Exam week: Anki only, sleep well, sort out exam-day logistics",
};

function goalFor(n: number): string {
  const to = lessonTarget(n), from = lessonTarget(n - 1) + 1;
  if (n === 1) return `MNN I L1–${to}; kana speed check; set up Anki (MNN vocab + kanji)`;
  if (n <= 6) return `MNN I L${from}–${to}; lesson vocab and kanji into Anki`;
  if (n === 7) return `MNN I L${from}–${to}; official N5 sample test on Sunday`;
  if (n <= 21) {
    const range = from === to ? `L${to}` : `L${from}–${to}`;
    return `MNN II ${range}; N4 kanji batch ${n - 7}`;
  }
  return LATE_GOALS[n];
}

const SEC_GOALS: Record<number, string> = {
  1: "Pre Security: set up TryHackMe, first intro rooms",
  2: "Pre Security: networking fundamentals",
  3: "Pre Security: how the web works; Linux fundamentals",
  4: "Pre Security: Windows fundamentals; finish the path",
  5: "Cyber Security 101: Linux, Windows and Active Directory",
  6: "Cyber Security 101: command line and networking",
  7: "Cyber Security 101: cryptography and exploitation basics",
  8: "Cyber Security 101: web hacking",
  9: "Cyber Security 101: offensive and defensive tooling",
  10: "Cyber Security 101: security solutions; finish the path",
  11: "Pick your lane (SOC, AppSec, cloud or GRC): read 20 real job posts in India",
  21: "Home lab: a free SIEM (Splunk Free or Wazuh) and one write-up",
  22: "Two write-ups in your own words on GitHub or a blog",
  23: "CV + LinkedIn: projects, lab, TryHackMe profile link",
  24: "Certificate decision: SAL1 or Security+. Book it only if posts ask for it",
};

function secGoalFor(n: number): string {
  if (SEC_GOALS[n]) return SEC_GOALS[n];
  if (n <= 20) return `SOC Level 1 (or your lane's path): module ${n - 11}`;
  if (n <= 28) return "Certificate prep; five good applications a week";
  return "Applications and interview prep; keep labs warm";
}

export interface Week {
  n: number;
  start: Date;
  phase: number;
  goal: string;
  /** This week's security goal. */
  sec: string;
  checkpoint: boolean;
}

export const WEEKS: Week[] = Array.from({ length: TOTAL_WEEKS }, (_, i) => {
  const start = addDays(WEEK0, i * 7);
  const goal = goalFor(i + 1);
  return { n: i + 1, start, phase: phaseIndex(addDays(start, 6)), goal, sec: secGoalFor(i + 1), checkpoint: /mock|sample (test|paper)/i.test(goal) };
});

export function weekIndex(d: Date): number {
  return Math.max(0, Math.min(TOTAL_WEEKS - 1, Math.floor(diffDays(d, WEEK0) / 7)));
}

export const CHECKPOINTS = [
  { when: "24 Jan", what: "N5 sample test", detail: "Official sample paper. Log every weak point, then start MNN II." },
  { when: "14 Feb", what: "Cyber Security 101 done", detail: "Then pick a lane by reading real job posts, not hype." },
  { when: "1 Mar", what: "Register for the JLPT", detail: "Check your test centre's July dates and register that week." },
  { when: "23 May", what: "Full N4 mock", detail: "Aim for about 70%. Well under that, December 2027 becomes the target." },
  { when: "June", what: "Two more N4 mocks", detail: "Timed, with weak-point drills in between. Applications going out." },
];

/* ── schedule ───────────────────────────────────────── */

export const KIND_POINTS: Record<Kind, number> = {
  sec: 40, deep: 30, review: 30, read: 25, reader: 25, anki: 20, output: 20, gym: 20, plan: 15, min: 15, custom: 15, listen: 10, meal: 5, code: 0,
};
export const KIND_LABEL: Record<Kind, string> = {
  sec: "Security", deep: "Japanese", review: "Weekly review", read: "Reading", reader: "Reader or mock", anki: "Anki", output: "Output",
  gym: "Gym", meal: "Meal", plan: "Planning", min: "Minimum", custom: "Other", listen: "Listening", code: "Side work (no points)",
};
/** Kinds you can pick when adding a block yourself. */
export const EDITABLE_KINDS: Kind[] = ["sec", "deep", "anki", "read", "listen", "output", "review", "reader", "gym", "meal", "plan", "custom", "code"];
/** Which track a kind belongs to, for colours. */
export const TRACK: Record<Kind, "jp" | "sec" | "body" | "other"> = {
  sec: "sec", deep: "jp", review: "jp", read: "jp", reader: "jp", anki: "jp", output: "jp", listen: "jp", min: "jp",
  gym: "body", meal: "body", plan: "other", custom: "other", code: "other",
};

export const pointsFor = (b: Pick<Block, "kind" | "minutes">) =>
  b.kind === "code" ? 0 : b.minutes < 15 && b.kind !== "meal" ? Math.round(KIND_POINTS[b.kind] / 2) : KIND_POINTS[b.kind];

export const TEMPLATE_LABEL: Record<TemplateId, string> = {
  full: "Full day", friday: "Friday", sunday: "Sunday", ramadan: "Ramadan",
};
export const TEMPLATE_HINT: Record<TemplateId, string> = {
  full: "Monday to Thursday, and Saturday",
  friday: "Same grind, with Jumu'ah at lunch",
  sunday: "No gym, no security. Review and rest",
  ramadan: "Replaces every day during Ramadan, if you're fasting",
};

const ANKI: Block = { id: "anki", kind: "anki", name: "Anki + mistakes", detail: "Vocab + kanji. Every single day.", time: "20:30", minutes: 30 };
const GYM: Block = { id: "gym", kind: "gym", name: "Gym", detail: "Push, pull, legs in order. Missed a day? Do the next one, don't skip it.", time: "06:00", minutes: 90 };
const BREAKFAST: Block = { id: "bfast", kind: "meal", name: "Breakfast", detail: "4 eggs + 2 rotis or oats · about 35 g protein", time: "07:45", minutes: 20 };
const JP: Block = { id: "a", kind: "deep", name: "Japanese", detail: "Current lesson: grammar, reading, workbook", time: "09:00", minutes: 60 };
const SEC1: Block = { id: "s1", kind: "sec", name: "Security · deep block", detail: "Today's TryHackMe room. Notes in your own words as you go.", time: "10:00", minutes: 180 };
const LUNCH: Block = { id: "lunch", kind: "meal", name: "Lunch", detail: "150 g chicken, rice, dal, veg · about 45 g protein. Dhuhr, short nap.", time: "13:00", minutes: 30 };
const SEC2: Block = { id: "s2", kind: "sec", name: "Security · labs + write-up", detail: "Redo the hardest task without hints, then write it up", time: "14:30", minutes: 120 };
const SNACK: Block = { id: "snack", kind: "meal", name: "Snack", detail: "Whey or curd + a fruit · about 25 g protein", time: "16:30", minutes: 10 };
const DINNER: Block = { id: "dinner", kind: "meal", name: "Dinner", detail: "Chicken, paneer or soya, 2 rotis, veg · about 40 g protein", time: "19:30", minutes: 30 };

export const DEFAULT_TEMPLATES: Record<TemplateId, Block[]> = {
  full: [GYM, BREAKFAST, JP, SEC1, LUNCH, SEC2, SNACK, DINNER, ANKI],
  friday: [
    GYM, BREAKFAST, JP,
    { ...SEC1, minutes: 165 },
    { ...LUNCH, name: "Jumu'ah + lunch", detail: "Jumu'ah, then 150 g chicken, rice, dal, veg", time: "12:45", minutes: 90 },
    { ...SEC2, time: "15:00", minutes: 90 },
    { ...SNACK, time: "16:45" }, DINNER, ANKI,
  ],
  sunday: [
    { ...BREAKFAST, time: "08:00" },
    { id: "a", kind: "review", name: "Weekly review", detail: "Redo every Japanese mistake from this week", time: "09:00", minutes: 60 },
    { id: "b", kind: "reader", name: "Graded reader or listening", detail: "Easy, enjoyable input. No textbook.", time: "11:00", minutes: 45 },
    LUNCH, SNACK, DINNER,
    { id: "c", kind: "plan", name: "Plan next week", detail: "Read both goals for next week on Journey. Prep food if you can.", time: "20:00", minutes: 20 },
    ANKI,
  ],
  ramadan: [
    { id: "suhoor", kind: "meal", name: "Suhoor", detail: "Eggs, oats or curd, dates, plenty of water", time: "04:45", minutes: 20 },
    { ...JP, time: "06:00", minutes: 45, detail: "After Fajr, short and focused" },
    { ...ANKI, time: "06:50", minutes: 25, name: "Anki reviews" },
    { ...SEC1, minutes: 150 },
    { ...SEC2, time: "14:00", minutes: 90, name: "Security · light labs" },
    { ...GYM, time: "17:00", minutes: 45, name: "Gym · light", detail: "Short session before iftar, or after Taraweeh. Keep the split order." },
    { id: "iftar", kind: "meal", name: "Iftar", detail: "Dates and water, then a proper plate with protein", time: "18:30", minutes: 30 },
  ],
};

export type DayKind = "full" | "friday" | "sunday";

export function dayKind(d: Date): DayKind {
  const w = d.getDay();
  return w === 5 ? "friday" : w === 0 ? "sunday" : "full";
}

export const HARD_PER_WEEK = 2;
export const DEFAULT_VERSION_FROM = isoDate(START);

export interface Task extends Block {
  points: number;
}

export function versionFor(state: AppState, iso: string): Record<TemplateId, Block[]> {
  let best: ScheduleVersion | null = null;
  for (const v of state.schedules) {
    if (v.from < DEFAULT_VERSION_FROM) continue; // edits made for the old N3 plan don't carry over
    if (v.from <= iso && (!best || v.from >= best.from)) best = v;
  }
  return best ? best.templates : DEFAULT_TEMPLATES;
}

export function isRamadan(state: AppState, d: Date): boolean {
  const iso = isoDate(d);
  return state.ramadan.on && iso >= state.ramadan.from && iso <= state.ramadan.to;
}

export type DayMode = TemplateId | "hard";

export function modeFor(state: AppState, d: Date): DayMode {
  if (state.hard[isoDate(d)]) return "hard";
  if (isRamadan(state, d)) return "ramadan";
  return dayKind(d);
}

export const MODE_LABEL: Record<DayMode, string> = {
  full: "Full day", friday: "Friday · Jumu'ah", sunday: "Sunday · review + rest", ramadan: "Ramadan pace", hard: "Hard day · minimum set",
};

const sortByTime = (a: Block, b: Block) => toMinutes(a.time) - toMinutes(b.time);

/** The tasks the weekly schedule sets for a date, ignoring one-off day edits. */
export function plannedTasks(d: Date, state: AppState): Task[] {
  const iso = isoDate(d);
  const templates = versionFor(state, iso);
  const mode = modeFor(state, d);
  let blocks: Block[];
  if (mode === "hard") {
    const base = templates[isRamadan(state, d) ? "ramadan" : dayKind(d)];
    const anki = base.find((b) => b.kind === "anki") ?? ANKI;
    const jp = base.find((b) => b.kind === "deep" || b.kind === "review");
    const sec = base.find((b) => b.kind === "sec");
    blocks = [anki, { id: "min", kind: "min", name: "15-minute Japanese minimum", detail: "One small thing from the current lesson", time: jp?.time ?? "09:00", minutes: 15 }];
    if (sec) blocks.push({ id: "secmin", kind: "min", name: "45-minute security minimum", detail: "One room task, or reread yesterday's notes", time: sec.time, minutes: 45 });
  } else {
    blocks = templates[mode];
    if (mode === "full" && diffDays(d, WEEK0) < 14) blocks = blocks.filter((b) => !b.rampUp);
  }
  return [...blocks].sort(sortByTime).map((b) => ({ ...b, points: pointsFor(b) }));
}

/** True when this day has its own one-off blocks (and isn't a hard day, which always wins). */
export const isAdjusted = (d: Date, state: AppState) => !state.hard[isoDate(d)] && !!state.dayEdits[isoDate(d)]?.length;

/** The tasks for a date. Pure: depends only on the date and saved settings, so points are always reproducible. */
export function tasksFor(d: Date, state: AppState): Task[] {
  if (!isAdjusted(d, state)) return plannedTasks(d, state);
  return [...state.dayEdits[isoDate(d)]].sort(sortByTime).map((b) => ({ ...b, points: pointsFor(b) }));
}

/**
 * Points rules for an adjusted day. Moving, resizing and swapping blocks is free, but a day can
 * never be worth more than its plan, and the full-day bonus needs the plan's full worth of work.
 */
export function dayBudget(d: Date, state: AppState) {
  const sum = (ts: Task[]) => ts.filter(isStudy).reduce((n, t) => n + t.points, 0);
  const planned = sum(plannedTasks(d, state));
  const current = sum(tasksFor(d, state));
  return { planned, current, cap: Math.min(planned, current), keepsPlan: current >= planned };
}

/** Everything except side work counts towards the day. */
export const isStudy = (t: Block) => t.kind !== "code";

/** Life anchors shown around the study blocks in the daily rhythm. */
export function rhythm(blocks: Block[]) {
  const anchors: { time: string; what: string; detail?: string }[] = [
    { time: "05:30", what: "Wake, Fajr", detail: "Water first, phone later" },
    { time: "17:00", what: "Off the clock", detail: "Walk, family, Asr, Maghrib" },
    { time: "21:00", what: "Wind down", detail: "Phone away, tomorrow's room picked" },
    { time: "22:00", what: "Sleep", detail: "7.5 hours. It's when the gym and the kanji stick" },
  ];
  const taken = new Set(blocks.map((b) => b.time));
  return [
    ...anchors.filter((a) => !taken.has(a.time)).map((a) => ({ ...a, kind: null as Kind | null, minutes: 0 })),
    ...blocks.map((b) => ({ time: b.time, what: b.name, detail: b.detail, kind: b.kind as Kind | null, minutes: b.minutes })),
  ].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
}

export const examDay = (s: AppState) => parseIso(s.examDate);
