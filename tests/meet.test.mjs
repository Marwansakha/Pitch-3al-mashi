import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSchedule, blockForEvent } from "../netlify/functions/lib/availability.mjs";
import { expandIcs } from "../netlify/functions/lib/calendar.mjs";
import { HOST_EMAIL, MEET, googleCalendarUrl, hostInviteIcs, meetIcs, meetScheduleConfig } from "../netlify/functions/lib/meet.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(root, "meet/index.html"), "utf8");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");

const early = new Date("2026-12-05T00:00:00.000Z");
const sunday = buildSchedule({ now: early, ...meetScheduleConfig(30) })[0];
assert.equal(sunday.date, "2026-12-06");
assert.equal(sunday.slots.length, 16);
assert.equal(sunday.slots[0].start, "2026-12-06T06:00:00.000Z");
assert.equal(sunday.slots.at(-1).start, "2026-12-06T13:30:00.000Z");
assert.equal(sunday.slots[0].riyadh, undefined);
assert.equal(buildSchedule({ now: new Date("2026-12-04T06:00:00.000Z"), ...meetScheduleConfig(30), dayCount: 1 }).length, 0);
assert.equal(buildSchedule({ now: new Date("2026-12-05T06:00:00.000Z"), ...meetScheduleConfig(30), dayCount: 1 }).length, 0);

const quarter = buildSchedule({ now: early, ...meetScheduleConfig(15) })[0];
assert.equal(quarter.slots.length, 32);
assert.equal(quarter.slots.at(-1).start, "2026-12-06T13:45:00.000Z");

const noticeNow = new Date("2026-12-06T00:00:00.000Z");
const noticed = buildSchedule({ now: noticeNow, ...meetScheduleConfig(30) })[0];
assert.deepEqual(noticed.slots.map((slot) => slot.start), [
  "2026-12-06T12:00:00.000Z",
  "2026-12-06T12:30:00.000Z",
  "2026-12-06T13:00:00.000Z",
  "2026-12-06T13:30:00.000Z"
]);

const blocked = buildSchedule({
  now: early,
  busy: [{
    summary: "Busy",
    start: new Date("2026-12-06T07:00:00.000Z"),
    end: new Date("2026-12-06T07:30:00.000Z")
  }],
  ...meetScheduleConfig(30)
})[0];
assert.equal(blocked.slots.some((slot) => slot.start === "2026-12-06T07:00:00.000Z"), false);
assert.equal(blocked.slots.some((slot) => slot.start === "2026-12-06T06:30:00.000Z"), true);

const held = buildSchedule({
  now: early,
  bookedRanges: [{ start: "2026-12-06T06:15:00.000Z", end: "2026-12-06T06:30:00.000Z" }],
  ...meetScheduleConfig(30)
})[0];
assert.equal(held.slots.some((slot) => slot.start === "2026-12-06T06:00:00.000Z"), false);
assert.equal(held.slots.some((slot) => slot.start === "2026-12-06T06:30:00.000Z"), true);

const horizonNow = new Date("2026-12-06T06:00:00.000Z");
const horizon = buildSchedule({ now: horizonNow, ...meetScheduleConfig(30) });
const lastDay = horizon.at(-1);
assert.equal(lastDay.date, "2026-12-20");
assert.deepEqual(lastDay.slots.map((slot) => slot.start), ["2026-12-20T06:00:00.000Z"]);

const allDayIcs = `BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261206
DTEND;VALUE=DATE:20261207
SUMMARY:Day off
TRANSP:OPAQUE
END:VEVENT
END:VCALENDAR`;
const allDay = expandIcs(allDayIcs, new Date("2026-12-01T00:00:00.000Z"), new Date("2026-12-20T00:00:00.000Z"));
assert.equal(allDay.length, 1);
assert.equal(allDay[0].allDay, true);
assert.deepEqual(allDay[0].date, { year: 2026, month: 12, day: 6 });
const allDayBlock = blockForEvent(allDay[0], "Asia/Dubai");
assert.equal(allDayBlock.start.toISOString(), "2026-12-05T20:00:00.000Z");
assert.equal(allDayBlock.end.toISOString(), "2026-12-06T20:00:00.000Z");
const closed = buildSchedule({ now: early, busy: allDay, ...meetScheduleConfig(30) });
assert.equal(closed.some((day) => day.date === "2026-12-06"), false);
assert.equal(closed.some((day) => day.date === "2026-12-07"), true);

