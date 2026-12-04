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

export function riyadhParts(date) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: RIYADH,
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

export function zonedTimeToUtc(year, month, day, hour, minute) {
  return new Date(Date.UTC(year, month - 1, day, hour - 3, minute, 0, 0));
}

export function isoDate(parts) {
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return parts.year + "-" + month + "-" + day;
}

function addRiyadhDays(parts, days) {
  const noon = zonedTimeToUtc(parts.year, parts.month, parts.day, 12, 0);
  noon.setUTCDate(noon.getUTCDate() + days);
  return riyadhParts(noon);
}

export function slotsForDay(year, month, day, weekday) {
  const windows = WEEK_WINDOWS[weekday] || [];
  const slots = [];
  for (const window of windows) {
    let hour = window[0];
    let minute = window[1];
    const endHour = window[2];
    const endMinute = window[3];
    while (hour < endHour || (hour === endHour && minute < endMinute)) {
      const start = zonedTimeToUtc(year, month, day, hour, minute);
      let nextHour = hour;
      let nextMinute = minute + 30;
      if (nextMinute >= 60) {
        nextHour += 1;
        nextMinute -= 60;
      }
      const end = zonedTimeToUtc(year, month, day, nextHour, nextMinute);
      slots.push({ start, end });
      hour = nextHour;
      minute = nextMinute;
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

export function blockForEvent(event) {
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

function clock(date) {
  const parts = riyadhParts(date);
  return String(parts.hour).padStart(2, "0") + ":" + String(parts.minute).padStart(2, "0");
}

function arabicDayLabel(date) {
  return new Intl.DateTimeFormat("ar", {
    timeZone: RIYADH,
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(date);
}

export function buildSchedule({ now, busy = [], bookedStarts = [], dayCount = 14 }) {
  const booked = new Set(bookedStarts);
  const blocks = busy.map(blockForEvent);
  const origin = riyadhParts(now);
  const days = [];
  for (let offset = 0; offset < dayCount; offset++) {
    const parts = addRiyadhDays(origin, offset);
    const midday = zonedTimeToUtc(parts.year, parts.month, parts.day, 12, 0);
    const weekday = riyadhParts(midday).weekday;
    const base = slotsForDay(parts.year, parts.month, parts.day, weekday);
    const dateKey = isoDate(parts);
    const hidden = new Set(hiddenStartIsos(dateKey, base));
    const open = base.filter((slot) => {
      const startIso = slot.start.toISOString();
      if (slot.start.getTime() <= now.getTime()) return false;
      if (booked.has(startIso)) return false;
      if (blocks.some((block) => overlaps(slot.start, slot.end, block.start, block.end))) return false;
      if (hidden.has(startIso)) return false;
      return true;
    });
    if (!open.length) continue;
    days.push({
      date: dateKey,
      label: arabicDayLabel(midday),
      slots: open.map((slot) => ({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        riyadh: clock(slot.start),
        riyadhEnd: clock(slot.end)
      }))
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
