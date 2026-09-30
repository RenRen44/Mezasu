// Supabase Edge Function: sends due reminders as web push notifications.
// Deploy:  supabase functions deploy send-reminders
// Secrets: supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

interface Row { user_id: string; key: string; title: string; body: string; day: string; task_id: string | null }
interface Sub { endpoint: string; user_id: string; p256dh: string; auth: string }

Deno.serve(async (req) => {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (req.headers.get("Authorization") !== `Bearer ${serviceKey}`) return new Response("Unauthorized", { status: 401 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);

  const now = new Date();
  const { data: due, error } = await db.from("reminders").select("user_id,key,title,body,day,task_id")
    .eq("sent", false).lte("fire_at", now.toISOString())
    .gte("fire_at", new Date(now.getTime() - 30 * 60_000).toISOString()) // never send a stale backlog
    .limit(500);
  if (error) return new Response(error.message, { status: 500 });
  const rows = (due ?? []) as Row[];
  if (!rows.length) return Response.json({ sent: 0 });

  const users = [...new Set(rows.map((r) => r.user_id))];
  const [{ data: states }, { data: subs }] = await Promise.all([
    db.from("tracker_state").select("user_id,data").in("user_id", users),
    db.from("push_subscriptions").select("endpoint,user_id,p256dh,auth").in("user_id", users),
  ]);
  const stateOf = new Map((states ?? []).map((s: { user_id: string; data: { days?: Record<string, Record<string, boolean>>; registered?: boolean } }) => [s.user_id, s.data]));

  let sent = 0;
  for (const r of rows) {
    const data = stateOf.get(r.user_id);
    const done = r.task_id ? !!data?.days?.[r.day]?.[r.task_id] : r.key.endsWith(":register") && !!data?.registered;
    if (!done) {
      for (const s of ((subs ?? []) as Sub[]).filter((x) => x.user_id === r.user_id)) {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ title: r.title, body: r.body, tag: r.key }),
            { TTL: 1800 },
          );
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        }
      }
    }
    await db.from("reminders").update({ sent: true }).eq("user_id", r.user_id).eq("key", r.key);
  }
  return Response.json({ sent });
});
