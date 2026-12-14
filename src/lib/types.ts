export type Tone = "soft" | "tough" | "savage";
export type ThemePref = "system" | "light" | "dark";

/** What a block is. Points come from the kind, so renaming or retiming can't inflate the score. */
export type Kind = "deep" | "anki" | "listen" | "read" | "output" | "review" | "reader" | "plan" | "min" | "custom" | "code" | "sec" | "gym" | "meal";
export type TemplateId = "full" | "friday" | "sunday" | "ramadan";

export interface Block {
  id: string;
  kind: Kind;
  name: string;
  detail: string;
  time: string; // "06:15"
  minutes: number;
  /** Hidden during the first two weeks. */
  rampUp?: boolean;
}

export interface ScheduleVersion {
  /** First day these templates apply (ISO). Earlier days keep older versions, so history never shifts. */
  from: string;
  templates: Record<TemplateId, Block[]>;
}

export type Step = "read" | "work" | "review";

export interface Book {
  id: string;
  title: string;
  short: string;
  unit: string; // "Lesson", "Unit", "Chapter"
  first: number;
  count: number;
  steps: Step[];
  owned: boolean;
  note?: string;
  /** "jp" for Japanese books, "sec" for security paths. Missing means Japanese. */
  track?: "jp" | "sec";
  /** Per-book names for the steps, e.g. "Rooms done" instead of "Workbook". */
  labels?: Partial<Record<Step, string>>;
}

export interface Listen {
  id: string;
  name: string;
  url: string;
  note: string;
  level: string;
}

export interface Mistake {
  id: string;
  text: string;
  reviewed: boolean;
  added: string; // ISO date
}

export interface TimerState {
  date: string;
  taskKey: string;
  totalMs: number;
  /** When running: the timestamp it ends at. */
  endsAt: number | null;
  /** When paused: time left. */
  remainingMs: number;
}

export interface AppState {
  version: 3;
  name: string;
  examDate: string;
  tone: Tone;
  theme: ThemePref;
  days: Record<string, Record<string, boolean>>;
  /** Days switched to the minimum set. */
  hard: Record<string, boolean>;
  weeks: Record<string, boolean>;
  mistakes: Mistake[];
  timer: TimerState | null;
  schedules: ScheduleVersion[];
  /** One-off changes to a single day: ISO date -> that day's blocks. The weekly schedule is untouched. */
  dayEdits: Record<string, Block[]>;
  ramadan: { on: boolean; from: string; to: string };
  books: Book[];
  /** bookId -> lesson number -> step -> ISO date it was ticked */
  lessons: Record<string, Record<string, Partial<Record<Step, string>>>>;
  listening: Listen[];
  nowListening: string | null;
  registered: boolean;
  reminders: boolean;
  lastBackup: string | null;
  /** Morning weigh-ins: ISO date -> kg. */
  weights: Record<string, number>;
  goalWeight: number;
  /** Lesson and week ticks from the first (N3) plan, kept so nothing is lost. */
  legacy?: { lessons?: AppState["lessons"]; weeks?: AppState["weeks"] };
}

const SEC_LABELS = { work: "Rooms done", review: "Notes written" };
const SEC_NOTE = "Match the count to the modules on the path page";

export const DEFAULT_BOOKS: Book[] = [
  { id: "mnn1", title: "Minna no Nihongo I", short: "MNN I", unit: "Lesson", first: 1, count: 25, steps: ["read", "work", "review"], owned: true, note: "Main text + workbook. Redo from lesson 1", track: "jp" },
  { id: "mnn2", title: "Minna no Nihongo II", short: "MNN II", unit: "Lesson", first: 26, count: 25, steps: ["read", "work", "review"], owned: false, note: "Needed by late January", track: "jp" },
  { id: "thm-pre", title: "TryHackMe · Pre Security", short: "Pre Sec", unit: "Module", first: 1, count: 5, steps: ["work", "review"], owned: true, note: SEC_NOTE, track: "sec", labels: SEC_LABELS },
  { id: "thm-101", title: "TryHackMe · Cyber Security 101", short: "CS 101", unit: "Module", first: 1, count: 13, steps: ["work", "review"], owned: true, note: SEC_NOTE, track: "sec", labels: SEC_LABELS },
  { id: "thm-soc1", title: "TryHackMe · SOC Level 1", short: "SOC L1", unit: "Module", first: 1, count: 10, steps: ["work", "review"], owned: false, note: "Or your chosen lane's path. " + SEC_NOTE, track: "sec", labels: SEC_LABELS },
];

export const DEFAULT_LISTENING: Listen[] = [
  { id: "mnn-audio", name: "Minna no Nihongo audio", url: "", note: "Shadow the lesson's 会話 until you can say it along", level: "N5–N4" },
  { id: "teppei-b", name: "Nihongo con Teppei for Beginners", url: "https://nihongoconteppei.com", note: "Short, slow episodes", level: "N5–N4" },
  { id: "cij", name: "Comprehensible Japanese", url: "https://www.youtube.com/@cijapanese", note: "Visual stories, great on rest days", level: "N5–N4" },
  { id: "teppei", name: "Nihongo con Teppei", url: "https://nihongoconteppei.com", note: "Move here once Beginners feels easy", level: "N4" },
];

