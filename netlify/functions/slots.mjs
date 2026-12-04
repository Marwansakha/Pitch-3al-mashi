import { getStore } from "@netlify/blobs";
import { buildSchedule } from "./lib/availability.mjs";
import { busyFromFeeds } from "./lib/calendar.mjs";

const CACHE_MS = 5 * 60 * 1000;
const cache = { at: 0, key: "", busy: [] };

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

async function bookedStarts() {
  try {
    const { blobs } = await store().list();
    return blobs.map((blob) => blob.key);
  } catch (error) {
    console.error("booking list failed");
    return [];
  }
}

async function busyTimes(urls, rangeStart, rangeEnd) {
  const key = urls.join("\n");
  if (cache.key === key && Date.now() - cache.at < CACHE_MS) return cache.busy;
  const busy = await busyFromFeeds(urls, rangeStart, rangeEnd);
  cache.key = key;
  cache.at = Date.now();
  cache.busy = busy;
  return busy;
}

export default async function slots(req) {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const urls = feedUrls();
  const now = new Date();
  const rangeEnd = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000);
  const busy = urls.length ? await busyTimes(urls, now, rangeEnd) : [];
  const days = buildSchedule({
    now,
    busy,
    bookedStarts: await bookedStarts(),
    dayCount: 14
  });
  return Response.json(
    { calendarConnected: urls.length > 0, timezone: "Asia/Riyadh", days },
    { headers: { "cache-control": "private, max-age=60" } }
  );
}

export const config = {
  rateLimit: {
    windowLimit: 30,
    windowSize: 60,
    aggregateBy: ["ip"]
  }
};
