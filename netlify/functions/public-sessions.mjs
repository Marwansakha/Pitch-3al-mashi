import { loadSessionsConfig, aedToSar, aedToUsd, computeSeats } from "./lib/sessions-config.mjs";
import { countBookedBySession } from "./lib/seat-counts.mjs";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "pragma": "no-cache"
    }
  });
}

export default async function handler(request) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  if (request.method !== "GET") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  try {
    const [cfg, bookedBySession] = await Promise.all([
      loadSessionsConfig(),
      countBookedBySession().catch(() => ({}))
    ]);

    const sessions = cfg.sessions.map((s) => {
      const seats = computeSeats(s, bookedBySession[s.id] || 0);
      const capacity = seats.capacity;
      const seatsBooked = seats.seatsBooked;
      const seatsLeft = seats.seatsLeft;
      const isSoldOut = seats.isSoldOut;
      const priceAed = Number(s.priceAed || 960);
      const priceSar = Number(s.priceSar || aedToSar(priceAed));
      const priceUsd = Number(s.priceUsd || aedToUsd(priceAed));
      const originalPriceAed = Number(s.originalPriceAed || priceAed);
      const discountPct = Number(s.discountPct || 0);
      const hasDiscount = discountPct > 0 && originalPriceAed > priceAed;

      return {
        id: s.id,
        courseId: s.courseId,
        courseName: s.courseName,
        title: s.title,
        dates: s.dates,
        datesEn: s.datesEn || s.title,
        time: s.time,
        priceAed,
        priceFils: Math.round(priceAed * 100),
        priceSar,
        priceUsd,
        originalPriceAed,
        originalPriceFils: Math.round(originalPriceAed * 100),
        originalPriceSar: Number(s.originalPriceSar || aedToSar(originalPriceAed)),
        originalPriceUsd: Number(s.originalPriceUsd || aedToUsd(originalPriceAed)),
        discountPct: hasDiscount ? discountPct : 0,
        hasDiscount,
        capacity,
        seatsBooked,
        seatsLeft,
        seatsManual: seats.seatsManual,
        visibleOnSite: Boolean(s.visibleOnSite),
        status: isSoldOut ? "sold_out" : s.status
      };
    });

    const visibleSessions = sessions.filter(
      (s) => s.visibleOnSite && s.status !== "hidden" && s.status !== "archived"
    );

    return jsonResponse({
      ok: true,
      updatedAt: cfg.updatedAt,
      sessions,
      visibleSessions
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: "sessions_load_failed", detail: String(err.message || err) }, 500);
  }
}
