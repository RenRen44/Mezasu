import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isoDate, mondayOf, addDays, parseIso, startOfDay, toMinutes, nowMinutes } from "./dates";
import { dayBudget, DEFAULT_TEMPLATES, HARD_PER_WEEK, isStudy, tasksFor, type Task } from "./plan";
import { buildLedger, FULL_DAY_BONUS, MISTAKE_POINTS, WEEK_GOAL_POINTS, type Ledger } from "./points";
import { BOOK_POINTS, bookStats, LESSON_POINTS, masteredOn } from "./books";
import { fillLine, LESSON_PRAISE, PRAISE, seeded, UNDO_LINES } from "./content";
import { defaultState, normalize, uid, type AppState, type Block, type Book, type Listen, type Step, type TemplateId } from "./types";
import { pickAdapter, type StorageAdapter } from "./storage";
import { localAdapter } from "./storage/local";

export interface Toast { id: number; text: string; tone: "default" | "good" | "bad"; leaving?: boolean }
export interface Celebrate { kind: "day" | "book"; title: string; line?: string; bonus: number }

interface Store {
  state: AppState;
  backend: string;
  now: Date;
  today: Date;
  ledger: Ledger;
  toasts: Toast[];
  celebration: Celebrate | null;
  focusOpen: boolean;
  update(fn: (s: AppState) => AppState): void;
  toggleTask(date: Date, task: Task): void;
  setHard(date: Date, on: boolean): void;
  toggleWeek(n: number): void;
  addMistake(text: string): void;
  toggleMistake(id: string): void;
  deleteMistake(id: string): void;
  toggleStep(book: Book, lesson: number, step: Step): void;
  saveBook(book: Book): void;
  deleteBook(id: string): void;
  saveListen(item: Listen): void;
  deleteListen(id: string): void;
  moveListen(id: string, dir: -1 | 1): void;
  setNowListening(id: string | null): void;
  saveSchedule(templates: Record<TemplateId, Block[]>): void;
  resetSchedule(): void;
  saveDay(date: Date, blocks: Block[]): void;
  resetDay(date: Date): void;
  /** Moves every unticked block that hasn't finished yet later by `minutes`, for that day only. */
  shiftRest(date: Date, minutes: number): void;
  startTimer(task: Task): void;
  pauseTimer(): void;
  resumeTimer(): void;
  cancelTimer(): void;
  completeTimer(): void;
  setFocusOpen(open: boolean): void;
  closeCelebration(): void;
  toast(text: string, tone?: Toast["tone"]): void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

let audioCtx: AudioContext | null = null;
export function chime(notes = [659, 988, 1319]) {
  try {
    audioCtx ??= new AudioContext();
    notes.forEach((f, i) => {
      const o = audioCtx!.createOscillator();
      const g = audioCtx!.createGain();
      const t0 = audioCtx!.currentTime + i * 0.13;
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7);
      o.connect(g).connect(audioCtx!.destination);
      o.start(t0);
      o.stop(t0 + 0.75);
    });
  } catch { /* sound is optional */ }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [backend, setBackend] = useState("This browser");
  const [now, setNow] = useState(() => new Date());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [celebration, setCelebration] = useState<Celebrate | null>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const adapter = useRef<StorageAdapter>(localAdapter);
  const saveTimer = useRef<number>();
  const pending = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const toast = useCallback((text: string, tone: Toast["tone"] = "default") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 3000);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3300);
  }, []);

  // Load: local copy first (instant), then the real backend.
  useEffect(() => {
    let unsub: (() => void) | undefined;
    (async () => {
      const local = await localAdapter.load();
      if (local) setState(normalize(local));
      const chosen = await pickAdapter();
      adapter.current = chosen;
      setBackend(chosen.name);
      if (chosen !== localAdapter) {
        try {
          const remote = await chosen.load();
          if (remote) {
            const s = normalize(remote);
            setState(s);
            localAdapter.save(s);
          } else if (local) {
            await chosen.save(normalize(local));
          }
        } catch { /* keep local */ }
        unsub = chosen.subscribe?.((data) => {
          if (pending.current) return;
          const s = normalize(data);
          setState(s);
          localAdapter.save(s);
        });
      }
    })();
    return () => unsub?.();
  }, []);

  // Tick the clock every 20s (1s while a timer runs) so "late" states and day rollover stay correct.
  useEffect(() => {
    const running = !!state.timer?.endsAt;
    const id = window.setInterval(() => setNow(new Date()), running ? 1000 : 20000);
    const onVis = () => { if (!document.hidden) setNow(new Date()); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [state.timer?.endsAt]);

  const persist = useCallback((s: AppState) => {
    localAdapter.save(s);
    if (adapter.current === localAdapter) return;
    pending.current = true;
    clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try { await adapter.current.save(stateRef.current); }
      catch { toast("Couldn't sync that change. It's still saved on this device.", "bad"); }
      finally { pending.current = false; }
    }, 600);
  }, [toast]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
    persist(next);
  }, [persist]);

  const today = useMemo(() => startOfDay(now), [now.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const ledger = useMemo(() => buildLedger(state, today), [state, today]);

  const toggleTask = useCallback((date: Date, task: Task) => {
    const key = isoDate(date);
    const s = stateRef.current;
    const log = { ...(s.days[key] ?? {}) };
    const study = tasksFor(date, s).filter(isStudy);
    const wasFull = study.every((t) => log[t.id]);
    if (log[task.id]) delete log[task.id]; else log[task.id] = true;
    const nowFull = study.every((t) => log[t.id]);
    update((st) => ({ ...st, days: { ...st.days, [key]: log } }));
    if (!log[task.id]) { toast(UNDO_LINES[seeded(key) % UNDO_LINES.length]); return; }
    if (!isStudy(task)) { toast(`${task.minutes} minutes logged. Side work earns no points.`, "good"); return; }
    if (nowFull && !wasFull && !s.hard[key] && dayBudget(date, s).keepsPlan) {
      chime();
      setCelebration({ kind: "day", title: "おつかれさま", bonus: FULL_DAY_BONUS });
    } else {
      toast(fillLine(PRAISE[seeded(key + task.id) % PRAISE.length], { pts: task.points }), "good");
    }
  }, [update, toast]);

  const setHard = useCallback((date: Date, on: boolean) => {
    const iso = isoDate(date);
    const s = stateRef.current;
    if (on) {
      const mon = mondayOf(date);
      let used = 0;
      for (let i = 0; i < 7; i++) if (s.hard[isoDate(addDays(mon, i))]) used++;
      if (used >= HARD_PER_WEEK) { toast(`You've used both hard days this week. Today is a real day.`, "bad"); return; }
    }
    update((st) => {
      const hard = { ...st.hard };
      if (on) hard[iso] = true; else delete hard[iso];
      return { ...st, hard };
    });
    toast(on ? "Hard day on. Anki plus 15 minutes, and your streak is safe." : "Back to the full set.");
  }, [update, toast]);

  const toggleWeek = useCallback((n: number) => {
    const done = !stateRef.current.weeks[n];
    update((s) => {
      const weeks = { ...s.weeks };
      if (done) weeks[n] = true; else delete weeks[n];
      return { ...s, weeks };
    });
    if (done) toast(`+${WEEK_GOAL_POINTS}. Week ${n} conquered.`, "good");
  }, [update, toast]);

  const addMistake = useCallback((text: string) => {
    update((s) => ({ ...s, mistakes: [{ id: uid(), text, reviewed: false, added: isoDate(new Date()) }, ...s.mistakes] }));
  }, [update]);

  const toggleMistake = useCallback((id: string) => {
    const m = stateRef.current.mistakes.find((x) => x.id === id);
    update((s) => ({ ...s, mistakes: s.mistakes.map((x) => (x.id === id ? { ...x, reviewed: !x.reviewed } : x)) }));
    if (m && !m.reviewed) toast(`+${MISTAKE_POINTS}. One less weak spot.`, "good");
  }, [update, toast]);

  const deleteMistake = useCallback((id: string) => {
    update((s) => ({ ...s, mistakes: s.mistakes.filter((x) => x.id !== id) }));
  }, [update]);

  const toggleStep = useCallback((book: Book, lesson: number, step: Step) => {
    const s = stateRef.current;
    const wasMastered = !!masteredOn(s, book, lesson);
    const wasDone = bookStats(s, book).done;
    const bookLog = { ...(s.lessons[book.id] ?? {}) };
    const log = { ...(bookLog[String(lesson)] ?? {}) };
    if (log[step]) delete log[step]; else log[step] = isoDate(new Date());
    bookLog[String(lesson)] = log;
    const next: AppState = { ...s, lessons: { ...s.lessons, [book.id]: bookLog } };
    update(() => next);
    const isMastered = !!masteredOn(next, book, lesson);
    if (!wasDone && bookStats(next, book).done) {
      chime([523, 659, 784, 1047]);
      setCelebration({ kind: "book", title: `${book.short} finished`, line: book.track === "sec" ? `Every ${book.unit.toLowerCase()} done and written up. That's a whole path.` : `Every ${book.unit.toLowerCase()} read, drilled and reviewed. That's a whole book.`, bonus: BOOK_POINTS + LESSON_POINTS });
    } else if (isMastered && !wasMastered) {
      toast(fillLine(LESSON_PRAISE[seeded(book.id + lesson) % LESSON_PRAISE.length], { unit: book.unit, lesson, pts: LESSON_POINTS }), "good");
    }
  }, [update, toast]);

  const saveBook = useCallback((book: Book) => {
    update((s) => {
      const i = s.books.findIndex((b) => b.id === book.id);
      const books = [...s.books];
      if (i === -1) books.push(book); else books[i] = book;
      return { ...s, books };
    });
  }, [update]);

  const deleteBook = useCallback((id: string) => {
    update((s) => {
      const lessons = { ...s.lessons };
      delete lessons[id];
      return { ...s, books: s.books.filter((b) => b.id !== id), lessons };
    });
    toast("Book removed.");
  }, [update, toast]);

  const saveListen = useCallback((item: Listen) => {
    update((s) => {
      const i = s.listening.findIndex((l) => l.id === item.id);
      const listening = [...s.listening];
      if (i === -1) listening.push(item); else listening[i] = item;
      return { ...s, listening, nowListening: s.nowListening ?? item.id };
    });
  }, [update]);

  const deleteListen = useCallback((id: string) => {
    update((s) => {
      const listening = s.listening.filter((l) => l.id !== id);
      return { ...s, listening, nowListening: s.nowListening === id ? listening[0]?.id ?? null : s.nowListening };
    });
  }, [update]);

  const moveListen = useCallback((id: string, dir: -1 | 1) => {
    update((s) => {
      const i = s.listening.findIndex((l) => l.id === id);
      const j = i + dir;
      if (i === -1 || j < 0 || j >= s.listening.length) return s;
      const listening = [...s.listening];
      [listening[i], listening[j]] = [listening[j], listening[i]];
      return { ...s, listening };
    });
  }, [update]);

  const setNowListening = useCallback((id: string | null) => {
    update((s) => ({ ...s, nowListening: id }));
  }, [update]);

  const saveSchedule = useCallback((templates: Record<TemplateId, Block[]>) => {
    const from = isoDate(new Date());
    update((s) => ({ ...s, schedules: [...s.schedules.filter((v) => v.from !== from), { from, templates }] }));
    toast("Schedule saved. It applies from today; past days keep their old plan.", "good");
  }, [update, toast]);

  const resetSchedule = useCallback(() => {
    const from = isoDate(new Date());
    update((s) => ({ ...s, schedules: [...s.schedules.filter((v) => v.from !== from), { from, templates: structuredClone(DEFAULT_TEMPLATES) }] }));
    toast("Schedule reset to the default plan.");
  }, [update, toast]);

  const saveDay = useCallback((date: Date, blocks: Block[]) => {
    const iso = isoDate(date);
    update((s) => ({ ...s, dayEdits: { ...s.dayEdits, [iso]: blocks.map(({ points: _p, ...b }: Block & { points?: number }) => b) } }));
    toast("Saved for this day only. Your weekly schedule is unchanged.", "good");
  }, [update, toast]);

  const resetDay = useCallback((date: Date) => {
    const iso = isoDate(date);
    update((s) => {
      const dayEdits = { ...s.dayEdits };
      delete dayEdits[iso];
      return { ...s, dayEdits };
    });
    toast("Back to the plan for this day.");
  }, [update, toast]);

  const shiftRest = useCallback((date: Date, minutes: number) => {
    const s = stateRef.current;
    const iso = isoDate(date);
    const log = s.days[iso] ?? {};
    const isToday = iso === isoDate(new Date());
    const nowMin = isToday ? nowMinutes() : 0;
    const LAST = 23 * 60 + 55;
    let moved = 0, squeezed = 0;
    const blocks: Block[] = tasksFor(date, s).map(({ points: _p, ...b }) => {
      const start = toMinutes(b.time);
      if (log[b.id] || start + b.minutes <= nowMin) return b; // done, or already over
      moved++;
      let next = start + minutes;
      if (next > LAST) { next = LAST; squeezed++; }
      const hh = String(Math.floor(next / 60)).padStart(2, "0"), mm = String(next % 60).padStart(2, "0");
      return { ...b, time: `${hh}:${mm}` };
    });
    if (!moved) { toast("Nothing left to move today."); return; }
    update((st) => ({ ...st, dayEdits: { ...st.dayEdits, [iso]: blocks } }));
    toast(squeezed
      ? `Moved ${moved} blocks ${minutes} min later. ${squeezed} now run into midnight, so consider skipping one.`
      : `Moved ${moved} blocks ${minutes} min later. Just today.`, squeezed ? "bad" : "good");
  }, [update, toast]);

  const startTimer = useCallback((task: Task) => {
    try { audioCtx ??= new AudioContext(); } catch { /* optional */ }
    const totalMs = task.minutes * 60_000;
    update((s) => ({ ...s, timer: { date: isoDate(new Date()), taskKey: task.id, totalMs, endsAt: Date.now() + totalMs, remainingMs: totalMs } }));
    setFocusOpen(true);
  }, [update]);

  const pauseTimer = useCallback(() => {
    update((s) => (s.timer?.endsAt ? { ...s, timer: { ...s.timer, remainingMs: Math.max(0, s.timer.endsAt - Date.now()), endsAt: null } } : s));
  }, [update]);

  const resumeTimer = useCallback(() => {
    update((s) => (s.timer && !s.timer.endsAt ? { ...s, timer: { ...s.timer, endsAt: Date.now() + s.timer.remainingMs } } : s));
  }, [update]);

  const cancelTimer = useCallback(() => {
    update((s) => ({ ...s, timer: null }));
    setFocusOpen(false);
  }, [update]);

  const completeTimer = useCallback(() => {
    const s = stateRef.current;
    const t = s.timer;
    if (!t) return;
    const date = parseIso(t.date);
    const task = tasksFor(date, s).find((x) => x.id === t.taskKey);
    update((st) => ({ ...st, timer: null }));
    setFocusOpen(false);
    if (task && !s.days[t.date]?.[task.id]) toggleTask(date, task);
  }, [update, toggleTask]);

  // Finish the timer when it runs out, even if the page was closed and reopened.
  useEffect(() => {
    const t = state.timer;
    if (t?.endsAt && now.getTime() >= t.endsAt) {
      chime();
      toast("Time's up. Nice focus.", "good");
      completeTimer();
    }
  }, [now, state.timer, completeTimer, toast]);

  // Theme preference
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", state.theme);
  }, [state.theme]);

  const value: Store = {
    state, backend, now, today, ledger, toasts, celebration, focusOpen,
    update, toggleTask, setHard, toggleWeek, addMistake, toggleMistake, deleteMistake,
    toggleStep, saveBook, deleteBook, saveListen, deleteListen, moveListen, setNowListening,
    saveSchedule, resetSchedule, saveDay, resetDay, shiftRest,
    startTimer, pauseTimer, resumeTimer, cancelTimer, completeTimer,
    setFocusOpen, closeCelebration: () => setCelebration(null), toast,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