const multi = expandIcs(`BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261206
DTEND;VALUE=DATE:20261208
SUMMARY:Trip
END:VEVENT
END:VCALENDAR`, new Date("2026-12-01T00:00:00.000Z"), new Date("2026-12-20T00:00:00.000Z"));
const multiDays = buildSchedule({ now: early, busy: multi, ...meetScheduleConfig(30) });
assert.equal(multiDays.some((day) => day.date === "2026-12-06"), false);
assert.equal(multiDays.some((day) => day.date === "2026-12-07"), false);
assert.equal(multiDays.some((day) => day.date === "2026-12-08"), true);

const freeDay = expandIcs(`BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261206
DTEND;VALUE=DATE:20261207
SUMMARY:Birthday
TRANSP:TRANSPARENT
END:VEVENT
END:VCALENDAR`, new Date("2026-12-01T00:00:00.000Z"), new Date("2026-12-20T00:00:00.000Z"));
assert.equal(freeDay.length, 0);

const weeklyOff = expandIcs(`BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261201
DTEND;VALUE=DATE:20261202
RRULE:FREQ=WEEKLY
SUMMARY:Weekly off
EXDATE;VALUE=DATE:20261208
END:VEVENT
END:VCALENDAR`, new Date("2026-12-01T00:00:00.000Z"), new Date("2026-12-21T00:00:00.000Z"));
assert.deepEqual(weeklyOff.map((event) => event.date.day), [1, 15]);

const ics = meetIcs({
  start: "2026-12-06T06:00:00.000Z",
  end: "2026-12-06T06:30:00.000Z",
  summary: "Call with Marwan Abu Sakha",
  description: "Hello, world; next line"
});
assert.match(ics, /DTSTART:20261206T060000Z/);
assert.match(ics, /DTEND:20261206T063000Z/);
assert.match(ics, /SUMMARY:Call with Marwan Abu Sakha/);
assert.match(ics, /DESCRIPTION:Hello\\, world\\; next line/);
assert.match(ics, /METHOD:PUBLISH/);
assert.equal(ics.includes("ATTENDEE"), false);
assert.equal(ics.includes(HOST_EMAIL), false);
assert.equal(ics.includes("Day off"), false);
const invite = hostInviteIcs({
  start: "2026-12-06T06:00:00.000Z",
  end: "2026-12-06T06:30:00.000Z",
  summary: "Call with Marwan Abu Sakha",
  description: "A short note",
  bookerName: "Ada Lovelace",
  bookerEmail: "ada@example.com"
});
const unfolded = invite.replace(/\r\n[ \t]/g, "");
assert.match(unfolded, /METHOD:REQUEST/);
assert.match(unfolded, /ORGANIZER;CN="Marwan Abu Sakha":mailto:me@marwandoesai\.com/);
assert.match(unfolded, /ATTENDEE;CN="Marwan Abu Sakha";ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:me@marwandoesai\.com/);
assert.match(unfolded, /ATTENDEE;CN="Ada Lovelace";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:ada@example\.com/);
assert.equal(HOST_EMAIL, "me@marwandoesai.com");
const google = googleCalendarUrl({
  start: "2026-12-06T06:00:00.000Z",
  end: "2026-12-06T06:30:00.000Z",
  title: "Call with Marwan Abu Sakha",
  details: "A short note"
});
assert.equal(google.startsWith("https://calendar.google.com/calendar/render?"), true);
assert.match(google, /dates=20261206T060000Z%2F20261206T063000Z/);

