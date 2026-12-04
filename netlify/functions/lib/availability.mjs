const RIYADH = "Asia/Riyadh";
const WEEK_WINDOWS = {
  Sun: [[13, 0, 16, 0], [18, 0, 20, 0]],
  Mon: [[13, 0, 16, 0], [18, 0, 20, 0]],
  Tue: [[13, 0, 16, 0], [18, 0, 20, 0]],
  Wed: [[13, 0, 16, 0], [18, 0, 20, 0]],
  Thu: [[13, 0, 16, 0], [18, 0, 20, 0]],
  Fri: [],
  Sat: [[12, 0, 18, 0]]
};

export function zoneParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone || RIYADH,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  const parts = {};
  for (const part of fmt.formatToParts(date)) parts[part.type] = part.value;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: parts.weekday,
    hour: Number(parts.hour),
    minute: Number(parts.minute)
  };
}

export function riyadhParts(date) {
  return zoneParts(date, RIYADH);
}

const OFFSET_HOURS = {
  "Asia/Riyadh": 3,
  "Asia/Dubai": 4
};

export function zonedTimeToUtc(year, month, day, hour, minute, timeZone) {
  const offset = OFFSET_HOURS[timeZone || RIYADH];
  if (offset == null) throw new Error("timezone");
  return new Date(Date.UTC(year, month - 1, day, hour - offset, minute, 0, 0));
}

export function isoDate(parts) {
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return parts.year + "-" + month + "-" + day;
}

function addZoneDays(parts, days, timeZone) {
  const noon = zonedTimeToUtc(parts.year, parts.month, parts.day, 12, 0, timeZone);
  noon.setUTCDate(noon.getUTCDate() + days);
  return zoneParts(noon, timeZone);
}

function nextCivilDay(parts) {
  const utc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
}

export function slotsForDay(year, month, day, weekday, options) {
  const opts = options || {};
  const windows = (opts.windows || WEEK_WINDOWS)[weekday] || [];
  const duration = opts.durationMinutes || 30;
  const step = opts.stepMinutes || duration;
  const timeZone = opts.timeZone || RIYADH;
  const slots = [];
  for (const window of windows) {
    const startMin = window[0] * 60 + window[1];
    const endMin = window[2] * 60 + window[3];
    for (let cursor = startMin; cursor + duration <= endMin; cursor += step) {
      const hour = Math.floor(cursor / 60);
      const minute = cursor % 60;
      const start = zonedTimeToUtc(year, month, day, hour, minute, timeZone);
      const endCursor = cursor + duration;
      const end = zonedTimeToUtc(year, month, day, Math.floor(endCursor / 60), endCursor % 60, timeZone);
      slots.push({ start, end });
    }
  }
  return slots;
}

export function overlaps(start, end, blockStart, blockEnd) {
  return start < blockEnd && end > blockStart;
}

export function isFlightText(value) {
  const text = String(value || "");
  if (/flight/i.test(text) || text.includes("رحلة") || text.includes("✈")) return true;
  const upper = text.toUpperCase();
  if (/\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(?!19\d\d|20\d\d)\d{2,4}\b/.test(upper)) return true;
  if (/\b[A-Z]{3}\s*(?:[tT][oO]|→|->)\s*[A-Z]{3}\b/.test(text)) return true;
  return false;
}

