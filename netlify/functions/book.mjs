import { getStore } from "@netlify/blobs";
import { buildSchedule, calendarIcs, offeredStart, riyadhRangeLabel } from "./lib/availability.mjs";
import { busyFromFeeds } from "./lib/calendar.mjs";

function store() {
  const context = Netlify.env.get("CONTEXT") || "dev";
  return getStore({ name: "gp-book-" + context, consistency: "strong" });
}

function feedUrls() {
  return String(Netlify.env.get("CAL_ICS_URLS") || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);
}

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function emailOk(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 160;
}

async function bookedStarts() {
  const { blobs } = await store().list();
  return blobs.map((blob) => blob.key);
}

async function notify(request, fields) {
  const body = new URLSearchParams();
  body.set("form-name", "grok-private-booking");
  body.set("subject", "حجز مكالمة — البرنامج الخاص");
  for (const key of Object.keys(fields)) body.set(key, fields[key]);
  const response = await fetch(new URL("/", request.url), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });
  if (!response.ok) throw new Error("form");
}

export default async function book(req) {
  if (req.method === "DELETE") {
    let payload = {};
    try { payload = await req.json(); } catch (error) { payload = {}; }
    const key = clean(payload.start, 40);
    const current = key ? await store().get(key, { type: "json" }) : null;
    if (!current || current.email !== "preview-test@example.com") {
      return Response.json({ deleted: false }, { status: current ? 403 : 404 });
    }
    await store().delete(key);
    return Response.json({ deleted: true });
  }
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let payload;
  try {
    payload = await req.json();
  } catch (error) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const name = clean(payload.name, 120);
  const email = clean(payload.email, 160);
  const company = clean(payload.company, 160);
  const start = clean(payload.start, 40);
  if (!name || !emailOk(email) || !company || Number.isNaN(new Date(start).getTime())) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const now = new Date();
  const urls = feedUrls();
  const rangeEnd = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000);
  let busy = [];
  if (urls.length) {
    try {
      busy = await busyFromFeeds(urls, now, rangeEnd);
    } catch (error) {
      console.error("calendar feed failed");
    }
  }
  let taken = [];
  try {
    taken = await bookedStarts();
  } catch (error) {
    console.error("booking list failed");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const schedule = buildSchedule({ now, busy, bookedStarts: taken, dayCount: 14 });
  const slot = offeredStart(schedule, new Date(start).toISOString());
  if (!slot) return Response.json({ error: "taken" }, { status: 409 });
  const record = {
    name,
    email,
    company,
    start: slot.start,
    end: slot.end,
    riyadh: riyadhRangeLabel(slot)
  };
  try {
    const existing = await store().get(slot.start, { type: "json" });
    if (existing) return Response.json({ error: "taken" }, { status: 409 });
    await store().setJSON(slot.start, record);
  } catch (error) {
    console.error("booking save failed");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  try {
    await notify(req, {
      name,
      email,
      company,
      slot: record.riyadh,
      slot_iso: slot.start
    });
  } catch (error) {
    try {
      await store().delete(slot.start);
    } catch (deleteError) {
      console.error("booking rollback failed");
    }
    return Response.json({ error: "notify" }, { status: 502 });
  }
  return Response.json({
    ok: true,
    start: slot.start,
    end: slot.end,
    riyadh: record.riyadh,
    ics: calendarIcs({
      start: slot.start,
      end: slot.end,
      summary: "مكالمة 30 دقيقة — البرنامج الخاص"
    })
  });
}

export const config = {
  rateLimit: {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ["ip"]
  }
};
