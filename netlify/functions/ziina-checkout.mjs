import {
  ZIINA_API_BASE,
  getCommerceStore,
  jsonReply,
  parseCookies,
  resolveProduct,
  saveOrder
} from "./lib/ziina-store.mjs";
import { computeSeats } from "./lib/sessions-config.mjs";
import { countBookedBySession } from "./lib/seat-counts.mjs";

export const WORKSHOP_USD_CENTS = 26700;
export const OPEN_PAGE_SESSIONS = new Set(["2027-01-15", "2027-01-16"]);

function cleanStr(val, max = 160) {
  return String(val || "").trim().slice(0, max);
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buildOrigin(request) {
  try {
    const u = new URL(request.url);
    return u.origin;
  } catch {
    return "https://marwandoesai.com";
  }
}

async function parseRequestBody(request) {
  const ct = String(request.headers.get("content-type") || "").toLowerCase();
  if (ct.includes("application/x-www-form-urlencoded")) {
    const text = await request.text();
    const params = new URLSearchParams(text);
    const obj = {};
    for (const [k, v] of params.entries()) obj[k] = v;
    return { data: obj, isForm: true };
  }
  const data = await request.json();
  return { data: data || {}, isForm: false };
}

export function createZiinaCheckoutHandler(deps = {}) {
  return async function handler(request) {
    if (request.method === "OPTIONS") return jsonReply({ ok: true });
    if (request.method !== "POST") return jsonReply({ error: "method_not_allowed" }, 405);

    const env = deps.env || process.env;
    const fetchImpl = deps.fetch || fetch;
    const apiToken = env.ZIINA_API_TOKEN || "";
    if (!apiToken) {
      return jsonReply({ error: "ziina_not_configured", message: "ZIINA_API_TOKEN is not set" }, 503);
    }

    let parsed;
    try {
      parsed = await parseRequestBody(request);
    } catch {
      return jsonReply({ error: "invalid_body" }, 400);
    }

    const body = parsed.data;
    const isForm = parsed.isForm || body.redirect === "true" || body.redirect === true;

    const product = await resolveProduct(body, env, deps.store);
    if (!product) {
      return jsonReply({ error: "invalid_product" }, 400);
    }

    const buyer = {
      name: cleanStr(body.name || body.buyer?.name, 120),
      email: cleanStr(body.email || body.buyer?.email, 160).toLowerCase(),
      phone: cleanStr(body.phone || body.buyer?.phone, 40),
      country: cleanStr(body.country || body.buyer?.country, 64)
    };

    // /grok-workshop/january is a one-click checkout ("الدفع على صفحة آمنة، وبتكتب بياناتك هناك"):
    // it sends no buyer details, so a request with neither name nor email is a guest checkout.
    // If the visitor did type an email (main booking form), it must still be valid.
    const guestCheckout = !buyer.email && !buyer.name;
    if (!guestCheckout) {
      if (!buyer.email || !validEmail(buyer.email)) {
        return jsonReply({ error: "invalid_email" }, 400);
      }
      if (!buyer.name) {
        return jsonReply({ error: "missing_name" }, 400);
      }
    }

    // Respect the Admin Dashboard toggle: never open payment for a session that is
    // switched off, hidden, archived, or sold out.
    if (product.sessionId && product.session) {
      const s = product.session;
      // The third weekend of January (15 & 16 January 2027) is opened on the page itself with 6 seats,
      // even while the admin config still lists its older session as hidden.
      const openedOnPage = OPEN_PAGE_SESSIONS.has(String(s.id || ""));
      const unavailable = !openedOnPage && (
        s.visibleOnSite === false ||
        ["hidden", "archived", "sold_out", "closed"].includes(String(s.status || "").toLowerCase()));
      if (unavailable) {
        return jsonReply({ error: "session_unavailable" }, 409);
      }
      // A manual "Seats Left = 0" (or a full session) must not open payment either.
      try {
        const booked = await countBookedBySession();
        if (computeSeats(s, booked[s.id] || 0).seatsLeft <= 0) {
          return jsonReply({ error: "session_unavailable" }, 409);
        }
      } catch {
        // Seat lookup failure should not block a valid checkout.
      }
    }

    const cookies = parseCookies(request.headers.get("cookie"));
    const fbclid = cleanStr(body.fbclid || body.utm?.fbclid, 200);
    const fbp = cleanStr(body.fbp || body.utm?.fbp || cookies._fbp, 200);
    let fbc = cleanStr(body.fbc || body.utm?.fbc || cookies._fbc, 200);
    if (!fbc && fbclid) {
      fbc = `fb.1.${Date.now()}.${fbclid}`;
    }

    const utm = {
      source: cleanStr(body.utm_source || body.utm?.source, 120),
      medium: cleanStr(body.utm_medium || body.utm?.medium, 120),
      campaign: cleanStr(body.utm_campaign || body.utm?.campaign, 160),
      content: cleanStr(body.utm_content || body.utm?.content, 160),
      term: cleanStr(body.utm_term || body.utm?.term, 160),
      fbclid,
      fbp,
      fbc,
      landingPath: cleanStr(body.landingPath || body.utm?.landingPath, 240)
    };

    // Always default to test mode unless ZIINA_LIVE_MODE is explicitly "true"
    const isLiveMode = String(env.ZIINA_LIVE_MODE || "").trim().toLowerCase() === "true";
    const testMode = !isLiveMode;

    const origin = buildOrigin(request);
    const successUrl = `${origin}${product.successPath}?payment_intent_id={PAYMENT_INTENT_ID}`;
    const cancelUrl = `${origin}${product.cancelPath}`;
    const failureUrl = `${origin}${product.failurePath}`;

    const message = product.sessionId
      ? `${product.productName} (${product.sessionId})`
      : product.productName;

    // USD pricing (Dec 22, 2026): 980 AED at the fixed peg 3.6725 = $266.85, rounded to $267 USD.
    // Every workshop checkout charges 26700 USD cents so the charge matches the $267 shown on the page.
    const chargeUsdCents = product.courseId === "grok-workshop" ? WORKSHOP_USD_CENTS : product.amountFils;
    const chargeCurrency = product.courseId === "grok-workshop" ? "USD" : "AED";

    const ziinaPayload = {
      amount: chargeUsdCents,
      currency_code: chargeCurrency,
      message,
      success_url: successUrl,
      cancel_url: cancelUrl,
      failure_url: failureUrl,
      test: testMode
    };

    let ziinaRes;
    try {
      ziinaRes = await fetchImpl(`${ZIINA_API_BASE}/payment_intent`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiToken}`,
          "content-type": "application/json",
          accept: "application/json"
        },
        body: JSON.stringify(ziinaPayload)
      });
    } catch {
      return jsonReply({ error: "ziina_network_error" }, 502);
    }

    if (!ziinaRes.ok) {
      const errText = await ziinaRes.text().catch(() => "");
      return jsonReply(
        { error: "ziina_api_error", status: ziinaRes.status, detail: errText.slice(0, 240) },
        502
      );
    }

    const intent = await ziinaRes.json();
    const paymentIntentId = String(intent?.id || "").trim();
    const redirectUrl = String(intent?.redirect_url || "").trim();

    if (!paymentIntentId || !redirectUrl) {
      return jsonReply({ error: "ziina_invalid_response" }, 502);
    }

    const nowIso = new Date().toISOString();
    const order = {
      paymentIntentId,
      courseId: product.courseId,
      sessionId: product.sessionId,
      productName: product.productName,
      amountFils: chargeUsdCents,
      currency: chargeCurrency,
      status: String(intent.status || "pending").toLowerCase(),
      test: testMode,
      buyer,
      utm,
      cardDetails: { countryCode: "", brand: "", funding: "", issuer: "", wallet: "" },
      feeAed: null,
      netAed: null,
      createdAt: nowIso,
      paidAt: null,
      capiSentAt: null,
      delivery: { status: "pending_payment", preparedAt: null, note: "" }
    };

    try {
      const store = getCommerceStore(deps.store);
      await saveOrder(order, store);
    } catch {
      return jsonReply({ error: "store_write_failed" }, 500);
    }

    if (isForm) {
      return new Response(null, {
        status: 303,
        headers: {
          location: redirectUrl,
          "cache-control": "no-store"
        }
      });
    }

    return jsonReply({
      paymentIntentId,
      redirectUrl,
      test: testMode,
      amountFils: chargeUsdCents,
      currency: chargeCurrency,
      priceSource: product.priceSource
    });
  };
}

export default createZiinaCheckoutHandler();
