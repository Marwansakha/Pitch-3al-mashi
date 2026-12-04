import { buildSchedule, offeredStart, overlaps } from "./lib/availability.mjs";
import { busyFromFeeds } from "./lib/calendar.mjs";
import { feedUrls } from "./lib/feeds.mjs";
import { listHoldRanges, namedStore } from "./lib/holds.mjs";
import {
  callSummary,
  dubaiRangeLabel,
  googleCalendarUrl,
  hostInviteIcs,
  meetDuration,
  meetIcs,
  meetScheduleConfig,
  visitorRangeLabel
} from "./lib/meet.mjs";

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function emailOk(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 160;
}

function safeZone(value) {
  const zone = clean(value, 80);
  if (!zone) return "";
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone }).format(new Date());
    return zone;
  } catch (error) {
    return "";
  }
}

async function notify(request, fields, ics) {
  const body = new FormData();
  body.set("form-name", "meet-booking");
  body.set("bot-field", "");
  for (const key of Object.keys(fields)) body.set(key, fields[key] || "");
  if (ics) body.set("invite", new Blob([ics], { type: "text/calendar" }), "invite.ics");
  const response = await fetch(new URL("/", request.url), {
    method: "POST",
    body
  });
  if (!response.ok) throw new Error("form");
}

function rangesOverlap(ranges, start, end) {
  return ranges.some((range) => overlaps(new Date(start), new Date(end), new Date(range.start), new Date(range.end)));
}

export default async function meetBook(req) {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let payload;
  try {
    payload = await req.json();
  } catch (error) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  if (payload && payload["bot-field"]) return Response.json({ ok: true });
  const store = namedStore("meet-book");
  if (payload && payload.action === "release") {
    const start = clean(payload.start, 40);
    const email = clean(payload.email, 160).toLowerCase();
    const key = new Date(start).toISOString();
    if (!emailOk(email) || Number.isNaN(new Date(start).getTime())) {
      return Response.json({ error: "invalid" }, { status: 400 });
    }
    let record;
    try {
      record = await store.get(key, { type: "json", consistency: "strong" });
    } catch (error) {
      console.error("booking read failed");
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    if (!record || String(record.email || "").toLowerCase() !== email) {
      return Response.json({ error: "missing" }, { status: 404 });
    }
    try {
      await store.delete(key);
    } catch (error) {
      console.error("booking release failed");
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    return Response.json({ ok: true, released: true });
  }
  const name = clean(payload.name, 120);
  const email = clean(payload.email, 160);
  const company = clean(payload.company, 160);
  const topic = clean(payload.topic, 400);
  const start = clean(payload.start, 40);
  const duration = meetDuration(payload.duration);
  const timezone = safeZone(payload.timezone);
  const lang = payload.lang === "en" ? "en" : "ar";
  if (!name || !emailOk(email) || !topic || !duration || Number.isNaN(new Date(start).getTime())) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const now = new Date();
  const urls = feedUrls();
  if (!urls.length) return Response.json({ error: "unavailable" }, { status: 503 });
  const rangeEnd = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000);
  let busy = [];
  try {
    busy = await busyFromFeeds(urls, now, rangeEnd);
  } catch (error) {
    console.error("calendar feed failed");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  if ((busy.failed || 0) >= urls.length) {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  let meetRanges;
  let gpRanges;
  try {
    meetRanges = await listHoldRanges(store, now);
    gpRanges = await listHoldRanges(namedStore("gp-book"), now);
  } catch (error) {
    console.error("booking list failed");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const schedule = buildSchedule({
    now,
    busy,
    bookedRanges: meetRanges.concat(gpRanges),
    ...meetScheduleConfig(duration)
  });
  const slot = offeredStart(schedule, new Date(start).toISOString());
  if (!slot) return Response.json({ error: "taken" }, { status: 409 });
  const summary = callSummary(lang);
  const dubai = dubaiRangeLabel(slot.start, slot.end);
  const visitor = timezone ? visitorRangeLabel(slot.start, slot.end, timezone) : "";
  const record = {
    name,
    email,
    company,
    topic,
    duration,
    timezone,
    start: slot.start,
    end: slot.end,
    dubai,
    visitor
  };
  try {
    const existing = await store.get(slot.start, { type: "json", consistency: "strong" });
    if (existing) return Response.json({ error: "taken" }, { status: 409 });
    if (rangesOverlap(meetRanges.concat(gpRanges), slot.start, slot.end)) {
      return Response.json({ error: "taken" }, { status: 409 });
    }
    await store.setJSON(slot.start, record);
    const saved = await store.get(slot.start, { type: "json", consistency: "strong" });
    if (!saved || saved.email !== email || saved.start !== slot.start) {
      return Response.json({ error: "taken" }, { status: 409 });
    }
    const after = await listHoldRanges(store, now);
    if (after.some((range) => range.start !== slot.start && overlaps(new Date(slot.start), new Date(slot.end), new Date(range.start), new Date(range.end)))) {
      await store.delete(slot.start);
      return Response.json({ error: "taken" }, { status: 409 });
    }
  } catch (error) {
    console.error("booking save failed");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const details = [
    topic,
    company ? company : "",
    dubai,
    visitor
  ].filter(Boolean).join("\n");
  const invite = hostInviteIcs({
    start: slot.start,
    end: slot.end,
    summary,
    description: details,
    bookerName: name,
    bookerEmail: email
  });
  const calendarLink = googleCalendarUrl({
    start: slot.start,
    end: slot.end,
    title: summary,
    details
  });
  try {
    await notify(req, {
      subject: "حجز مكالمة مع مروان — " + name,
      name,
      email,
      company,
      topic,
      duration: String(duration),
      slot_dubai: dubai,
      slot_visitor: visitor,
      slot_iso: slot.start,
      calendar_link: calendarLink
    }, invite);
  } catch (error) {
    try {
      await store.delete(slot.start);
    } catch (deleteError) {
      console.error("booking rollback failed");
    }
    return Response.json({ error: "notify" }, { status: 502 });
  }
  return Response.json({
    ok: true,
    start: slot.start,
    end: slot.end,
    duration,
    dubai,
    visitor,
    ics: meetIcs({
      start: slot.start,
      end: slot.end,
      summary,
      description: details
    }),
    google: calendarLink
  });
}

export const config = {
  rateLimit: {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ["ip"]
  }
};
