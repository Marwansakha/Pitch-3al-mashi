import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import handler, { sanitizeStatus, ZOE_ID } from "../netlify/functions/office-status.mjs";
import login from "../netlify/functions/office-login.mjs";
import message from "../netlify/functions/office-message.mjs";
import thread from "../netlify/functions/office-thread.mjs";
import gate from "../netlify/edge-functions/office-gate.mjs";
import { signSession, COOKIE } from "../netlify/lib/office-auth.mjs";
import { appendThread, botReply } from "../netlify/lib/office-thread.mjs";
import { buildNameTags } from "../office-a14777803c/scene.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "office-a14777803c/bots.json"), "utf8"));
const html = fs.readFileSync(path.join(root, "office-a14777803c/index.html"), "utf8");
const readme = fs.readFileSync(path.join(root, "office-a14777803c/README.md"), "utf8");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
const fn = fs.readFileSync(path.join(root, "netlify/functions/office-status.mjs"), "utf8");

const expected = [
  ["Jarvis", "Chief of staff", "59489397-1139-4008-a34e-eef67f00a18b", "Leadership"],
  ["Atlas", "Project manager", "8f2fb40e-fc2b-436e-a14a-b6c315092692", "Leadership"],
  ["Jack", "Software engineer", "9111d359-b056-483e-af19-a2efcdf25354", "Tech"],
  ["Mia", "Social media", "b8976cc5-205e-45b4-a553-15f5b6714ba6", "Content"],
  ["Sarah", "AI4 social media", "e33cbb0a-2267-4bce-905b-ff04549257b6", "Content"],
  ["Pitch Guest Scout", "Podcast guests", "893cdb0d-8c89-4618-87e9-05aec079538b", "Content"],
  ["Sam", "AI4 manager", "7bd70707-96d3-4702-8c2a-510276c2ccc1", "AI4Executives"],
  ["Ryan", "AI4 accountant", "265b262c-846b-44fc-902a-07321e94af7c", "AI4Executives"],
  ["Zeena", "Stella PA", "b0280a0f-a5cc-4f27-a542-b2a364055373", "Stella"],
  ["Reports Manager", "Stella reports", "b859721d-a761-4c06-9a14-7cc229c30319", "Stella"],
  ["Odoo Accountant", "Stella accounting", "aef11a6c-6308-4826-81de-ef65412e1c78", "Stella"],
  ["Stella Lead Generator", "Stella sales leads", "5966f38a-c48e-4012-a127-4dafa2be3d64", "Stella"],
  ["Abed", "Personal accountant", "66b25a13-486e-446a-97e0-3ebc68663dca", "Personal"],
  ["Tyler", "Discipline coach", "e0eb9052-7f83-4f05-be8b-10ac536439b3", "Personal"],
  ["Zoe", "Private assistant", "6d6c1ce3-5f74-49ad-9cb2-9d6758316444", "Personal"],
  ["R&D Officer", "Research & development", "0e7169fe-f409-4049-a1bf-b79c0ddd96ff", "Support"],
  ["Documentation Bot", "Documentation", "4c536312-2e78-4778-a296-a89c4eb7653f", "Support"]
];

assert.equal(data.bots.length, 17);
assert.equal(expected.length, 17);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const seen = new Set();
data.bots.forEach(function (bot, index) {
  assert.equal(bot.name, expected[index][0]);
  assert.equal(bot.role, expected[index][1]);
  assert.equal(bot.id, expected[index][2]);
  assert.equal(bot.zone, expected[index][3]);
  assert.match(bot.id, uuid);
  assert.equal(seen.has(bot.id), false);
  seen.add(bot.id);
  if (bot.name === "Zoe") {
    assert.equal(bot.status, "Private");
    assert.equal(bot.state, "idle");
  } else if (bot.name === "Jack") {
    assert.equal(bot.status, "Shipped the rate card Featured section");
    assert.equal(bot.state, "working");
  } else if (bot.name === "Mia") {
    assert.equal(bot.status, "Planning this week's reels");
    assert.equal(bot.state, "working");
  } else {
    assert.equal(bot.status, "Standing by");
  }
});
assert.equal(data.bots.find((bot) => bot.id === ZOE_ID).status, "Private");

assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
assert.match(html, /prefers-reduced-motion/);
assert.match(html, /grokbot:\/\/app\/v1\/agent\?id=/);
assert.match(html, /\/api\/office-status/);
assert.match(html, /Voice calls start from the chat\./);
assert.match(html, /status: "Private"/);
assert.match(html, /AI4Executives\.com/);
assert.match(html, /Open chat in Grok Bot/);
assert.match(html, /room-2x\.avif 2560w/);
assert.match(html, /three@0\.170\.0/);
assert.equal(html.includes('href="/bio"'), false);
assert.equal(html.includes('href="/tiktok"'), false);
assert.equal(html.includes("grok-workshop"), false);
assert.equal(html.includes("/rates"), false);

assert.match(toml, /for = "\/office-a14777803c"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex,nofollow"/);
assert.match(toml, /for = "\/office-a14777803c\/"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex,nofollow"/);
assert.match(toml, /for = "\/office-a14777803c\/\*"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex,nofollow"/);
assert.match(toml, /from = "\/office-a14777803c"\n\s*to = "\/office-a14777803c\/index\.html"\n\s*status = 200\n\s*force = true/);
assert.equal(sitemap.includes("office-a14777803c"), false);
assert.match(robots, /Disallow: \/office-a14777803c/);

assert.match(readme, /store/i);
assert.match(readme, /name: "office"/);
assert.match(readme, /setJSON\("status"/);
assert.match(readme, /netlify blobs:set office status/);
assert.match(readme, /OFFICE_PASSCODE/);
assert.match(readme, /scripts\/reply\.mjs/);
assert.equal(fn.includes("setJSON"), false);
assert.equal(fn.includes(".set("), false);
assert.match(fn, /path: "\/api\/office-status"/);

const pins = JSON.parse(fs.readFileSync(path.join(root, "office-a14777803c/pins.json"), "utf8"));
assert.equal(pins.length, 17);
const pinIds = new Set(pins.map((pin) => pin.id));
assert.equal(pinIds.size, 17);
data.bots.forEach((bot) => assert.equal(pinIds.has(bot.id), true, bot.name));
function pinBoxes(imgW) {
  const imgH = imgW * 720 / 1280;
  return pins.map((pin) => {
    const width = 36 + String(pin.label || "").length * 7.2;
    const cx = pin.x / 100 * imgW;
    const cy = pin.y / 100 * imgH;
    const left = pin.x > 72 ? cx - width + 16 : cx - 16;
    return { label: pin.label, left, right: left + width, top: cy - 16, bottom: cy + 16 };
  });
}
function assertClear(imgW) {
  const boxes = pinBoxes(imgW);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      assert.equal(overlapX > 2 && overlapY > 2, false, a.label + " overlaps " + b.label + " at " + imgW);
    }
  }
}
assertClear(1280);
assertClear(900);

const replied = appendThread({ messages: [{ id: "m1", from: "marwan", text: "Hi", at: "2026-12-06T16:00:00.000Z" }] }, botReply("On it", "m1", "2026-12-06T16:01:00.000Z"));
assert.equal(replied.messages.length, 2);
assert.equal(replied.messages[1].from, "bot");
assert.equal(replied.messages[1].replyTo, "m1");
assert.equal(replied.messages[1].text, "On it");
globalThis.document = { createElement() { return { className: "", dataset: {}, style: {}, children: [], append() {} }; } };
const tags = buildNameTags(data.bots);
assert.equal(tags.length, 17);
assert.equal(new Set(tags.map((tag) => tag.dataset.id)).size, 17);

const leaked = sanitizeStatus({
  [ZOE_ID]: { status: "Reading a private calendar", state: "working", updatedAt: "2026-12-06T16:00:00.000Z", notes: "secret" },
  "9111d359-b056-483e-af19-a2efcdf25354": { status: "On a branch", state: "working", updatedAt: "2026-12-06T18:00:00.000Z", extra: "no" }
});
assert.deepEqual(leaked[ZOE_ID], { status: "Private", state: "idle", updatedAt: "2026-12-06T16:00:00.000Z" });
assert.deepEqual(leaked["9111d359-b056-483e-af19-a2efcdf25354"], {
  status: "On a branch",
  state: "working",
  updatedAt: "2026-12-06T18:00:00.000Z"
});
assert.deepEqual(sanitizeStatus(null), {});
assert.deepEqual(sanitizeStatus([]), {});

const denied = await handler(new Request("http://local/api/office-status", { method: "POST" }));
assert.equal(denied.status, 405);
const locked = await handler(new Request("http://local/api/office-status"));
assert.equal(locked.status, 403);
const lockedBody = await locked.json();
assert.equal(lockedBody.error, "unavailable");

process.env.OFFICE_PASSCODE = "office-test-pass";
process.env.OFFICE_COOKIE_SECRET = "office-test-secret";
const noCookie = await handler(new Request("http://local/api/office-status"));
assert.equal(noCookie.status, 401);
const token = await signSession(Date.parse("2026-12-06T16:00:00.000Z"));
const authed = await handler(new Request("http://local/api/office-status", { headers: { cookie: COOKIE + "=" + token } }));
assert.equal(authed.status, 500);
const messageDenied = await message(new Request("http://local/api/office-message", { method: "POST", body: "{}" }));
delete process.env.OFFICE_PASSCODE;
const messageLocked = await message(new Request("http://local/api/office-message", {
  method: "POST",
  headers: { cookie: COOKIE + "=" + token },
  body: JSON.stringify({ botId: ZOE_ID, text: "hello" })
}));
assert.equal(messageLocked.status, 403);
process.env.OFFICE_PASSCODE = "office-test-pass";
const threadDenied = await thread(new Request("http://local/api/office-thread?botId=" + ZOE_ID));
assert.equal(threadDenied.status, 401);
const wrong = await login(new Request("http://local/api/office-login", { method: "POST", body: JSON.stringify({ code: "nope" }) }));
assert.equal(wrong.status, 401);
const right = await login(new Request("http://local/api/office-login", { method: "POST", body: JSON.stringify({ code: "office-test-pass" }) }));
assert.equal(right.status, 200);
assert.match(right.headers.get("set-cookie"), /HttpOnly/);
assert.match(right.headers.get("set-cookie"), /Secure/);
assert.match(right.headers.get("set-cookie"), /SameSite=Strict/);
delete process.env.OFFICE_PASSCODE;
const unset = await login(new Request("http://local/api/office-login", { method: "POST", body: JSON.stringify({ code: "office-test-pass" }) }));
assert.equal(unset.status, 403);

const nextCalls = [];
const opened = await gate(new Request("http://local/office-a14777803c/"), { next: async () => { nextCalls.push(1); return new Response("office"); } });
assert.equal(nextCalls.length, 0);
assert.match(await opened.text(), /Office locked/);
process.env.OFFICE_PASSCODE = "office-test-pass";
const form = await gate(new Request("http://local/office-a14777803c/"), { next: async () => new Response("office") });
assert.match(await form.text(), /Passcode/);
const passed = await gate(new Request("http://local/office-a14777803c/", { headers: { cookie: COOKIE + "=" + token } }), {
  next: async () => new Response("office-floor", { headers: { "content-type": "text/html" } })
});
assert.equal(await passed.text(), "office-floor");
assert.match(passed.headers.get("cache-control"), /no-store/);
delete process.env.OFFICE_PASSCODE;
delete process.env.OFFICE_COOKIE_SECRET;
assert.equal(messageDenied.status, 401);

function htmlFiles(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === ".git" || name === "office-a14777803c") continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) htmlFiles(full, out);
    else if (name.endsWith(".html")) out.push(full);
  }
  return out;
}
for (const file of htmlFiles(root, [])) {
  assert.equal(fs.readFileSync(file, "utf8").includes("office-a14777803c"), false, file);
}

console.log("office tests passed");
