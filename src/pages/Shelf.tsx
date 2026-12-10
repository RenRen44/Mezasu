import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Headphones, Pencil, Plus, Trash2 } from "lucide-react";
import { useStore } from "../lib/store";
import { bookStats, currentLesson, lessonLog, lessonNumbers, masteredOn, STEP_LABEL, stepHint, stepLabel, trackOf } from "../lib/books";
import { pace } from "../lib/describe";
import { RESOURCES, TYPE_GLYPH, type Resource } from "../lib/content";
import { uid, type Book, type Listen, type Step } from "../lib/types";
import { Ring } from "../components/Ring";
import { Seg } from "../components/Seg";
import { Tick } from "../components/Tick";
import { Modal } from "../components/Modal";

type Tab = "books" | "listening" | "resources";

export default function Shelf() {
  const [tab, setTab] = useState<Tab>("books");
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Shelf</h1>
          <p>Your books lesson by lesson, what you listen to, and everything else the plan uses.</p>
        </div>
        <Seg label="Section" value={tab} onChange={setTab} options={[{ id: "books", label: "Books" }, { id: "listening", label: "Listening" }, { id: "resources", label: "Resources" }]} />
      </header>
      <div className="route" key={tab}>
        {tab === "books" && <Books />}
        {tab === "listening" && <Listening />}
        {tab === "resources" && <Resources />}
      </div>
    </div>
  );
}

/* ── books ───────────────────────────────────────── */

const SPINES = ["var(--accent)", "var(--peach)", "var(--sage)", "var(--ink-2)"];

