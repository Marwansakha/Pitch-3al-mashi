import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

export const COMMERCE_STORE = "ai4e-commerce";
export const ORDERS_INDEX_KEY = "orders:index";
export const ZIINA_API_BASE = "https://api-v2.ziina.com/api";
export const MAX_INDEX_ITEMS = 5000;

// Default workshop price: 960 AED = 96000 fils, the clean AED equivalent of Marwan's
// 980 SAR price for the upcoming workshop (Dec 21, 2026).
// Override via ZIINA_WORKSHOP_PRICE_FILS, or per session via sessions:config priceAed.
export const DEFAULT_WORKSHOP_PRICE_FILS = 96000;
export const SESSIONS_CONFIG_KEY = "sessions:config";

export const PRODUCT_CATALOG = {
  "grok-workshop": {
    courseId: "grok-workshop",
    productName: "AI4Executives — Grok Bot Workshop",
    defaultAmountFils: DEFAULT_WORKSHOP_PRICE_FILS,
    currency: "AED",
    cancelPath: "/grok-workshop/january?payment=cancelled",
    failurePath: "/grok-workshop/january?payment=failed",
    successPath: "/grok-workshop/complete-signup"
  },
  "grok-workshop-200usd": {
    courseId: "grok-workshop",
    productName: "AI4Executives — Grok Bot Workshop ($200 AED)",
    defaultAmountFils: 73450,
    currency: "AED",
    cancelPath: "/grok-workshop/january?payment=cancelled",
    failurePath: "/grok-workshop/january?payment=failed",
    successPath: "/grok-workshop/complete-signup"
  }
};

export function getCommerceStore(customStore) {
  if (customStore) return customStore;
  return getStore({ name: COMMERCE_STORE, consistency: "strong" });
}

export function orderKey(paymentIntentId) {
  return "orders:" + String(paymentIntentId || "").trim();
}

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Estimates Ziina processing fees in AED (including 5% UAE VAT on the fee only).
 * Per Ziina Business pricing (Dec 2026):
 * - UAE-issued card priced in AED: (2.6% + 1.00 AED) * 1.05
 * - International (e.g. KSA co-badged mada) card or non-AED: (4.1% + 1.00 AED) * 1.05
 */
export function estimateZiinaFeeAed(amountFils, cardCountryCode, currencyCode = "AED") {
  const amountAed = round2(Number(amountFils || 0) / 100);
  if (amountAed <= 0) {
    return { amountAed: 0, feeAed: 0, netAed: 0, rateType: "unknown", vatIncluded: true };
  }
  const cc = String(cardCountryCode || "").trim().toUpperCase();
  const curr = String(currencyCode || "AED").trim().toUpperCase();
  const isUaeAed = cc === "AE" && curr === "AED";
  const pct = isUaeAed ? 0.026 : 0.041;
  const baseFee = amountAed * pct + 1.0;
  const feeAed = round2(baseFee * 1.05);
  const netAed = round2(amountAed - feeAed);
  return {
    amountAed,
    feeAed,
    netAed,
    rateType: isUaeAed ? "uae_aed_2.6pct_plus_1aed_vat" : "intl_or_fx_4.1pct_plus_1aed_vat",
    vatIncluded: true
  };
}

/**
 * Resolves exact Ziina processing fee when Ziina's API reports fee_amount (in fils),
 * falling back to estimateZiinaFeeAed when fee_amount is absent.
 */
export function resolveZiinaFeeAed(amountFils, cardCountryCode, currencyCode = "AED", liveFeeAmountFils = null) {
  const amountAed = round2(Number(amountFils || 0) / 100);
  if (
    liveFeeAmountFils !== null &&
    liveFeeAmountFils !== undefined &&
    liveFeeAmountFils !== "" &&
    Number.isFinite(Number(liveFeeAmountFils)) &&
    Number(liveFeeAmountFils) >= 0
  ) {
    const feeAed = round2(Number(liveFeeAmountFils) / 100);
    const netAed = round2(amountAed - feeAed);
    return {
      amountAed,
      feeAed,
      netAed,
      rateType: "ziina_reported_fee",
      vatIncluded: true
    };
  }
  return estimateZiinaFeeAed(amountFils, cardCountryCode, currencyCode);
}

export function normalizeCardDetails(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const countryCode = String(src.card_country_code || src.country_code || src.countryCode || "")
    .trim()
    .toUpperCase()
    .slice(0, 2);
  return {
    countryCode: /^[A-Z]{2}$/.test(countryCode) ? countryCode : "",
    brand: String(src.card_brand || src.brand || "").trim().toLowerCase().slice(0, 32),
    funding: String(src.card_funding_type || src.funding || "").trim().toLowerCase().slice(0, 32),
    issuer: String(src.card_issuer || src.issuer || "").trim().slice(0, 120),
    wallet: String(src.wallet_type || src.wallet || "").trim().toLowerCase().slice(0, 32)
  };
}

