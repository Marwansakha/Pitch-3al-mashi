import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(root, "grok-private/index.html"), "utf8");
const next = fs.readFileSync(path.join(root, "grok-private/next/index.html"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const workshop = fs.readFileSync(path.join(root, "grok-workshop/index.html"), "utf8");

function count(hay, needle) {
  let n = 0;
  let i = 0;
  while ((i = hay.indexOf(needle, i)) !== -1) {
    n += 1;
    i += needle.length;
  }
  return n;
}

const offer = page.match(/var OFFER = \{([\s\S]*?)\n\};/);
assert.ok(offer, "offer config");
assert.match(offer[1], /name: "جلسة خاصة"/);
assert.match(offer[1], /subtitle: "Grok Bot مفصّل على شركتك"/);
assert.equal(offer[1].includes("price"), false);
assert.equal(offer[1].includes("paymentUrl"), false);
assert.equal((offer[1].match(/name:/g) || []).length, 1);

const description = "جلسة واحد لواحد مع مروان أبو سخا للمؤسسين والمدراء التنفيذيين: بنفهم شركتك ومسؤولياتك، بنجهّز البوتات، وبنبني سوا أول مسارات الأتمتة.";
assert.match(page, /<title>جلسة خاصة: Grok Bot مفصّل عليك \| مروان أبو سخا<\/title>/);
assert.match(page, /property="og:title" content="جلسة خاصة: Grok Bot مفصّل عليك \| مروان أبو سخا"/);
assert.ok(page.includes('name="description" content="' + description + '"'));
assert.ok(page.includes('property="og:description" content="' + description + '"'));
assert.ok(page.includes('name="twitter:description" content="' + description + '"'));
assert.ok(page.includes('property="og:image:alt" content="جلسة خاصة: Grok Bot مفصّل على شركتك."'));
assert.match(page, /property="og:image" content="https:\/\/marwandoesai\.com\/grok-private\/og\.png"/);
for (const token of ["2,500", "2500", "دولار", "$"]) {
  assert.equal(page.includes(token), false, "price token on /grok-private: " + token);
}
assert.ok(count(page, "بتطلع وكل إشي مربوط") <= 1);
assert.ok(count(page, "مش بس فاهم كيف يشتغل") <= 1);
assert.match(page, /property="og:image:width" content="1200"/);
assert.match(page, /property="og:image:height" content="630"/);
assert.match(page, /name="twitter:card" content="summary_large_image"/);
assert.match(page, /<html lang="ar" dir="rtl">/);
assert.ok(page.includes("بتطلع بمساعد رئيسي مربوط بأدواتك، وأول بوتات ومسارات أتمتة شغّالة على شركتك."));
assert.ok(page.includes("مش ورشة عامة. كل إشي مبني على شركتك وطريقة شغلك."));
assert.equal(count(page, "بتطلع وكل إشي مربوط"), 0);
assert.equal(count(page, "مش بس فاهم كيف يشتغل"), 0);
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
assert.match(page, /خلال <bdi class="latin" dir="ltr">24<\/bdi> ساعة/);
assert.match(page, /<select[^>]*name="direct_reports"[^>]*>/);
assert.match(page, /<select[^>]*name="start"[^>]*>/);
assert.ok(page.includes('value="1–4"'));
assert.ok(page.includes('value="5–8"'));
assert.ok(page.includes('value="9–15"'));
assert.ok(page.includes('value="+15"'));
assert.ok(page.includes('value="هالشهر"'));
assert.ok(page.includes('value="الشهر الجاي"'));
assert.ok(page.includes('value="لسا بستكشف"'));
assert.ok(page.includes("شو أكثر شغل بيتكرر بيومك؟"));
assert.ok(page.includes("احكيلنا شو أكثر شغل بيتكرر عندك."));
assert.equal(page.includes("pay-link"), false);
assert.equal(page.includes("payHref"), false);
assert.equal(page.includes('id="thanks"'), false);
assert.equal(page.includes("wa.me"), false);
assert.match(page, /window\.location\.assign\("\/grok-private\/next"\)/);
assert.match(page, /fetch\("\/"/);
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
assert.equal(sitemap.includes("https://marwandoesai.com/grok-private/next"), false);
assert.match(toml, /from = "\/grok-private"\s+to = "\/grok-private\/index\.html"\s+status = 200\s+force = true/);
assert.match(toml, /from = "\/grok-private\/next"\s+to = "\/grok-private\/next\/index\.html"\s+status = 200\s+force = true/);

assert.match(next, /<meta name="robots" content="noindex, nofollow">/);
assert.match(next, /<title>الخطوة الجاية \| مروان أبو سخا<\/title>/);
assert.match(next, /<h1>وصلنا طلبك<\/h1>/);
assert.ok(next.includes("$2,500"));
assert.ok(next.includes("للجلسة كاملة"));
assert.ok(next.includes("أسبوعين متابعة معي بعد الجلسة"));
assert.equal(next.includes("wa.me"), false);
for (const token of ["ضمان", "على حسابي", "بفتح", "سعر الإطلاق", "واتساب", "WhatsApp"]) {
  assert.equal(page.includes(token), false, token + " on /grok-private");
  assert.equal(next.includes(token), false, token + " on /grok-private/next");
}
for (const token of ["TODO: SESSION_FORMAT", "TODO: GROK_PLAN", "TODO: BIO_COMPANY_LINE", "TODO: PROOF_ASSET", "اسأل مروان"]) {
  assert.ok(page.includes(token), "missing " + token);
}
assert.ok(next.includes("TODO: SESSION_FORMAT"));
assert.equal(page.includes("<h2>هيك شكل فريقي أنا</h2>"), false);

const png = fs.readFileSync(path.join(root, "grok-private/og.png"));
assert.equal(png.readUInt32BE(16), 1200);
assert.equal(png.readUInt32BE(20), 630);
assert.ok(png.length > 5000 && png.length < 400000);

console.log("grok-private page checks passed");
