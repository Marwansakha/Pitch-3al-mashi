import { getStore } from "@netlify/blobs";

export const COMMERCE_STORE = "ai4e-commerce";
export const SESSIONS_KEY = "sessions:config";
export const SAR_PER_AED = 1.021104;
export const AED_PER_USD = 3.6725;

export function aedToSar(aed) {
  const n = Number(aed);
  if (!Number.isFinite(n) || n <= 0) return 980;
  return Math.round(n * SAR_PER_AED);
}

export function aedToUsd(aed) {
  const n = Number(aed);
  if (!Number.isFinite(n) || n <= 0) return 261;
  return Math.round(n / AED_PER_USD);
}

export const DEFAULT_SESSIONS = [
  {
    id: "2026-12-18",
    courseId: "grok-executives",
    courseName: "Grok for Executives Workshop",
    title: "Dec 18–19 Cohort",
    dates: "18 و19 ديسمبر 2026",
    datesEn: "18 & 19 December 2026",
    time: "7:00–9:00 PM Dubai (6:00–8:00 PM Amman/Riyadh)",
    priceAed: 780,
    priceSar: 796,
    priceUsd: 212,
    capacity: 20,
    visibleOnSite: false,
    status: "sold_out",
    checkoutMode: "ziina",
    updatedAt: "2026-12-21T00:00:00.000Z"
  },
  {
    id: "2026-12-25",
    courseId: "grok-executives",
    courseName: "Grok for Executives Workshop",
    title: "Dec 25–26 Cohort",
    dates: "25 و26 ديسمبر 2026",
    datesEn: "25 & 26 December 2026",
    time: "7:00–9:00 PM Dubai (6:00–8:00 PM Amman/Riyadh)",
    priceAed: 780,
    priceSar: 796,
    priceUsd: 212,
    capacity: 20,
    visibleOnSite: false,
    status: "sold_out",
    checkoutMode: "ziina",
    updatedAt: "2026-12-21T00:00:00.000Z"
  },
  {
    id: "2027-01-02",
    courseId: "grok-executives",
    courseName: "Grok for Executives Workshop",
    title: "Jan 2–3 Cohort",
    dates: "2 و3 يناير 2027",
    datesEn: "2 & 3 January 2027",
    time: "7:00–9:00 PM Dubai (6:00–8:00 PM Amman/Riyadh)",
    priceAed: 960,
    priceSar: 980,
    priceUsd: 261,
    capacity: 20,
    visibleOnSite: true,
    status: "open",
    checkoutMode: "ziina",
    updatedAt: "2026-12-21T00:00:00.000Z"
  },
  {
    id: "2027-01-16",
    courseId: "grok-executives",
    courseName: "Grok for Executives Workshop",
    title: "Jan 16–17 Cohort",
    dates: "16 و17 يناير 2027",
    datesEn: "16 & 17 January 2027",
    time: "7:00–9:00 PM Dubai (6:00–8:00 PM Amman/Riyadh)",
    priceAed: 960,
    priceSar: 980,
    priceUsd: 261,
    capacity: 20,
    visibleOnSite: false,
    status: "hidden",
    checkoutMode: "ziina",
    updatedAt: "2026-12-21T00:00:00.000Z"
  },
  {
    id: "2027-01-30",
    courseId: "grok-executives",
    courseName: "Grok for Executives Workshop",
    title: "Jan 30–31 Cohort",
    dates: "30 و31 يناير 2027",
    datesEn: "30 & 31 January 2027",
    time: "7:00–9:00 PM Dubai (6:00–8:00 PM Amman/Riyadh)",
    priceAed: 960,
    priceSar: 980,
    priceUsd: 261,
    capacity: 20,
    visibleOnSite: false,
    status: "hidden",
    checkoutMode: "ziina",
    updatedAt: "2026-12-21T00:00:00.000Z"
  }
];

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function positiveMoney(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? round2(n) : null;
}

