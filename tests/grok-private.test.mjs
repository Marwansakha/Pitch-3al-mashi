import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(root, "grok-private/index.html"), "utf8");
const apply = fs.readFileSync(path.join(root, "grok-private/apply/index.html"), "utf8");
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
assert.match(offer[1], /name: "البرنامج الخاص"/);
assert.match(offer[1], /subtitle: "Grok Bot مفصّل على شركتك"/);
assert.equal(offer[1].includes("price"), false);
assert.equal(offer[1].includes("paymentUrl"), false);
assert.equal((offer[1].match(/name:/g) || []).length, 1);

const description = "برنامج أتمتة خاص باستخدام Grok Bot مع مروان أبو سخا للمؤسسين والمديرين التنفيذيين. 6 إلى 8 ساعات بنشتغل فيها على شركتك، وبنجهّز البوتات ومسارات الأتمتة سوا.";
assert.match(page, /<title>برنامج أتمتة خاص باستخدام Grok Bot \| مروان أبو سخا<\/title>/);
assert.match(page, /property="og:title" content="برنامج أتمتة خاص باستخدام Grok Bot \| مروان أبو سخا"/);
assert.ok(page.includes('name="description" content="' + description + '"'));
assert.ok(page.includes('property="og:description" content="' + description + '"'));
assert.ok(page.includes('name="twitter:description" content="' + description + '"'));
assert.ok(page.includes('property="og:image:alt" content="البرنامج الخاص: Grok Bot مفصّل على شركتك."'));
assert.match(page, /property="og:image" content="https:\/\/marwandoesai\.com\/grok-private\/og-program\.png"/);
assert.match(page, /name="twitter:image" content="https:\/\/marwandoesai\.com\/grok-private\/og-program\.png"/);
for (const token of ["2,500", "2500", "دولار", "$"]) {
  assert.equal(page.includes(token), false, "price token on /grok-private: " + token);
}
assert.ok(count(page, "بتطلع وكل إشي مربوط") <= 1);
assert.ok(count(page, "مش بس فاهم كيف يشتغل") <= 1);
assert.match(page, /property="og:image:width" content="1200"/);
assert.match(page, /property="og:image:height" content="630"/);
assert.match(page, /name="twitter:card" content="summary_large_image"/);
assert.match(page, /<html lang="ar" dir="rtl">/);
assert.ok(page.includes("بتطلع بفريق ذكاء اصطناعي خاص فيك، مربوط بأنظمة شركتك وبساعدك بأتمتة شغلك اليومي."));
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

