import ical from "node-ical";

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

function isAllDay(event) {
  return event.datetype === "date" || Boolean(event.start && event.start.dateOnly);
}

function isFree(event) {
  return String(event.transparency || "").toUpperCase() === "TRANSPARENT";
}

function civilDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (value && value.dateOnly) {
    return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  }
  if (date.getUTCHours() === 0 && date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0) {
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  }
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

function dateKey(parts) {
  return parts.year + "-" + String(parts.month).padStart(2, "0") + "-" + String(parts.day).padStart(2, "0");
}

function addCivilDays(parts, days) {
  const utc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
}

function spanDays(start, end) {
  const ms = Date.UTC(end.year, end.month - 1, end.day) - Date.UTC(start.year, start.month - 1, start.day);
  return Math.max(1, Math.round(ms / 86400000));
}

function exdateKeys(event) {
  if (!event.exdate) return new Set();
  const keys = new Set();
  for (const value of Object.values(event.exdate)) {
    const parts = civilDate(value);
    if (parts) keys.add(dateKey(parts));
  }
  return keys;
}

function allDayCouldOverlap(date, endDate, rangeStart, rangeEnd) {
  const start = Date.UTC(date.year, date.month - 1, date.day) - 14 * 60 * 60 * 1000;
  const end = Date.UTC(endDate.year, endDate.month - 1, endDate.day) + 14 * 60 * 60 * 1000;
  return end > rangeStart.getTime() && start < rangeEnd.getTime();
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

function pushAllDay(events, event, date, span, rangeStart, rangeEnd) {
  const endDate = addCivilDays(date, span);
  if (!allDayCouldOverlap(date, endDate, rangeStart, rangeEnd)) return;
  events.push({
    summary: textValue(event.summary),
    description: textValue(event.description),
    allDay: true,
    date,
    endDate,
    start: new Date(Date.UTC(date.year, date.month - 1, date.day)),
    end: new Date(Date.UTC(endDate.year, endDate.month - 1, endDate.day))
  });
}

export function expandIcs(icsText, rangeStart, rangeEnd) {
  const data = ical.parseICS(String(icsText || ""));
  const events = [];
  for (const key of Object.keys(data)) {
    const event = data[key];
    if (!event || event.type !== "VEVENT" || !event.start) continue;
    if (isAllDay(event)) {
      if (isFree(event)) continue;
      const startDate = civilDate(event.start);
      if (!startDate) continue;
      const endDate = event.end ? civilDate(event.end) : addCivilDays(startDate, 1);
      const span = endDate ? spanDays(startDate, endDate) : 1;
      if (event.rrule) {
        const excluded = exdateKeys(event);
        const queryStart = new Date(rangeStart.getTime() - (span + 2) * 24 * 60 * 60 * 1000);
        const queryEnd = new Date(rangeEnd.getTime() + 2 * 24 * 60 * 60 * 1000);
        const dates = event.rrule.between(queryStart, queryEnd, true);
        for (const date of dates) {
          const day = civilDate(date);
          if (!day || excluded.has(dateKey(day))) continue;
          pushAllDay(events, event, day, span, rangeStart, rangeEnd);
        }
      } else {
        pushAllDay(events, event, startDate, span, rangeStart, rangeEnd);
      }
      continue;
    }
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
  let failed = 0;
  for (const url of urls) {
    try {
      const response = await fetch(url, { headers: { accept: "text/calendar, text/plain" } });
      if (!response.ok) {
        failed += 1;
        console.error("calendar feed failed");
        continue;
      }
      const text = await response.text();
      busy.push(...expandIcs(text, rangeStart, rangeEnd));
    } catch (error) {
      failed += 1;
      console.error("calendar feed failed");
    }
  }
  busy.failed = failed;
  return busy;
}
