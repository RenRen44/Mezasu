import { useEffect, useRef } from "react";
import { addDays, isoDate, toMinutes } from "./dates";
import { isStudy, REG_OPEN } from "./plan";
import { describeTasks } from "./describe";
import { fillLine, LINES, seeded } from "./content";
import { getSupabase, supabaseConfigured, vapidPublicKey } from "./supabase";
import type { AppState } from "./types";

/* ─────────────────────────────────────────────────────────────
   Two layers of reminders:
   1. In-app: while Mezasu is open (even in a background tab), it
      pings you when a block starts and nags 45 minutes after it
      should have ended if it's still unticked.
   2. Push: once Supabase is set up, the app queues the next few
      days of reminders in the database and a scheduled function
      sends them to your phone and PC even when the app is closed.
      It skips anything you've already ticked.
   ───────────────────────────────────────────────────────────── */

export const notifySupported = () => typeof window !== "undefined" && "Notification" in window;
export const pushSupported = () => notifySupported() && "serviceWorker" in navigator && "PushManager" in window;

export async function registerSW(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try { return await navigator.serviceWorker.register("./sw.js"); } catch { return null; }
}

export async function enableNotifications(): Promise<NotificationPermission | "unsupported"> {
  if (!notifySupported()) return "unsupported";
  const p = await Notification.requestPermission();
  if (p === "granted") await registerSW();
  return p;
}

async function show(title: string, body: string, tag: string) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) { await reg.showNotification(title, { body, tag, icon: "./icon-192.png", badge: "./icon-192.png" }); return; }
  } catch { /* fall through */ }
  try { new Notification(title, { body, tag, icon: "./icon-192.png" }); } catch { /* blocked */ }
}

const SENT_KEY = "mezasu-notified";
function sentSet(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(SENT_KEY) || "[]")); } catch { return new Set(); }
}
function markSent(set: Set<string>, key: string) {
  set.add(key);
  try { localStorage.setItem(SENT_KEY, JSON.stringify([...set].slice(-200))); } catch { /* ok */ }
}

export interface Reminder { key: string; at: Date; title: string; body: string; date: string; taskId: string | null }

/** Every reminder for one day: a start ping and a late nag per task, plus the JLPT registration days. */
export function remindersFor(d: Date, state: AppState): Reminder[] {
  const iso = isoDate(d);
  const out: Reminder[] = [];
  const at = (min: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(min / 60), min % 60);
  for (const t of describeTasks(d, state)) {
    const start = toMinutes(t.time);
    out.push({ key: `${iso}:${t.id}:${t.time}:start`, at: at(start), title: `${t.name} · now`, body: t.detail, date: iso, taskId: t.id });
    if (isStudy(t)) {
      const pool = LINES[state.tone].overdue;
      const line = fillLine(pool[seeded(iso + t.id) % pool.length], { task: t.name, time: t.time });
      out.push({ key: `${iso}:${t.id}:${t.time}-${t.minutes}:late`, at: at(start + t.minutes + 45), title: `${t.name} isn't ticked`, body: line, date: iso, taskId: t.id });
    }
  }
  if (!state.registered && d >= REG_OPEN && d <= addDays(REG_OPEN, 30)) {
    out.push({ key: `${iso}:register`, at: at(9 * 60), title: "Register for the JLPT", body: "Registration for July is open. Check jlpt.jp and your test centre, then tick it off in Mezasu.", date: iso, taskId: null });
  }
  return out;
}

/** In-app reminders. Runs every 30 seconds while the app is open. */
export function useInAppReminders(state: AppState) {
  const ref = useRef(state);
  ref.current = state;
  useEffect(() => {
    if (!state.reminders || !notifySupported()) return;
    const tick = () => {
      if (Notification.permission !== "granted") return;
      const s = ref.current;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const sent = sentSet();
      const log = s.days[isoDate(today)] ?? {};
      for (const r of remindersFor(today, s)) {
        if (sent.has(r.key)) continue;
        const age = now.getTime() - r.at.getTime();
        if (age < 0 || age > 20 * 60_000) continue; // only fire near the time, never a backlog
        if (r.taskId && log[r.taskId]) { markSent(sent, r.key); continue; }
        markSent(sent, r.key);
        show(r.title, r.body, r.key);
      }
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [state.reminders]);
}

/* ── push (needs Supabase) ─────────────────────────── */

function b64ToUint8(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Subscribes this device to push and saves it. Returns a message to show. */
export async function subscribePush(): Promise<string> {
  if (!supabaseConfigured) return "Push needs Supabase. In-app reminders are on.";
  if (!vapidPublicKey) return "Add VITE_VAPID_PUBLIC_KEY (see README) to turn on push.";
  if (!pushSupported()) return "This browser can't do push. In-app reminders are on.";
  const sb = await getSupabase();
  const { data } = await sb!.auth.getSession();
  const user = data.session?.user;
  if (!user) return "Sign in under Sync first, then turn reminders on again.";
  const reg = await registerSW();
  if (!reg) return "Couldn't start the service worker.";
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(vapidPublicKey) });
  const json = sub.toJSON();
  const { error } = await sb!.from("push_subscriptions").upsert({
    endpoint: json.endpoint, user_id: user.id, p256dh: json.keys?.p256dh, auth: json.keys?.auth,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone, device: navigator.userAgent.slice(0, 120),
  });
  if (error) return "Couldn't save this device for push. Check the Supabase tables.";
  return "Push is on for this device.";
}

/** Keeps the next three days of reminders queued in Supabase. Safe to call often. */
export function usePushQueue(state: AppState, enabled: boolean) {
  const timer = useRef<number>();
  const sig = JSON.stringify([state.schedules, state.dayEdits, state.hard, state.ramadan, state.registered, state.tone, state.nowListening, state.lessons]);
  useEffect(() => {
    if (!enabled || !supabaseConfigured || !state.reminders) return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const sb = await getSupabase();
      const { data } = await sb!.auth.getSession();
      const user = data.session?.user;
      if (!user) return;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const rows = [0, 1, 2].flatMap((i) => remindersFor(addDays(today, i), state))
        .filter((r) => r.at > now)
        .map((r) => ({ user_id: user.id, key: r.key, fire_at: r.at.toISOString(), title: r.title, body: r.body, day: r.date, task_id: r.taskId }));
      await sb!.from("reminders").delete().eq("user_id", user.id).eq("sent", false).gt("fire_at", now.toISOString());
      if (rows.length) await sb!.from("reminders").upsert(rows, { onConflict: "user_id,key" });
    }, 2000);
    return () => clearTimeout(timer.current);
  }, [sig, enabled, state.reminders]); // eslint-disable-line react-hooks/exhaustive-deps
}