export function defaultState(): AppState {
  return {
    version: 3,
    name: "Rayyan",
    examDate: "2027-07-04",
    tone: "tough",
    theme: "system",
    days: {},
    hard: {},
    weeks: {},
    mistakes: [],
    timer: null,
    schedules: [],
    dayEdits: {},
    ramadan: { on: true, from: "2027-02-08", to: "2027-03-09" },
    books: DEFAULT_BOOKS.map((b) => ({ ...b })),
    lessons: {},
    listening: DEFAULT_LISTENING.map((l) => ({ ...l })),
    nowListening: "mnn-audio",
    registered: false,
    reminders: false,
    lastBackup: null,
    weights: {},
    goalWeight: 86,
  };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

function validBlock(b: unknown): b is Block {
  return obj(b) && typeof b.id === "string" && typeof b.name === "string" && typeof b.time === "string"
    && /^\d{2}:\d{2}$/.test(b.time) && typeof b.minutes === "number" && typeof b.kind === "string";
}

/** Accepts anything (old saves, backups, remote rows) and returns a valid state. Version 1 saves carry over. */
export function normalize(raw: unknown): AppState {
  const s = defaultState();
  if (!obj(raw)) return s;
  const r = raw as Partial<AppState> & Record<string, unknown>;
  if (typeof r.name === "string" && r.name.trim()) s.name = r.name;
  if (typeof r.examDate === "string" && ISO.test(r.examDate)) s.examDate = r.examDate;
  if (r.tone === "soft" || r.tone === "tough" || r.tone === "savage") s.tone = r.tone;
  if (r.theme === "system" || r.theme === "light" || r.theme === "dark") s.theme = r.theme;
  if (obj(r.days)) s.days = r.days as AppState["days"];
  if (obj(r.hard)) s.hard = r.hard as AppState["hard"];
  if (obj(r.weeks)) s.weeks = r.weeks as AppState["weeks"];
  if (Array.isArray(r.mistakes)) s.mistakes = r.mistakes.filter((m) => m && typeof m.text === "string");
  if (obj(r.timer) && typeof r.timer.taskKey === "string") s.timer = r.timer as TimerState;
  if (Array.isArray(r.schedules)) {
    s.schedules = r.schedules.filter((v): v is ScheduleVersion =>
      obj(v) && typeof v.from === "string" && ISO.test(v.from) && obj(v.templates)
      && (["full", "friday", "sunday", "ramadan"] as const).every((k) => Array.isArray((v.templates as Record<string, unknown>)[k]) && ((v.templates as Record<string, unknown[]>)[k]).every(validBlock)));
  }
  if (obj(r.dayEdits)) {
    s.dayEdits = Object.fromEntries(Object.entries(r.dayEdits).filter(([k, v]) =>
      ISO.test(k) && Array.isArray(v) && v.length > 0 && v.every(validBlock))) as Record<string, Block[]>;
  }
  if (obj(r.ramadan) && typeof r.ramadan.from === "string" && ISO.test(r.ramadan.from) && typeof r.ramadan.to === "string" && ISO.test(r.ramadan.to)) {
    s.ramadan = { on: r.ramadan.on !== false, from: r.ramadan.from, to: r.ramadan.to };
  }
  if (Array.isArray(r.books) && r.books.length) {
    const books = r.books.filter((b): b is Book => obj(b) && typeof b.id === "string" && typeof b.title === "string" && typeof b.count === "number" && b.count > 0);
    if (books.length) s.books = books.map((b) => ({ ...b, steps: Array.isArray(b.steps) && b.steps.length ? b.steps : ["read", "work", "review"], first: typeof b.first === "number" ? b.first : 1, short: b.short || b.title, unit: b.unit || "Lesson" }));
  }
  if (obj(r.lessons)) s.lessons = r.lessons as AppState["lessons"];
  if (Array.isArray(r.listening)) s.listening = r.listening.filter((l): l is Listen => obj(l) && typeof l.id === "string" && typeof l.name === "string").map((l) => ({ ...l, url: l.url ?? "", note: l.note ?? "", level: l.level ?? "" }));
  if (typeof r.nowListening === "string" || r.nowListening === null) s.nowListening = r.nowListening ?? null;
  if (s.nowListening && !s.listening.some((l) => l.id === s.nowListening)) s.nowListening = s.listening[0]?.id ?? null;
  if (typeof r.registered === "boolean") s.registered = r.registered;
  if (typeof r.reminders === "boolean") s.reminders = r.reminders;
  if (typeof r.lastBackup === "string") s.lastBackup = r.lastBackup;
  if (obj(r.weights)) s.weights = Object.fromEntries(Object.entries(r.weights).filter(([k, v]) => ISO.test(k) && typeof v === "number" && v > 20 && v < 400)) as Record<string, number>;
  if (typeof r.goalWeight === "number" && r.goalWeight > 20 && r.goalWeight < 400) s.goalWeight = r.goalWeight;
  if (obj(r.legacy)) s.legacy = r.legacy as AppState["legacy"];

  // Saves from the N3 plan: the new plan restarts Minna from lesson 1 and renumbers the weeks,
  // so old lesson and week ticks move to `legacy` instead of being deleted. Daily logs stay.
  if (r.version !== 3) {
    s.legacy = { lessons: s.lessons, weeks: s.weeks };
    s.lessons = {};
    s.weeks = {};
    s.books = s.books.filter((b) => b.id !== "n3g");
    for (const d of DEFAULT_BOOKS) {
      const have = s.books.find((b) => b.id === d.id);
      if (!have) s.books.push({ ...d });
      else Object.assign(have, { track: d.track, labels: d.labels, note: d.note, owned: have.owned || d.owned });
    }
    s.listening = s.listening.map((l) => DEFAULT_LISTENING.find((d) => d.id === l.id) ? { ...l, level: DEFAULT_LISTENING.find((d) => d.id === l.id)!.level } : l);
  }
  return s;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
