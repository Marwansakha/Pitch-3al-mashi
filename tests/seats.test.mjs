import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DISPLAY_SEATS_DEC18, book, offeredSessions, releaseTests, seatsLeft } from "../grok-workshop/seat-math.mjs";

const sessions = [
  { id: "2026-12-18", capacity: 20, seeded: 9 },
  { id: "2026-12-19", capacity: 20, seeded: 0 }
];

assert.equal(seatsLeft(sessions[0], []), 11);
assert.equal(seatsLeft(sessions[1], []), 20);

const first = book(sessions, [], { sessionId: "2026-12-18", name: "TEST 4", email: "test@example.com" });
assert.equal(first.ok, true);
assert.equal(first.seatsLeft, 10);

const again = book(sessions, first.bookings, { sessionId: "2026-12-18", name: "TEST 4", email: "test@example.com" });
assert.equal(again.error, "duplicate");

let rows = [];
for (let i = 0; i < 11; i++) {
  const next = book(sessions, rows, { sessionId: "2026-12-18", name: "TEST " + i, email: "test" + i + "@example.com" });
  assert.equal(next.ok, true);
  rows = next.bookings;
}
assert.equal(seatsLeft(sessions[0], rows), 0);
assert.equal(book(sessions, rows, { sessionId: "2026-12-18", name: "بعد", email: "late@example.com" }).error, "full");

const released = releaseTests(rows, "2026-12-18");
assert.equal(released.length, 0);
assert.equal(seatsLeft(sessions[0], released), 11);
assert.equal(book([{ id: "2026-12-19", capacity: 20, seeded: 0, active: false }], [], {
  sessionId: "2026-12-19", name: "TEST", email: "test@example.com"
}).error, "inactive");

const waiting = book(sessions, rows, { sessionId: "waitlist", name: "TEST Wait", email: "wait@example.com", role: "مدير", phone: "1", city: "عمّان" });
assert.equal(waiting.ok, true);
assert.equal(waiting.waitlist, true);
assert.equal(seatsLeft(sessions[0], waiting.bookings), 0);
assert.equal(waiting.bookings.filter((row) => row.sessionId === "2026-12-18").length, rows.length);
assert.equal(releaseTests(waiting.bookings, "").some((row) => row.sessionId === "waitlist"), false);

const catalog = [{ id: "2026-12-18", label: "الجمعة 18 والسبت 19 ديسمبر 2026", capacity: 2, seeded: 1, active: true }, { id: "2026-12-19", capacity: 2, seeded: 0, active: false }];
assert.deepEqual(offeredSessions(catalog, []).map((session) => session.id), ["2026-12-18"]);
assert.equal(seatsLeft(offeredSessions(catalog, [])[0], []), 1);
const filled = [{ sessionId: "2026-12-18", email: "a@example.com", name: "A" }];
const rolled = offeredSessions(catalog, filled);
assert.deepEqual(rolled.map((session) => session.id), ["2026-12-18", "2026-12-25"]);
assert.equal(rolled[1].seeded, 0);
assert.equal(rolled[1].label, "25 و26 ديسمبر 2026");
assert.equal(seatsLeft(rolled[1], filled), 2);
assert.equal(book(rolled, filled, { sessionId: "2026-12-18", name: "بعد", email: "late@example.com" }).error, "full");
assert.equal(book(rolled, filled, { sessionId: "2026-12-25", name: "جديد", email: "new@example.com" }).ok, true);
const bothFull = filled.concat([
  { sessionId: "2026-12-25", email: "c@example.com", name: "C" },
  { sessionId: "2026-12-25", email: "d@example.com", name: "D" }
]);
assert.equal(offeredSessions(catalog, bothFull)[2].id, "2027-01-01");
assert.equal(offeredSessions(catalog, bothFull)[2].seeded, 0);
assert.equal(offeredSessions(catalog, bothFull)[2].label, "1 و2 يناير 2027");
assert.equal(book(rolled, filled, { sessionId: "2027-02-05", name: "بعيد", email: "far@example.com" }).error, "inactive");


