import { useEffect, useRef } from "react";
import { Check, Minimize2, Pause, Play, Timer, X } from "lucide-react";
import { useStore } from "../lib/store";
import { formatDuration, parseIso } from "../lib/dates";
import { describeTasks } from "../lib/describe";
import banner from "../assets/banner.webp";

function useTimerInfo() {
  const { state, now } = useStore();
  const t = state.timer;
  if (!t) return null;
  const task = describeTasks(parseIso(t.date), state).find((x) => x.id === t.taskKey);
  const remaining = t.endsAt ? Math.max(0, t.endsAt - now.getTime()) : t.remainingMs;
  return { t, task, remaining, running: !!t.endsAt, progress: 1 - remaining / t.totalMs };
}

const R = 150, C = 2 * Math.PI * R;

export function FocusMode() {
  const { focusOpen, setFocusOpen, pauseTimer, resumeTimer, cancelTimer, completeTimer } = useStore();
  const info = useTimerInfo();
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!focusOpen) return;
    primary.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFocusOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusOpen, setFocusOpen]);

  useEffect(() => {
    if (info) document.title = `${formatDuration(info.remaining)} · ${info.task?.name ?? "Focus"}`;
    else document.title = "Mezasu N4";
  });

  if (!focusOpen || !info) return null;
  const { task, remaining, running, progress } = info;

  return (
    <div className={`focus${running ? " running" : ""}`} role="dialog" aria-modal="true" aria-labelledby="focus-title">
      <div className="focus-bg" style={{ backgroundImage: `url(${banner})` }} aria-hidden="true" />
      <button className="icon-btn focus-min" type="button" onClick={() => setFocusOpen(false)} aria-label="Minimize focus mode">
        <Minimize2 />
      </button>
      <div className="focus-inner">
        <span className="eyebrow">{running ? "Focusing" : "Paused"}</span>
        <h2 id="focus-title">{task?.name ?? "Focus"}</h2>
        {task && <p className="focus-detail">{task.detail}</p>}
        <div className="focus-dial">
          <svg viewBox="0 0 320 320" aria-hidden="true">
            <circle cx="160" cy="160" r={R} className="dial-track" />
            <circle cx="160" cy="160" r={R} className="dial-arc" strokeDasharray={C} strokeDashoffset={C * (1 - progress)} />
          </svg>
          <div className="focus-time" role="timer" aria-live="off">{formatDuration(remaining)}</div>
        </div>
        <div className="focus-actions">
          {running ? (
            <button ref={primary} className="btn" type="button" onClick={pauseTimer}><Pause /> Pause</button>
          ) : (
            <button ref={primary} className="btn" type="button" onClick={resumeTimer}><Play /> Resume</button>
          )}
          <button className="btn secondary" type="button" onClick={completeTimer}><Check /> Done early</button>
          <button className="btn quiet" type="button" onClick={cancelTimer}><X /> Stop</button>
        </div>
        <p className="focus-tip">Phone face down. The timer keeps running if you close this tab.</p>
      </div>
    </div>
  );
}

export function MiniTimer() {
  const { focusOpen, setFocusOpen } = useStore();
  const info = useTimerInfo();
  if (focusOpen || !info) return null;
  return (
    <button className="mini-timer" type="button" onClick={() => setFocusOpen(true)} aria-label={`Open focus mode, ${formatDuration(info.remaining)} left`}>
      <Timer aria-hidden="true" /> <span className="mono">{formatDuration(info.remaining)}</span> · {info.task?.name}
    </button>
  );
}