function validFils(n) {
  return Number.isInteger(n) && n >= 200 && n <= 5000000;
}

/**
 * Looks up a session's priceAed in sessions:config (ai4e-commerce Blobs).
 * Accepts either { sessions: [...] } (admin dashboard shape) or a bare array.
 * Returns { amountFils, session } or null when not found / invalid.
 */
export async function lookupSessionPrice(sessionId, customStore) {
  const id = String(sessionId || "").trim();
  if (!id) return null;
  try {
    const store = getCommerceStore(customStore);
    const cfg = await store.get(SESSIONS_CONFIG_KEY, { type: "json" });
    const list = Array.isArray(cfg) ? cfg : Array.isArray(cfg?.sessions) ? cfg.sessions : [];
    const session = list.find((s) => s && String(s.id || "").trim() === id);
    if (!session) return null;
    // Charge the FINAL price after discount (priceAed / priceFils are kept in sync by the admin API).
    let amountFils;
    if (session.priceAed != null && session.priceAed !== "" && Number(session.priceAed) > 0) {
      amountFils = Math.round(Number(session.priceAed) * 100);
    } else if (session.priceFils != null && session.priceFils !== "") {
      amountFils = Math.round(Number(session.priceFils));
    } else {
      return null;
    }
    if (!validFils(amountFils)) return null;
    return { amountFils, session };
  } catch {
    return null;
  }
}

/**
 * Resolves product + price server-side. The client can never set the price:
 * 1) sessions:config priceAed for the given sessionId (when it is a workshop session)
 * 2) ZIINA_WORKSHOP_PRICE_FILS env
 * 3) catalog default (DEFAULT_WORKSHOP_PRICE_FILS = 96000)
 */
export async function resolveProduct(input, env = process.env, customStore) {
  const courseId = String(input?.courseId || input?.productId || "grok-workshop").trim();
  const sessionId = String(input?.sessionId || "").trim().slice(0, 64);
  const entry = PRODUCT_CATALOG[courseId];

  if (!entry) {
    // Unknown product: no server price source, reject (future digital products get catalog entries).
    return null;
  }

  let amountFils;
  let priceSource;
  const sessionLookup = sessionId ? await lookupSessionPrice(sessionId, customStore) : null;
  const sessionPrice = sessionLookup;
  const sessionRecord = sessionLookup?.session || null;
  const envOverride = Number(env?.ZIINA_WORKSHOP_PRICE_FILS || 0);

  if (courseId === "grok-workshop" && sessionPrice) {
    amountFils = sessionPrice.amountFils;
    priceSource = "sessions:config";
  } else if (courseId === "grok-workshop" && validFils(envOverride)) {
    amountFils = envOverride;
    priceSource = "env";
  } else {
    amountFils = entry.defaultAmountFils;
    priceSource = "catalog";
  }

  return {
    courseId: entry.courseId,
    sessionId,
    productName: entry.productName,
    session: sessionRecord,
    amountFils,
    priceSource,
    currency: "AED",
    cancelPath: entry.cancelPath,
    failurePath: entry.failurePath,
    successPath: entry.successPath
  };
}

export function compactOrderSummary(order) {
  return {
    paymentIntentId: order.paymentIntentId,
    courseId: order.courseId || "",
    sessionId: order.sessionId || "",
    productName: order.productName || "",
    amountFils: Number(order.amountFils || 0),
    currency: order.currency || "AED",
    status: order.status || "pending",
    test: Boolean(order.test),
    buyerEmail: order.buyer?.email || "",
    buyerName: order.buyer?.name || "",
    utmSource: order.utm?.source || "",
    utmCampaign: order.utm?.campaign || "",
    cardCountry: order.cardDetails?.countryCode || "",
    cardBrand: order.cardDetails?.brand || "",
    feeAed: order.feeAed ?? null,
    netAed: order.netAed ?? null,
    createdAt: order.createdAt || "",
    paidAt: order.paidAt || null,
    intake: order.intake && order.intake.submittedAt
      ? {
          age: order.intake.age ?? null,
          job: order.intake.job || "",
          employees: order.intake.employees ?? null,
          useCase: order.intake.useCase || "",
          goal: order.intake.goal || "",
          submittedAt: order.intake.submittedAt
        }
      : null
  };
}

