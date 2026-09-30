import { addDays, diffDays, isoDate, parseIso, toMinutes } from "./dates";
import type { AppState, Block, Kind, ScheduleVersion, TemplateId } from "./types";

/** Day one of the plan and the Monday of its first week. */
export const START = new Date(2026, 8, 29);
export const WEEK0 = new Date(2026, 8, 28);
export const TOTAL_WEEKS = 40;
/** JLPT July registration usually opens in early March. The app nags from this day until you tick it. */
export const REG_OPEN = new Date(2027, 2, 1);
export const DECEMBER_EXAM = "2027-12-05";

export interface Phase {
  name: string;
  short: string;
  from: Date;
  to: Date; // exclusive
  blurb: string;
}

export const PHASES: Phase[] = [
  { name: "N5 revision", short: "N5", from: new Date(2026, 8, 29), to: new Date(2026, 10, 23), blurb: "Minna no Nihongo I, lessons 1–25. Fast, since you've seen it before." },
  { name: "N4", short: "N4", from: new Date(2026, 10, 23), to: new Date(2027, 2, 8), blurb: "Minna no Nihongo II, lessons 26–50, then an N4 mock. Ramadan pace from about 8 Feb." },
  { name: "N3", short: "N3", from: new Date(2027, 2, 8), to: new Date(2027, 5, 7), blurb: "N3 grammar book, Tango N3 vocab, reading passages and choukai." },
  { name: "Mocks", short: "Mocks", from: new Date(2027, 5, 7), to: new Date(2027, 6, 5), blurb: "Timed full mocks and fixing weak points." },
];

export function phaseIndex(d: Date): number {
  const i = PHASES.findIndex((p) => d < p.to);
  return i === -1 ? PHASES.length - 1 : i;
}

/** Last Minna no Nihongo lesson that should be mastered by the end of each week (index = week - 1). */
const N5_TARGETS = [4, 7, 10, 13, 16, 19, 22, 25];
export function lessonTarget(week: number): number {
  if (week <= 8) return N5_TARGETS[Math.max(0, week - 1)];
  if (week <= 20) return 25 + 2 * (week - 8);
  return 50;
}

const FINAL_GOALS = [
  "Fix mock #1 weak points; N3 mock #2 (timed)",
  "Targeted drills on weak sections; N3 mock #3",
  "Light review: Anki + grammar list; one reading set a day",
  "Exam week: Anki only, sleep well, sort out exam-day logistics",
];

function goalFor(n: number): string {
  if (n <= 8) {
    const to = lessonTarget(n), from = n === 1 ? 1 : lessonTarget(n - 1) + 1;
    const extra = n === 1 ? "kana speed check; set up Anki (MNN vocab + kanji)" : n === 8 ? "official N5 sample test on Sunday" : "lesson vocab and kanji into Anki";
    return `MNN I L${from}–${to}; ${extra}`;
  }
  if (n <= 20) {
    const to = lessonTarget(n);
    return `MNN II L${to - 1}–${to}; N4 kanji batch ${n - 8}`;
  }
  if (n === 21) return "MNN II L50; start the N4 grammar review";
  if (n === 22) return "N4 grammar review; N4 reading + listening sets";
  if (n === 23) return "Full N4 mock; log weak points (aim for ~70%)";
  if (n <= 33) { const u = n - 23; return `N3 grammar unit ${u}; Tango N3 vocab batch ${u}; N3 kanji batch ${u}`; }
  if (n <= 35) return "N3 reading passages + choukai drills; weak grammar review";
  if (n === 36) return "N3 mock #1 (timed, full); log weak points";
  return FINAL_GOALS[Math.min(n - 37, 3)];
}

export interface Week {
  n: number;
  start: Date;
  phase: number;
  goal: string;
  checkpoint: boolean;
}

