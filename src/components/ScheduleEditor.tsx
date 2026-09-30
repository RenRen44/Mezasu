import { useMemo, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "../lib/store";
import { isoDate, toMinutes } from "../lib/dates";
import { EDITABLE_KINDS, KIND_LABEL, pointsFor, TEMPLATE_HINT, TEMPLATE_LABEL, versionFor } from "../lib/plan";
import { uid, type Block, type Kind, type TemplateId } from "../lib/types";
import { Modal } from "./Modal";
import { Seg } from "./Seg";

const IDS: TemplateId[] = ["full", "friday", "sunday", "ramadan"];

export function ScheduleEditor({ onClose, initial = "full" }: { onClose(): void; initial?: TemplateId }) {
  const { state, today, saveSchedule, resetSchedule } = useStore();
  const [tab, setTab] = useState<TemplateId>(initial);
  const [draft, setDraft] = useState<Record<TemplateId, Block[]>>(() => structuredClone(versionFor(state, isoDate(today))));
  const [confirmReset, setConfirmReset] = useState(false);
  const notSunday = today.getDay() !== 0;

  const blocks = draft[tab];
  const set = (fn: (b: Block[]) => Block[]) => setDraft((d) => ({ ...d, [tab]: fn(d[tab]) }));
  const patch = (id: string, p: Partial<Block>) => set((bs) => bs.map((b) => (b.id === id ? { ...b, ...p } : b)));

  const problems = useMemo(() => {
    const out: string[] = [];
    for (const id of IDS) {
      const bs = draft[id];
      if (!bs.some((b) => b.kind === "anki")) out.push(`${TEMPLATE_LABEL[id]} needs an Anki block. It keeps your streak alive.`);
      for (const b of bs) {
        if (!b.name.trim()) out.push(`${TEMPLATE_LABEL[id]}: every block needs a name.`);
        if (!/^\d{2}:\d{2}$/.test(b.time)) out.push(`${TEMPLATE_LABEL[id]}: "${b.name}" needs a time.`);
        if (!(b.minutes >= 5 && b.minutes <= 240)) out.push(`${TEMPLATE_LABEL[id]}: "${b.name}" should be 5–240 minutes.`);
      }
    }
    return [...new Set(out)];
  }, [draft]);

  const overlaps = useMemo(() => {
    const s = [...blocks].filter((b) => /^\d{2}:\d{2}$/.test(b.time)).sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
    const ids = new Set<string>();
    for (let i = 1; i < s.length; i++) if (toMinutes(s[i].time) < toMinutes(s[i - 1].time) + s[i - 1].minutes) { ids.add(s[i].id); ids.add(s[i - 1].id); }
    return ids;
  }, [blocks]);

  const add = () => set((bs) => [...bs, { id: uid(), kind: "custom", name: "New block", detail: "", time: "17:00", minutes: 30 }]);
  const total = blocks.filter((b) => b.kind !== "code").reduce((n, b) => n + b.minutes, 0);

  return (
    <Modal title="Edit schedule" onClose={onClose} wide
      footer={<>
        {confirmReset ? (
          <button className="btn danger sm" type="button" onClick={() => { resetSchedule(); onClose(); }}><RotateCcw aria-hidden="true" /> Yes, reset everything</button>
        ) : (
          <button className="btn quiet sm" type="button" onClick={() => setConfirmReset(true)}><RotateCcw aria-hidden="true" /> Reset to default</button>
        )}
        <span className="spacer" />
        <button className="btn secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="btn" type="button" disabled={problems.length > 0} onClick={() => { saveSchedule(draft); onClose(); }}>Save schedule</button>
      </>}>
      {notSunday && <p className="note-strip">It's not Sunday. Sure this is planning and not a clever way to avoid studying?</p>}
      <div className="editor-top">
        <Seg label="Which day" value={tab} onChange={setTab} options={IDS.map((id) => ({ id, label: TEMPLATE_LABEL[id] }))} />
        <span className="muted small">{TEMPLATE_HINT[tab]} · {Math.floor(total / 60)}h {total % 60}m of Japanese</span>
      </div>
      <ul className="editor-list">
        {[...blocks].sort((a, b) => toMinutes(a.time || "00:00") - toMinutes(b.time || "00:00")).map((b) => {
          const isAnki = b.kind === "anki";
          const kinds: Kind[] = isAnki ? ["anki"] : EDITABLE_KINDS.filter((k) => k !== "anki");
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
                <button className="icon-btn" type="button" disabled={isAnki && blocks.filter((x) => x.kind === "anki").length === 1}
                  onClick={() => set((bs) => bs.filter((x) => x.id !== b.id))} aria-label={`Remove ${b.name}`}><Trash2 aria-hidden="true" /></button>
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn secondary sm" type="button" onClick={add}><Plus aria-hidden="true" /> Add a block</button>
      {overlaps.size > 0 && <p className="warn">Highlighted blocks overlap. That's allowed, but check it's what you meant.</p>}
      {problems.map((p) => <p key={p} className="warn bad">{p}</p>)}
      <p className="muted small">Points come from the type, not the name or length, so edits can't inflate your score. Changes apply from today; past days keep the plan they had.</p>
    </Modal>
  );
}