function Books() {
  const { state, today, toggleStep, saveBook } = useStore();
  const cur = currentLesson(state);
  const [openId, setOpenId] = useState<string>(cur?.book.id ?? state.books[0]?.id ?? "");
  const [editing, setEditing] = useState<Book | null>(null);
  const book = state.books.find((b) => b.id === openId) ?? state.books[0];
  const [sel, setSel] = useState<number>(cur && cur.book.id === book?.id ? cur.lesson : book?.first ?? 1);
  const p = pace(state, today);
  const bookCur = book ? currentLesson({ ...state, books: [book] }, trackOf(book)) : null;

  const open = (b: Book) => {
    setOpenId(b.id);
    const c = currentLesson({ ...state, books: [b] }, trackOf(b));
    setSel(c?.lesson ?? b.first);
  };

  return (
    <div className="stack">
      {p && (
        <section className="card pace" aria-label="Pace">
          <div><span className="eyebrow">Minna no Nihongo pace</span><b>{p.mastered}<small> / 50 lessons</small></b></div>
          <div className="pace-bar" aria-hidden="true">
            <i className="exp" style={{ width: `${(p.expected / 50) * 100}%` }} />
            <i className="got" style={{ width: `${(p.mastered / 50) * 100}%` }} />
          </div>
          <span className={`tag ${p.behind ? "accent" : "good"}`}>{p.behind ? `${p.behind} behind · plan says ${p.expected} by now` : p.expected ? `On pace · plan says ${p.expected} by now` : "Week 1 · lessons 1–4 this week"}</span>
        </section>
      )}

      <div className="books">
        {state.books.map((b, i) => {
          const st = bookStats(state, b);
          return (
            <article key={b.id} className={`book${b.id === book?.id ? " open" : ""}${b.owned ? "" : " missing"}`}>
              <button className="book-main" type="button" onClick={() => open(b)} aria-pressed={b.id === book?.id}>
                <span className="spine" style={{ ["--spine" as string]: trackOf(b) === "sec" ? "var(--blue)" : SPINES[i % SPINES.length] }} aria-hidden="true"><span>{b.short}</span></span>
                <span className="book-info">
                  <b>{b.title}</b>
                  <span>{b.note || `${b.count} ${b.unit.toLowerCase()}s`}</span>
                  <span className="book-count">{st.mastered}/{st.total} mastered</span>
                </span>
                <Ring size={52} stroke={4} progress={st.mastered / st.total} className="ring sm"><span className="ring-pct">{Math.round((st.mastered / st.total) * 100)}%</span></Ring>
              </button>
              <div className="book-foot">
                {b.owned ? <span className="tag good">On your shelf</span> : (
                  <button className="btn secondary sm" type="button" onClick={() => saveBook({ ...b, owned: true })}>I have it now</button>
                )}
                <button className="icon-btn" type="button" onClick={() => setEditing(b)} aria-label={`Edit ${b.title}`}><Pencil aria-hidden="true" /></button>
              </div>
            </article>
          );
        })}
        <button className="book add" type="button" onClick={() => setEditing({ id: uid(), title: "", short: "", unit: "Chapter", first: 1, count: 10, steps: ["read", "work", "review"], owned: true })}>
          <Plus aria-hidden="true" /> Add a book
        </button>
      </div>

      {book && (
        <section className="card lessons" aria-labelledby="lessons-title">
          <div className="card-head">
            <h2 id="lessons-title">{book.title}</h2>
            <span className="muted small">Tap a {book.unit.toLowerCase()}, then tick each step</span>
          </div>
          <div className="lesson-grid" role="group" aria-label={`${book.unit}s`}>
            {lessonNumbers(book).map((n) => {
              const log = lessonLog(state, book.id, n);
              const done = !!masteredOn(state, book, n);
              return (
                <button key={n} type="button" className={`ltile${done ? " done" : ""}${bookCur?.lesson === n ? " current" : ""}`} aria-pressed={sel === n} onClick={() => setSel(n)}
                  aria-label={`${book.unit} ${n}${done ? ", mastered" : ""}`}>
                  <b>{n}</b>
                  <span className="pips" aria-hidden="true">{book.steps.map((s) => <i key={s} className={log[s] ? "on" : ""} />)}</span>
                </button>
              );
            })}
          </div>
          <div className="lesson-detail" key={`${book.id}-${sel}`}>
            <div className="ld-head">
              <span className="lesson-n"><small>{book.unit}</small>{sel}</span>
              <p className="muted small">{masteredOn(state, book, sel) ? (trackOf(book) === "sec" ? "Done. Your notes are the proof." : "Mastered. Keep it in Anki and move on.") : !book.owned ? (trackOf(book) === "sec" ? "Tick “I have it now” when you start this path." : "Tick “I have it now” when the book arrives.") : trackOf(book) === "sec" ? "Do every room, then write the notes in your own words." : "Read it, drill it in the workbook, then review your mistakes."}</p>
            </div>
            <div className="step-rows">
              {book.steps.map((s: Step) => {
                const on = lessonLog(state, book.id, sel)[s];
                return (
                  <button key={s} type="button" className="step-row" aria-pressed={!!on} onClick={() => toggleStep(book, sel, s)}>
                    <span className="check"><Tick /></span>
                    <span><b>{stepLabel(book, s)}</b><span>{stepHint(book, s)}</span></span>
                    <span className="mono small">{on ? on.slice(5).replace("-", "/") : ""}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {editing && <BookEditor book={editing} onClose={() => setEditing(null)} onSaved={(b) => open(b)} />}
    </div>
  );
}

function BookEditor({ book, onClose, onSaved }: { book: Book; onClose(): void; onSaved(b: Book): void }) {
  const { state, saveBook, deleteBook } = useStore();
  const [b, setB] = useState<Book>(book);
  const [armed, setArmed] = useState(false);
  const exists = state.books.some((x) => x.id === book.id);
  const valid = b.title.trim() && b.count >= 1 && b.count <= 200 && b.first >= 0 && b.steps.length > 0;
  const toggle = (s: Step) => setB((x) => ({ ...x, steps: x.steps.includes(s) ? x.steps.filter((y) => y !== s) : (["read", "work", "review"] as Step[]).filter((y) => y === s || x.steps.includes(y)) }));
  const save = () => { const out = { ...b, title: b.title.trim(), short: (b.short || b.title).trim().slice(0, 10) }; saveBook(out); onSaved(out); onClose(); };
  return (
    <Modal title={exists ? "Edit book" : "Add a book"} onClose={onClose}
      footer={<>
        {exists && (armed
          ? <button className="btn danger sm" type="button" onClick={() => { deleteBook(b.id); onClose(); }}><Trash2 aria-hidden="true" /> Delete it and its ticks</button>
          : <button className="btn quiet sm" type="button" onClick={() => setArmed(true)}><Trash2 aria-hidden="true" /> Delete</button>)}
        <span className="spacer" />
        <button className="btn secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="btn" type="button" disabled={!valid} onClick={save}>Save</button>
      </>}>
      <div className="form-grid">
        <label className="span-2"><span>Title</span><input className="field" value={b.title} maxLength={60} onChange={(e) => setB({ ...b, title: e.target.value })} placeholder="e.g. Shin Kanzen Master N3 Grammar" /></label>
        <label><span>Short name</span><input className="field" value={b.short} maxLength={10} onChange={(e) => setB({ ...b, short: e.target.value })} placeholder="Sou N4" /></label>
        <label><span>Called</span>
          <select className="field" value={b.unit} onChange={(e) => setB({ ...b, unit: e.target.value })}>
            {["Lesson", "Chapter", "Unit", "Section"].map((u) => <option key={u}>{u}</option>)}
          </select>
        </label>
        <label><span>First number</span><input className="field" type="number" min={0} value={b.first} onChange={(e) => setB({ ...b, first: Number(e.target.value) })} /></label>
        <label><span>How many</span><input className="field" type="number" min={1} max={200} value={b.count} onChange={(e) => setB({ ...b, count: Number(e.target.value) })} /></label>
        <label className="span-2"><span>Note</span><input className="field" value={b.note ?? ""} maxLength={60} onChange={(e) => setB({ ...b, note: e.target.value })} placeholder="Optional" /></label>
        <fieldset className="span-2">
          <legend>Steps per {b.unit.toLowerCase()}</legend>
          <div className="chips">
            {(["read", "work", "review"] as Step[]).map((s) => <button key={s} type="button" className="chip" aria-pressed={b.steps.includes(s)} onClick={() => toggle(s)}>{STEP_LABEL[s]}</button>)}
          </div>
        </fieldset>
        <label className="span-2 inline"><input type="checkbox" checked={b.owned} onChange={(e) => setB({ ...b, owned: e.target.checked })} /> I have this book</label>
      </div>
    </Modal>
  );
}

/* ── listening ───────────────────────────────────── */

function Listening() {
  const { state, setNowListening, moveListen, deleteListen } = useStore();
  const [editing, setEditing] = useState<Listen | null>(null);
  return (
    <section className="card" aria-labelledby="listen-title">
      <div className="card-head">
        <div className="head-stack"><h2 id="listen-title">Listening</h2><span className="muted small">“Now playing” shows on your gym block, so there's nothing to decide at 10:30.</span></div>
        <button className="btn sm" type="button" onClick={() => setEditing({ id: uid(), name: "", url: "", note: "", level: "" })}><Plus aria-hidden="true" /> Add</button>
      </div>
      {state.listening.length === 0 ? <p className="empty">Nothing here yet. Add a podcast, channel or album.</p> : (
        <ul className="listen-list">
          {state.listening.map((l, i) => {
            const now = state.nowListening === l.id;
            return (
              <li key={l.id} className={`listen${now ? " now" : ""}`}>
                <button className="now-btn" type="button" aria-pressed={now} onClick={() => setNowListening(l.id)} aria-label={now ? `${l.name} is now playing` : `Set ${l.name} as now playing`}>
                  <Headphones aria-hidden="true" />
                </button>
                <div className="listen-body">
                  <b>{l.name}{now && <span className="tag accent">now playing</span>}</b>
                  <span>{[l.level, l.note].filter(Boolean).join(" · ")}</span>
                </div>
                <div className="listen-actions">
                  {l.url && <a className="icon-btn" href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.name}`}><ExternalLink aria-hidden="true" /></a>}
                  <button className="icon-btn" type="button" onClick={() => moveListen(l.id, -1)} disabled={i === 0} aria-label={`Move ${l.name} up`}><ArrowUp aria-hidden="true" /></button>
                  <button className="icon-btn" type="button" onClick={() => moveListen(l.id, 1)} disabled={i === state.listening.length - 1} aria-label={`Move ${l.name} down`}><ArrowDown aria-hidden="true" /></button>
                  <button className="icon-btn" type="button" onClick={() => setEditing(l)} aria-label={`Edit ${l.name}`}><Pencil aria-hidden="true" /></button>
                  <button className="icon-btn" type="button" onClick={() => deleteListen(l.id)} aria-label={`Delete ${l.name}`}><Trash2 aria-hidden="true" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <ListenEditor item={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function ListenEditor({ item, onClose }: { item: Listen; onClose(): void }) {
  const { state, saveListen } = useStore();
  const [l, setL] = useState<Listen>(item);
  const exists = state.listening.some((x) => x.id === item.id);
  const urlOk = !l.url.trim() || /^https?:\/\/\S+$/.test(l.url.trim());
  return (
    <Modal title={exists ? "Edit listening" : "Add listening"} onClose={onClose}
      footer={<>
        <span className="spacer" />
        <button className="btn secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="btn" type="button" disabled={!l.name.trim() || !urlOk} onClick={() => { saveListen({ ...l, name: l.name.trim(), url: l.url.trim() }); onClose(); }}>Save</button>
      </>}>
      <div className="form-grid">
        <label className="span-2"><span>Name</span><input className="field" value={l.name} maxLength={60} onChange={(e) => setL({ ...l, name: e.target.value })} placeholder="e.g. YUYUの日本語Podcast" /></label>
        <label className="span-2"><span>Link</span><input className="field" value={l.url} onChange={(e) => setL({ ...l, url: e.target.value })} placeholder="https://… (Spotify, YouTube, anything)" inputMode="url" aria-invalid={!urlOk} /></label>
        {!urlOk && <p className="warn bad span-2">Links start with https://</p>}
        <label><span>Level</span><input className="field" value={l.level} maxLength={12} onChange={(e) => setL({ ...l, level: e.target.value })} placeholder="N5–N4" /></label>
        <label><span>Note</span><input className="field" value={l.note} maxLength={80} onChange={(e) => setL({ ...l, note: e.target.value })} placeholder="Why it's here" /></label>
      </div>
    </Modal>
  );
}

/* ── resources ───────────────────────────────────── */

const TYPES: ("All" | Resource["type"])[] = ["All", "Textbook", "Grammar", "Vocab & kanji", "Reading", "Mock tests", "Dictionary"];

function Resources() {
  const [type, setType] = useState<(typeof TYPES)[number]>("All");
  const list = RESOURCES.filter((r) => type === "All" || r.type === type);
  return (
    <div className="stack">
      <div className="chips" role="group" aria-label="Filter by type">
        {TYPES.map((t) => <button key={t} className="chip" type="button" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
      </div>
      <section className="card" aria-label="Resources">
        <ul className="res-list">
          {list.map((r) => (
            <li key={r.name} className="res">
              <span className="glyph" aria-hidden="true">{TYPE_GLYPH[r.type]}</span>
              <div style={{ minWidth: 0 }}>
                <div className="name">{r.name}{r.have && <span className="tag good">have it</span>}</div>
                <div className="use">{r.use}</div>
              </div>
              <span className="lvl">{r.level}</span>
              <span className="cost"><span className={`tag ${r.cost === "Free" ? "good" : r.cost === "Paid" ? "accent" : "peach"}`}>{r.cost}</span></span>
              {r.url ? <a className="icon-btn link" href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${r.name}`}><ExternalLink aria-hidden="true" /></a> : <span />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
