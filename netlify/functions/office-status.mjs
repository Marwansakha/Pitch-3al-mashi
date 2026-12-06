import { getStore } from "@netlify/blobs";
import { requireOffice } from "../lib/office-auth.mjs";

export const ZOE_ID = "6d6c1ce3-5f74-49ad-9cb2-9d6758316444";
const STORE = "office";
const KEY = "status";

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

export function sanitizeStatus(data) {
  const out = {};
  if (!data || typeof data !== "object" || Array.isArray(data)) return out;
  for (const [id, entry] of Object.entries(data)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const state = entry.state === "working" || entry.state === "needs-you" ? entry.state : "idle";
    const status = typeof entry.status === "string" ? entry.status.slice(0, 280) : "";
    const updatedAt = typeof entry.updatedAt === "string" && !Number.isNaN(Date.parse(entry.updatedAt))
      ? entry.updatedAt
      : null;
    out[id] = { status, state, updatedAt };
  }
  if (out[ZOE_ID]) {
    out[ZOE_ID] = {
      status: "Private",
      state: "idle",
      updatedAt: out[ZOE_ID].updatedAt
    };
  }
  return out;
}

export default async function handler(request) {
  if (!request || request.method !== "GET") return json({ error: "method" }, 405);
  const denied = await requireOffice(request);
  if (denied) return denied;
  try {
    const store = getStore({ name: STORE, consistency: "strong" });
    const data = await store.get(KEY, { type: "json" });
    return json(sanitizeStatus(data), 200);
  } catch (error) {
    return json({ error: "unavailable" }, 500);
  }
}

export const config = {
  path: "/api/office-status",
  method: ["GET"]
};
