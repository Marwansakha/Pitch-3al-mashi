import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const link = read("freefall-link/index.html");
const january = read("grok-workshop/january/index.html");
const install = read("freefall-install/index.html");
const original = read("grok-workshop/index.html");
const register = read("grok-workshop/register/index.html");
const sharedSessions = read("grok-workshop/sessions.json");
const ownSessions = JSON.parse(read("grok-workshop/january/sessions.json"));
const sitemap = read("sitemap.xml");
const toml = read("netlify.toml");

assert.equal(fs.existsSync(path.join(root, "start")), false);
assert.equal(fs.existsSync(path.join(root, "start/index.html")), false);
assert.equal(fs.existsSync(path.join(root, "grok-workshop/start")), false);
assert.equal(fs.existsSync(path.join(root, "grok-workshop/start/index.html")), false);

for (const html of [link, january, install]) {
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /<meta name="robots" content="noindex">/);
}
assert.match(link, /href="\/grok-workshop\/january"/);
assert.match(link, /href="\/freefall-install"/);
assert.ok(link.indexOf('href="/freefall-install"') < link.indexOf('href="/grok-workshop/january"'));
assert.match(link, /src="\/links\/grok-bot-mark\.svg"/);
assert.equal(link.includes("https://marwandoesai.com/grok-workshop/january"), false);
assert.equal(link.includes("https://marwandoesai.com/freefall-install"), false);
assert.equal(link.includes("workshop.marwandoesai.com"), false);
assert.match(link, /ورشة <bdi class="latin" lang="en" dir="ltr">Grok Bot<\/bdi>/);
assert.match(link, /رجّع ساعتين من يومك/);
assert.match(link, /class="choice choice-freefall"/);
assert.match(link, /src="\/links\/freefall-mark\.svg"/);
assert.match(link, /تثبيت <bdi class="latin" lang="en" dir="ltr">Freefall<\/bdi> مع <bdi class="latin" lang="en" dir="ltr">Claude<\/bdi>/);
assert.match(link, /--bg:#F8F6F1/);
assert.match(link, /src="\/links\/marwan\.jpg"/);
assert.match(link, /<p class="handle" dir="ltr">@sakhamarwan<\/p>/);
assert.match(link, /فيديوهات قصيرة عن الذكاء الاصطناعي، البيزنس، وريادة الأعمال\./);
assert.match(link, /Pitch على الماشي 🚗/);
assert.match(link, /id="langBtn"/);
assert.match(link, /min-height:56px/);
assert.match(link, /border-radius:16px/);
assert.equal(link.includes('class="grid"'), false);
assert.equal(link.includes('class="search"'), false);
assert.equal(link.includes("روابط الفيديوهات"), false);

const head = january.slice(0, january.indexOf("</head>"));
const heroEnd = january.indexOf('<section class="band" aria-labelledby="fit-title">');
const hero = january.slice(0, heroEnd);
assert.match(head, /1 و2 يناير 2027/);
assert.equal(head.includes("18 و19 ديسمبر"), false);
assert.equal(head.includes("og-dec18-noprice.png"), false);
assert.match(head, /property="og:image" content="https:\/\/marwandoesai\.com\/grok-workshop\/january\/og\.png"/);
assert.match(head, /rel="canonical" href="https:\/\/marwandoesai\.com\/grok-workshop\/january"/);
assert.match(hero, />1 و2 يناير 2027</);
assert.equal(hero.includes("18 و19 ديسمبر"), false);
assert.match(january, /الجمعة 1 يناير 2027/);
assert.match(january, /السبت 2 يناير 2027/);
assert.equal(january.includes("الجمعة 18 ديسمبر"), false);
assert.equal(january.includes("السبت 19 ديسمبر"), false);
assert.match(january, /يومين أونلاين، 1 و2 يناير 2027/);
assert.match(january, /<b>1 و2 يناير<\/b>/);

assert.match(january, /data-session="2026-12-18"/);
assert.match(january, /data-session="2026-12-25"/);
assert.match(january, /<a class="pick-opt is-open" data-session="2027-01-01" href="https:\/\/buy\.stripe\.com\/9B66oH0ewePha0b8F6cEw0Y">/);
assert.match(january, /else wrap\.href = PAY/);
assert.match(january, /remaining = capacity - taken/);
assert.equal(january.includes('value="2027-01-01"'), false);
assert.equal(january.includes("كل الحقول مطلوبة"), false);
assert.match(january, /<a class="btn hero-cta" href="#book">احجز مقعدك<\/a>/);
assert.match(january, /<a class="btn" href="#book">احجز مقعدك<\/a>/);
assert.match(january, /<a class="btn light" href="#book">احجز مقعدك<\/a>/);
assert.equal((january.match(/href="#book"/g) || []).length >= 4, true);
assert.equal((january.match(/required/g) || []).length, 0);
assert.equal((january.match(/مكتمل العدد/g) || []).length >= 2, true);
assert.match(january, /Sold out/);
assert.match(january, /باقي <bdi class="num" dir="ltr">14<\/bdi> مقعد من <bdi class="num" dir="ltr">20<\/bdi>/);
assert.match(january, /<bdi class="num" dir="ltr">14<\/bdi> of <bdi class="num" dir="ltr">20<\/bdi> seats left/);
assert.equal(january.includes("مقعد محجوز"), false);
assert.equal(january.includes("seats taken"), false);
assert.equal((january.match(/href="https:\/\/buy\.stripe\.com\/9B66oH0ewePha0b8F6cEw0Y"/g) || []).length, 1);
assert.match(january, /fetch\("\/grok-workshop\/january\/sessions\.json"\)/);
assert.equal(january.includes("/.netlify/functions/register"), false);
assert.equal(january.includes("/grok-workshop/sessions.json"), false);
assert.equal(january.includes('id="book-name"'), false);
assert.equal(january.includes('id="book-email"'), false);
assert.equal(january.includes('id="book-phone"'), false);
assert.equal(january.includes('id="book-country"'), false);
assert.equal(january.includes("dial-codes.js"), false);
assert.match(january, /src="\/grok-workshop\/marwan\.jpg"/);
assert.match(january, /fetch\("\/grok-workshop\/rates\.json"\)/);
assert.match(january, /font-family:Inter/);
assert.match(january, /font-variant-numeric:tabular-nums/);
const soldOutMarkup = january.slice(january.indexOf('data-session="2026-12-18"'), january.indexOf('<a class="pick-opt is-open"'));
assert.equal(soldOutMarkup.includes("buy.stripe.com"), false);
assert.equal(soldOutMarkup.includes("<a "), false);
for (const attr of january.match(/(?:src|href)="[^"]+"/g) || []) {
  const value = attr.slice(attr.indexOf('"') + 1, -1);
  if (value.startsWith("#") || value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/")) continue;
  assert.fail("relative asset on the january page: " + attr);
}

assert.equal(ownSessions.capacity, 20);
assert.equal(ownSessions.sessions.length, 3);
assert.deepEqual(ownSessions.sessions.map((session) => session.id), ["2026-12-18", "2026-12-25", "2027-01-01"]);
assert.equal(ownSessions.sessions[0].closed, true);
assert.equal(ownSessions.sessions[1].closed, true);
assert.equal(ownSessions.sessions[2].closed, false);
assert.equal(ownSessions.sessions[2].taken, 6);
assert.equal(ownSessions.sessions[2].capacity, 20);
assert.equal(ownSessions.sessions[2].label, "1 و2 يناير 2027");

const og = fs.readFileSync(path.join(root, "grok-workshop/january/og.png"));
assert.equal(og.readUInt32BE(16), 1200);
assert.equal(og.readUInt32BE(20), 630);

const prompt = install.slice(install.indexOf('id="claude-prompt"'), install.indexOf("</pre>"));
const promptText = prompt.slice(prompt.indexOf(">") + 1);
const expected = [
  "Install Freefall, the open-source voice and screen agent, on this Mac.",
  "Repository: https://github.com/walidboulanouar/freefall",
  "Latest release: v0.3.0, https://github.com/walidboulanouar/freefall/releases/latest",
  "",
  "1. Check that this Mac is Apple silicon and runs macOS 14 or later:",
  "   uname -m",
  "   sw_vers -productVersion",
  "",
  "2. Download the official installer to a file first, and show me what it does before running it:",
  "   curl -fsSL https://freefall.run/install.sh -o /tmp/freefall-install.sh",
  "",
  "3. Run it:",
  "   sh /tmp/freefall-install.sh",
  "   The installer downloads Freefall-macOS.dmg from the latest GitHub release and checks it against that release's SHA256SUMS. It copies Freefall.app to /Applications, clears the quarantine flag on that app only, and opens it. It doesn't use sudo.",
  "   Expected SHA-256 for Freefall-macOS.dmg in v0.3.0:",
  "   2a86c581c55e96d7a2e3fcbcff136808734fe26e5398c5364826ddaafe6a7a97",
  "",
  "4. Confirm that /Applications/Freefall.app exists.",
  "",
  "5. After I finish the setup inside the Freefall window, check:",
  "   cat ~/Library/Application\\ Support/Freefall/readiness.json",
  "   Tell me if its problems list is empty or which items are still missing.",
  "",
  "Don't grant macOS permissions yourself, and don't enter any API keys. The Screen Recording, Accessibility and Microphone permissions have to be turned on for Freefall itself, not for Terminal or Claude Code.",
].join("\n");
assert.equal(promptText, expected);
assert.match(install, /id="copy-prompt">انسخ البرومبت</);
assert.match(install, /تم النسخ/);
assert.match(install, /dir="ltr"/);
assert.match(install, /direction:ltr/);
assert.match(install, /writeText\(prompt\)/);
assert.match(install, /href="https:\/\/github\.com\/walidboulanouar\/freefall\/releases\/download\/v0\.3\.0\/Freefall-macOS\.dmg"/);
assert.match(install, /href="https:\/\/github\.com\/walidboulanouar\/freefall\/releases\/download\/v0\.3\.0\/Freefall-windows-x64\.msi"/);
assert.match(install, /href="https:\/\/github\.com\/walidboulanouar\/freefall"/);
assert.match(install, /href="https:\/\/github\.com\/walidboulanouar\/freefall\/releases\/latest"/);
assert.match(install, /تثبيت <bdi class="latin" lang="en" dir="ltr">Freefall<\/bdi> باستخدام <bdi class="latin" lang="en" dir="ltr">Claude Code<\/bdi>/);

for (const url of [
  "https://marwandoesai.com/freefall-link",
  "https://marwandoesai.com/grok-workshop/january",
  "https://marwandoesai.com/freefall-install",
  "freefall-link",
  "freefall-install",
]) {
  assert.equal(sitemap.includes(url), false, url);
}
assert.ok(sitemap.includes("https://marwandoesai.com/grok-workshop"));
assert.equal(sitemap.includes("grok-workshop/january"), false);

assert.match(toml, /from = "\/freefall-link"\s+to = "\/freefall-link\/index\.html"\s+status = 200\s+force = true/);
assert.match(toml, /from = "\/grok-workshop\/january"\s+to = "\/grok-workshop\/january\/index\.html"\s+status = 200\s+force = true/);
assert.match(toml, /from = "\/freefall-install"\s+to = "\/freefall-install\/index\.html"\s+status = 200\s+force = true/);
for (const route of ["/freefall-link", "/freefall-link/", "/freefall-link/*", "/grok-workshop/january", "/grok-workshop/january/", "/grok-workshop/january/*", "/freefall-install", "/freefall-install/", "/freefall-install/*"]) {
  assert.match(toml, new RegExp('for = "' + route.replace(/[/*]/g, "\\$&") + '"[\\s\\S]*?X-Robots-Tag = "noindex"'));
}

assert.equal(original.includes("2027-01-01"), false);
assert.equal(original.includes("freefall-link"), false);
assert.equal(original.includes("freefall-install"), false);
assert.equal(original.includes('name="robots" content="noindex"'), false);
assert.match(original, /value="2026-12-18"/);
assert.equal(original.includes("1 و2 يناير 2027"), false);
assert.match(original, /fetch\("\/\.netlify\/functions\/register"\)/);
assert.equal(register.includes("2027-01-01"), false);
assert.equal(register.includes("freefall"), false);
assert.match(sharedSessions, /DISPLAY_SEATS_DEC18/);
assert.equal(sharedSessions.includes("2027-01-01"), false);
assert.equal(sharedSessions.includes("freefall"), false);

console.log("preview page checks passed");