export const WEEKS: Week[] = Array.from({ length: TOTAL_WEEKS }, (_, i) => {
  const start = addDays(WEEK0, i * 7);
  const goal = goalFor(i + 1);
  return { n: i + 1, start, phase: phaseIndex(addDays(start, 1)), goal, checkpoint: /mock|sample test/i.test(goal) };
});

export function weekIndex(d: Date): number {
  return Math.max(0, Math.min(TOTAL_WEEKS - 1, Math.floor(diffDays(d, WEEK0) / 7)));
}

export const CHECKPOINTS = [
  { when: "22 Nov", what: "N5 sample test", detail: "Official sample paper. Log every weak point." },
  { when: "1 Mar", what: "Register for the JLPT", detail: "Check your test centre's dates on jlpt.jp and register that week." },
  { when: "7 Mar", what: "Full N4 mock", detail: "Aim for about 70%. Well under that, December 2027 becomes the target." },
  { when: "June", what: "Three N3 mocks", detail: "Timed, with weak-point drills in between." },
];

/* ── schedule ───────────────────────────────────────── */

export const KIND_POINTS: Record<Kind, number> = {
  deep: 30, review: 30, read: 25, reader: 25, anki: 20, output: 20, plan: 15, min: 15, custom: 15, listen: 10, code: 0,
};
export const KIND_LABEL: Record<Kind, string> = {
  deep: "Deep study", review: "Weekly review", read: "Reading", reader: "Reader or mock", anki: "Anki", output: "Output",
  plan: "Planning", min: "Minimum", custom: "Other study", listen: "Listening", code: "Coding",
};
/** Kinds you can pick when adding a block yourself. */
export const EDITABLE_KINDS: Kind[] = ["deep", "anki", "read", "listen", "output", "review", "reader", "plan", "custom", "code"];

export const pointsFor = (b: Pick<Block, "kind" | "minutes">) =>
  b.kind === "code" ? 0 : b.minutes < 15 ? Math.round(KIND_POINTS[b.kind] / 2) : KIND_POINTS[b.kind];

export const TEMPLATE_LABEL: Record<TemplateId, string> = {
  full: "Full day", friday: "Friday", sunday: "Sunday", ramadan: "Ramadan",
};
export const TEMPLATE_HINT: Record<TemplateId, string> = {
  full: "Monday to Thursday, and Saturday",
  friday: "Jumu'ah. Light on purpose",
  sunday: "Review, reading and planning",
  ramadan: "Replaces every day during Ramadan",
};

const ANKI: Block = { id: "anki", kind: "anki", name: "Anki reviews", detail: "Vocab + kanji. Every single day.", time: "07:45", minutes: 30 };

export const DEFAULT_TEMPLATES: Record<TemplateId, Block[]> = {
  full: [
    { id: "a", kind: "deep", name: "Deep study", detail: "Current lesson: grammar, reading, workbook", time: "06:15", minutes: 75 },
    ANKI,
    { id: "gym", kind: "listen", name: "Gym listening", detail: "Shadowing or a podcast", time: "10:30", minutes: 30, rampUp: true },
    { id: "b", kind: "read", name: "Reading + vocab", detail: "NHK Easy, a graded reader or Satori", time: "14:00", minutes: 50, rampUp: true },
    { id: "code", kind: "code", name: "Coding", detail: "Your own work. Pause for Asr.", time: "15:00", minutes: 150 },
    { id: "c", kind: "output", name: "Output + review", detail: "3–5 sentences, mistakes, second Anki pass", time: "19:00", minutes: 40 },
  ],
  friday: [
    { id: "a", kind: "deep", name: "One focused block", detail: "Jumu'ah day. 45 minutes on the current lesson.", time: "06:15", minutes: 45 },
    ANKI,
    { id: "code", kind: "code", name: "Coding", detail: "Lighter on Fridays", time: "15:00", minutes: 90 },
  ],
  sunday: [
    { id: "a", kind: "review", name: "Weekly review", detail: "Redo every mistake from this week", time: "06:15", minutes: 60 },
    ANKI,
    { id: "b", kind: "reader", name: "Graded reader", detail: "Easy extensive reading", time: "14:00", minutes: 45 },
    { id: "c", kind: "plan", name: "Plan next week", detail: "Check the week's goal and tweak your schedule", time: "19:00", minutes: 15 },
  ],
  ramadan: [
    { id: "a", kind: "deep", name: "Deep study", detail: "Right after Fajr, short and focused", time: "05:45", minutes: 45 },
    { ...ANKI, time: "06:40", minutes: 25 },
    { id: "code", kind: "code", name: "Coding", detail: "Shorter during Ramadan", time: "14:00", minutes: 90 },
    { id: "b", kind: "read", name: "Light input", detail: "Easy reading or listening while fasting", time: "16:00", minutes: 30 },
  ],
};

