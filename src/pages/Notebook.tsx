import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Tick } from "../components/Tick";
import { Seg } from "../components/Seg";
import { useStore } from "../lib/store";
import { parseIso, shortDate } from "../lib/dates";
import { MISTAKE_POINTS } from "../lib/points";

export default function Notebook() {
  const { state, addMistake, toggleMistake, deleteMistake } = useStore();
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<"open" | "reviewed">("open");
  const open = state.mistakes.filter((m) => !m.reviewed);
  const shown = state.mistakes.filter((m) => (filter === "open" ? !m.reviewed : m.reviewed));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Notebook</h1>
          <p>Write down every mistake the moment you make it. Clear them in your Sunday review for +{MISTAKE_POINTS} each.</p>
        </div>
      </header>

      <section className="card" aria-labelledby="nb-title">
        <div className="card-head">
          <h2 id="nb-title">Mistake log</h2>
          <Seg label="Show" value={filter} onChange={setFilter}
            options={[{ id: "open", label: `To review · ${open.length}` }, { id: "reviewed", label: `Reviewed · ${state.mistakes.length - open.length}` }]} />
        </div>
        <form className="add-row" onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (v) { addMistake(v); setText(""); setFilter("open"); } }}>
          <label className="sr-only" htmlFor="nb-input">Something you got wrong</label>
          <input id="nb-input" className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={160} placeholder="e.g. mixed up は and が in relative clauses" autoComplete="off" />
          <button className="btn" type="submit"><Plus aria-hidden="true" /> Add</button>
        </form>
        {shown.length === 0 ? (
          <p className="empty">{filter === "open" ? "Nothing to review. Either you're flawless or you're not writing things down." : "Nothing reviewed yet. Sunday is review day."}</p>
        ) : (
          <ul className="notes">
            {shown.map((m) => (
              <li key={m.id} className={`note${m.reviewed ? " reviewed" : ""}`}>
                <button className="check" type="button" aria-pressed={m.reviewed} aria-label={m.reviewed ? `Mark not reviewed: ${m.text}` : `Mark reviewed: ${m.text}`} onClick={() => toggleMistake(m.id)}>
                  <Tick />
                </button>
                <span className="text">{m.text}</span>
                <span className="date">{shortDate(parseIso(m.added))}</span>
                <button className="icon-btn" type="button" aria-label={`Delete: ${m.text}`} onClick={() => deleteMistake(m.id)}><Trash2 aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
