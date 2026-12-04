import assert from "node:assert/strict";
import { buildSchedule, blockForEvent, hiddenStartIsos, isFlightText, slotsForDay } from "../netlify/functions/lib/availability.mjs";
import { expandIcs } from "../netlify/functions/lib/calendar.mjs";

const sunday = new Date("2026-12-06T06:00:00.000Z");

function sundaySlots() {
  return buildSchedule({ now: sunday, dayCount: 1 });
}

const open = sundaySlots()[0];
assert.equal(open.date, "2026-12-06");
assert.deepEqual(
  slotsForDay(2026, 12, 6, "Sun").map((slot) => slot.start.toISOString()),
  [
    "2026-12-06T10:00:00.000Z",
    "2026-12-06T10:30:00.000Z",
    "2026-12-06T11:00:00.000Z",
    "2026-12-06T11:30:00.000Z",
    "2026-12-06T12:00:00.000Z",
    "2026-12-06T12:30:00.000Z",
    "2026-12-06T15:00:00.000Z",
    "2026-12-06T15:30:00.000Z",
    "2026-12-06T16:00:00.000Z",
    "2026-12-06T16:30:00.000Z"
  ]
);
assert.equal(slotsForDay(2026, 12, 4, "Fri").length, 0);
assert.equal(slotsForDay(2026, 12, 5, "Sat")[0].start.toISOString(), "2026-12-05T09:00:00.000Z");
assert.equal(slotsForDay(2026, 12, 5, "Sat").at(-1).start.toISOString(), "2026-12-05T14:30:00.000Z");
assert.equal(slotsForDay(2026, 12, 5, "Sat").length, 12);

const friday = buildSchedule({ now: new Date("2026-12-04T06:00:00.000Z"), dayCount: 1 });
assert.equal(friday.length, 0);

const base = slotsForDay(2026, 12, 6, "Sun");
const hidden = hiddenStartIsos("2026-12-06", base);
assert.deepEqual(hidden, hiddenStartIsos("2026-12-06", base));
assert.ok(hidden.length === 1 || hidden.length === 2);
assert.deepEqual(open.slots.map((slot) => slot.start), base.map((slot) => slot.start.toISOString()).filter((iso) => !hidden.includes(iso)));

const meeting = blockForEvent({
  summary: "اجتماع",
  start: new Date("2026-12-06T10:00:00.000Z"),
  end: new Date("2026-12-06T10:30:00.000Z")
});
const blocked = buildSchedule({ now: sunday, busy: [meeting], dayCount: 1 })[0];
assert.equal(blocked.slots.some((slot) => slot.start === "2026-12-06T10:00:00.000Z"), false);
assert.equal(blocked.slots.some((slot) => slot.start === "2026-12-06T10:30:00.000Z"), true);

assert.equal(isFlightText("Flight EK 123 AMM to DXB"), true);
assert.equal(isFlightText("رحلة الرياض"), true);
assert.equal(isFlightText("✈ DXB"), true);
assert.equal(isFlightText("FZ123"), true);
assert.equal(isFlightText("SV 1234"), true);
assert.equal(isFlightText("RJ 123"), true);
assert.equal(isFlightText("G9 123"), true);
assert.equal(isFlightText("AMM → DXB"), true);
assert.equal(isFlightText("IN 2026 planning"), false);
assert.equal(isFlightText("want to go home"), false);

const flight = blockForEvent({
  summary: "Flight EK 402",
  start: new Date("2026-12-06T16:00:00.000Z"),
  end: new Date("2026-12-06T17:00:00.000Z")
});
assert.equal(flight.start.toISOString(), "2026-12-06T12:00:00.000Z");
assert.equal(flight.end.toISOString(), "2026-12-06T21:00:00.000Z");
const afterFlight = buildSchedule({
  now: sunday,
  busy: [{
    summary: "Flight EK 402",
    start: new Date("2026-12-06T16:00:00.000Z"),
    end: new Date("2026-12-06T17:00:00.000Z")
  }],
  dayCount: 1
});
const flightSlots = afterFlight[0] ? afterFlight[0].slots.map((slot) => slot.riyadh) : [];
assert.deepEqual(flightSlots.filter((time) => time >= "15:00"), []);
assert.ok(flightSlots.includes("13:00"));

const booked = buildSchedule({
  now: sunday,
  bookedStarts: ["2026-12-06T15:00:00.000Z"],
  dayCount: 1
})[0];
assert.equal(booked.slots.some((slot) => slot.start === "2026-12-06T15:00:00.000Z"), false);

const recurring = `BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART:20261206T100000Z
DTEND:20261206T103000Z
RRULE:FREQ=WEEKLY
SUMMARY:Weekly block
END:VEVENT
END:VCALENDAR`;
const expanded = expandIcs(recurring, new Date("2026-12-06T00:00:00.000Z"), new Date("2026-12-21T00:00:00.000Z"));
assert.deepEqual(expanded.map((event) => event.start.toISOString()), [
  "2026-12-06T10:00:00.000Z",
  "2026-12-13T10:00:00.000Z",
  "2026-12-20T10:00:00.000Z"
]);

const zoned = `BEGIN:VCALENDAR
BEGIN:VTIMEZONE
TZID:Asia/Riyadh
BEGIN:STANDARD
DTSTART:19700101T000000
TZOFFSETFROM:+0300
TZOFFSETTO:+0300
END:STANDARD
END:VTIMEZONE
BEGIN:VEVENT
DTSTART;TZID=Asia/Riyadh:20261206T130000
DTEND;TZID=Asia/Riyadh:20261206T140000
RRULE:FREQ=WEEKLY
SUMMARY:اجتماع الرياض
EXDATE;TZID=Asia/Riyadh:20261213T130000
END:VEVENT
END:VCALENDAR`;
const zonedEvents = expandIcs(zoned, new Date("2026-12-06T00:00:00.000Z"), new Date("2026-12-21T00:00:00.000Z"));
assert.deepEqual(zonedEvents.map((event) => event.start.toISOString()), [
  "2026-12-06T10:00:00.000Z",
  "2026-12-20T10:00:00.000Z"
]);

console.log("slot rules passed");
