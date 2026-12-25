import crypto from "node:crypto";

const COOKIE_NAME = "ai4e_admin_session";
const TTL_SECONDS = 60 * 60 * 24; // 24 hours

function getPasscode() {
  return String(process.env.OFFICE_PASSCODE || "").trim();
}

function getSecret() {
  return String(process.env.OFFICE_COOKIE_SECRET || process.env.OFFICE_PASSCODE || "ai4e-fallback-secret").trim();
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyPasscode(candidate) {
  const expected = getPasscode();
  if (!expected) return false;
  return timingSafeEqualStr(String(candidate || "").trim(), expected);
}

function signPayload(payloadB64) {
  return crypto.createHmac("sha256", getSecret()).update(payloadB64).digest("base64url");
}

export function createSessionCookie() {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ v: 1, exp })).toString("base64url");
  const sig = signPayload(payload);
  const value = payload + "." + sig;
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${TTL_SECONDS}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function parseCookies(header) {
  const out = {};
  const raw = String(header || "");
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

export function isAuthorized(request) {
  // Allow header-based auth for programmatic verification (never logged)
  const headerCode = request.headers.get("x-admin-passcode");
  if (headerCode && verifyPasscode(headerCode)) return true;

  const cookies = parseCookies(request.headers.get("cookie"));
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes(".")) return false;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return false;
  const expectedSig = signPayload(payloadB64);
  if (!timingSafeEqualStr(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.exp !== "number") return false;
    return parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "x-robots-tag": "noindex, nofollow",
      ...extraHeaders
    }
  });
}
