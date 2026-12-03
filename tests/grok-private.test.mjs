import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(root, "grok-private/index.html"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const workshop = fs.readFileSync(path.join(root, "grok-workshop/index.html"), "utf8");

const offer = page.match(/var OFFER = \{([\s\S]*?)\n\};/);
assert.ok(offer, "offer config");
assert.match(offer[1], /name: "جلسة خاصة"/);
assert.match(offer[1], /subtitle: "Grok Bot مفصّل عليك"/);
assert.match(offer[1], /priceAmount: "2,500"/);
assert.match(offer[1], /priceCurrency: "دولار"/);
assert.match(offer[1], /priceUsd: "\$2,500"/);
assert.match(offer[1], /paymentUrl: ""/);
assert.match(offer[1], /TODO: Stripe payment link/);
assert.equal((offer[1].match(/name:/g) || []).length, 1);

assert.match(page, /<title>جلسة خاصة: Grok Bot مفصّل عليك \| مروان أبو سخا<\/title>/);
assert.match(page, /property="og:title" content="جلسة خاصة: Grok Bot مفصّل عليك \| مروان أبو سخا"/);
assert.match(page, /property="og:description" content="[^"]*بنقعد سوا، بنفهم شغلك/);
assert.match(page, /property="og:image" content="https:\/\/marwandoesai\.com\/grok-private\/og\.png"/);
assert.match(page, /property="og:image:width" content="1200"/);
assert.match(page, /property="og:image:height" content="630"/);
assert.match(page, /name="twitter:card" content="summary_large_image"/);
assert.match(page, /<html lang="ar" dir="rtl">/);
assert.match(page, /بنقعد سوا، بنفهم شغلك، وبنطلع وبوتك شغّال على أدواتك…/);
assert.match(page, /مش بس فاهم كيف يشتغل\./);
assert.match(page, /مش ورشة عامة… هاي جلسة لشغلك إنت، وبتطلع وكل إشي مربوط\./);
assert.equal(page.includes("نقدم لكم"), false);
assert.equal(page.includes("ليست الأنسب"), false);
assert.equal(page.includes("مش إلك"), false);
assert.equal(page.includes("مو إلك"), false);
assert.equal(page.includes("طالب"), false);
assert.equal(page.includes("شامل الضريبة"), false);
assert.equal(page.includes("/.netlify/functions/register"), false);
assert.equal(page.includes("buy.stripe.com/"), false);

assert.match(page, /<form[^>]*name="grok-private"/);
assert.match(page, /data-netlify="true"/);
assert.match(page, /netlify-honeypot="bot-field"/);
assert.match(page, /name="form-name" value="grok-private"/);
assert.match(page, /name="bot-field"/);
assert.equal(page.includes('name="grok-workshop"'), false);
for (const field of ["name", "email", "phone", "company", "automate"]) {
  assert.match(page, new RegExp(`name="${field}"`));
}
assert.match(page, /id="phone"[^>]*dir="ltr"/);
assert.match(page, /خلال 24 ساعة/);
assert.match(page, /<script src="\/js\/track\.js" defer><\/script>/);
assert.equal(page.split('<script src="/js/track.js" defer></script>').length - 1, 1);

const journey = page.slice(page.indexOf('id="journey"'), page.indexOf('id="host-title"'));
assert.equal(/ساعة/.test(journey), false, "journey must not break the work into hours");
assert.match(page, /<bdi class="latin" dir="ltr">8<\/bdi> ساعات/);

assert.match(page, /marwan\.webp/);
assert.match(page, /alt="مروان أبو سخا ببليزر كريمي/);
assert.equal(workshop.includes("/grok-private"), false);

for (const file of [
  "index.html",
  "links/index.html",
  "tiktok/index.html",
  "tiktok/videos/index.html",
  "grok-workshop/index.html",
  "grok-workshop/register/index.html",
  "grok-workshop/thanks/index.html",
]) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  assert.equal(html.includes("/grok-private"), false, file + " links the private page");
}

assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/grok-private<\/loc>/);
assert.match(toml, /from = "\/grok-private"\s+to = "\/grok-private\/index\.html"\s+status = 200\s+force = true/);

const png = fs.readFileSync(path.join(root, "grok-private/og.png"));
assert.equal(png.readUInt32BE(16), 1200);
assert.equal(png.readUInt32BE(20), 630);
assert.ok(png.length > 5000 && png.length < 400000);

console.log("grok-private page checks passed");
