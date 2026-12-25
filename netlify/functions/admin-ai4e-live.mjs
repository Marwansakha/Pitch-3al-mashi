import { getStore } from "@netlify/blobs";
import { isAuthorized, jsonResponse } from "./lib/admin-auth.mjs";
import { COMMERCE_STORE, loadSessionsConfig, computeSeats } from "./lib/sessions-config.mjs";
import { countBookedBySession } from "./lib/seat-counts.mjs";

const SEATS_STORE = "workshop-seats";
const ANALYTICS_STORE = "site-analytics";
const AED_PER_USD = 3.6725;

function dubaiDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const pick = (t) => parts.find((p) => p.type === t)?.value || "00";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

function cutoffIso(range) {
  const now = Date.now();
  if (range === "today") {
    const today = dubaiDateKey(new Date(now));
    // Midnight Dubai (UTC+4) in UTC
    return new Date(today + "T00:00:00+04:00").toISOString();
  }
  if (range === "7d") return new Date(now - 7 * 86400_000).toISOString();
  if (range === "30d") return new Date(now - 30 * 86400_000).toISOString();
  return "";
}

function inRange(iso, cutoff) {
  if (!cutoff) return true;
  if (!iso) return false;
  return String(iso) >= cutoff;
}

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

async function loadZiinaOrders(commerceStore) {
  const index = await commerceStore.get("orders:index", { type: "json" }).catch(() => null);
  if (!index) return [];
  const items = Array.isArray(index) ? index : Array.isArray(index.orders) ? index.orders : [];
  if (!items.length) return [];

  // Support both inline order objects and string payment_intent IDs
  const results = await Promise.all(
    items.slice(0, 500).map(async (entry) => {
      if (typeof entry === "string") {
        return commerceStore.get("orders:" + entry, { type: "json" }).catch(() => null);
      }
      if (entry && typeof entry === "object") {
        const id = String(entry.paymentIntentId || entry.id || "").trim();
        if (id) {
          const full = await commerceStore.get("orders:" + id, { type: "json" }).catch(() => null);
          return full || entry;
        }
        return entry;
      }
      return null;
    })
  );
  return results.filter(Boolean);
}

function normalizeOrder(o) {
  const amountAed = Number.isFinite(Number(o.amountAed))
    ? Number(o.amountAed)
    : Number.isFinite(Number(o.amountFils))
      ? Number(o.amountFils) / 100
      : Number.isFinite(Number(o.amount))
        ? Number(o.amount) / 100
        : 0;
  const feeAed = Number.isFinite(Number(o.feeAed))
    ? Number(o.feeAed)
    : amountAed > 0 && o.status === "completed"
      ? Number((amountAed * 0.026 + 1).toFixed(2))
      : 0;
  const netAed = Number.isFinite(Number(o.netAed))
    ? Number(o.netAed)
    : Math.max(0, Number((amountAed - feeAed).toFixed(2)));
  const utm = o.utm || {};
  const buyer = o.buyer || {};
  const card = o.cardDetails || o.card_details || {};
  return {
    id: String(o.id || o.paymentIntentId || o.payment_intent_id || ""),
    status: String(o.status || "pending").toLowerCase(),
    sessionId: String(o.sessionId || o.session_id || "2026-12-18"),
    courseId: String(o.courseId || o.course_id || "grok-executives"),
    name: String(buyer.name || o.name || "").trim(),
    email: String(buyer.email || o.email || "").trim().toLowerCase(),
    phone: String(buyer.phone || o.phone || "").trim(),
    country: String(buyer.country || card.card_country_code || o.country || "").trim(),
    amountAed,
    feeAed,
    netAed,
    currency: String(o.currency || "AED").toUpperCase(),
    cardBrand: String(card.brand || card.scheme || "").trim(),
    cardCountry: String(card.card_country_code || card.country || "").trim().toUpperCase(),
    paymentMethod: String(o.paymentMethod || card.brand || "Ziina").trim(),
    utmSource: String(utm.source || utm.utm_source || o.utm_source || "").trim(),
    utmMedium: String(utm.medium || utm.utm_medium || o.utm_medium || "").trim(),
    utmCampaign: String(utm.campaign || utm.utm_campaign || o.utm_campaign || "").trim(),
    fbclid: String(utm.fbclid || o.fbclid || "").trim(),
    isTest: Boolean(o.test || o.isTest),
    at: o.paidAt || o.updatedAt || o.createdAt || new Date().toISOString(),
    intake: o.intake && o.intake.submittedAt
      ? {
          age: o.intake.age ?? null,
          job: String(o.intake.job || "").trim(),
          employees: o.intake.employees ?? null,
          useCase: String(o.intake.useCase || "").trim(),
          goal: String(o.intake.goal || "").trim(),
          submittedAt: o.intake.submittedAt
        }
      : null
  };
}

