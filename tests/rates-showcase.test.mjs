import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { parseCount, highWater } = require("../rates/highwater.js");

execFileSync(process.execPath, ["rates/build.mjs"], { cwd: root, stdio: "inherit" });

const q6Path = path.join(root, "rates/q6/index.html");
const q6 = fs.readFileSync(q6Path, "utf8");
const standard = fs.readFileSync(path.join(root, "rates/index.html"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const css = fs.readFileSync(path.join(root, "rates/card.css"), "utf8");
const readme = fs.readFileSync(path.join(root, "rates/README.md"), "utf8");
const ratesConfig = JSON.parse(fs.readFileSync(path.join(root, "rates/rates.json"), "utf8"));
const page = ratesConfig.pages.find((item) => item.slug === "q6");

assert.equal(fs.existsSync(q6Path), true);
assert.match(q6, /<meta name="robots" content="noindex">/);
assert.match(q6, /<link rel="canonical" href="https:\/\/marwandoesai\.com\/rates\/q6">/);
assert.equal(q6.match(/<title>([^<]*)<\/title>/)[1], "Marwan Abu Sakha · Rate Card");
assert.match(q6, /property="og:description" content="Collaboration rates for Marwan Abu Sakha\. Prices in AED, excluding tax\. Effective January 2026\."/);
assert.match(q6, /name="description" content="Collaboration rates for Marwan Abu Sakha\. Prices in AED, excluding tax\. Effective January 2026\."/);
assert.equal(sitemap.includes("/rates/q6"), false);
assert.equal((q6.match(/<h1\b/g) || []).length, 1);
assert.match(q6, /<h1 class="rate-title" id="rates-title"[^>]*><em>Rate<\/em><br>Card<\/h1>/);
assert.match(q6, /<h2 id="about-title"><span class="headline-lead" data-i18n="headlineLead">Business,<\/span><span class="headline-rest" data-i18n="headlineRest">told by the people who build it\.<\/span><\/h2>/);
assert.match(q6, /href="https:\/\/www\.instagram\.com\/sakhamarwan\/" target="_blank" rel="noopener"/);
assert.match(q6, />@sakhamarwan</);
assert.match(q6, /I make short videos on business, entrepreneurship and AI, in Arabic, for an audience across the UAE, Saudi Arabia and Jordan\./);
assert.match(q6, /My content is built on real conversations\./);
assert.match(q6, /The result is raw, native-feeling video that reads as a conversation, not an advert\./);
assert.match(q6, /src="\/rates\/marwan\.jpg" width="576" height="634" alt="Marwan Abu Sakha in a light suit, smiling"/);

const title = q6.match(/<title>([^<]*)<\/title>/)[1];
assert.equal(/\bq6\b/i.test(title), false);
for (const alt of [...q6.matchAll(/alt="([^"]*)"/g)].map((match) => match[1])) {
  assert.equal(/\bq6\b/i.test(alt), false, alt);
}
const visible = q6
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/https?:\/\/[^"'\s]+/g, "")
  .replace(/\/rates\/q6/g, "");
assert.equal(/\bq6\b/i.test(visible), false, "slug leaked outside the URL");

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "q6") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
for (const file of walk(root)) {
  if (!/\.(html|xml)$/i.test(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  assert.equal(html.includes("/rates/q6"), false, file + " links the private page");
}

const banned = [
  ["Mas", "dar"],
  ["AD", "SW"],
  ["sustain", "ability"],
  ["Kab", "eer"],
  ["Kab", "ir"],
  ["Shar", "ma"]
].map((parts) => parts.join("").toLowerCase());

function assertClean(label, text) {
  const hay = String(text).toLowerCase();
  for (const word of banned) assert.equal(hay.includes(word), false, label);
}

assertClean("built page", q6);
assertClean("page object", JSON.stringify(page));
assertClean("readme", readme);
assertClean("highwater", fs.readFileSync(path.join(root, "rates/highwater.js"), "utf8"));
assertClean("showcase test", fs.readFileSync(fileURLToPath(import.meta.url), "utf8"));
const exampleNames = fs.readdirSync(path.join(root, "rates/examples"));
assert.deepEqual(exampleNames.slice().sort(), ["ex-1.jpg", "ex-2.jpg", "ex-3.jpg", "ex-4.jpg", "ex-5.jpg", "ex-6.jpg"]);
for (const name of exampleNames) assertClean(name, name);

const hrefs = [
  "https://www.instagram.com/reel/DfMyUKvRlTu/",
  "https://www.instagram.com/reel/DemTQgjMspR/",
  "https://www.instagram.com/reel/DbffmFfsPBu/",
  "https://www.instagram.com/reel/DXgigwWjErH/",
  "https://www.instagram.com/reel/DV_Go0YjHI8/",
  "https://www.instagram.com/reel/DWl-KjjDORf/"
];
const coverFiles = ["ex-4.jpg", "ex-5.jpg", "ex-6.jpg", "ex-1.jpg", "ex-2.jpg", "ex-3.jpg"];
const tiles = [...q6.matchAll(/<a class="reel" href="([^"]+)" target="_blank" rel="noopener" data-track="[^"]*">([\s\S]*?)<\/a>/g)];
assert.equal(tiles.length, 6);
tiles.forEach((tile, index) => assert.equal(tile[1], hrefs[index]));

function jpegSize(buffer) {
  assert.equal(buffer[0], 0xff);
  assert.equal(buffer[1], 0xd8);
  let i = 2;
  while (i < buffer.length - 8) {
    if (buffer[i] !== 0xff) { i += 1; continue; }
    const marker = buffer[i + 1];
    if (marker >= 0xc0 && marker <= 0xc2) {
      return { height: buffer.readUInt16BE(i + 5), width: buffer.readUInt16BE(i + 7) };
    }
    if (marker === 0xd8 || marker === 0xd9) { i += 2; continue; }
    i += 2 + buffer.readUInt16BE(i + 2);
  }
  throw new Error("JPEG size not found");
}

tiles.forEach((tile, index) => {
  const img = tile[2].match(/<img src="([^"]+)" width="(\d+)" height="(\d+)"[^>]*loading="lazy" decoding="async">/);
  assert.ok(img, hrefs[index]);
  assert.equal(img[1], `/rates/examples/${coverFiles[index]}`);
  const bytes = fs.readFileSync(path.join(root, img[1].slice(1)));
  assert.ok(bytes.length > 20 * 1024, img[1]);
  const dims = jpegSize(bytes);
  assert.equal(Number(img[2]), dims.width, img[1]);
  assert.equal(Number(img[3]), dims.height, img[1]);
  assert.ok(dims.width >= 600 && dims.width <= 700, img[1] + " width " + dims.width);
  assert.ok(dims.height > dims.width, img[1]);
});

for (const label of ["2.2M", "1.0M", "776K", "73K", "120K", "38K"]) {
  assert.match(q6, new RegExp(label.replace(".", "\\.") + "(?:</span>)?\\s*(?:<span[^>]*>)?views"));
}
assert.match(q6, />Most-watched reels</);
assert.match(q6, />Pitch 3al Mashi episodes</);
assert.ok(q6.indexOf(">Pitch 3al Mashi episodes<") < q6.indexOf(">Most-watched reels<"));
const reelSubs = [...q6.matchAll(/<span class="reel-sub"[^>]*>([^<]*)</g)].map((match) => match[1]);
assert.deepEqual(reelSubs, ["Al Ain", "Founder who won on Shark Tank Dubai"]);
assert.equal(q6.includes("Emirati founder"), false);
assert.equal(q6.includes("مؤسس إماراتي"), false);
assert.equal(q6.includes(">Most-watched reel<"), false);
assert.equal(q6.includes("Second most-watched reel"), false);
assert.equal(q6.includes("Third most-watched reel"), false);

assert.equal((q6.match(/20,000<span class="cur">AED<\/span>/g) || []).length, 1);
assert.match(q6, /Prices are in AED/);
const items = q6.match(/<ul class="items">([\s\S]*?)<\/ul>/)[1];
assert.equal((items.match(/<li class="item/g) || []).length, 1);
assert.match(items, /<h3[^>]*>1 reel \+ 2 stories<\/h3>/);
assert.match(items, /One Instagram reel and two stories, booked together\./);
assert.equal(items.includes("<h3>Story</h3>"), false);
assert.equal(items.includes("bundle"), false);
assert.match(q6, /Stories are included: I reshare the content on my stories\./);
const fine = standard.match(/30% of the reel.s contract value is charged\./)[0];
assert.ok(q6.includes(fine));
const fit = standard.match(/I don.t work with[\s\S]*?aren.t the best fit for my audience\./)[0];
assert.ok(q6.includes(fit));
const signoff = standard.match(/Let.s build something worth watching\./)[0];
assert.ok(q6.includes(signoff));
assert.match(q6, /marwandoesai@gmail\.com/);
assert.match(q6, /\+971 55 916 162/);
assert.match(q6, /\+966 55 981 2870/);
assert.match(q6, /\+962 79 208 2000/);
assert.equal(q6.includes("Jordan Create"), false);
assert.equal(q6.includes("jordan-create"), false);
assert.equal(q6.includes("Founder — Creator — Speaker"), false);
assert.equal(q6.includes(">Professionals<"), false);

function section(html, className) {
  const match = html.match(new RegExp(`<section class="${className}"[\\s\\S]*?</section>`));
  assert.ok(match, className);
  return match[0];
}
assert.equal(section(q6, "featured"), section(standard, "featured"));
assert.equal(ratesConfig.featured.length, 4);
assert.match(q6, /Roya TV \(Caravan\)/);
assert.match(q6, /Featured on MAGNiTT/);
assert.match(q6, /Jordan Startup Expo/);
assert.match(q6, /Podcast host/);

const peaks = [
  ["views", "2,675,557", "2675557"],
  ["storiesViews", "83,825", "83825"],
  ["reelsInteractions", "186,457", "186457"],
  ["profileVisits", "36,322", "36322"],
  ["followers", "89,542", "89542"]
];
for (const [key, text, peak] of peaks) {
  const span = q6.match(new RegExp(`<span class="count"[^>]*data-metric="${key}"[^>]*>[^<]*</span>`));
  assert.ok(span, key);
  assert.match(span[0], new RegExp(`data-peak="${peak}"`));
  assert.ok(span[0].includes(`>${text}<`), span[0]);
}
assert.match(q6, /<section class="insights" data-mode="highwater"/);
assert.match(q6, /71\.1%/);
assert.match(q6, /28\.9%/);
assert.match(q6, /36\.1%/);
assert.match(q6, /27\.6%/);
assert.match(q6, /78\.7%/);
assert.match(q6, /16\.1%/);
assert.match(q6, /data-metric-group="languages"/);
assert.equal(q6.includes('data-scale="max"'), false);
assert.match(q6, /data-metric-group="countries" data-metric-label="Jordan" data-scale="percent"[\s\S]*?style="--w:27\.60%"/);
assert.match(q6, /data-metric-group="countries" data-metric-label="Saudi Arabia" data-scale="percent"[\s\S]*?style="--w:15\.40%"/);
assert.match(q6, /data-metric-group="gender" data-metric-label="Men" data-scale="percent"[\s\S]*?style="--w:71\.10%"/);

assert.equal(parseCount("84K"), 84000);
assert.equal(parseCount("1.3M"), 1300000);
assert.equal(parseCount("84k"), 84000);
assert.equal(parseCount("+16.5%"), 16.5);
assert.equal(parseCount("2,162,155"), 2162155);
assert.equal(parseCount(""), null);
assert.equal(parseCount(null), null);
assert.equal(parseCount(Number.NaN), null);
assert.equal(parseCount("nope"), null);
assert.equal(highWater(83825, 80000), 83825);
assert.equal(highWater(83825, 90000), 90000);
assert.equal(highWater(83825, null), 83825);
assert.equal(highWater(83825, Number.NaN), 83825);
assert.equal(highWater(83825, "84K"), 84000);
assert.equal(highWater(16.5, 12.2), 16.5);
assert.equal(highWater(16.5, "+18.2%"), 18.2);
let shown = highWater(1000, 400);
assert.equal(shown, 1000);
shown = highWater(1000, 2500, shown);
assert.equal(shown, 2500);
shown = highWater(1000, 1800, shown);
assert.equal(shown, 2500);
shown = highWater(1000, null, shown);
assert.equal(shown, 2500);

assert.equal(q6.includes("Bio link taps"), false);
assert.equal(q6.includes("Top cities"), false);
assert.equal(q6.includes('data-live-key="cities"'), false);
assert.equal(q6.includes('data-metric-group="cities"'), false);
assert.equal(q6.includes("insight-1.webp"), false);
assert.equal(q6.includes('class="gallery"'), false);
assert.equal(q6.includes('class="lightbox"'), false);
assert.equal(q6.includes('role="tab"'), false);
const liveNote = q6.match(/<p class="live-note"[^>]*>[^<]*/)[0];
assert.equal(liveNote.includes("Live numbers"), false);
assert.match(q6, /Peak numbers as of 13 Dec 2026/);
assert.match(q6, /data-captured="13 Dec 2026"/);
assert.equal(q6.includes("9 Dec 2026"), false);
assert.equal(q6.includes("86,262"), false);
assert.equal(q6.includes(">72K<"), false);
assert.equal(q6.includes('class="live-note" hidden'), false);
assert.equal(q6.includes("Net new followers"), false);
assert.equal(q6.includes('data-metric="viewers"'), false);
assert.equal(q6.includes('data-metric="reelsViews"'), false);
assert.equal(q6.includes('data-metric="netFollowers"'), false);
assert.equal(q6.includes('data-metric="growthPct"'), false);
assert.equal((q6.match(/data-metric="followers"/g) || []).length, 1);
assert.equal(page.stats.asOf, "2026-12-13");
assert.equal(page.stats.followers, 89542);
assert.equal(page.examples[0].views, 73317);
assert.equal(page.examples[0].viewsLabel, "73K");
assert.match(q6, /Who watches/);
assert.match(q6, /Decision-makers and builders across the UAE, KSA and Jordan\./);
assert.match(q6, />Investors</);
assert.match(q6, />Aspiring entrepreneurs</);
assert.match(q6, /id="content"/);
assert.match(q6, /data-set-lang="ar"/);
const langJs = fs.readFileSync(path.join(root, "rates/q6-lang.js"), "utf8");
assert.equal(langJs.includes("localStorage"), false);
assert.match(langJs, /return query === "ar" \? "ar" : "en"/);
assert.match(fs.readFileSync(path.join(root, "rates/q6-lang.js"), "utf8"), /paintRange/);
assert.equal(fs.readFileSync(path.join(root, "rates/q6-lang.js"), "utf8").includes("sourceMappingURL"), false);
assert.equal(fs.existsSync(path.join(root, "rates/q6-lang.js.map")), true);
assert.match(q6, /data-i18n-ltr="1"/);
assert.match(q6, /<bdi dir="ltr">18–24<\/bdi>/);
assert.match(q6, /href="tel:\+97155916162" dir="ltr"/);
assert.match(q6, /href="mailto:marwandoesai@gmail.com" dir="ltr"/);
assert.match(fs.readFileSync(path.join(root, "rates/q6-lang.js"), "utf8"), /lang/);
const insightsJs = fs.readFileSync(path.join(root, "rates/insights.js"), "utf8");
assert.equal(insightsJs.includes("will-animate"), false);
assert.equal(insightsJs.includes("runCount"), false);
assert.equal(css.includes("will-animate"), false);
const strings = JSON.parse(fs.readFileSync(path.join(root, "rates/i18n/q6.json"), "utf8"));
assert.equal(strings.en.headlineLead, "Business,");
assert.equal(strings.en.headlineRest, "told by the people who build it.");
assert.equal(strings.en.peakNote, "Peak numbers as of 13 Dec 2026");
assert.equal(strings.ar.headlineLead, "عالم الأعمال،");
assert.equal(strings.ar.headlineRest, "بلسان صنّاعه.");
assert.equal(strings.ar.peakNote, "أعلى الأرقام المسجّلة حتى 13 ديسمبر 2026");
assert.equal(strings.en.ex5Sub, "Al Ain");
assert.equal(strings.ar.ex5Sub, "العين");
assert.equal(Object.prototype.hasOwnProperty.call(strings.en, "ex4Sub"), false);
assert.equal(Object.prototype.hasOwnProperty.call(strings.ar, "ex4Sub"), false);
function scanRates(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scanRates(full);
    else if (/\.(html|js|mjs|json|css|md)$/i.test(entry.name)) {
      const text = fs.readFileSync(full, "utf8");
      assert.equal(text.includes("Emirati founder"), false, full);
      assert.equal(text.includes("مؤسس إماراتي"), false, full);
    }
  }
}
scanRates(path.join(root, "rates"));
assert.deepEqual(Object.keys(strings.en).sort(), Object.keys(strings.ar).sort());
assertClean("strings", JSON.stringify(strings));
assert.match(q6, /<div class="kit-heading">/);
assert.match(q6, /<div class="kit-copy">/);

const markers = [
  'src="/rates/marwan.jpg"',
  "Instagram stats",
  "Audience insights",
  "Who watches",
  'id="content-title"',
  'id="rates"',
  "Usage &amp; rights",
  'class="featured"',
  "Not a fit",
  'class="foot"'
];
let at = -1;
for (const marker of markers) {
  const next = q6.indexOf(marker);
  assert.ok(next > at, marker);
  at = next;
}

assert.match(css, /\.sheet\.showcase \.reel-grid \{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
assert.match(css, /\.sheet\.showcase \.reel-title \{[^}]*font-size:\s*13px/);
assert.match(css, /@media \(max-width:\s*639px\)[\s\S]*grid-template-columns:\s*132px/);
assert.match(css, /max-height:\s*420px/);
assert.match(css, /\.sheet\.showcase \.kit-copy \{ grid-column: 1 \/ -1; grid-row: 2; \}/);
assert.match(css, /prefers-reduced-motion:\s*reduce[\s\S]*\.sheet\.showcase \.reel-cover img \{ transition: none; \}/);
assert.match(readme, /## Showcase layout/);
assert.match(readme, /data-mode="highwater"/);
assert.match(readme, /rates\/examples/);
assert.match(fs.readFileSync(path.join(root, "rates/build.mjs"), "utf8"), /"examples"/);

const h5Path = path.join(root, "rates/h5/index.html");
const h5 = fs.readFileSync(h5Path, "utf8");
const h5Strings = JSON.parse(fs.readFileSync(path.join(root, "rates/i18n/h5.json"), "utf8"));
const h5Page = ratesConfig.pages.find((item) => item.slug === "h5");
assert.equal(fs.existsSync(h5Path), true);
assert.equal(h5Page.items[0].price, 15000);
assert.equal(page.items[0].price, 20000);
assert.match(h5, /<meta name="robots" content="noindex">/);
assert.match(h5, /<link rel="canonical" href="https:\/\/marwandoesai\.com\/rates\/h5">/);
assert.equal(sitemap.includes("/rates/h5"), false);
assert.equal(h5.includes("/rates/q6"), false);
assert.match(h5, /<span class="n">15,000<\/span><span class="cur">AED<\/span>/);
assert.equal((q6.match(/20,000<span class="cur">AED<\/span>/g) || []).length, 1);
assert.match(h5, /<h3 data-i18n="packageTitle"><span class="n">1<\/span> reel \+ <span class="n">2<\/span> stories<\/h3>/);
assert.match(h5, /One Instagram reel and two stories, booked together\./);
assert.match(h5, /data-mode="highwater"/);
assert.match(h5, /src="\/rates\/h5-lang\.js"/);
assert.match(h5, /id="h5-i18n"/);
assert.match(h5, /font-family:"Inter",sans-serif!important;font-weight:700!important;font-style:normal!important;font-variant-numeric:tabular-nums!important/);
assert.match(h5, /a\[href\^="tel:"\],a\[href\^="mailto:"\]\{white-space:nowrap\}/);
assert.equal(h5.includes('class="reel-sub"'), true);
assert.equal(h5.includes(">Al Ain<"), false);
assert.equal(h5.includes("العين"), false);
assert.equal(h5Strings.en.ex5Sub, undefined);
assert.equal(h5Strings.ar.ex5Sub, undefined);
assert.equal(strings.en.ex5Sub, "Al Ain");
assert.equal(strings.ar.ex5Sub, "العين");
assert.match(h5Strings.en.brief2, /On Pitch 3al Mashi, a founder pitches their business on the move, in one ride and in Jordanian Arabic\./);
assert.match(h5Strings.ar.brief2, /وفي Pitch 3al Mashi، يعرض المؤسس مشروعه باللهجة الأردنية، على الماشي، خلال مشوار واحد\./);
assert.match(strings.en.brief2, /in the back seat of a car/);
const h5Banned = [
  "in the back seat of a car",
  "in a car",
  "in the car",
  "Al Ain",
  "في المقعد الخلفي لسيارة",
  "داخل سيارة",
  "داخل السيارة",
  "العين"
];
for (const phrase of h5Banned) {
  assert.equal(h5.includes(phrase), false, phrase);
  assert.equal(JSON.stringify(h5Strings).includes(phrase), false, phrase);
  assert.equal(JSON.stringify(h5Page).includes(phrase), false, phrase);
}
const h5Visible = h5
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/<style[\s\S]*?<\/style>/g, "")
  .replace(/https?:\/\/[^"'\s]+/g, "")
  .replace(/\/rates\/h5/g, "");
assert.equal(/\bh5\b/i.test(h5Visible), false, "slug leaked outside the URL");
assert.equal(h5.match(/<title>([^<]*)<\/title>/)[1], "Marwan Abu Sakha · Rate Card");
const h5Lang = fs.readFileSync(path.join(root, "rates/h5-lang.js"), "utf8");
assert.match(h5Lang, /getElementById\("h5-i18n"\)/);
assert.match(h5Lang, /return query === "ar" \? "ar" : "en"/);
assert.match(h5Lang, /wrapNumbers/);
assert.match(h5Lang, /window\.RatesQ6 = \{ paintNote: paintNote, paintRange: paintRange \}/);
assert.equal(h5Lang.includes("q6-i18n"), false);
assert.equal(h5Lang.includes("/rates/q6"), false);

const unchanged = [
  "rates/index.html",
  "rates/mm/index.html",
  "rates/c7/index.html",
  "rates/a8/index.html",
  "rates/about/index.html",
  "rates/q6/index.html",
  "rates/i18n/q6.json"
];
const diff = execFileSync("git", ["diff", "--stat", "--", ...unchanged], { cwd: root, encoding: "utf8" });
assert.equal(diff, "");

console.log("rates showcase tests passed");