export function blockForEvent(event, timeZone) {
  const zone = timeZone || RIYADH;
  if (event && event.allDay && event.date) {
    const endParts = event.endDate && (event.endDate.year !== event.date.year || event.endDate.month !== event.date.month || event.endDate.day !== event.date.day)
      ? event.endDate
      : nextCivilDay(event.date);
    return {
      start: zonedTimeToUtc(event.date.year, event.date.month, event.date.day, 0, 0, zone),
      end: zonedTimeToUtc(endParts.year, endParts.month, endParts.day, 0, 0, zone)
    };
  }
  const text = (event.summary || "") + "\n" + (event.description || "");
  const start = new Date(event.start);
  const end = new Date(event.end || event.start);
  if (isFlightText(text)) {
    return {
      start: new Date(start.getTime() - 4 * 60 * 60 * 1000),
      end: new Date(end.getTime() + 4 * 60 * 60 * 1000)
    };
  }
  return { start, end };
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return function next() {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dateSeed(dateKey) {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function hiddenStartIsos(dateKey, slots) {
  if (slots.length <= 1) return [];
  const rand = mulberry32(dateSeed(dateKey));
  const want = slots.length === 2 ? 1 : (rand() < 0.5 ? 1 : 2);
  const count = Math.min(want, slots.length - 1);
  const pool = slots.map((_, index) => index);
  const chosen = [];
  for (let i = 0; i < count; i++) {
    const at = Math.floor(rand() * pool.length);
    chosen.push(pool.splice(at, 1)[0]);
  }
  return chosen.map((index) => slots[index].start.toISOString()).sort();
}

function clock(date, timeZone) {
  const parts = zoneParts(date, timeZone);
  return String(parts.hour).padStart(2, "0") + ":" + String(parts.minute).padStart(2, "0");
}

function arabicDayLabel(date, timeZone) {
  return new Intl.DateTimeFormat("ar", {
    timeZone: timeZone || RIYADH,
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(date);
}

export function buildSchedule({
  now,
  busy = [],
  bookedStarts = [],
  bookedRanges = [],
  dayCount = 14,
  timeZone = RIYADH,
  windows = WEEK_WINDOWS,
  durationMinutes = 30,
  stepMinutes,
  noticeMs = 0,
  horizonMs = null,
  hideRandom = true
} = {}) {
  const booked = new Set(bookedStarts);
  const ranges = bookedRanges.map((range) => ({
    start: new Date(range.start),
    end: new Date(range.end)
  }));
  const blocks = busy.map((event) => blockForEvent(event, timeZone));
  const origin = zoneParts(now, timeZone);
  const earliest = now.getTime() + noticeMs;
  const latest = horizonMs == null ? null : now.getTime() + horizonMs;
  const days = [];
  for (let offset = 0; offset < dayCount; offset++) {
    const parts = addZoneDays(origin, offset, timeZone);
    const midday = zonedTimeToUtc(parts.year, parts.month, parts.day, 12, 0, timeZone);
    const weekday = zoneParts(midday, timeZone).weekday;
    const base = slotsForDay(parts.year, parts.month, parts.day, weekday, {
      windows,
      durationMinutes,
      stepMinutes: stepMinutes || durationMinutes,
      timeZone
    });
    const dateKey = isoDate(parts);
    const hidden = hideRandom ? new Set(hiddenStartIsos(dateKey, base)) : new Set();
    const open = base.filter((slot) => {
      const startIso = slot.start.toISOString();
      const tooSoon = noticeMs > 0 ? slot.start.getTime() < earliest : slot.start.getTime() <= now.getTime();
      if (tooSoon) return false;
      if (latest != null && slot.start.getTime() > latest) return false;
      if (booked.has(startIso)) return false;
      if (ranges.some((range) => overlaps(slot.start, slot.end, range.start, range.end))) return false;
      if (blocks.some((block) => overlaps(slot.start, slot.end, block.start, block.end))) return false;
      if (hidden.has(startIso)) return false;
      return true;
    });
    if (!open.length) continue;
    days.push({
      date: dateKey,
      label: arabicDayLabel(midday, timeZone),
      slots: open.map((slot) => {
        const row = {
          start: slot.start.toISOString(),
          end: slot.end.toISOString()
        };
        if (timeZone === RIYADH) {
          row.riyadh = clock(slot.start, timeZone);
          row.riyadhEnd = clock(slot.end, timeZone);
        }
        return row;
      })
    });
  }
  return days;
}

export function offeredStart(schedule, startIso) {
  for (const day of schedule) {
    for (const slot of day.slots) {
      if (slot.start === startIso) return slot;
    }
  }
  return null;
}

export function riyadhRangeLabel(slot) {
  const start = new Date(slot.start);
  const when = new Intl.DateTimeFormat("ar", {
    timeZone: RIYADH,
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(start);
  return when + "، " + slot.riyadh + "–" + slot.riyadhEnd + " بتوقيت الرياض";
}

export function calendarIcs({ start, end, summary }) {
  function stamp(date) {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Marwan Abu Sakha//grok-private//AR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(new Date(start)),
    "DTEND:" + stamp(new Date(end)),
    "SUMMARY:" + summary,
    "END:VEVENT",
    "END:VCALENDAR"
  ];
  return lines.join("\r\n");
}
