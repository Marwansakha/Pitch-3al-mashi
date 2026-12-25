import {
  clearSessionCookie,
  createSessionCookie,
  isAuthorized,
  jsonResponse,
  verifyPasscode
} from "./lib/admin-auth.mjs";

export default async function handler(request) {
  if (request.method === "GET") {
    return jsonResponse({ authenticated: isAuthorized(request) });
  }

  if (request.method === "DELETE") {
    return jsonResponse({ ok: true, authenticated: false }, 200, {
      "set-cookie": clearSessionCookie()
    });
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

  const passcode = String(body.passcode || "").trim();
  if (!verifyPasscode(passcode)) {
    return jsonResponse({ ok: false, error: "invalid_passcode" }, 401);
  }

  return jsonResponse({ ok: true, authenticated: true }, 200, {
    "set-cookie": createSessionCookie()
  });
}
