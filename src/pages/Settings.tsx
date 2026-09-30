import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, CalendarArrowDown, Copy, LogOut, Mail, RotateCcw, Upload } from "lucide-react";
import { useStore } from "../lib/store";
import { isoDate } from "../lib/dates";
import { DECEMBER_EXAM } from "../lib/plan";
import { defaultState, normalize, type ThemePref, type Tone } from "../lib/types";
import { downloadIcs } from "../lib/ics";
import { enableNotifications, notifySupported, registerSW, subscribePush } from "../lib/reminders";
import { currentUser, sendMagicLink, signOut, supabaseConfigured } from "../lib/supabase";
import { Seg } from "../components/Seg";

const TONES: { id: Tone; name: string; hint: string }[] = [
  { id: "soft", name: "Gentle", hint: "Kind nudges" },
  { id: "tough", name: "Tough", hint: "Tough love" },
  { id: "savage", name: "Savage", hint: "No mercy" },
];

export default function Settings() {
  const { state, update, backend, toast, today } = useStore();
  const [backup, setBackup] = useState("");
  const [armed, setArmed] = useState(false);
  const [perm, setPerm] = useState<string>(notifySupported() ? Notification.permission : "unsupported");
  const [email, setEmail] = useState("");
  const [user, setUser] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const armTimer = useRef<number>();
  useEffect(() => () => clearTimeout(armTimer.current), []);
  useEffect(() => { if (supabaseConfigured) currentUser().then((u) => setUser(u?.email ?? null)).catch(() => {}); }, []);

  const copyBackup = async () => {
    const text = JSON.stringify(state);
    setBackup(text);
    update((s) => ({ ...s, lastBackup: isoDate(new Date()) }));
    try { await navigator.clipboard.writeText(text); toast("Backup copied. Keep it somewhere safe.", "good"); }
    catch { toast("Backup is in the box below. Select it and copy."); }
  };
  const restore = () => {
    try {
      const data = JSON.parse(backup);
      if (!data || typeof data.days !== "object") throw new Error();
      update(() => normalize(data));
      toast("Backup restored.", "good");
    } catch { toast("That isn't a Mezasu backup. Paste the whole text and try again.", "bad"); }
  };
  const reset = () => {
    if (!armed) { setArmed(true); armTimer.current = window.setTimeout(() => setArmed(false), 4000); return; }
    clearTimeout(armTimer.current); setArmed(false);
    update((s) => ({ ...defaultState(), name: s.name, tone: s.tone, theme: s.theme, examDate: s.examDate, ramadan: s.ramadan, books: s.books, listening: s.listening, nowListening: s.nowListening, schedules: s.schedules, reminders: s.reminders }));
    toast("Fresh start. Make it count.");
  };

  const turnOn = async () => {
    const p = await enableNotifications();
    setPerm(p);
    if (p === "granted") {
      update((s) => ({ ...s, reminders: true }));
      const msg = await subscribePush().catch(() => "In-app reminders are on.");
      toast(msg.startsWith("Push is on") ? msg : `Reminders on while Mezasu is open. ${msg}`, "good");
    } else if (p === "denied") toast("Notifications are blocked. Allow them in your browser's site settings.", "bad");
    else if (p === "unsupported") toast("This browser can't show notifications. Use the calendar file instead.", "bad");
  };
  const test = async () => {
    const reg = await registerSW();
    const body = "This is what a reminder looks like. Now go study.";
    try { if (reg) await reg.showNotification("Mezasu", { body, icon: "./icon-192.png" }); else new Notification("Mezasu", { body }); }
    catch { toast("Couldn't show a notification here. It works once the app is deployed.", "bad"); }
  };

  const sendLink = async () => {
    setSending(true);
    try { await sendMagicLink(email.trim()); toast("Check your email for the sign-in link.", "good"); }
    catch (e) { toast((e as Error).message || "Couldn't send the link.", "bad"); }
    finally { setSending(false); }
  };

  const exam = state.examDate;
  return (
    <div className="page">
      <header className="page-head"><div><h1>Settings</h1><p>Make it yours.</p></div></header>
      <section className="card settings">
        <div className="set-row">
          <div><h3><label htmlFor="s-name">Your name</label></h3><p>Used in greetings.</p></div>
          <div className="set-control"><input id="s-name" className="field" maxLength={30} value={state.name} onChange={(e) => update((s) => ({ ...s, name: e.target.value || "friend" }))} /></div>
        </div>
        <div className="set-row">
          <div><h3 id="tone-l">Sensei's tone</h3><p>How hard should Sensei go when you slack off?</p></div>
          <div className="set-control">
            <div className="tone" role="group" aria-labelledby="tone-l">
              {TONES.map((t) => (
                <button key={t.id} type="button" aria-pressed={state.tone === t.id} onClick={() => update((s) => ({ ...s, tone: t.id }))}><b>{t.name}</b><span>{t.hint}</span></button>
              ))}
            </div>
          </div>
        </div>
        <div className="set-row">
          <div><h3>Appearance</h3><p>System follows your device.</p></div>
          <div className="set-control">
            <Seg label="Appearance" value={state.theme} onChange={(v: ThemePref) => update((s) => ({ ...s, theme: v }))}
              options={[{ id: "system", label: "System" }, { id: "light", label: "Light" }, { id: "dark", label: "Dark" }]} className="fit" />
          </div>
        </div>
        <div className="set-row">
          <div><h3><label htmlFor="s-exam">Exam</label></h3><p>The JLPT is on the first Sunday of July and December.</p></div>
          <div className="set-control">
            <Seg label="Exam sitting" value={exam === DECEMBER_EXAM ? "dec" : exam === "2027-07-04" ? "jul" : ("custom" as "jul" | "dec" | "custom")}
              onChange={(v) => update((s) => ({ ...s, examDate: v === "dec" ? DECEMBER_EXAM : "2027-07-04" }))}
              options={[{ id: "jul", label: "July · 4 Jul 2027" }, { id: "dec", label: "December · 5 Dec 2027" }]} className="fit" />
            <input id="s-exam" className="field narrow" type="date" value={exam} onChange={(e) => e.target.value && update((s) => ({ ...s, examDate: e.target.value }))} />
            <label className="inline"><input type="checkbox" checked={state.registered} onChange={(e) => update((s) => ({ ...s, registered: e.target.checked }))} /> I've registered for this sitting</label>
          </div>
        </div>
        <div className="set-row">
          <div><h3>Ramadan</h3><p>A lighter set, right after Fajr. Dates are estimates, so adjust once the moon is sighted.</p></div>
          <div className="set-control">
            <label className="inline"><input type="checkbox" checked={state.ramadan.on} onChange={(e) => update((s) => ({ ...s, ramadan: { ...s.ramadan, on: e.target.checked } }))} /> Use Ramadan pace</label>
            <div className="date-pair">
              <label><span>From</span><input className="field" type="date" value={state.ramadan.from} disabled={!state.ramadan.on} onChange={(e) => e.target.value && update((s) => ({ ...s, ramadan: { ...s.ramadan, from: e.target.value } }))} /></label>
              <label><span>To</span><input className="field" type="date" value={state.ramadan.to} min={state.ramadan.from} disabled={!state.ramadan.on} onChange={(e) => e.target.value && update((s) => ({ ...s, ramadan: { ...s.ramadan, to: e.target.value } }))} /></label>
            </div>
          </div>
        </div>
        <div className="set-row">
          <div><h3>Reminders</h3><p>Phone and PC. The calendar file works even when Mezasu is closed; notifications nag only if a task is still unticked.</p></div>
          <div className="set-control">
            <span className="where"><i className={state.reminders && perm === "granted" ? "" : "off"} aria-hidden="true" /> Notifications: <b>{state.reminders && perm === "granted" ? "on" : perm === "denied" ? "blocked in this browser" : perm === "unsupported" ? "not supported here" : "off"}</b></span>
            <div className="btn-row">
              {state.reminders && perm === "granted" ? (
                <>
                  <button className="btn secondary sm" type="button" onClick={test}><Bell aria-hidden="true" /> Send a test</button>
                  <button className="btn quiet sm" type="button" onClick={() => update((s) => ({ ...s, reminders: false }))}><BellOff aria-hidden="true" /> Turn off</button>
                </>
              ) : (
                <button className="btn sm" type="button" onClick={turnOn}><Bell aria-hidden="true" /> Turn on reminders</button>
              )}
              <button className="btn secondary sm" type="button" onClick={() => { downloadIcs(state, today); toast("Calendar file downloaded. Import it into Google Calendar once.", "good"); }}>
                <CalendarArrowDown aria-hidden="true" /> Calendar file
              </button>
            </div>
            <p className="muted small">Import the file at calendar.google.com → Settings → Import. It includes every block, the JLPT registration reminders on 1 and 5 March, and exam day. Re-download it if you change your schedule.</p>
          </div>
        </div>
        <div className="set-row">
          <div><h3>Sync</h3><p>Keep progress on every device and turn on push when the app is closed.</p></div>
          <div className="set-control">
            <span className="where"><i className={backend === "This browser" ? "off" : ""} aria-hidden="true" /> Saved to: <b>{backend}</b></span>
            {!supabaseConfigured ? (
              <p className="muted small">Not connected yet. Once the site is on Vercel with Supabase keys added (see the README), you sign in here.</p>
            ) : user ? (
              <div className="btn-row"><span className="small">Signed in as <b>{user}</b></span><button className="btn quiet sm" type="button" onClick={async () => { await signOut(); location.reload(); }}><LogOut aria-hidden="true" /> Sign out</button></div>
            ) : (
              <form className="add-row" onSubmit={(e) => { e.preventDefault(); if (email.includes("@")) sendLink(); }}>
                <label className="sr-only" htmlFor="s-email">Email</label>
                <input id="s-email" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
                <button className="btn sm" type="submit" disabled={sending || !email.includes("@")}><Mail aria-hidden="true" /> Send link</button>
              </form>
            )}
          </div>
        </div>
        <div className="set-row">
          <div><h3>Backup</h3><p>Move progress between devices by hand. Do this weekly until sync is on.</p></div>
          <div className="set-control">
            {state.lastBackup && <span className="muted small">Last backup: {state.lastBackup}</span>}
            <label className="sr-only" htmlFor="s-backup">Backup text</label>
            <textarea id="s-backup" className="field" spellCheck={false} value={backup} onChange={(e) => setBackup(e.target.value)} placeholder="Paste a backup here, then Restore" />
            <div className="btn-row">
              <button className="btn secondary sm" type="button" onClick={copyBackup}><Copy aria-hidden="true" /> Copy backup</button>
              <button className="btn secondary sm" type="button" onClick={restore} disabled={!backup.trim()}><Upload aria-hidden="true" /> Restore</button>
            </div>
          </div>
        </div>
        <div className="set-row">
          <div><h3>Reset</h3><p>Erases every tick, goal, lesson and note. Settings, books and schedule stay.</p></div>
          <div className="set-control"><div className="btn-row"><button className="btn danger sm" type="button" onClick={reset}><RotateCcw aria-hidden="true" /> {armed ? "Tap again to erase everything" : "Reset progress"}</button></div></div>
        </div>
      </section>
    </div>
  );
}
