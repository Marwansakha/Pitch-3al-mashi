import { createRequire } from "node:module";

const ical = createRequire(import.meta.url)("node-ical");

function textValue(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value.val || "");
}

function exdateTimes(event) {
  if (!event.exdate) return new Set();
  const values = Object.values(event.exdate);
  const times = new Set();
  for (const value of values) {
    const time = new Date(value).getTime();
    if (!Number.isNaN(time)) times.add(time);
  }
  return times;
}

function recurrenceCorrection(event) {
  if (!event.rrule) return 0;
  const probeStart = new Date(event.start.getTime() - 36 * 60 * 60 * 1000);
  const probeEnd = new Date(event.start.getTime() + 36 * 60 * 60 * 1000);
  const near = event.rrule.between(probeStart, probeEnd, true);
  if (!near.length) return 0;
  let closest = near[0];
  for (const date of near) {
    if (Math.abs(date.getTime() - event.start.getTime()) < Math.abs(closest.getTime() - event.start.getTime())) {
      closest = date;
    }
  }
  return event.start.getTime() - closest.getTime();
}

export function expandIcs(icsText, rangeStart, rangeEnd) {
  const data = ical.parseICS(String(icsText || ""));
  const events = [];
  for (const key of Object.keys(data)) {
    const event = data[key];
    if (!event || event.type !== "VEVENT" || !event.start) continue;
    const summary = textValue(event.summary);
    const description = textValue(event.description);
    const baseStart = new Date(event.start);
    const baseEnd = new Date(event.end || event.start);
    const duration = Math.max(baseEnd.getTime() - baseStart.getTime(), 60 * 1000);
    const excluded = exdateTimes(event);
    if (event.rrule) {
      const correction = recurrenceCorrection(event);
      const queryStart = new Date(rangeStart.getTime() - Math.abs(correction) - duration - 24 * 60 * 60 * 1000);
      const queryEnd = new Date(rangeEnd.getTime() + Math.abs(correction) + 24 * 60 * 60 * 1000);
      const dates = event.rrule.between(queryStart, queryEnd, true);
      for (const date of dates) {
        const start = new Date(date.getTime() + correction);
        if (excluded.has(start.getTime())) continue;
        const end = new Date(start.getTime() + duration);
        if (end <= rangeStart || start >= rangeEnd) continue;
        events.push({ summary, description, start, end });
      }
    } else {
      const end = new Date(baseStart.getTime() + duration);
      if (end <= rangeStart || baseStart >= rangeEnd) continue;
      events.push({ summary, description, start: baseStart, end });
    }
  }
  return events;
}

export async function busyFromFeeds(urls, rangeStart, rangeEnd) {
  const busy = [];
  for (const url of urls) {
    try {
      const response = await fetch(url, { headers: { accept: "text/calendar, text/plain" } });
      if (!response.ok) {
        console.error("calendar feed failed");
        continue;
      }
      const text = await response.text();
      busy.push(...expandIcs(text, rangeStart, rangeEnd));
    } catch (error) {
      console.error("calendar feed failed");
    }
  }
  return busy;
}