export default async function handler(request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }
  if (request.method !== "GET") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  const url = new URL(request.url);
  const range = ["today", "7d", "30d", "all"].includes(url.searchParams.get("range"))
    ? url.searchParams.get("range")
    : "all";
  const includeTest = url.searchParams.get("includeTest") === "1";
  const sessionFilter = String(url.searchParams.get("session") || "").trim();
  const cutoff = cutoffIso(range);

  try {
    const seatsStore = getStore({ name: SEATS_STORE, consistency: "strong" });
    const commerceStore = getStore({ name: COMMERCE_STORE, consistency: "strong" });
    const analyticsStore = getStore({ name: ANALYTICS_STORE });

    const [
      sessionsCfg,
      bookingsProd,
      bookingsDev,
      payClicksProd,
      rawOrders,
      analyticsList
    ] = await Promise.all([
      loadSessionsConfig(),
      seatsStore.get("bookings:production", { type: "json" }).catch(() => []),
      seatsStore.get("bookings:dev", { type: "json" }).catch(() => []),
      seatsStore.get("payclicks:prod", { type: "json" }).catch(() => []),
      loadZiinaOrders(commerceStore),
      analyticsStore.list({ prefix: "events:prod:" }).catch(() => ({ blobs: [] }))
    ]);

    // Deduplicate bookings across bookings:production & bookings:dev
    const rawBookings = [
      ...(Array.isArray(bookingsProd) ? bookingsProd : []),
      ...(Array.isArray(bookingsDev) ? bookingsDev : [])
    ];
    const seenBooking = new Set();
    const allBookings = [];
    for (const b of rawBookings) {
      if (!b || !b.email) continue;
      if (!includeTest && isTestBooking(b)) continue;
      const k = `${String(b.email).trim().toLowerCase()}|${String(b.sessionId || "")}`;
      if (seenBooking.has(k)) continue;
      seenBooking.add(k);
      allBookings.push({
        sessionId: String(b.sessionId || "2026-12-18"),
        name: String(b.name || "").trim(),
        email: String(b.email || "").trim().toLowerCase(),
        phone: String(b.phone || "").trim(),
        role: String(b.role || "").trim(),
        city: String(b.city || "").trim(),
        country: String(b.country || "").trim(),
        at: b.at || ""
      });
    }

    const allPayClicks = (Array.isArray(payClicksProd) ? payClicksProd : [])
      .filter((p) => p && p.email && (includeTest || !isTestBooking(p)));

    const allOrders = rawOrders
      .map(normalizeOrder)
      .filter((o) => includeTest || !o.isTest);

    // Filter bookings, payclicks, orders by date range & session
    const bookings = allBookings.filter(
      (b) => inRange(b.at, cutoff) && (!sessionFilter || b.sessionId === sessionFilter)
    );
    const payClicks = allPayClicks.filter(
      (p) => inRange(p.at, cutoff) && (!sessionFilter || p.sessionId === sessionFilter)
    );
    const orders = allOrders.filter(
      (o) => inRange(o.at, cutoff) && (!sessionFilter || o.sessionId === sessionFilter)
    );

    // Analytics day keys to load
    const prodKeys = (analyticsList.blobs || [])
      .map((b) => b.key)
      .filter((k) => /^events:prod:\d{4}-\d{2}-\d{2}$/.test(k))
      .sort();

    const todayKey = dubaiDateKey();
    let selectedKeys = prodKeys;
    if (range === "today") {
      // Include today & yesterday key because Amman/Dubai differ by 1h around midnight
      selectedKeys = prodKeys.slice(-2);
    } else if (range === "7d") {
      selectedKeys = prodKeys.slice(-8);
    } else if (range === "30d") {
      selectedKeys = prodKeys.slice(-31);
    } else {
      selectedKeys = prodKeys.slice(-31);
    }

    const dayArrays = await Promise.all(
      selectedKeys.map((k) => analyticsStore.get(k, { type: "json" }).catch(() => []))
    );

    // Segment facts for the per-card filters in /admin-ai4e/: always all-time (every prod day),
    // compact, so each card can slice by date window, session, source/UTM, and page on its own.
    const segmentDayArrays = await Promise.all(
      prodKeys.map(async (k) =>
        selectedKeys.includes(k)
          ? dayArrays[selectedKeys.indexOf(k)]
          : analyticsStore.get(k, { type: "json" }).catch(() => [])
      )
    );
    const segWorkshopEvents = [];
    const segSiteDaily = new Map();
    for (const arr of segmentDayArrays) {
      if (!Array.isArray(arr)) continue;
      for (const ev of arr) {
        if (!ev) continue;
        const day = ev.at ? dubaiDateKey(new Date(ev.at)) : todayKey;
        if (ev.t === "pv" && ev.vid) {
          if (!segSiteDaily.has(day)) segSiteDaily.set(day, new Set());
          segSiteDaily.get(day).add(ev.vid);
        }
        const isWs = ev.area === "workshop" || String(ev.path || "").startsWith("/grok-workshop");
        if (!isWs) continue;
        segWorkshopEvents.push([
          String(ev.at || ""),
          day,
          String(ev.vid || ""),
          ev.t === "click" ? "c" : "p",
          String(ev.path || "/grok-workshop"),
          String(ev.src || "direct/original"),
          String(ev.label || ""),
          String(ev.country || "")
        ]);
      }
    }

    const allSiteVisitors = new Set();
    const workshopVisitors = new Set();
    let sitePageviews = 0;
    let siteClicks = 0;
    let workshopPageviews = 0;
    let workshopClicks = 0;
    let lastEventAt = "";

    const dailyMap = new Map();
    const pageCounts = new Map();
    const clickCounts = new Map();
    const workshopClickCounts = new Map();
    const countryCounts = new Map();
    const sourceStats = new Map();

    function ensureSource(srcName) {
      const key = srcName || "direct/original";
      if (!sourceStats.has(key)) {
        sourceStats.set(key, { source: key, visitors: new Set(), pageviews: 0, clicks: 0, checkoutStarts: 0, paid: 0, revenueAed: 0 });
      }
      return sourceStats.get(key);
    }

    for (const arr of dayArrays) {
      if (!Array.isArray(arr)) continue;
      for (const ev of arr) {
        if (!ev || !inRange(ev.at, cutoff)) continue;
        if (ev.at && ev.at > lastEventAt) lastEventAt = ev.at;

        const day = ev.at ? dubaiDateKey(new Date(ev.at)) : todayKey;
        if (!dailyMap.has(day)) {
          dailyMap.set(day, { day, siteVids: new Set(), wsVids: new Set(), sitePvs: 0, wsPvs: 0, clicks: 0 });
        }
        const dRow = dailyMap.get(day);

        if (ev.vid) {
          allSiteVisitors.add(ev.vid);
          dRow.siteVids.add(ev.vid);
        }
        if (ev.country) {
          countryCounts.set(ev.country, (countryCounts.get(ev.country) || 0) + 1);
        }

        const isWs = ev.area === "workshop" || String(ev.path || "").startsWith("/grok-workshop");
        if (ev.t === "pv") {
          sitePageviews++;
          dRow.sitePvs++;
          const p = ev.path || "/";
          pageCounts.set(p, (pageCounts.get(p) || 0) + 1);
          if (isWs) {
            workshopPageviews++;
            dRow.wsPvs++;
            if (ev.vid) {
              workshopVisitors.add(ev.vid);
              dRow.wsVids.add(ev.vid);
            }
            const sObj = ensureSource(ev.src || (ev.ref ? ev.ref : "direct/original"));
            sObj.pageviews++;
            if (ev.vid) sObj.visitors.add(ev.vid);
          }
        } else if (ev.t === "click") {
          siteClicks++;
          dRow.clicks++;
          const lbl = ev.label || "(unlabeled)";
          clickCounts.set(lbl, (clickCounts.get(lbl) || 0) + 1);
          if (isWs) {
            workshopClicks++;
            workshopClickCounts.set(lbl, (workshopClickCounts.get(lbl) || 0) + 1);
            const sObj = ensureSource(ev.src || "direct/original");
            sObj.clicks++;
          }
        }
      }
    }

    // Merge payClicks & orders into sourceStats
    for (const p of payClicks) {
      const sObj = ensureSource(p.visit || "direct/original");
      sObj.checkoutStarts++;
    }
    for (const o of orders) {
      const src = o.utmSource || (o.fbclid ? "meta-ads" : "direct/original");
      const sObj = ensureSource(src);
      sObj.checkoutStarts++;
      if (o.status === "completed") {
        sObj.paid++;
        sObj.revenueAed += o.amountAed;
      }
    }

    // Build unified Signups vs Paid ledger
    const sessionLabelMap = new Map(sessionsCfg.sessions.map((s) => [s.id, s.title || s.dates || s.id]));
    const ledgerMap = new Map();

    // 1. Add bookings
    for (const b of bookings) {
      const key = `${b.email}|${b.sessionId}`;
      ledgerMap.set(key, {
        id: "bk_" + key,
        name: b.name,
        email: b.email,
        phone: b.phone,
        role: b.role,
        city: b.city,
        country: b.country,
        sessionId: b.sessionId,
        sessionLabel: sessionLabelMap.get(b.sessionId) || b.sessionId,
        status: "signed_up",
        paymentMethod: "—",
        cardCountry: "",
        cardBrand: "",
        amountAed: 0,
        feeAed: 0,
        netAed: 0,
        source: "direct/original",
        fbclid: "",
        orderId: "",
        isTest: false,
        at: b.at
      });
    }

    // 2. Overlay payClicks (checkout starts)
    for (const p of payClicks) {
      const email = String(p.email || "").trim().toLowerCase();
      const sid = String(p.sessionId || "2026-12-18");
      const key = `${email}|${sid}`;
      const existing = ledgerMap.get(key);
      if (existing) {
        if (existing.status === "signed_up") existing.status = "checkout_started";
        if (p.visit) existing.source = p.visit;
        if (!existing.country && p.country) existing.country = p.country;
        if (p.at && (!existing.at || p.at > existing.at)) existing.lastPayClickAt = p.at;
      } else {
        ledgerMap.set(key, {
          id: "pc_" + key,
          name: email.split("@")[0],
          email,
          phone: "",
          role: "",
          city: "",
          country: p.country || "",
          sessionId: sid,
          sessionLabel: sessionLabelMap.get(sid) || sid,
          status: "checkout_started",
          paymentMethod: "—",
          cardCountry: "",
          cardBrand: "",
          amountAed: 0,
          feeAed: 0,
          netAed: 0,
          source: p.visit || "direct/original",
          fbclid: "",
          orderId: "",
          isTest: false,
          at: p.at || ""
        });
      }
    }

    // 3. Overlay Ziina orders (highest priority)
    for (const o of orders) {
      const key = `${o.email || o.id}|${o.sessionId}`;
      const existing = ledgerMap.get(key) || {};
      const status =
        o.status === "completed"
          ? "paid"
          : o.status === "failed" || o.status === "cancelled"
            ? "failed"
            : "checkout_started";
      ledgerMap.set(key, {
        ...existing,
        id: o.id || existing.id || "ord_" + key,
        orderId: o.id,
        name: o.name || existing.name || o.email.split("@")[0] || "Customer",
        email: o.email || existing.email || "",
        phone: o.phone || existing.phone || "",
        role: existing.role || "",
        city: existing.city || "",
        country: o.country || existing.country || "",
        sessionId: o.sessionId,
        sessionLabel: sessionLabelMap.get(o.sessionId) || o.sessionId,
        status,
        paymentMethod: o.paymentMethod || "Ziina",
        cardCountry: o.cardCountry,
        cardBrand: o.cardBrand,
        amountAed: o.amountAed,
        feeAed: o.feeAed,
        netAed: o.netAed,
        source: o.utmSource || existing.source || (o.fbclid ? "meta-ads" : "direct/original"),
        utmCampaign: o.utmCampaign || "",
        fbclid: o.fbclid || "",
        isTest: o.isTest,
        at: o.at || existing.at || "",
        intake: o.intake || existing.intake || null
      });
    }

    const ledger = Array.from(ledgerMap.values()).sort((a, b) =>
      String(b.at || "").localeCompare(String(a.at || ""))
    );

    // Compute per-session metrics (always across all-time for accurate seat counts!)
    const siteBooked = await countBookedBySession().catch(() => ({}));
    const sessionStats = sessionsCfg.sessions.map((s) => {
      const sBookings = allBookings.filter((b) => b.sessionId === s.id);
      const sPayClicks = allPayClicks.filter((p) => p.sessionId === s.id);
      const sOrders = allOrders.filter((o) => o.sessionId === s.id);
      const sPaid = sOrders.filter((o) => o.status === "completed");
      const uniqueEmails = new Set([
        ...sBookings.map((b) => b.email),
        ...sOrders.map((o) => o.email).filter(Boolean)
      ]);
      const uniquePayClickEmails = new Set([
        ...sPayClicks.map((p) => String(p.email).toLowerCase()),
        ...sOrders.map((o) => o.email).filter(Boolean)
      ]);
      const revenueAed = sPaid.reduce((acc, o) => acc + o.amountAed, 0);
      const seatCalc = computeSeats(s, siteBooked[s.id] || 0);
      const seatsLeft = seatCalc.seatsLeft;
      return {
        ...s,
        capacity: seatCalc.capacity,
        seatsManual: seatCalc.seatsManual,
        signedUp: uniqueEmails.size,
        checkoutStarts: uniquePayClickEmails.size,
        paid: sPaid.length,
        seatsLeft,
        revenueAed: Number(revenueAed.toFixed(2))
      };
    });

    // Aggregate KPIs for selected range/filter
    const paidRows = ledger.filter((r) => r.status === "paid");
    const checkoutRows = ledger.filter((r) => r.status === "checkout_started" || r.status === "paid");
    const signedUpCount = ledger.length;
    const paidCount = paidRows.length;
    const checkoutStartCount = checkoutRows.length;
    const grossRevenueAed = Number(paidRows.reduce((s, r) => s + (r.amountAed || 0), 0).toFixed(2));
    const feesAed = Number(paidRows.reduce((s, r) => s + (r.feeAed || 0), 0).toFixed(2));
    const netRevenueAed = Number(paidRows.reduce((s, r) => s + (r.netAed || 0), 0).toFixed(2));
    const grossRevenueUsd = Number((grossRevenueAed / AED_PER_USD).toFixed(2));

    const wsVisitsCount = workshopVisitors.size;
    const paidConversionPct = signedUpCount > 0 ? Number(((paidCount / signedUpCount) * 100).toFixed(1)) : 0;
    const signupRatePct = wsVisitsCount > 0 ? Number(((signedUpCount / wsVisitsCount) * 100).toFixed(1)) : 0;
    const checkoutRatePct = signedUpCount > 0 ? Number(((checkoutStartCount / signedUpCount) * 100).toFixed(1)) : 0;
    const overallFunnelPct = wsVisitsCount > 0 ? Number(((paidCount / wsVisitsCount) * 100).toFixed(1)) : 0;

    const visibleSessions = sessionStats.filter((s) => s.visibleOnSite).length;
    const activeCourses = new Set(sessionStats.filter((s) => s.status !== "archived").map((s) => s.courseId)).size;

    const daily = Array.from(dailyMap.values())
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((d) => ({
        day: d.day,
        siteVisitors: d.siteVids.size,
        workshopVisitors: d.wsVids.size,
        sitePageviews: d.sitePvs,
        workshopPageviews: d.wsPvs,
        clicks: d.clicks
      }));

    const attribution = Array.from(sourceStats.values())
      .map((s) => ({
        source: s.source,
        visitors: s.visitors.size,
        pageviews: s.pageviews,
        clicks: s.clicks,
        checkoutStarts: s.checkoutStarts,
        paid: s.paid,
        revenueAed: Number(s.revenueAed.toFixed(2))
      }))
      .sort((a, b) => b.visitors - a.visitors || b.checkoutStarts - a.checkoutStarts);

    const topPages = Array.from(pageCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([path, count]) => ({ path, count }));

    const topClicks = Array.from(clickCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, count]) => ({ label, count }));

    const topWorkshopClicks = Array.from(workshopClickCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, count]) => ({ label, count }));

    const topCountries = Array.from(countryCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([country, count]) => ({ country, count }));

    return jsonResponse({
      ok: true,
      serverTime: new Date().toISOString(),
      range,
      sessionFilter: sessionFilter || null,
      system: {
        ziinaConfigured: Boolean(process.env.ZIINA_API_KEY),
        ziinaOrdersCount: allOrders.length,
        sessionsConfigSource: sessionsCfg.source,
        sessionsUpdatedAt: sessionsCfg.updatedAt,
        analyticsDaysAvailable: prodKeys.length,
        lastEventAt: lastEventAt || null
      },
      kpis: {
        activeCourses,
        visibleSessions,
        totalSessions: sessionStats.length,
        signedUp: signedUpCount,
        paid: paidCount,
        unpaid: Math.max(0, signedUpCount - paidCount),
        paidConversionPct,
        grossRevenueAed,
        grossRevenueUsd,
        feesAed,
        netRevenueAed,
        workshopVisits: wsVisitsCount,
        workshopPageviews,
        workshopClicks,
        siteVisits: allSiteVisitors.size,
        sitePageviews,
        siteClicks,
        checkoutStarts: checkoutStartCount,
        rawPayClicks: payClicks.length,
        signupRatePct,
        checkoutRatePct,
        overallFunnelPct
      },
      funnel: [
        { step: "Workshop Visits", count: wsVisitsCount, rateFromPrev: 100 },
        { step: "Signed Up", count: signedUpCount, rateFromPrev: signupRatePct },
        { step: "Checkout Starts", count: checkoutStartCount, rateFromPrev: checkoutRatePct },
        { step: "Paid Orders", count: paidCount, rateFromPrev: checkoutStartCount > 0 ? Number(((paidCount / checkoutStartCount) * 100).toFixed(1)) : 0 }
      ],
      sessions: sessionStats,
      daily,
      attribution,
      topPages,
      topClicks,
      topWorkshopClicks,
      topCountries,
      ledger,
      segments: {
        generatedAt: new Date().toISOString(),
        workshopEventFields: ["at", "day", "vid", "t", "path", "src", "label", "country"],
        workshopEvents: segWorkshopEvents,
        siteDaily: Array.from(segSiteDaily.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([day, vids]) => ({ day, siteVisitors: vids.size })),
        bookings: allBookings.map((b) => ({ at: b.at || "", sessionId: b.sessionId, email: b.email })),
        payClicks: allPayClicks.map((p) => ({
          at: p.at || "",
          sessionId: String(p.sessionId || ""),
          email: String(p.email || "").trim().toLowerCase()
        })),
        orders: allOrders.map((o) => ({
          id: o.id,
          at: o.at || "",
          sessionId: o.sessionId,
          email: o.email || "",
          status: o.status,
          amountAed: o.amountAed,
          feeAed: o.feeAed,
          netAed: o.netAed,
          source: o.utmSource || (o.fbclid ? "meta-ads" : "direct/original"),
          campaign: o.utmCampaign || ""
        })),
        sessions: sessionsCfg.sessions.map((s) => ({ id: s.id, title: s.title || s.dates || s.id }))
      }
    });
  } catch (err) {
    return jsonResponse({ error: "live_query_failed", detail: String(err.message || err) }, 500);
  }
}
