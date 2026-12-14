# Mezasu · 目指す

Rayyan's tracker for JLPT N4 (July 2027) and a move into cybersecurity. Daily timeline with gym, meals, Japanese and TryHackMe blocks, weigh-ins with a weekly average with a focus timer, a shelf for Minna no Nihongo lessons and TryHackMe path modules, an editable schedule with Friday, Sunday and Ramadan versions, hard-day mode, an editable listening list, kanji of the day, points and ranks, a Sensei who roasts or praises you, a JLPT registration reminder, and reminders on your phone and PC.

Built with Vite, React and TypeScript. It works with no backend: progress saves in the browser until you connect Supabase.

## Run it locally

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).

## 1. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel: **Add New → Project**, import the repo, click **Deploy**. `vercel.json` already sets the build.
3. Open the site on your Android phone in Chrome → menu → **Add to Home screen**. It installs like an app.

## 2. Reminders without any setup

**Settings → Reminders → Calendar file** downloads every study block as repeating events with alarms, plus the JLPT registration reminders (1 and 5 March 2027) and exam day. Import it once at calendar.google.com → Settings → Import & export. Your phone and PC then ring for every block, even with Mezasu closed. Re-download after you edit the schedule.

**Turn on reminders** also sends notifications while Mezasu is open (or in a background tab): one when a block starts, and a nag 45 minutes after it should have ended if it's still unticked.

## 3. Connect Supabase (sync between phone and PC)

1. Create a free Supabase project.
2. SQL editor → run `supabase/schema.sql`.
3. Authentication → URL Configuration: set **Site URL** to your Vercel address.
4. In Vercel → Settings → Environment Variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API). Redeploy.
5. **Before signing in:** Settings → Copy backup, and keep it.
6. Settings → Sync → enter your email → open the link. You're signed in; your browser progress uploads automatically. Sign in on your other device the same way.

## 4. Push notifications when the app is closed

Needs step 3. Push is smarter than the calendar: it skips anything you've already ticked.

1. Generate keys: `npx web-push generate-vapid-keys`.
2. Vercel env: add `VITE_VAPID_PUBLIC_KEY` (the public key). Redeploy.
3. Install the Supabase CLI, then:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase secrets set VAPID_PUBLIC_KEY=<public> VAPID_PRIVATE_KEY=<private> VAPID_SUBJECT=mailto:<your email>
   supabase functions deploy send-reminders
   ```
4. Open `supabase/cron.sql`, replace `<PROJECT_REF>` and `<SERVICE_ROLE_KEY>` (Project Settings → API), run it in the SQL editor. It runs the sender every 5 minutes.
5. On each device: Settings → Reminders → **Turn on reminders**, then **Send a test**.

## Where things live

| Path | What it is |
| --- | --- |
| `src/lib/plan.ts` | Phases, the 30 weekly Japanese + security goals, food targets, lesson pace, default schedules, points per block type |
| `src/lib/books.ts` | Book and lesson tracking |
| `src/lib/points.ts` | Ledger: points, bonuses, penalties, ranks, coding hours |
| `src/lib/describe.ts` | Live task details and what Sensei says |
| `src/lib/content.ts` | Sensei's lines, kanji list, resources |
| `src/lib/reminders.ts` | Notifications, push subscription, reminder queue |
| `src/lib/ics.ts` | Calendar file |
| `src/lib/store.tsx` | App state and every action |
| `src/lib/storage/` | Storage: browser, Claude artifact, Supabase |
| `src/pages/` | Today, Journey, Shelf, Progress, Notebook, Settings |
| `src/components/` | Timer, celebration, schedule editor, animated ring, tick, segmented control, modal |
| `src/styles/app.css` | Design tokens and all styles, light and dark |
| `supabase/` | Database schema, cron job and the push function |

Schedule edits in the app apply from that day forward, so past points never change. Old saves from the first version load automatically.

## v3 (Dec 2026)

New plan from 10 Dec 2026: N5 redo, N4 by July 2027, security track in the sharpest hours, gym and meals as blocks, weigh-ins on Progress, and a new printed-paper look with a daruma Sensei. Old saves load: their lesson and week ticks move to `legacy` in the backup (nothing is deleted) and schedule edits from the old plan are ignored.

## v4 look

Cream "picnic" theme with your stickers. Stickers live in `src/assets/stickers` (calm, worried, love, study, eat) and are wired up in `src/components/Sticker.tsx`. To swap one, drop in a transparent PNG/WebP with the same name and update the import if the extension differs.

## Adjusting a single day

Plans slip. On **Today**, above the timeline:

- **Running late? +15m / +30m / +1h** moves every block you haven't ticked and that hasn't finished yet later, for today only.
- **Adjust today** (or yesterday) opens an editor for just that day: move, resize, rename or retype blocks, skip one (it shows under "Skipped today" so you can put it back), or add one. Ticked blocks are locked.
- **Back to plan** throws away that day's changes.

The weekly schedule (Settings → Edit schedule) never changes from here. Day edits live in `dayEdits` in the backup. A hard day still wins over an edit; switch hard mode off and the edit comes back.

Points stay honest: points come from a block's type, so moving and resizing changes nothing. A day can never count for more than its plan, and the +25 full-day bonus needs the plan's full worth of work, so skipping a block costs that block's points and the bonus. Reminders (in-app and push) follow the new times.
