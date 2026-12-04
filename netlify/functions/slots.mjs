import { buildSchedule } from "./lib/availability.mjs";
import { busyFromFeeds } from "./lib/calendar.mjs";
import { feedUrls } from "./lib/feeds.mjs";
import { namedStore, quietRanges } from "./lib/holds.mjs";
import { MEET, meetDuration, meetScheduleConfig } from "./lib/meet.mjs";

const CACHE_MS = 5 * 60 * 1000;
const cache = { at: 0, key: "", busy: [], failed: 0 };

function gpStore() {
  return namedStore("gp-book");
}

async function bookedStarts() {
  try {
    const { blobs } = await gpStore().list();
    return blobs.map((blob) => blob.key);
  } catch (error) {
    console.error("booking list failed");
    return [];
  }
}

async function busyTimes(urls, rangeStart, rangeEnd) {
  const key = urls.join("\n");
  if (cache.key === key && Date.now() - cache.at < CACHE_MS) {
    return { busy: cache.busy, failed: cache.failed };
  }
  const busy = await busyFromFeeds(urls, rangeStart, rangeEnd);
  cache.key = key;
  cache.at = Date.now();
  cache.busy = busy;
  cache.failed = busy.failed || 0;
  return { busy, failed: cache.failed };
}

function meetProfile(url) {
  const params = new URL(url).searchParams;
  if (params.get("profile") !== "meet") return null;
  const duration = meetDuration(params.get("duration"));
  if (!duration) return { error: "duration" };
  return { duration };
}

export default async function slots(req) {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const meet = meetProfile(req.url);
  if (meet && meet.error) return Response.json({ error: meet.error }, { status: 400 });
  const urls = feedUrls();
  const now = new Date();
  const rangeEnd = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000);
  const loaded = urls.length ? await busyTimes(urls, now, rangeEnd) : { busy: [], failed: 0 };
  const meetRanges = (await quietRanges("meet-book", now)) || [];
  if (meet) {
    const calendarReady = urls.length > 0 && loaded.failed < urls.length;
    let gpRanges = [];
    if (calendarReady) {
      const listed = await quietRanges("gp-book", now);
      if (!listed) {
        return Response.json({ error: "unavailable" }, { status: 503 });
      }
      gpRanges = listed;
    }
    const config = meetScheduleConfig(meet.duration);
    const days = calendarReady
      ? buildSchedule({
        now,
        busy: loaded.busy,
        bookedRanges: meetRanges.concat(gpRanges),
        ...config
      })
      : [];
    return Response.json(
      {
        calendarConnected: urls.length > 0,
        calendarReady,
        timezone: MEET.timeZone,
        durationMinutes: meet.duration,
        durations: MEET.durations,
        noticeHours: MEET.noticeHours,
        horizonDays: MEET.horizonDays,
        days
      },
      { headers: { "cache-control": "private, no-store" } }
    );
  }
  const days = buildSchedule({
    now,
    busy: loaded.busy,
    bookedStarts: await bookedStarts(),
    bookedRanges: meetRanges,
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
