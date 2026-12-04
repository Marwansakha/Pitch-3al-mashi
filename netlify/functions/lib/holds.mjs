import { getStore } from "@netlify/blobs";

export function namedStore(prefix) {
  const context = Netlify.env.get("CONTEXT") || "dev";
  return getStore({ name: prefix + "-" + context, consistency: "strong" });
}

export async function listHoldRanges(store, now) {
  const moment = now instanceof Date ? now : new Date();
  const cutoff = moment.getTime() - 24 * 60 * 60 * 1000;
  const { blobs } = await store.list();
  const ranges = [];
  for (const blob of blobs) {
    const keyTime = Date.parse(blob.key);
    if (Number.isFinite(keyTime) && keyTime < cutoff) continue;
    const record = await store.get(blob.key, { type: "json", consistency: "strong" });
    if (!record || !record.start || !record.end) continue;
    const start = new Date(record.start);
    const end = new Date(record.end);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    if (end.getTime() <= moment.getTime()) continue;
    ranges.push({ start: start.toISOString(), end: end.toISOString() });
  }
  return ranges;
}

export async function quietRanges(prefix, now) {
  try {
    return await listHoldRanges(namedStore(prefix), now);
  } catch (error) {
    console.error("hold list failed");
    return null;
  }
}