// Per-session capacity, closed sessions, and no auto-rollover past a closed weekend.
const liveLike = [
  { id: "2026-12-18", label: "18 و19 ديسمبر 2026", capacity: 20, seeded: 0, active: true },
  { id: "2026-12-25", label: "25 و26 ديسمبر 2026", capacity: 20, seeded: 0, closed: true, active: true }
];
const liveBookings = Array.from({ length: 16 }, (_, i) => ({ sessionId: "2026-12-18", email: "a" + i + "@example.com", name: "A" + i }))
  .concat(Array.from({ length: 3 }, (_, i) => ({ sessionId: "2026-12-25", email: "b" + i + "@example.com", name: "B" + i })));
const liveOffered = offeredSessions(liveLike, liveBookings, 20);
assert.deepEqual(liveOffered.map((session) => session.id), ["2026-12-18", "2026-12-25"]);
assert.equal(liveOffered[0].capacity, 20);
assert.equal(liveOffered[0].seeded, 0);
assert.equal(liveOffered[1].capacity, 20);
assert.equal(liveOffered[1].closed, true);
assert.equal(seatsLeft(liveOffered[0], liveBookings), 4);
assert.equal(seatsLeft(liveOffered[1], liveBookings), 17);
assert.equal(book(liveOffered, liveBookings, { sessionId: "2026-12-18", name: "جديد", email: "open@example.com" }).ok, true);
const closedBook = book(liveOffered, liveBookings, { sessionId: "2026-12-25", name: "جديد2", email: "open2@example.com" });
assert.equal(closedBook.error, "full");
assert.equal(closedBook.closed, true);
assert.equal(closedBook.seatsLeft, 0);
assert.equal((closedBook.bookings || []).length, 0);

const eighteenFull = liveBookings.concat(Array.from({ length: 4 }, (_, i) => ({ sessionId: "2026-12-18", email: "fill" + i + "@example.com", name: "F" + i })));
assert.equal(seatsLeft(liveOffered[0], eighteenFull), 0);
const afterFirstFull = offeredSessions(liveLike, eighteenFull, 20);
assert.deepEqual(afterFirstFull.map((session) => session.id), ["2026-12-18", "2026-12-25"]);
assert.equal(afterFirstFull.some((session) => session.id === "2027-01-01"), false);
assert.equal(book(afterFirstFull, eighteenFull, { sessionId: "2026-12-25", name: "بعد", email: "late@example.com" }).error, "full");
assert.equal(book(afterFirstFull, eighteenFull, { sessionId: "2027-01-01", name: "لاحق", email: "later@example.com" }).error, "inactive");

// Later weekend kept visible from bookings even if it is not in the catalog.
const onlyFirst = [{ id: "2026-12-18", label: "18 و19 ديسمبر 2026", capacity: 20, seeded: 0, active: true }];
const fromBookings = offeredSessions(onlyFirst, liveBookings, 20);
assert.deepEqual(fromBookings.map((session) => session.id), ["2026-12-18", "2026-12-25"]);
assert.equal(fromBookings[1].capacity, 20);
assert.equal(fromBookings[1].seeded, 0);
assert.equal(fromBookings[1].closed, false);
assert.equal(seatsLeft(fromBookings[1], liveBookings), 17);


// Hidden 25–26 session is omitted from the page, stays closed, and does not open a later weekend.
const hiddenLike = [
  { id: "2026-12-18", label: "18 و19 ديسمبر 2026", capacity: 20, seeded: 0, active: true, seatsLeftOverride: 4, overrideBaselineBooked: 19 },
  { id: "2026-12-25", label: "25 و26 ديسمبر 2026", capacity: 20, seeded: 0, closed: true, hidden: true, active: true }
];
const hiddenBookings = Array.from({ length: 19 }, (_, i) => ({ sessionId: "2026-12-18", email: "r" + i + "@example.com", name: "R" + i }))
  .concat(Array.from({ length: 3 }, (_, i) => ({ sessionId: "2026-12-25", email: "h" + i + "@example.com", name: "H" + i })));
