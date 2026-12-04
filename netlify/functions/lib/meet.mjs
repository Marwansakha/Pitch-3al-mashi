// Marwan's public booking rules. Change these constants when the hours,
// call lengths, notice, or how far ahead people can book should change.
// meet/index.html duration chips use the same lengths (30, then 15).
//
// Invites are addressed to the marwandoesai.com Workspace mailbox so they
// can be added to that Google calendar. The repo's published contact on
// the rate cards and /tiktok is marwandoesai@gmail.com, a different inbox.
export const HOST_NAME = "Marwan Abu Sakha";
export const HOST_EMAIL = "me@marwandoesai.com";

export const MEET = {
  timeZone: "Asia/Dubai",
  durationMinutes: 30,
  durations: [30, 15],
  noticeHours: 12,
  horizonDays: 14,
  windows: {
    Sun: [[10, 0, 18, 0]],
    Mon: [[10, 0, 18, 0]],
    Tue: [[10, 0, 18, 0]],
    Wed: [[10, 0, 18, 0]],
    Thu: [[10, 0, 18, 0]],
    Fri: [],
    Sat: []
  }
};

export function meetDuration(value) {
  const duration = value == null || value === "" ? MEET.durationMinutes : Number(value);
  if (!MEET.durations.includes(duration)) return null;
  return duration;
}

export function meetScheduleConfig(durationMinutes) {
  return {
    timeZone: MEET.timeZone,
    windows: MEET.windows,
    durationMinutes,
    stepMinutes: durationMinutes,
    noticeMs: MEET.noticeHours * 60 * 60 * 1000,
    horizonMs: MEET.horizonDays * 24 * 60 * 60 * 1000,
    dayCount: MEET.horizonDays + 2,
    hideRandom: false
  };
}

function clock(date, timeZone) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date(date));
}

export function dubaiRangeLabel(start, end) {
  const when = new Intl.DateTimeFormat("ar", {
    timeZone: MEET.timeZone,
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(new Date(start));
  return when + "، " + clock(start, MEET.timeZone) + "–" + clock(end, MEET.timeZone) + " بتوقيت دبي";
}

export function visitorRangeLabel(start, end, timeZone) {
  let zone = timeZone || "UTC";
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone }).format(new Date(start));
  } catch (error) {
    zone = "UTC";
  }
  const when = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date(start));
  return when + "–" + clock(end, zone) + " (" + zone + ")";
}

function icsStamp(date) {
  return new Date(date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\n|\r/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function fold(line) {
  const max = 73;
  if (line.length <= max) return line;
  let out = line.slice(0, max);
  let rest = line.slice(max);
  while (rest.length) {
    out += "\r\n " + rest.slice(0, max - 1);
    rest = rest.slice(max - 1);
  }
  return out;
}

function cnParam(name) {
  const clean = String(name || "").replace(/[\r\n]/g, " ").trim();
  if (!clean) return "";
  return ';CN="' + clean.replace(/\\/g, "\\\\").replace(/"/g, "'") + '"';
}

function inviteUid(start, email) {
  const basis = icsStamp(start) + "|" + String(email || "").toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < basis.length; i++) {
    hash ^= basis.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return "meet-" + (hash >>> 0).toString(16) + "@marwandoesai.com";
}

export function meetIcs({ start, end, summary, description, method, organizer, attendees, uid }) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Marwan Abu Sakha//meet//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:" + (method || "PUBLISH")
  ];
  lines.push(
    "BEGIN:VEVENT",
    "UID:" + (uid || inviteUid(start, organizer && organizer.email)),
    "DTSTAMP:" + icsStamp(new Date()),
    "DTSTART:" + icsStamp(start),
    "DTEND:" + icsStamp(end),
    "SUMMARY:" + icsText(summary),
    "DESCRIPTION:" + icsText(description),
    "LOCATION:Online",
    "STATUS:CONFIRMED",
    "SEQUENCE:0"
  );
  if (organizer && organizer.email) {
    lines.push("ORGANIZER" + cnParam(organizer.name) + ":mailto:" + organizer.email);
  }
  for (const person of attendees || []) {
    if (!person || !person.email) continue;
    const rsvp = person.rsvp ? "TRUE" : "FALSE";
    const partstat = person.partstat || "NEEDS-ACTION";
    lines.push(
      "ATTENDEE" + cnParam(person.name) + ";ROLE=REQ-PARTICIPANT;PARTSTAT=" + partstat + ";RSVP=" + rsvp + ":mailto:" + person.email
    );
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function hostInviteIcs({ start, end, summary, description, bookerName, bookerEmail }) {
  return meetIcs({
    start,
    end,
    summary,
    description,
    method: "REQUEST",
    uid: inviteUid(start, bookerEmail),
    organizer: { name: HOST_NAME, email: HOST_EMAIL },
    attendees: [
      { name: HOST_NAME, email: HOST_EMAIL, partstat: "ACCEPTED", rsvp: false },
      { name: bookerName, email: bookerEmail, partstat: "NEEDS-ACTION", rsvp: true }
    ]
  });
}

export function googleCalendarUrl({ start, end, title, details }) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: icsStamp(start) + "/" + icsStamp(end),
    details: String(details || "").slice(0, 800),
    location: "Online"
  });
  return "https://calendar.google.com/calendar/render?" + params.toString();
}

export function callSummary(lang) {
  return lang === "en" ? "Call with Marwan Abu Sakha" : "مكالمة مع مروان أبو سخا";
}