function intOrNull(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function normalizeSession(raw) {
  const allowedStatus = new Set(["open", "sold_out", "hidden", "archived"]);
  const allowedMode = new Set(["ziina", "barq", "waitlist"]);
  const status = allowedStatus.has(raw.status) ? raw.status : (raw.visibleOnSite ? "open" : "hidden");

  // priceAed is always the FINAL price (after discount). priceFils mirrors it.
  const priceFromFils = raw.priceFils != null && raw.priceFils !== "" && positiveMoney(Number(raw.priceFils) / 100);
  const priceAed = positiveMoney(raw.priceAed) ?? (priceFromFils || 960);
  const priceFils = Math.round(priceAed * 100);

  // Discount pricing: originalPrice is the crossed-out price, never below the final price.
  const origFromFils = raw.originalPriceFils != null && raw.originalPriceFils !== "" && positiveMoney(Number(raw.originalPriceFils) / 100);
  let originalPriceAed = positiveMoney(raw.originalPriceAed) ?? (origFromFils || priceAed);
  if (originalPriceAed < priceAed) originalPriceAed = priceAed;
  let discountPct = Number(raw.discountPct);
  if (!Number.isFinite(discountPct) || discountPct < 0) {
    discountPct = originalPriceAed > priceAed ? round2((1 - priceAed / originalPriceAed) * 100) : 0;
  }
  discountPct = Math.min(99, Math.round(discountPct * 10) / 10);
  if (originalPriceAed <= priceAed) discountPct = 0;
  const originalPriceFils = Math.round(originalPriceAed * 100);

  const capacity = Math.max(1, Math.min(500, Math.round(Number(raw.capacity) || 20)));
  let seatsLeftOverride = intOrNull(raw.seatsLeftOverride);
  if (seatsLeftOverride != null) seatsLeftOverride = Math.max(0, Math.min(capacity, seatsLeftOverride));
  const seatsBookedAtOverride = seatsLeftOverride == null ? null : Math.max(0, intOrNull(raw.seatsBookedAtOverride) ?? 0);

  return {
    id: String(raw.id || "").trim().slice(0, 64),
    courseId: String(raw.courseId || "grok-executives").trim().slice(0, 64),
    courseName: String(raw.courseName || "Grok for Executives Workshop").trim().slice(0, 120),
    title: String(raw.title || raw.id || "Untitled Session").trim().slice(0, 120),
    dates: String(raw.dates || "").trim().slice(0, 120),
    datesEn: String(raw.datesEn || raw.title || raw.dates || "").trim().slice(0, 120),
    time: String(raw.time || "7:00–9:00 PM Dubai").trim().slice(0, 120),
    priceAed,
    priceFils,
    priceSar: aedToSar(priceAed),
    priceUsd: aedToUsd(priceAed),
    originalPriceAed,
    originalPriceFils,
    originalPriceSar: aedToSar(originalPriceAed),
    originalPriceUsd: aedToUsd(originalPriceAed),
    discountPct,
    capacity,
    seatsLeftOverride,
    seatsBookedAtOverride,
    visibleOnSite: Boolean(raw.visibleOnSite),
    status,
    checkoutMode: allowedMode.has(raw.checkoutMode) ? raw.checkoutMode : "ziina",
    updatedAt: raw.updatedAt || new Date().toISOString()
  };
}

// Seats shown on the site. Without a manual override: capacity - booked.
// With a manual override (Marwan typed "Seats Left"): the saved number minus any
// bookings that arrived after he saved it, so new paid orders still decrement it.
export function computeSeats(s, booked) {
  const capacity = Math.max(1, Number(s.capacity || 20));
  const bookedNow = Math.max(0, Number(booked || 0));
  const hasOverride = s.seatsLeftOverride !== null && s.seatsLeftOverride !== undefined && Number.isFinite(Number(s.seatsLeftOverride));
  let seatsLeft;
  if (hasOverride) {
    const base = Math.max(0, Number(s.seatsBookedAtOverride || 0));
    const newBookings = Math.max(0, bookedNow - base);
    seatsLeft = Number(s.seatsLeftOverride) - newBookings;
  } else {
    seatsLeft = capacity - bookedNow;
  }
  seatsLeft = Math.max(0, Math.min(capacity, Math.round(seatsLeft)));
  const isSoldOut = s.status === "sold_out" || seatsLeft <= 0;
  if (isSoldOut) seatsLeft = 0;
  return {
    capacity,
    seatsLeft,
    seatsBooked: Math.max(0, capacity - seatsLeft),
    isSoldOut,
    seatsManual: hasOverride
  };
}

export async function loadSessionsConfig() {
  const store = getStore({ name: COMMERCE_STORE, consistency: "strong" });
  const existing = await store.get(SESSIONS_KEY, { type: "json" }).catch(() => null);
  if (existing && Array.isArray(existing.sessions) && existing.sessions.length > 0) {
    return {
      sessions: existing.sessions.map(normalizeSession),
      updatedAt: existing.updatedAt || new Date().toISOString(),
      source: "blobs"
    };
  }
  return {
    sessions: DEFAULT_SESSIONS.map(normalizeSession),
    updatedAt: new Date().toISOString(),
    source: "seeded"
  };
}

export async function saveSessionsConfig(sessions) {
  const store = getStore({ name: COMMERCE_STORE, consistency: "strong" });
  const now = new Date().toISOString();
  const payload = {
    sessions: sessions.map(normalizeSession),
    updatedAt: now
  };
  await store.setJSON(SESSIONS_KEY, payload);
  return { ...payload, source: "blobs" };
}