const hiddenOffered = offeredSessions(hiddenLike, hiddenBookings, 20);
assert.deepEqual(hiddenOffered.map((session) => session.id), ["2026-12-18"]);
assert.equal(hiddenOffered[0].hidden, false);
assert.equal(seatsLeft(hiddenOffered[0], hiddenBookings), 4);
assert.equal(book(hiddenOffered, hiddenBookings, { sessionId: "2026-12-25", name: "مستور", email: "hidden@example.com" }).error, "inactive");

// Display override lets four more people book, then the session reads as full. Existing bookings stay.
const firstOverride = book(hiddenOffered, hiddenBookings, { sessionId: "2026-12-18", name: "جديد أ", email: "new-a@example.com" });
assert.equal(firstOverride.ok, true);
assert.equal(firstOverride.seatsLeft, 3);
assert.equal(firstOverride.bookings.filter((row) => row.sessionId === "2026-12-18").length, 20);
let overrideRows = firstOverride.bookings;
for (let i = 0; i < 3; i++) {
  const next = book(hiddenOffered, overrideRows, { sessionId: "2026-12-18", name: "جديد " + i, email: "new-" + i + "@example.com" });
  assert.equal(next.ok, true);
  overrideRows = next.bookings;
}
assert.equal(seatsLeft(hiddenOffered[0], overrideRows), 0);
assert.equal(overrideRows.filter((row) => row.sessionId === "2026-12-18").length, 23);
assert.equal(overrideRows.filter((row) => row.sessionId === "2026-12-25").length, 3);
assert.equal(book(hiddenOffered, overrideRows, { sessionId: "2026-12-18", name: "بعد", email: "too-late@example.com" }).error, "full");
assert.deepEqual(offeredSessions(hiddenLike, overrideRows, 20).map((session) => session.id), ["2026-12-18"]);
assert.equal(offeredSessions(hiddenLike, overrideRows, 20).some((session) => session.id === "2027-01-01"), false);

// 18–19 December shows DISPLAY_SEATS_DEC18 no matter how many people sign up, and signup stays open.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogFile = JSON.parse(fs.readFileSync(path.join(root, "grok-workshop/sessions.json"), "utf8"));
const dec18 = catalogFile.sessions.find((session) => session.id === "2026-12-18");
assert.equal(DISPLAY_SEATS_DEC18, 6);
assert.equal(dec18.displaySeats, "DISPLAY_SEATS_DEC18");
assert.equal(dec18.seatsLeftOverride, undefined);
assert.equal(dec18.overrideBaselineBooked, undefined);
const registerFn = fs.readFileSync(path.join(root, "netlify/functions/register.mjs"), "utf8");
assert.match(registerFn, /row\.displaySeats = session\.displaySeats/);
const pinnedBookings = Array.from({ length: 40 }, (_, i) => ({ sessionId: "2026-12-18", email: "pinned" + i + "@example.com", name: "P" + i }));
const pinnedOffered = offeredSessions(catalogFile.sessions, pinnedBookings, catalogFile.capacity);
assert.deepEqual(pinnedOffered.map((session) => session.id), ["2026-12-18"]);
assert.equal(pinnedOffered[0].displaySeats, "DISPLAY_SEATS_DEC18");
assert.equal(seatsLeft(pinnedOffered[0], []), DISPLAY_SEATS_DEC18);
assert.equal(seatsLeft(pinnedOffered[0], pinnedBookings), DISPLAY_SEATS_DEC18);
const stillOpen = book(pinnedOffered, pinnedBookings, { sessionId: "2026-12-18", name: "TEST بعد", email: "still-open@example.com" });
assert.equal(stillOpen.ok, true);
assert.equal(stillOpen.seatsLeft, DISPLAY_SEATS_DEC18);
assert.equal(stillOpen.bookings.filter((row) => row.sessionId === "2026-12-18").length, 41);
assert.equal(seatsLeft(pinnedOffered[0], stillOpen.bookings), DISPLAY_SEATS_DEC18);
const pinnedDuplicate = book(pinnedOffered, stillOpen.bookings, { sessionId: "2026-12-18", name: "TEST بعد", email: "still-open@example.com" });
assert.equal(pinnedDuplicate.error, "duplicate");
assert.equal(pinnedDuplicate.seatsLeft, DISPLAY_SEATS_DEC18);

console.log("seat math passed");
