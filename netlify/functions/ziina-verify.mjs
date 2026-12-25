import {
  ZIINA_API_BASE,
  resolveZiinaFeeAed,
  getCommerceStore,
  getOrder,
  jsonReply,
  normalizeCardDetails,
  round2,
  updateOrder
} from "./lib/ziina-store.mjs";

function validIntentId(id) {
  return /^[a-zA-Z0-9_-]{8,128}$/.test(id);
}

export function createZiinaVerifyHandler(deps = {}) {
  return async function handler(request) {
    if (request.method !== "GET") return jsonReply({ error: "method_not_allowed" }, 405);

    const env = deps.env || process.env;
    const fetchImpl = deps.fetch || fetch;
    const url = new URL(request.url);
    const paymentIntentId = String(url.searchParams.get("payment_intent_id") || "").trim();

    if (!validIntentId(paymentIntentId)) {
      return jsonReply({ verified: false, error: "invalid_payment_intent_id" }, 400);
    }

    const store = getCommerceStore(deps.store);
    let order = await getOrder(paymentIntentId, store);

    // If order is missing or not yet completed locally (buyer arrived before webhook), check Ziina live
    if ((!order || order.status !== "completed") && env.ZIINA_API_TOKEN) {
      try {
        const res = await fetchImpl(`${ZIINA_API_BASE}/payment_intent/${encodeURIComponent(paymentIntentId)}`, {
          method: "GET",
          headers: {
            authorization: `Bearer ${env.ZIINA_API_TOKEN}`,
            accept: "application/json"
          }
        });
        if (res.ok) {
          const live = await res.json();
          const liveStatus = String(live?.status || "").toLowerCase();
          if (liveStatus === "completed") {
            const amountFils = Number(order?.amountFils || live?.amount || 0);
            const currency = String(order?.currency || live?.currency_code || "AED").toUpperCase();
            const cardDetails = normalizeCardDetails(live?.card_details || {});
            const feeCalc = resolveZiinaFeeAed(amountFils, cardDetails.countryCode, currency, live?.fee_amount ?? null);
            const nowIso = new Date().toISOString();
            order = await updateOrder(
              paymentIntentId,
              {
                paymentIntentId,
                amountFils,
                currency,
                status: "completed",
                test: order ? Boolean(order.test) : Boolean(live?.test),
                cardDetails,
                feeAed: feeCalc.feeAed,
                netAed: feeCalc.netAed,
                paidAt: order?.paidAt || nowIso,
                delivery: order?.delivery?.status === "ready_for_delivery"
                  ? order.delivery
                  : {
                      status: "ready_for_delivery",
                      preparedAt: nowIso,
                      note: "Reconciled on thank-you verification; delivery hook ready"
                    }
              },
              store
            );
          } else if (order && liveStatus && liveStatus !== order.status) {
            order = await updateOrder(paymentIntentId, { status: liveStatus }, store);
          }
        }
      } catch {
        // Fall through to current store state
      }
    }

    if (!order) {
      return jsonReply({ verified: false, status: "not_found", paymentIntentId }, 404);
    }

    const verified = order.status === "completed";
    const amountAed = round2(Number(order.amountFils || 0) / 100);

    return jsonReply({
      verified,
      status: order.status,
      paymentIntentId: order.paymentIntentId,
      eventId: order.paymentIntentId,
      test: Boolean(order.test),
      courseId: order.courseId || "grok-workshop",
      sessionId: order.sessionId || "",
      productName: order.productName || "AI4Executives — Grok Bot Workshop",
      amountAed,
      currency: order.currency || "AED",
      paidAt: order.paidAt || null,
      metaPixelId: env.META_PIXEL_ID || "",
      intakeSubmitted: Boolean(order.intake && order.intake.submittedAt)
    });
  };
}

export default createZiinaVerifyHandler();