export async function saveOrder(order, customStore) {
  const store = getCommerceStore(customStore);
  const key = orderKey(order.paymentIntentId);
  await store.setJSON(key, order);

  const currentIndex = (await store.get(ORDERS_INDEX_KEY, { type: "json" })) || [];
  const list = Array.isArray(currentIndex) ? currentIndex : [];
  const summary = compactOrderSummary(order);
  const filtered = list.filter((item) => item && item.paymentIntentId !== order.paymentIntentId);
  filtered.unshift(summary);
  if (filtered.length > MAX_INDEX_ITEMS) filtered.length = MAX_INDEX_ITEMS;
  await store.setJSON(ORDERS_INDEX_KEY, filtered);
  return order;
}

export async function getOrder(paymentIntentId, customStore) {
  if (!paymentIntentId) return null;
  const store = getCommerceStore(customStore);
  return (await store.get(orderKey(paymentIntentId), { type: "json" })) || null;
}

export async function updateOrder(paymentIntentId, patch, customStore) {
  const store = getCommerceStore(customStore);
  const existing = await getOrder(paymentIntentId, store);
  const merged = {
    ...(existing || { paymentIntentId }),
    ...patch,
    buyer: { ...(existing?.buyer || {}), ...(patch?.buyer || {}) },
    utm: { ...(existing?.utm || {}), ...(patch?.utm || {}) },
    cardDetails: { ...(existing?.cardDetails || {}), ...(patch?.cardDetails || {}) },
    intake: patch?.intake ? { ...(existing?.intake || {}), ...patch.intake } : existing?.intake
  };
  return saveOrder(merged, store);
}

export async function listOrdersIndex(customStore) {
  const store = getCommerceStore(customStore);
  const list = await store.get(ORDERS_INDEX_KEY, { type: "json" });
  return Array.isArray(list) ? list : [];
}

/**
 * Verifies Ziina X-Hmac-Signature (HMAC-SHA256 hex digest) with timing-safe compare.
 */
export function verifyHmacSignature(rawBody, signatureHeader, secret) {
  if (!secret || !signatureHeader || typeof rawBody !== "string") return false;
  const cleaned = String(signatureHeader).trim().replace(/^sha256=/i, "").toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cleaned)) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(cleaned, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function parseCookies(cookieHeader) {
  const out = {};
  const raw = String(cookieHeader || "");
  if (!raw) return out;
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function sha256Normalized(value) {
  const norm = String(value || "").trim().toLowerCase();
  if (!norm) return undefined;
  return crypto.createHash("sha256").update(norm, "utf8").digest("hex");
}

export function normalizePhoneDigits(phone) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  return digits.length >= 7 ? digits : "";
}

/**
 * Sends a server-side Meta Conversions API (CAPI) Purchase event.
 * Uses paymentIntentId as event_id for exact deduplication with browser Meta Pixel.
 */
export async function sendMetaCapiPurchase({
  order,
  pixelId,
  accessToken,
  eventSourceUrl,
  clientIp,
  userAgent,
  fetchImpl = fetch
}) {
  if (!pixelId || !accessToken || !order?.paymentIntentId) {
    return { sent: false, reason: "missing_config" };
  }

  const amountAed = round2(Number(order.amountFils || 0) / 100);
  const userData = {};
  const em = sha256Normalized(order.buyer?.email);
  const ph = sha256Normalized(normalizePhoneDigits(order.buyer?.phone));
  if (em) userData.em = [em];
  if (ph) userData.ph = [ph];
  if (order.utm?.fbc) userData.fbc = order.utm.fbc;
  if (order.utm?.fbp) userData.fbp = order.utm.fbp;
  if (clientIp) userData.client_ip_address = clientIp;
  if (userAgent) userData.client_user_agent = userAgent;

  const eventTime = Math.floor(
    (order.paidAt ? Date.parse(order.paidAt) : Date.now()) / 1000
  );

  const payload = {
    data: [
      {
        event_name: "Purchase",
        event_time: Number.isFinite(eventTime) ? eventTime : Math.floor(Date.now() / 1000),
        event_id: order.paymentIntentId,
        action_source: "website",
        event_source_url: eventSourceUrl || "https://marwandoesai.com/grok-workshop/payment-confirmed",
        user_data: userData,
        custom_data: {
          currency: order.currency || "AED",
          value: amountAed,
          content_ids: [order.courseId || "grok-workshop"],
          content_name: order.productName || "AI4Executives Course",
          content_type: "product",
          order_id: order.paymentIntentId
        }
      }
    ]
  };

  if (order.test && process.env.META_TEST_EVENT_CODE) {
    payload.test_event_code = process.env.META_TEST_EVENT_CODE;
  }

  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return { sent: false, status: res.status, error: errText.slice(0, 300) };
  }

  const json = await res.json().catch(() => ({}));
  return { sent: true, status: res.status, response: json, eventId: order.paymentIntentId };
}

export function jsonReply(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders
    }
  });
}
