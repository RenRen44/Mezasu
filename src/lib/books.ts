import type { AppState, Book, Step } from "./types";

export const STEP_LABEL: Record<Step, string> = { read: "Read", work: "Workbook", review: "Review" };
export const STEP_HINT: Record<Step, string> = {
  read: "文型, 例文 and grammar notes, then the 会話 aloud",
  work: "Workbook exercises for this lesson, then mark mistakes",
  review: "Redo what you got wrong, and add new words to Anki",
};

/** One-off points for mastering things, on top of the daily tasks. */
const SEC_HINT: Record<Step, string> = {
  read: "Read the module intro and what it expects you to know",
  work: "Every room in the module, answers found yourself before any hint",
  review: "A page of notes in your own words: what, why, and the commands",
};
export const stepLabel = (b: Book, s: Step) => b.labels?.[s] ?? STEP_LABEL[s];
export const stepHint = (b: Book, s: Step) => (b.track === "sec" ? SEC_HINT : STEP_HINT)[s];
export const trackOf = (b: Book) => b.track ?? "jp";

export const LESSON_POINTS = 40;
export const BOOK_POINTS = 300;

export const lessonNumbers = (b: Book) => Array.from({ length: b.count }, (_, i) => b.first + i);

export function lessonLog(state: AppState, bookId: string, n: number): Partial<Record<Step, string>> {
  return state.lessons[bookId]?.[String(n)] ?? {};
}

/** The date a lesson was mastered (all steps ticked), or null. */
export function masteredOn(state: AppState, b: Book, n: number): string | null {
  const log = lessonLog(state, b.id, n);
  let last = "";
  for (const s of b.steps) {
    const d = log[s];
    if (!d) return null;
    if (d > last) last = d;
  }
  return last;
}

export function bookStats(state: AppState, b: Book) {
  let mastered = 0, finishedOn = "";
  for (const n of lessonNumbers(b)) {
    const d = masteredOn(state, b, n);
    if (d) { mastered++; if (d > finishedOn) finishedOn = d; }
  }
  return { mastered, total: b.count, done: mastered === b.count, finishedOn: mastered === b.count ? finishedOn : null };
}

export interface Current {
  book: Book;
  lesson: number;
  step: Step;
  /** When the previous step of this lesson was ticked, if any. */
  since: string | null;
}

/** Where you are right now: the first unfinished lesson in the first unfinished book you own. */
export function currentLesson(state: AppState, track: "jp" | "sec" = "jp"): Current | null {
  for (const b of state.books) {
    if (!b.owned || trackOf(b) !== track) continue;
    for (const n of lessonNumbers(b)) {
      const log = lessonLog(state, b.id, n);
      const step = b.steps.find((s) => !log[s]);
      if (!step) continue;
      const prev = b.steps.slice(0, b.steps.indexOf(step)).map((s) => log[s]).filter(Boolean) as string[];
      return { book: b, lesson: n, step, since: prev.length ? prev.sort()[prev.length - 1] : null };
    }
  }
  return null;
}

/** How many Minna no Nihongo lessons (1–50) are mastered, for pace tracking. */
export function mnnMastered(state: AppState): number {
  let n = 0;
  for (const b of state.books) {
    if (b.id !== "mnn1" && b.id !== "mnn2") continue;
    n += bookStats(state, b).mastered;
  }
  return n;
}
