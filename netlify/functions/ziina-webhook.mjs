import { getStore } from "@netlify/blobs";
import {
  ZIINA_API_BASE,
  resolveZiinaFeeAed,
  getCommerceStore,
  getOrder,
  jsonReply,
  normalizeCardDetails,
  sendMetaCapiPurchase,
  updateOrder,
  verifyHmacSignature
} from "./lib/ziina-store.mjs";

const WORKSHOP_SEATS_STORE = "workshop-seats";

async function markWorkshopSeatPaid(order, env, customSeatsStore) {
  if (!order?.sessionId || !order?.buyer?.email || order.test) return false;
  try {
    const seatsStore = customSeatsStore || getStore({ name: WORKSHOP_SEATS_STORE, consistency: "strong" });
    const key = "bookings:" + (env.CONTEXT || "dev");
    const bookings = (await seatsStore.get(key, { type: "json" })) || [];
    if (!Array.isArray(bookings)) return false;

    const emailLower = order.buyer.email.toLowerCase();
    let matched = false;
    const updated = bookings.map((row) => {
      if (
        row &&
        row.sessionId === order.sessionId &&
        String(row.email || "").toLowerCase() === emailLower
      ) {
        matched = true;
        return {
          ...row,
          paid: true,
          paymentProvider: "ziina",
          paymentIntentId: order.paymentIntentId,
          paidAt: order.paidAt
        };
      }
      return row;
    });

    if (matched) {
      await seatsStore.setJSON(key, updated);
    }
    return matched;
  } catch {
    return false;
  }
}

export function createZiinaWebhookHandler(deps = {}) {
  return async function handler(request) {
    if (request.method !== "POST") return jsonReply({ error: "method_not_allowed" }, 405);

    const env = deps.env || process.env;
    const fetchImpl = deps.fetch || fetch;
    const webhookSecret = env.ZIINA_WEBHOOK_SECRET || "";
    const apiToken = env.ZIINA_API_TOKEN || "";

    if (!webhookSecret) {
      return jsonReply({ error: "webhook_secret_not_configured" }, 503);
    }

    let rawBody = "";
    try {
      rawBody = await request.text();
    } catch {
      return jsonReply({ error: "invalid_body" }, 400);
    }

    const sig = request.headers.get("x-hmac-signature") || request.headers.get("X-Hmac-Signature") || "";
    if (!verifyHmacSignature(rawBody, sig, webhookSecret)) {
      return jsonReply({ error: "invalid_signature" }, 401);
    }

    let event;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return jsonReply({ error: "invalid_json" }, 400);
    }

    const eventType = String(event?.event || "").trim();
    if (eventType !== "payment_intent.status.updated") {
      return jsonReply({ ok: true, ignored: true, event: eventType });
    }

    const webhookData = event?.data || {};
    const paymentIntentId = String(webhookData.id || "").trim();
    if (!paymentIntentId) {
      return jsonReply({ error: "missing_payment_intent_id" }, 400);
    }

    // Re-fetch live payment intent status from Ziina API to confirm authenticity & latest card_details
    let verifiedIntent = webhookData;
    if (apiToken) {
      try {
        const res = await fetchImpl(`${ZIINA_API_BASE}/payment_intent/${encodeURIComponent(paymentIntentId)}`, {
          method: "GET",
          headers: {
            authorization: `Bearer ${apiToken}`,
            accept: "application/json"
          }
        });
        if (!res.ok) {
          return jsonReply({ error: "ziina_verify_failed", status: res.status }, 502);
        }
        verifiedIntent = await res.json();
      } catch {
        return jsonReply({ error: "ziina_verify_network_error" }, 502);
      }
    }

    const liveStatus = String(verifiedIntent?.status || "").trim().toLowerCase();
    const store = getCommerceStore(deps.store);
    const existing = await getOrder(paymentIntentId, store);

    if (liveStatus !== "completed") {
      if (existing && existing.status !== "completed") {
        await updateOrder(paymentIntentId, { status: liveStatus || existing.status }, store);
      }
      return jsonReply({ ok: true, paymentIntentId, status: liveStatus, action: "none" });
    }

    // Idempotency guard: if already marked completed, do not double-process or double-fire CAPI
    if (existing && existing.status === "completed" && existing.paidAt) {
      return jsonReply({ ok: true, paymentIntentId, status: "completed", idempotent: true });
    }

    const amountFils = Number(existing?.amountFils || verifiedIntent?.amount || 0);
    const currency = String(existing?.currency || verifiedIntent?.currency_code || "AED").toUpperCase();
    const rawCard = verifiedIntent?.card_details || webhookData?.card_details || {};
    const cardDetails = normalizeCardDetails(rawCard);
    const liveFeeFils = verifiedIntent?.fee_amount ?? webhookData?.fee_amount ?? null;
    const feeCalc = resolveZiinaFeeAed(amountFils, cardDetails.countryCode, currency, liveFeeFils);
    const nowIso = new Date().toISOString();

    const completedOrder = await updateOrder(
      paymentIntentId,
      {
        paymentIntentId,
        amountFils,
        currency,
        status: "completed",
        test: existing ? Boolean(existing.test) : Boolean(verifiedIntent?.test),
        cardDetails,
        feeAed: feeCalc.feeAed,
        netAed: feeCalc.netAed,
        paidAt: nowIso,
        delivery: {
          status: "ready_for_delivery",
          preparedAt: nowIso,
          note: "Delivery hook ready — automated confirmation/Zoom email stays disabled until Marwan approves"
        }
      },
      store
    );

    // Link paid status back to workshop-seats signup record if applicable (non-test)
    await markWorkshopSeatPaid(completedOrder, env, deps.seatsStore);

    // Fire server-side Meta Conversions API (CAPI) Purchase event with paymentIntentId as event_id
    let capiResult = { sent: false, reason: "not_configured" };
    if (env.META_PIXEL_ID && env.META_CAPI_ACCESS_TOKEN) {
      capiResult = await sendMetaCapiPurchase({
        order: completedOrder,
        pixelId: env.META_PIXEL_ID,
        accessToken: env.META_CAPI_ACCESS_TOKEN,
        eventSourceUrl: "https://marwandoesai.com/grok-workshop/payment-confirmed",
        fetchImpl
      });
      if (capiResult.sent) {
        await updateOrder(paymentIntentId, { capiSentAt: new Date().toISOString() }, store);
      }
    }

    return jsonReply({
      ok: true,
      paymentIntentId,
      status: "completed",
      feeAed: feeCalc.feeAed,
      netAed: feeCalc.netAed,
      cardCountry: cardDetails.countryCode,
      capiSent: Boolean(capiResult.sent)
    });
  };
}

export default createZiinaWebhookHandler();
