import {
  getCommerceStore,
  getOrder,
  jsonReply,
  updateOrder
} from "./lib/ziina-store.mjs";
import { intakeSubmitted, parseIntake, publicIntake, validIntentId } from "./lib/intake.mjs";

export function createZiinaIntakeHandler(deps = {}) {
  return async function handler(request) {
    if (request.method === "OPTIONS") return jsonReply({ ok: true });

    const store = getCommerceStore(deps.store);

    if (request.method === "GET") {
      const url = new URL(request.url);
      const paymentIntentId = String(url.searchParams.get("payment_intent_id") || "").trim();
      if (!validIntentId(paymentIntentId)) {
        return jsonReply({ ok: false, error: "invalid_payment_intent_id" }, 400);
      }
      const order = await getOrder(paymentIntentId, store);
      if (!order) return jsonReply({ ok: false, error: "not_found" }, 404);
      return jsonReply({
        ok: true,
        paymentIntentId,
        verified: order.status === "completed",
        status: order.status || "pending",
        intakeSubmitted: intakeSubmitted(order),
        intake: publicIntake(order.intake)
      });
    }

    if (request.method !== "POST") return jsonReply({ error: "method_not_allowed" }, 405);

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonReply({ error: "invalid_json" }, 400);
    }

    const paymentIntentId = String(body?.paymentIntentId || body?.payment_intent_id || "").trim();
    if (!validIntentId(paymentIntentId)) {
      return jsonReply({ error: "invalid_payment_intent_id" }, 400);
    }

    const order = await getOrder(paymentIntentId, store);
    if (!order) return jsonReply({ error: "not_found" }, 404);
    if (order.status !== "completed") {
      return jsonReply({ error: "payment_not_completed", status: order.status || "pending" }, 409);
    }

    if (intakeSubmitted(order) && body?.overwrite !== true) {
      return jsonReply({
        ok: true,
        alreadySubmitted: true,
        paymentIntentId,
        intake: publicIntake(order.intake)
      });
    }

    const parsed = parseIntake(body);
    if (!parsed.ok) return jsonReply({ error: "invalid_fields", fields: parsed.errors }, 400);

    const nowIso = new Date().toISOString();
    const saved = await updateOrder(
      paymentIntentId,
      {
        intake: {
          ...parsed.intake,
          submittedAt: nowIso
        }
      },
      store
    );

    return jsonReply({
      ok: true,
      paymentIntentId,
      intake: publicIntake(saved.intake)
    });
  };
}

export default createZiinaIntakeHandler();

export const config = {
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ["ip"]
  }
};
