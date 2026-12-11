import { COOKIE, passcodeConfigured, readCookie, sessionValid } from "../lib/office-auth.mjs";

const LOCKED = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Office</title>
<meta name="robots" content="noindex,nofollow">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#100e0c;color:#f4efe6;font:16px/1.4 "Segoe UI",sans-serif}
main{width:min(360px,calc(100% - 32px));padding:28px 24px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(255,255,255,.04)}
h1{margin:0 0 8px;font-size:22px}
p{margin:0;color:#cbbba6}
</style>
</head>
<body>
<main>
<h1>Office locked</h1>
<p>This floor is not configured.</p>
</main>
</body>
</html>`;

const GATE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Office</title>
<meta name="robots" content="noindex,nofollow">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#100e0c;color:#f4efe6;font:16px/1.4 "Segoe UI",sans-serif}
form{width:min(360px,calc(100% - 32px));padding:28px 24px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(255,255,255,.05);backdrop-filter:blur(16px)}
h1{margin:0 0 6px;font-size:22px;letter-spacing:-.03em}
p{margin:0 0 16px;color:#cbbba6;font-size:14px}
label{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#e7c48a}
input{width:100%;box-sizing:border-box;margin:8px 0 14px;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:#1a1612;color:#f4efe6;font:inherit}
button{width:100%;min-height:44px;border:0;border-radius:999px;background:#f4efe6;color:#1a120c;font:inherit;font-weight:700;cursor:pointer}
.err{min-height:1.2em;color:#e7a08a;font-size:13px}
</style>
</head>
<body>
<form id="gate">
<h1>Office</h1>
<p>Enter the passcode.</p>
<label for="code">Passcode</label>
<input id="code" name="code" type="password" autocomplete="current-password" required>
<p class="err" id="err" role="alert"></p>
<button type="submit">Enter</button>
</form>
<script>
document.getElementById("gate").addEventListener("submit", function (event) {
  event.preventDefault();
  var err = document.getElementById("err");
  err.textContent = "";
  fetch("/api/office-login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: document.getElementById("code").value })
  }).then(function (res) {
    if (res.ok) { location.reload(); return; }
    err.textContent = res.status === 429 ? "Too many attempts. Wait a minute." : "That passcode was not accepted.";
  }).catch(function () {
    err.textContent = "The office could not be reached.";
  });
});
</script>
</body>
</html>`;

function html(body) {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

export default async function handler(request, context) {
  if (!passcodeConfigured()) return html(LOCKED);
  const ok = await sessionValid(readCookie(request, COOKIE));
  if (!ok) return html(GATE);
  const next = context && context.next ? await context.next() : new Response("missing", { status: 500 });
  const headers = new Headers(next.headers);
  headers.set("cache-control", "private, no-store");
  headers.set("x-robots-tag", "noindex, nofollow");
  return new Response(next.body, { status: next.status, headers: headers });
}

export const config = {
  path: ["/office-a14777803c", "/office-a14777803c/", "/office-a14777803c/*"]
};
