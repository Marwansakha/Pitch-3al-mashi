import { getStore } from "@netlify/blobs";
import {
  MAX_BODY,
  STORE,
  ammanDate,
  appendEvents,
  buildEvents,
  eventKey,
  isBot
} from "../../analytics/track.mjs";

function reply(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function hostName(request) {
  try {
    return new URL(request.url).hostname;
  } catch (error) {
    return String(request.headers.get("host") || "");
  }
}

function countryCode(context) {
  const geo = context && context.geo && context.geo.country;
  const code = geo && geo.code ? String(geo.code).trim().toUpperCase() : "";
  return /^[A-Z]{2}$/.test(code) ? code : "";
}

function originAllowed(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch (error) {
    return false;
  }
}

export default async function handler(request, context) {
  if (request.method !== "POST") return reply({ error: "method" }, 405);
  if (!originAllowed(request)) return reply({ error: "origin" }, 403);
  if (isBot(request.headers.get("user-agent"))) {
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }

  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY) return reply({ error: "size" }, 413);
  let raw = "";
  try {
    raw = await request.text();
  } catch (error) {
    return reply({ error: "events" }, 400);
  }
  if (Buffer.byteLength(raw) > MAX_BODY) return reply({ error: "size" }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch (error) {
    return reply({ error: "events" }, 400);
  }

  const now = new Date();
  const host = hostName(request);
  const events = buildEvents(body, {
    host: host,
    country: countryCode(context),
    now: now.toISOString()
  });
  if (!events.length) return reply({ error: "events" }, 400);

  const key = eventKey(host, ammanDate(now.toISOString()));
  try {
    const store = getStore({ name: STORE, consistency: "strong" });
    const existing = await store.get(key, { type: "json" });
    const next = appendEvents(existing, events);
    await store.setJSON(key, next);
    return reply({ ok: true, n: events.length, key: key });
  } catch (error) {
    return reply({ error: "store" }, 500);
  }
}
