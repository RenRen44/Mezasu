import { addDays, DAY_MS, isoDate, parseIso, startOfDay } from "./dates";
import { versionFor, WEEK0 } from "./plan";
import type { AppState, Block } from "./types";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const ymd = (d: Date) => isoDate(d).replace(/-/g, "");
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Folds lines longer than 75 octets, as the iCalendar spec asks. */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > 74) { out.push(cur); cur = " " + ch; } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

function firstOn(from: Date, weekdays: number[]): Date {
  let d = from;
  for (let i = 0; i < 7; i++, d = addDays(d, 1)) if (weekdays.includes(d.getDay())) return d;
  return from;
}

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function recurring(b: Block, tpl: string, weekdays: number[], from: Date, until: Date, alarm: boolean): string[] {
  if (until < from) return [];
  const start = firstOn(from, weekdays);
  if (start > until) return [];
  const [h, m] = b.time.split(":");
  const endMin = Number(h) * 60 + Number(m) + b.minutes;
  const end = `${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}${String(endMin % 60).padStart(2, "0")}00`;
  const lines = [
    "BEGIN:VEVENT",
    `UID:${b.id}-${tpl}-${ymd(start)}@mezasu`,
    `DTSTAMP:${stamp()}`,
    `DTSTART:${ymd(start)}T${h}${m}00`,
    `DTEND:${ymd(start)}T${end}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${weekdays.map((w) => BYDAY[w]).join(",")};UNTIL=${ymd(until)}T235959`,
    `SUMMARY:${esc(b.kind === "deep" || b.kind === "anki" || b.kind === "review" || b.kind === "reader" || b.kind === "read" || b.kind === "listen" || b.kind === "output" ? `日本語 · ${b.name}` : b.name)}`,
    `DESCRIPTION:${esc(b.detail)}`,
  ];
  if (alarm) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(b.name)}`, "TRIGGER:PT0S", "END:VALARM");
  lines.push("END:VEVENT");
  return lines;
}

function single(id: string, date: Date, time: string | null, title: string, desc: string): string[] {
  const lines = ["BEGIN:VEVENT", `UID:${id}@mezasu`, `DTSTAMP:${stamp()}`];
  if (time) lines.push(`DTSTART:${ymd(date)}T${time.replace(":", "")}00`, `DTEND:${ymd(date)}T${time.replace(":", "")}00`);
  else lines.push(`DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(addDays(date, 1))}`);
  lines.push(`SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(desc)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:PT0S", "END:VALARM", "END:VEVENT");
  return lines;
}

/** Builds a calendar file with the whole study schedule as repeating events with alarms. */
export function buildIcs(state: AppState, today: Date): string {
  const exam = parseIso(state.examDate);
  const t = versionFor(state, isoDate(today));
  const rampEnd = addDays(WEEK0, 14);
  const r = state.ramadan;
  const ranges: [Date, Date][] = [];
  if (r.on && parseIso(r.to) >= today) {
    ranges.push([today, addDays(parseIso(r.from), -1)], [addDays(parseIso(r.to), 1), exam]);
  } else ranges.push([today, exam]);

  const ev: string[] = [];
  ranges.forEach(([from, until], i) => {
    for (const b of t.full) ev.push(...recurring(b, `full${i}`, [1, 2, 3, 4, 6], b.rampUp && from < rampEnd ? rampEnd : from, until, true));
    for (const b of t.friday) ev.push(...recurring(b, `fri${i}`, [5], from, until, true));
    for (const b of t.sunday) ev.push(...recurring(b, `sun${i}`, [0], from, until, true));
  });
  if (r.on && parseIso(r.to) >= today) {
    const from = parseIso(r.from) < today ? today : parseIso(r.from);
    for (const b of t.ramadan) ev.push(...recurring(b, "ramadan", [0, 1, 2, 3, 4, 5, 6], from, parseIso(r.to), true));
  }
  const reg = new Date(2027, 2, 1);
  if (!state.registered && reg >= startOfDay(new Date(Date.now() - DAY_MS))) {
    ev.push(...single("jlpt-register-1", reg, "09:00", "Register for the JLPT today", "July 2027 registration. Check your test centre on jlpt.jp and register this week."));
    ev.push(...single("jlpt-register-2", new Date(2027, 2, 5), "09:00", "Did you register for the JLPT?", "If not, do it today. Deadlines close without warning."));
  }
  ev.push(...single("jlpt-exam", exam, null, "JLPT N4", "Exam day. You've got this."));

  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mezasu//N4 plan//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Mezasu", ...ev, "END:VCALENDAR"]
    .map(fold).join("\r\n") + "\r\n";
}

export function downloadIcs(state: AppState, today: Date) {
  const blob = new Blob([buildIcs(state, today)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mezasu-schedule.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
