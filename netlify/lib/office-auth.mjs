const COOKIE = "office_session";
const DAY = 60 * 60 * 24;
const MAX_AGE = 30 * DAY;

function envGet(name) {
  try {
    if (typeof Netlify !== "undefined" && Netlify.env && Netlify.env.get) {
      const value = Netlify.env.get(name);
      if (value) return value;
    }
  } catch (error) {
    /* unit tests have no Netlify global */
  }
  if (typeof process !== "undefined" && process.env && process.env[name]) return process.env[name];
  return "";
}

const encoder = new TextEncoder();

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value) {
  const pad = value.length % 4 === 0 ? "" : "=".repeat(4 - (value.length % 4));
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function timingSafeEqualBytes(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return new Uint8Array(digest);
}

export async function passcodesMatch(attempt, expected) {
  const a = await sha256("office-pass\n" + String(attempt));
  const b = await sha256("office-pass\n" + String(expected));
  return timingSafeEqualBytes(a, b);
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return new Uint8Array(sig);
}

export async function cookieSecret() {
  const explicit = envGet("OFFICE_COOKIE_SECRET");
  if (explicit) return explicit;
  const pass = envGet("OFFICE_PASSCODE");
  if (!pass) return "";
  const digest = await hmac("office-cookie-v1", pass);
  return bytesToBase64Url(digest);
}

export function passcodeConfigured() {
  return Boolean(envGet("OFFICE_PASSCODE"));
}

export async function signSession(now) {
  const secret = await cookieSecret();
  if (!secret) return "";
  const exp = String(Math.floor((now || Date.now()) / 1000) + MAX_AGE);
  const sig = bytesToBase64Url(await hmac(secret, exp));
  return exp + "." + sig;
}

export async function sessionValid(token, now) {
  if (!token || !passcodeConfigured()) return false;
  const secret = await cookieSecret();
  if (!secret) return false;
  const parts = String(token).split(".");
  if (parts.length !== 2) return false;
  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp * 1000 < (now || Date.now())) return false;
  const expected = await hmac(secret, parts[0]);
  let actual;
  try {
    actual = base64UrlToBytes(parts[1]);
  } catch (error) {
    return false;
  }
  return timingSafeEqualBytes(actual, expected);
}

export function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  const bits = header.split(";");
  for (let i = 0; i < bits.length; i++) {
    const part = bits[i].trim();
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq) === name) return decodeURIComponent(part.slice(eq + 1));
  }
  return "";
}

export function sessionCookieHeader(token) {
  return COOKIE + "=" + encodeURIComponent(token) + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" + MAX_AGE;
}

export async function requireOffice(request) {
  if (!passcodeConfigured()) {
    return Response.json({ error: "unavailable" }, { status: 403, headers: { "cache-control": "no-store" } });
  }
  const ok = await sessionValid(readCookie(request, COOKIE));
  if (!ok) {
    return Response.json({ error: "auth" }, { status: 401, headers: { "cache-control": "no-store" } });
  }
  return null;
}

export { COOKIE, MAX_AGE };
