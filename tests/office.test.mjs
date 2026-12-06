import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import handler, { sanitizeStatus, ZOE_ID } from "../netlify/functions/office-status.mjs";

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
assert.match(html, /three@0\.170\.0/);
const sceneJs = fs.readFileSync(path.join(root, "office-a14777803c/scene.js"), "utf8");
assert.match(sceneJs, /AI4Executives\.com/);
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
assert.equal(fn.includes("setJSON"), false);
assert.equal(fn.includes(".set("), false);
assert.match(fn, /path: "\/api\/office-status"/);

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
const missing = await handler(new Request("http://local/api/office-status"));
assert.equal(missing.status, 500);
const body = await missing.json();
assert.equal(body.error, "unavailable");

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