assert.equal(page.includes('name="grok-private"'), false);
assert.equal(page.includes("automate"), false);
assert.equal(page.includes("واحد لواحد"), false);
assert.equal(page.includes("الجلسة"), false);
assert.match(apply, /<form[^>]*name="grok-private"/);
assert.match(apply, /data-netlify="true"/);
assert.match(apply, /netlify-honeypot="bot-field"/);
assert.match(apply, /name="form-name" value="grok-private"/);
assert.match(apply, /name="form-name" value="grok-private-booking"/);
assert.match(apply, /name="bot-field"/);
assert.equal(apply.includes('name="automate"'), false);
for (const field of ["name", "email", "phone", "company", "direct_reports", "start", "slot", "slot_iso"]) {
  assert.match(apply, new RegExp(`name="${field}"`));
}
assert.match(apply, /id="phone"[^>]*dir="ltr"/);
assert.match(apply, /خلال <bdi class="latin" dir="ltr">24<\/bdi> ساعة/);
assert.match(apply, /<select[^>]*name="direct_reports"[^>]*>/);
assert.match(apply, /<select[^>]*name="start"[^>]*>/);
assert.ok(apply.includes('value="1–4"'));
assert.ok(apply.includes('value="أكثر من 15"'));
assert.ok(apply.includes('value="هذا الشهر"'));
assert.ok(apply.includes('value="الشهر القادم"'));
assert.ok(apply.includes('value="ما زلت أستكشف"'));
assert.ok(apply.includes("كم شخصًا أنت مسؤول عنه مباشرة؟"));
assert.ok(apply.includes("متى تريد أن نبدأ؟"));
assert.equal(apply.includes("pay-link"), false);
assert.equal(page.includes("wa.me"), false);
assert.equal(apply.includes("wa.me"), false);
assert.match(apply, /fetch\("\/"/);
assert.match(apply, /fetch\("\/\.netlify\/functions\/slots"\)/);
assert.match(apply, /fetch\("\/\.netlify\/functions\/book"/);
assert.match(page, /<script src="\/js\/track\.js" defer><\/script>/);
assert.equal(page.split('<script src="/js/track.js" defer></script>').length - 1, 1);

const journey = page.slice(page.indexOf('id="journey"'), page.indexOf('id="host-title"'));
assert.equal(/ساعة/.test(journey), false, "journey must not break the work into hours");
assert.match(page, /<bdi class="latin" dir="ltr">6–8<\/bdi> ساعات/);
assert.equal(page.includes('<bdi class="latin" dir="ltr">8</bdi> ساعات'), false);
assert.equal(apply.includes('<bdi class="latin" dir="ltr">8</bdi> ساعات'), false);

assert.match(page, /marwan\.webp/);
assert.match(page, /alt="مروان أبو سخا ببليزر كريمي/);
assert.equal(workshop.includes("/grok-private"), false);

for (const file of [
  "index.html",
  "links/index.html",
  "tiktok/index.html",
  "tiktok/videos/index.html",
  "facebook/index.html",
  "facebook/videos/index.html",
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
assert.match(toml, /from = "\/grok-private\/next"\s+to = "\/grok-private\/apply"\s+status = 301\s+force = true/);
assert.match(toml, /from = "\/grok-private\/apply"\s+to = "\/grok-private\/apply\/index\.html"\s+status = 200\s+force = true/);

assert.match(apply, /<meta name="robots" content="noindex, nofollow">/);
assert.match(apply, /<title>اطلب البرنامج \| مروان أبو سخا<\/title>/);
assert.match(apply, /<h1>اطلب البرنامج<\/h1>/);
assert.ok(apply.includes("$2,500"));
assert.ok(apply.includes("للبرنامج كامل"));
assert.ok(apply.includes("أسبوعين متابعة معي بعد البرنامج"));
const applyDescription = apply.match(/name="description" content="([^"]*)"/);
assert.ok(applyDescription);
assert.equal(/2,500|2500|\$|دولار/.test(applyDescription[1]), false);
for (const token of ["ضمان", "على حسابي", "بفتح", "سعر الإطلاق", "واتساب", "WhatsApp"]) {
  assert.equal(page.includes(token), false, token + " on /grok-private");
  assert.equal(apply.includes(token), false, token + " on /grok-private/apply");
}
for (const token of ["TODO: SESSION_FORMAT", "TODO: GROK_PLAN", "TODO: PROOF_ASSET", "اسأل مروان"]) {
  assert.ok(page.includes(token), "missing " + token);
}
assert.ok(apply.includes("TODO: SESSION_FORMAT"));
assert.equal(page.includes("<h2>هيك شكل فريقي أنا</h2>"), false);
assert.equal(page.includes("BIO_COMPANY_LINE"), false);
assert.equal(page.includes("Kitchefy"), false);
assert.equal(page.includes("بستخدم الأتمتة بمعظم شغلي"), false);

const callStart = page.indexOf('<div class="call" data-call');
const callEnd = page.indexOf("call-scrub", callStart);
const call = page.slice(callStart, callEnd);
assert.ok(callStart > page.indexOf('id="day-title"'));
assert.match(call, /من السيارة · مكالمة مع زينة/);
assert.match(call, /<time class="call-clock latin" dir="ltr" data-clock>00:20<\/time>/);
assert.match(call, /aria-label="إيقاف مؤقت"/);
assert.ok(call.includes("زينة، بدي تجهزيلي تقرير المبيعات للسعودية للأسبوع الماضي وتبعتيه لرئيس قسم المبيعات"));
assert.ok(call.includes("جاري سحب بيانات مبيعات السعودية..."));
assert.ok(call.includes("تم تجهيز تقرير المبيعات"));
assert.ok(call.includes("جاري الإرسال لرئيس قسم المبيعات..."));
assert.ok(call.includes("تم الإرسال لرئيس قسم المبيعات"));
assert.ok(call.includes("التقرير خلص"));
assert.ok(call.includes('الساعة <bdi class="latin" dir="ltr">5</bdi>'));
assert.ok(call.includes("جاري إنشاء الوكيل «سامر»..."));
assert.ok(call.includes("تم إنشاء الوكيل «سامر»"));
assert.ok(call.includes('جدولة المتابعة اليومية — <bdi class="latin" dir="ltr">5:00</bdi> مساءً...'));
assert.ok(call.includes('مجدول يومياً الساعة <bdi class="latin" dir="ltr">5:00</bdi> م'));
assert.ok(call.includes("سامر صار جاهز"));
assert.ok(call.includes('سامر · نشط يومياً <bdi class="latin" dir="ltr">5:00</bdi> م'));
assert.match(page, /function initCall\(\)/);
assert.match(page, /IntersectionObserver/);
assert.match(page, /prefers-reduced-motion: reduce/);
assert.equal(page.includes('class="phone viz"'), false);

const png = fs.readFileSync(path.join(root, "grok-private/og-program.png"));
assert.equal(png.readUInt32BE(16), 1200);
assert.equal(png.readUInt32BE(20), 630);
assert.ok(png.length > 5000 && png.length < 400000);

console.log("grok-private page checks passed");
