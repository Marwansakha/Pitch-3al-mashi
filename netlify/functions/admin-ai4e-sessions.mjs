import { isAuthorized, jsonResponse } from "./lib/admin-auth.mjs";
import { loadSessionsConfig, normalizeSession, saveSessionsConfig, computeSeats } from "./lib/sessions-config.mjs";
import { countBookedBySession } from "./lib/seat-counts.mjs";

const has = (obj, key) => obj && Object.prototype.hasOwnProperty.call(obj, key);

// Translate admin-friendly fields into stored fields.
// - priceFils / originalPriceFils without the AED value -> convert to AED.
// - seatsLeft (the number Marwan typed) -> seatsLeftOverride + booked snapshot, so later bookings decrement it.
// - seatsLeftOverride: null -> back to automatic capacity - booked.
async function applyAdminFields(base, patch, sessionId) {
  const next = { ...base, ...patch };
  if (has(patch, "priceFils") && !has(patch, "priceAed")) next.priceAed = Number(patch.priceFils) / 100;
  if (has(patch, "originalPriceFils") && !has(patch, "originalPriceAed")) next.originalPriceAed = Number(patch.originalPriceFils) / 100;
  // If the final price changed but no original price was sent, and there was no discount, keep original = final.
  if ((has(patch, "priceAed") || has(patch, "priceFils")) && !has(patch, "originalPriceAed") && !has(patch, "originalPriceFils") && !has(patch, "discountPct")) {
    if (!(Number(base.discountPct) > 0)) {
      next.originalPriceAed = next.priceAed;
      next.originalPriceFils = null;
      next.discountPct = 0;
    }
  }
  if (has(patch, "seatsLeftOverride") && (patch.seatsLeftOverride === null || patch.seatsLeftOverride === "")) {
    next.seatsLeftOverride = null;
    next.seatsBookedAtOverride = null;
  } else if (has(patch, "seatsLeft") && patch.seatsLeft !== null && patch.seatsLeft !== "") {
    const booked = await countBookedBySession().catch(() => ({}));
    next.seatsLeftOverride = Number(patch.seatsLeft);
    next.seatsBookedAtOverride = Number(booked[sessionId] || 0);
  } else if (has(patch, "seatsLeftOverride") && !has(patch, "seatsBookedAtOverride")) {
    const booked = await countBookedBySession().catch(() => ({}));
    next.seatsBookedAtOverride = Number(booked[sessionId] || 0);
  }
  delete next.seatsLeft;
  return next;
}

async function withComputedSeats(sessions) {
  const booked = await countBookedBySession().catch(() => ({}));
  return sessions.map((s) => {
    const seats = computeSeats(s, booked[s.id] || 0);
    return { ...s, seatsLeft: seats.seatsLeft, seatsBooked: seats.seatsBooked, seatsManual: seats.seatsManual, bookedCount: Number(booked[s.id] || 0) };
  });
}

export default async function handler(request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }

  if (request.method === "GET") {
    try {
      const cfg = await loadSessionsConfig();
      return jsonResponse({ ok: true, ...cfg, sessions: await withComputedSeats(cfg.sessions) });
    } catch (err) {
      return jsonResponse({ error: "store_read_failed", detail: String(err.message || err) }, 500);
    }
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  try {
    const current = await loadSessionsConfig();
    const list = [...current.sessions];
    const now = new Date().toISOString();

    if (body.action === "update" && body.id) {
      const idx = list.findIndex((s) => s.id === String(body.id));
      if (idx < 0) return jsonResponse({ error: "session_not_found" }, 404);
      const patch = body.patch || {};
      const prepared = await applyAdminFields(list[idx], patch, list[idx].id);
      const merged = normalizeSession({
        ...prepared,
        id: list[idx].id,
        updatedAt: now
      });
      // Keep visibleOnSite and status coherent when status explicitly set to hidden/archived
      if (patch.status === "hidden" || patch.status === "archived") {
        merged.visibleOnSite = false;
      } else if (patch.visibleOnSite === true && (merged.status === "hidden" || merged.status === "archived")) {
        merged.status = "open";
      }
      list[idx] = merged;
      const saved = await saveSessionsConfig(list);
      const [withSeats] = await withComputedSeats([merged]);
      return jsonResponse({ ok: true, session: withSeats, ...saved });
    }

    if (body.action === "create" && body.session) {
      const prepared = await applyAdminFields({}, body.session, String(body.session.id || "").trim());
      const candidate = normalizeSession({ ...prepared, updatedAt: now });
      if (!candidate.id) return jsonResponse({ error: "id_required" }, 400);
      if (list.some((s) => s.id === candidate.id)) {
        return jsonResponse({ error: "duplicate_session_id" }, 409);
      }
      list.push(candidate);
      const saved = await saveSessionsConfig(list);
      return jsonResponse({ ok: true, session: candidate, ...saved }, 201);
    }

    return jsonResponse({ error: "unsupported_action" }, 400);
  } catch (err) {
    return jsonResponse({ error: "store_write_failed", detail: String(err.message || err) }, 500);
  }
}
