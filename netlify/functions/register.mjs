import { getStore } from "@netlify/blobs";
import { book, offeredSessions, releaseTests, seatsLeft } from "../../grok-workshop/seat-math.mjs";

const STORE = "workshop-seats";

function key() {
  return "bookings:" + (process.env.CONTEXT || "dev");
}

function reply(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

async function catalog(request) {
  const data = await fetch(new URL("/grok-workshop/sessions.json", request.url)).then((res) => {
    if (!res.ok) throw new Error("sessions");
    return res.json();
  });
  const defaultCapacity = data.capacity || 20;
  const sessions = data.sessions.map((session) => {
    const row = {
      id: session.id,
      label: session.label,
      seeded: session.seeded || 0,
      capacity: session.capacity || defaultCapacity,
      closed: Boolean(session.closed),
      hidden: Boolean(session.hidden),
      active: session.active !== false
    };
    if (session.seatsLeftOverride != null && session.seatsLeftOverride !== "") {
      row.seatsLeftOverride = Number(session.seatsLeftOverride);
    }
    if (session.overrideBaselineBooked != null && session.overrideBaselineBooked !== "") {
      row.overrideBaselineBooked = Number(session.overrideBaselineBooked);
    }
    if (typeof session.displaySeats === "string" && session.displaySeats) {
      row.displaySeats = session.displaySeats;
    }
    return row;
  });
  return { defaultCapacity, sessions };
}

async function loadBookings(store) {
  return (await store.get(key(), { type: "json" })) || [];
}

function summary(sessions, bookings, defaultCapacity) {
  return {
    sessions: offeredSessions(sessions, bookings, defaultCapacity).map((session) => {
      const closed = Boolean(session.closed);
      const left = closed ? 0 : seatsLeft(session, bookings);
      return { id: session.id, label: session.label, seatsLeft: left, capacity: session.capacity, full: left === 0, closed };
    })
  };
}

export default async function handler(request) {
  if (request.method === "OPTIONS") return reply({ ok: true });
  let catalogData;
  try {
    catalogData = await catalog(request);
  } catch (error) {
    return reply({ error: "sessions" }, 500);
  }
  const sessions = catalogData.sessions;
  const defaultCapacity = catalogData.defaultCapacity;
  let store;
  try {
    store = getStore({ name: STORE, consistency: "strong" });
  } catch (error) {
    return reply({ error: "store" }, 500);
  }

  if (request.method === "GET") {
    try {
      return reply(summary(sessions, await loadBookings(store), defaultCapacity));
    } catch (error) {
      return reply({ error: "store" }, 500);
    }
  }

  if (request.method !== "POST") return reply({ error: "method" }, 405);

  let body;
  try {
    body = await request.json();
  } catch (error) {
    return reply({ error: "json" }, 400);
  }

  let bookings;
  try {
    bookings = await loadBookings(store);
  } catch (error) {
    return reply({ error: "store" }, 500);
  }

  if (body.action === "release") {
    const next = releaseTests(bookings, body.sessionId || "");
    await store.setJSON(key(), next);
    return reply(summary(sessions, next, defaultCapacity));
  }

  const entry = {
    sessionId: String(body.sessionId || "").trim(),
    name: body.name,
    email: body.email,
    role: body.role,
    phone: body.phone,
    city: body.city,
    country: body.country
  };
  if (!entry.sessionId || !String(entry.name || "").trim() || !String(entry.email || "").trim()) {
    return reply({ error: "fields" }, 400);
  }

  const offered = offeredSessions(sessions, bookings, defaultCapacity);
  const result = book(offered, bookings, entry);
  if (!result.ok) {
    return reply(Object.assign({}, result, { sessions: summary(sessions, bookings, defaultCapacity).sessions }), result.error === "full" ? 409 : 400);
  }
  await store.setJSON(key(), result.bookings);
  return reply({
    ok: true,
    waitlist: Boolean(result.waitlist),
    seatsLeft: result.seatsLeft,
    sessions: summary(sessions, result.bookings, defaultCapacity).sessions
  });
}