export type DayKind = "full" | "friday" | "sunday";

export function dayKind(d: Date): DayKind {
  const w = d.getDay();
  return w === 5 ? "friday" : w === 0 ? "sunday" : "full";
}

export const HARD_PER_WEEK = 2;

export interface Task extends Block {
  points: number;
}

export function versionFor(state: AppState, iso: string): Record<TemplateId, Block[]> {
  let best: ScheduleVersion | null = null;
  for (const v of state.schedules) if (v.from <= iso && (!best || v.from >= best.from)) best = v;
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
  full: "Full day", friday: "Light day · Jumu'ah", sunday: "Review day", ramadan: "Ramadan pace", hard: "Hard day · minimum set",
};

const sortByTime = (a: Block, b: Block) => toMinutes(a.time) - toMinutes(b.time);

/** The tasks for a date. Pure: depends only on the date and saved settings, so points are always reproducible. */
export function tasksFor(d: Date, state: AppState): Task[] {
  const iso = isoDate(d);
  const templates = versionFor(state, iso);
  const mode = modeFor(state, d);
  let blocks: Block[];
  if (mode === "hard") {
    const base = templates[isRamadan(state, d) ? "ramadan" : dayKind(d)];
    const anki = base.find((b) => b.kind === "anki") ?? ANKI;
    const first = base.filter((b) => b.kind !== "anki" && b.kind !== "code").sort(sortByTime)[0];
    blocks = [anki, { id: "min", kind: "min", name: "15-minute minimum", detail: "One small thing from the current lesson", time: first?.time ?? "06:15", minutes: 15 }];
  } else {
    blocks = templates[mode];
    if (mode === "full" && diffDays(d, WEEK0) < 14) blocks = blocks.filter((b) => !b.rampUp);
  }
  return [...blocks].sort(sortByTime).map((b) => ({ ...b, points: pointsFor(b) }));
}

export const isStudy = (t: Block) => t.kind !== "code";

/** Life anchors shown around the study blocks in the daily rhythm. */
export function rhythm(blocks: Block[]) {
  const anchors: { time: string; what: string; detail?: string }[] = [
    { time: "05:00", what: "Wake, Fajr" },
    { time: "05:30", what: "Morning routine", detail: "Quran, freshen up, tea" },
    { time: "07:30", what: "Breakfast" },
    { time: "10:30", what: "Gym" },
    { time: "13:30", what: "Home, shower, Dhuhr" },
    { time: "21:00", what: "Sleep", detail: "The early morning is your best study time" },
  ];
  const taken = new Set(blocks.map((b) => b.time));
  return [
    ...anchors.filter((a) => !taken.has(a.time)).map((a) => ({ ...a, kind: null as Kind | null, minutes: 0 })),
    ...blocks.map((b) => ({ time: b.time, what: b.name, detail: b.detail, kind: b.kind as Kind | null, minutes: b.minutes })),
  ].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
}

export const DEFAULT_VERSION_FROM = isoDate(START);
export const examDay = (s: AppState) => parseIso(s.examDate);
