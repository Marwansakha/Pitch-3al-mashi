import { passcodeConfigured, passcodesMatch, signSession, sessionCookieHeader } from "../lib/office-auth.mjs";

function json(body, status, extra) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-robots-tag": "noindex, nofollow"
  };
  if (extra) Object.assign(headers, extra);
  return new Response(JSON.stringify(body), { status, headers });
}

export default async function handler(request) {
  if (!request || request.method !== "POST") return json({ error: "method" }, 405);
  if (!passcodeConfigured()) return json({ error: "unavailable" }, 403);
  let body = {};
  try {
    body = await request.json();
  } catch (error) {
    return json({ error: "body" }, 400);
  }
  const code = body && typeof body.code === "string" ? body.code : "";
  const pass = (typeof Netlify !== "undefined" && Netlify.env && Netlify.env.get && Netlify.env.get("OFFICE_PASSCODE")) || process.env.OFFICE_PASSCODE || "";
  const ok = await passcodesMatch(code, pass);
  if (!ok) return json({ error: "auth" }, 401);
  const token = await signSession();
  if (!token) return json({ error: "unavailable" }, 403);
  return json({ ok: true }, 200, { "set-cookie": sessionCookieHeader(token) });
}

export const config = {
  path: "/api/office-login",
  method: ["POST"],
  rateLimit: {
    action: "rate_limit",
    windowLimit: 8,
    windowSize: 60,
    aggregateBy: ["ip"]
  }
};
