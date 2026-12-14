import { useMemo, useState } from "react";
import { Check, CornerDownRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "../lib/store";
import { clock, isoDate, longDate, toMinutes } from "../lib/dates";
import { EDITABLE_KINDS, isAdjusted, isStudy, KIND_LABEL, plannedTasks, pointsFor, tasksFor } from "../lib/plan";
import { uid, type Block, type Kind } from "../lib/types";
import { Modal } from "./Modal";

const strip = ({ points: _p, ...b }: Block & { points?: number }): Block => b;
const sumPts = (bs: Block[]) => bs.filter(isStudy).reduce((n, b) => n + pointsFor(b), 0);

/**
 * Edits one day only. The weekly schedule stays as it is.
 * Ticked blocks are locked so a day's history can't be rewritten after the fact.
 */
export function DayEditor({ date, onClose }: { date: Date; onClose(): void }) {
  const { state, saveDay, resetDay } = useStore();
  const iso = isoDate(date);
  const log = state.days[iso] ?? {};
  const [draft, setDraft] = useState<Block[]>(() => tasksFor(date, state).map(strip));
  const planned = useMemo(() => plannedTasks(date, state).map(strip), [date, state]);
  const adjusted = isAdjusted(date, state);

  const patch = (id: string, p: Partial<Block>) => setDraft((bs) => bs.map((b) => (b.id === id ? { ...b, ...p } : b)));
  const remove = (id: string) => setDraft((bs) => bs.filter((b) => b.id !== id));
  const add = () => setDraft((bs) => [...bs, { id: uid(), kind: "custom", name: "New block", detail: "", time: nextFreeTime(bs), minutes: 30 }]);
  const restore = (b: Block) => setDraft((bs) => [...bs, b]);

  const sorted = [...draft].sort((a, b) => toMinutes(a.time || "00:00") - toMinutes(b.time || "00:00"));
  const skipped = planned.filter((p) => !draft.some((b) => b.id === p.id));

  const problems = useMemo(() => {
    const out: string[] = [];
    if (!draft.some((b) => b.kind === "anki")) out.push("Keep an Anki block. It's what keeps your streak alive.");
    for (const b of draft) {
      if (!b.name.trim()) out.push("Every block needs a name.");
      if (!/^\d{2}:\d{2}$/.test(b.time)) out.push(`"${b.name}" needs a time.`);
      if (!(b.minutes >= 5 && b.minutes <= 240)) out.push(`"${b.name}" should be 5–240 minutes.`);
    }
    return [...new Set(out)];
  }, [draft]);

  const overlaps = useMemo(() => {
    const s = sorted.filter((b) => /^\d{2}:\d{2}$/.test(b.time));
    const ids = new Set<string>();
    for (let i = 1; i < s.length; i++) if (toMinutes(s[i].time) < toMinutes(s[i - 1].time) + s[i - 1].minutes) { ids.add(s[i].id); ids.add(s[i - 1].id); }
    return ids;
  }, [sorted]);

  const planPts = sumPts(planned);
  const dayPts = sumPts(draft);

  return (
    <Modal title="Adjust this day" onClose={onClose} wide
      footer={<>
        {adjusted && (
          <button className="btn quiet sm" type="button" onClick={() => { resetDay(date); onClose(); }}><RotateCcw aria-hidden="true" /> Back to the plan</button>
        )}
        <span className="spacer" />
        <button className="btn secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="btn" type="button" disabled={problems.length > 0} onClick={() => { saveDay(date, draft); onClose(); }}>Save for this day</button>
      </>}>
      <div className="editor-top">
        <span className="muted small">{longDate(date)} only. Your weekly schedule stays as it is.</span>
        <span className={`tag ${dayPts >= planPts ? "good" : "accent"}`}>{dayPts} of {planPts} planned pts</span>
      </div>

      <ul className="editor-list">
        {sorted.map((b) => {
          const done = !!log[b.id];
          const isAnki = b.kind === "anki";
          const kinds: Kind[] = isAnki ? ["anki"] : EDITABLE_KINDS.filter((k) => k !== "anki");
          if (done) {
            return (
              <li key={b.id} className="editor-row day-done">
                <span className="day-done-line"><Check aria-hidden="true" /> <b>{clock(b.time)}</b> {b.name} · {b.minutes} min</span>
                <span className="muted small">Ticked, so it stays as it was</span>
              </li>
            );
          }
          return (
            <li key={b.id} className={`editor-row${overlaps.has(b.id) ? " overlap" : ""}`}>
              <label className="f-time"><span>Start</span><input className="field" type="time" value={b.time} onChange={(e) => patch(b.id, { time: e.target.value })} /></label>
              <label className="f-min"><span>Minutes</span><input className="field" type="number" min={5} max={240} step={5} value={b.minutes} onChange={(e) => patch(b.id, { minutes: Number(e.target.value) })} /></label>
              <label className="f-name"><span>Name</span><input className="field" value={b.name} maxLength={40} onChange={(e) => patch(b.id, { name: e.target.value })} /></label>
              <label className="f-kind"><span>Type</span>
                <select className="field" value={b.kind} disabled={isAnki} onChange={(e) => patch(b.id, { kind: e.target.value as Kind })}>
                  {kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                </select>
              </label>
              <label className="f-detail"><span>Note</span><input className="field" value={b.detail} maxLength={90} onChange={(e) => patch(b.id, { detail: e.target.value })} placeholder="What you'll do" /></label>
              <div className="f-end">
                <span className="pts">{b.kind === "code" ? "no pts" : `+${pointsFor(b)}`}</span>
                <button className="icon-btn" type="button" disabled={isAnki && draft.filter((x) => x.kind === "anki").length === 1}
                  onClick={() => remove(b.id)} aria-label={`Skip ${b.name} today`} title="Skip today"><Trash2 aria-hidden="true" /></button>
              </div>
            </li>
          );
        })}
      </ul>

      <button className="btn secondary sm" type="button" onClick={add}><Plus aria-hidden="true" /> Add a block for today</button>

      {skipped.length > 0 && (
        <div className="day-skipped">
          <span className="muted small">Skipped today</span>
          <div className="day-skipped-list">
            {skipped.map((b) => (
              <button key={b.id} className="tag" type="button" onClick={() => restore(b)} aria-label={`Put ${b.name} back`}>
                <CornerDownRight aria-hidden="true" /> {b.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {overlaps.size > 0 && <p className="warn">Highlighted blocks overlap. That's allowed, but check it's what you meant.</p>}
      {problems.map((p) => <p key={p} className="warn bad">{p}</p>)}
      <p className="muted small">
        {dayPts < planPts
          ? `You've cut ${planPts - dayPts} pts of work. Every block still counts, but the +25 full-day bonus needs the whole plan's worth.`
          : dayPts > planPts
            ? `This day holds more than the plan. It still counts up to ${planPts} pts, so extra blocks are for you, not the score.`
            : "Same work, new times. You can still earn the full-day bonus."}
        {" "}Points come from the type, so moving and resizing never changes them.
      </p>
    </Modal>
  );
}

/** First quarter-hour after the last block ends, so a new block doesn't land on top of another. */
function nextFreeTime(bs: Block[]): string {
  const end = bs.reduce((m, b) => Math.max(m, toMinutes(b.time || "00:00") + b.minutes), 17 * 60);
  const t = Math.min(23 * 60 + 30, Math.ceil(end / 15) * 15);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