assert.equal(MEET.durationMinutes, 30);
assert.deepEqual(MEET.durations, [30, 15]);
assert.equal(MEET.timeZone, "Asia/Dubai");
assert.equal(MEET.noticeHours, 12);
assert.equal(MEET.horizonDays, 14);
assert.deepEqual(MEET.windows.Sun, [[10, 0, 18, 0]]);
assert.deepEqual(MEET.windows.Fri, []);
assert.deepEqual(MEET.windows.Sat, []);

assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
assert.match(page, /<title>احجز مكالمة مع مروان<\/title>/);
assert.match(page, /Book a call with Marwan/);
assert.match(page, /مرحبا\. اختَر مدة المكالمة\./);
assert.match(page, /Welcome\. Choose a call\./);
assert.match(page, /src = "\/links\/marwan\.jpg"/);
assert.match(page, /Select a Date & Time/);
assert.match(page, /اختَر التاريخ والوقت/);
assert.match(page, /Web conferencing details provided upon confirmation/);
assert.match(page, /You are scheduled/);
assert.match(page, /تم تأكيد موعدك/);
assert.match(page, /Schedule Event/);
assert.match(page, /احجز الموعد/);
assert.match(page, /get\("d"\)/);
assert.match(page, /property="og:title" content="احجز مكالمة مع مروان"/);
assert.match(page, /name="twitter:title" content="احجز مكالمة مع مروان"/);
assert.match(page, /property="og:description" content="[^"]*Book a call with Marwan/);
assert.match(page, /name="twitter:description" content="[^"]*Book a call with Marwan/);
assert.equal(/\$\s*\d|2[,.]?500|دولار|برنامج/.test(page), false);
assert.equal(page.includes("/grok-private"), false);
assert.equal(page.includes("grok"), false);
assert.match(page, /setAttribute\("data-duration", String\(minutes\)\)/);
assert.match(page, /\[30, 15\]/);
assert.match(page, /id="name"/);
assert.match(page, /id="email"/);
assert.match(page, /id="company"/);
assert.match(page, /id="topic"/);
assert.match(page, /شاركنا أي شيء يساعدنا نجهّز للاجتماع/);
assert.match(page, /Please share anything that will help prepare for our meeting/);
assert.match(page, /name="form-name" value="meet-booking"/);
assert.match(page, /name="calendar_link"/);
assert.match(page, /name="invite" type="file"/);
assert.equal(page.includes("me@marwandoesai.com"), false);
assert.equal(page.includes("marwandoesai@gmail.com"), false);
const bookFn = fs.readFileSync(path.join(root, "netlify/functions/meet-book.mjs"), "utf8");
assert.match(bookFn, /hostInviteIcs/);
assert.match(bookFn, /name="invite"|body\.set\("invite"/);
assert.match(page, /data-netlify="true"/);
assert.match(page, /fetch\("\/\.netlify\/functions\/slots\?profile=meet&duration=" \+ state\.duration\)/);
assert.match(page, /fetch\("\/\.netlify\/functions\/meet-book"/);
assert.match(page, /marwan-call\.ics/);
assert.match(page, /calendar\.google\.com/);
assert.match(page, /id="langBtn"/);
assert.match(page, /localStorage\.setItem\("p3m-lang"/);
assert.match(page, /<script src="\/js\/track\.js" defer><\/script>/);
assert.equal((page.match(/href="\/bio"/g) || []).length, 0);
assert.equal((page.match(/class="nav-link"/g) || []).length, 0);

assert.match(toml, /from = "\/meet"\s+to = "\/meet\/index\.html"\s+status = 200\s+force = true/);
assert.match(toml, /for = "\/meet"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/meet\/"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/meet\/\*"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.equal(sitemap.includes("/meet"), false);

for (const file of [
  "index.html",
  "links/index.html",
  "tiktok/index.html",
  "tiktok/videos/index.html",
  "grok-workshop/index.html",
  "grok-workshop/register/index.html",
  "grok-workshop/thanks/index.html",
  "grok-private/index.html",
  "grok-private/apply/index.html",
  "mirofish-howto/index.html",
  "pef-startups/index.html"
]) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  assert.equal(html.includes('href="/meet"'), false, file + " links /meet");
}

console.log("meet checks passed");
