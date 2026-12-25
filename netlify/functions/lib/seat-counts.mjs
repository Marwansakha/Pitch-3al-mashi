import { getStore } from "@netlify/blobs";
import { COMMERCE_STORE } from "./sessions-config.mjs";

// Booked seats per session, counted the same way the public /api/sessions counts them:
// unique production signups (test rows skipped) or completed live Ziina orders, whichever is larger.
export const SEATS_STORE = "workshop-seats";

function isTestBooking(row) {
  const email = String(row?.email || "").toLowerCase();
  const name = String(row?.name || "").toLowerCase();
  return (
    email.includes("@example.com") ||
    email.startsWith("test-") ||
    email.includes("test-jack") ||
    name.includes("test ")
  );
}

async function countCompletedZiinaOrdersBySession(commerceStore) {
  const counts = {};
  const index = await commerceStore.get("orders:index", { type: "json" }).catch(() => null);
  if (!index) return counts;
  const items = Array.isArray(index) ? index : Array.isArray(index.orders) ? index.orders : [];
  const rows = await Promise.all(
    items.slice(0, 500).map(async (entry) => {
      if (typeof entry === "string") {
        return commerceStore.get("orders:" + entry, { type: "json" }).catch(() => null);
      }
      if (entry && typeof entry === "object") {
        if (entry.id && !entry.status) {
          return (await commerceStore.get("orders:" + entry.id, { type: "json" }).catch(() => null)) || entry;
        }
        return entry;
      }
      return null;
    })
  );
  for (const o of rows) {
    if (!o || o.test || String(o.status || "").toLowerCase() !== "completed") continue;
    const amtFils = Number(o.amountFils || 0);
    if (amtFils > 0 && amtFils < 1000) continue;
    const sid = String(o.sessionId || "").trim();
    if (!sid) continue;
    counts[sid] = (counts[sid] || 0) + 1;
  }
  return counts;
}

export async function countBookedBySession() {
  const commerceStore = getStore({ name: COMMERCE_STORE, consistency: "strong" });
  const seatsStore = getStore({ name: SEATS_STORE, consistency: "strong" });
  const [prodBookings, paidCounts] = await Promise.all([
    seatsStore.get("bookings:production", { type: "json" }).catch(() => []),
    countCompletedZiinaOrdersBySession(commerceStore).catch(() => ({}))
  ]);
  const bookedBySession = {};
  if (Array.isArray(prodBookings)) {
    const seenPerSession = {};
    for (const row of prodBookings) {
      if (!row || isTestBooking(row)) continue;
      const sid = String(row.sessionId || "").trim();
      if (!sid || sid === "waitlist") continue;
      if (!seenPerSession[sid]) seenPerSession[sid] = new Set();
      const key = String(row.email || row.phone || row.name || Math.random()).toLowerCase();
      seenPerSession[sid].add(key);
    }
    for (const sid of Object.keys(seenPerSession)) {
      bookedBySession[sid] = seenPerSession[sid].size;
    }
  }
  const out = {};
  for (const sid of new Set([...Object.keys(bookedBySession), ...Object.keys(paidCounts || {})])) {
    out[sid] = Math.max(Number(bookedBySession[sid] || 0), Number(paidCounts[sid] || 0));
  }
  return out;
}
