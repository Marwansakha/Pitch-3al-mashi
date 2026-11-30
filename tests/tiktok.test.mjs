import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "tiktok/index.html"), "utf8");
const videosPage = fs.readFileSync(path.join(root, "tiktok/videos/index.html"), "utf8");
const bio = fs.readFileSync(path.join(root, "links/index.html"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const data = JSON.parse(fs.readFileSync(path.join(root, "content/videos.json"), "utf8"));
const profile = data.profile;
const APPLY = "https://docs.google.com/forms/d/e/1FAIpQLSdzHPNID8SqfU9JqHYWxutpwpcV9LN7SGdZF_PYBzexhZveZg/viewform";

assert.match(html, /<html lang="ar" dir="rtl">/);
assert.match(html, /p3m-lang/);
assert.match(html, /function setLang/);
assert.match(html, /localStorage\.setItem\("p3m-lang", l\)/);
assert.match(html, /new URLSearchParams\(location\.search\)\.get\("lang"\)/);
assert.match(html, /html\[lang="ar"\] \.en,html\[lang="en"\] \.ar\{display:none!important\}/);
assert.match(html, /<script src="\/js\/track\.js" defer><\/script>/);
assert.match(html, /viewport-fit=cover/);
assert.match(html, /safe-area-inset-top/);
assert.match(html, /safe-area-inset-bottom/);
assert.match(html, /min-height:56px/);
assert.match(html, /text-align:center/);
assert.match(html, /--bg:#F8F6F1/);
assert.match(html, /IBM\+Plex\+Sans\+Arabic/);
assert.match(html, /family=Inter/);

assert.match(html, /src="\/links\/marwan\.jpg"/);
assert.match(html, /alt="مروان أبو سخا"/);
assert.match(html, /\/links\/avatar\.svg/);
assert.match(html, new RegExp(profile.nameAr));
assert.match(html, new RegExp(profile.nameEn));
assert.match(html, new RegExp(profile.bioAr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(html, new RegExp(profile.bioEn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(html, /<p class="handle" dir="ltr">@sakhamarwan<\/p>/);
assert.equal(/<a[^>]*class="handle"/.test(html), false);

assert.match(html, /src="\/links\/grok-bot-mark\.svg"/);
assert.match(html, /وفر ساعتين من يومك/);
assert.match(html, /Save 2 hours a day/);
assert.match(html, /سجّل بالورشة/);
assert.match(html, /<a class="btn" href="\/grok-workshop\/">/);
assert.equal(html.includes("/grok-workshop/register"), false);
assert.equal(html.includes("utm_"), false);
assert.equal(html.includes("?src="), false);
assert.equal(html.includes("src=tiktok"), false);

const choices = [...html.matchAll(/<a class="choice" href="([^"]+)"([^>]*)>/g)].map((match) => ({
  href: match[1],
  rest: match[2]
}));
assert.deepEqual(choices.map((row) => row.href), [
  "/tiktok/videos",
  "https://www.youtube.com/@Marwantalksbiz",
  APPLY,
  "https://www.instagram.com/sakhamarwan/",
  "mailto:marwandoesai@gmail.com"
]);
choices.forEach((row) => {
  const external = row.href.startsWith("http");
  assert.equal(row.rest.includes('target="_blank"'), external, row.href);
  assert.equal(row.rest.includes('rel="noopener noreferrer"'), external, row.href);
});
assert.match(html, /روابط الفيديوهات/);
assert.match(html, /Video links/);
assert.match(html, /البودكاست على يوتيوب/);
assert.match(html, /YouTube podcast/);
assert.match(html, /سجّل في <bdi dir="ltr">Pitch<\/bdi> على الماشي/);
assert.match(html, /Register for Pitch 3al Mashi/);
assert.match(html, /للإعلانات والتعاون: راسلني/);
assert.match(html, /For ads, email me/);
assert.equal(html.includes("playlist?list="), false);
assert.equal(html.includes("linkedin.com"), false);
assert.equal(html.includes("x.com/"), false);
assert.equal(html.includes("facebook.com"), false);
assert.equal(html.includes("threads.com"), false);
assert.equal(html.includes("tiktok.com"), false);
assert.equal(html.includes('href="/bio"'), false);

const header = html.slice(html.indexOf('<header class="top">'), html.indexOf("</header>"));
assert.match(header, /href="\/"/);
assert.match(header, /id="langBtn"/);
assert.equal(header.includes("قدّم"), false);
assert.equal(header.includes("Apply"), false);
assert.equal(header.includes(APPLY), false);

for (const forbidden of [
  "/pef-startups",
  "/startups",
  "/rates",
  "rates.marwandoesai.com",
  "marwan-content.netlify.app",
  "/mirofish-howto",
  "whatsapp"
]) {
  assert.equal(html.includes(forbidden), false, forbidden);
}

assert.match(html, /rel="canonical" href="https:\/\/marwandoesai\.com\/tiktok"/);
assert.match(html, /href="\/favicon\.ico"/);
assert.match(html, /href="\/apple-touch-icon\.png"/);
assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/tiktok<\/loc>/);
assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/tiktok\/videos<\/loc>/);
assert.match(readme, /TikTok link-in-bio: `\/tiktok`/);
assert.match(readme, /`\/tiktok\/videos`/);
assert.match(readme, /tiktok\/tiktok-order\.json/);
assert.equal(bio.includes('href="/tiktok"'), false, "/bio stays free of a /tiktok nav link");

assert.match(videosPage, /<html lang="ar" dir="rtl">/);
assert.match(videosPage, /p3m-lang/);
assert.match(videosPage, /function setLang/);
assert.match(videosPage, /content\/videos\.json/);
assert.match(videosPage, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(videosPage, /aspect-ratio:9\/16/);
assert.match(videosPage, /gap:2px/);
assert.match(videosPage, /href="\/tiktok"/);
assert.match(videosPage, /<script src="\/js\/track\.js" defer><\/script>/);
assert.equal(videosPage.includes('href="/bio"'), false);
assert.equal(bio.includes("tiktok/videos"), false);

assert.match(videosPage, /\/tiktok\/tiktok-order\.json/);
assert.equal(videosPage.includes("sortVideos"), false);

const order = JSON.parse(fs.readFileSync(path.join(root, "tiktok/tiktok-order.json"), "utf8"));
assert.deepEqual(order.slugs, ["best-pitch-deck"]);
assert.equal(order.profile, "https://www.tiktok.com/@sakhamarwan");
const known = new Set(data.videos.map((video) => video.slug));
order.slugs.forEach((slug) => assert.equal(known.has(slug), true, slug));

const start = videosPage.indexOf("function orderSlugs");
const end = videosPage.indexOf("function videoHref");
assert.ok(start > 0 && end > start);
const context = { String };
vm.createContext(context);
vm.runInContext(
  videosPage.slice(start, end) +
    "\nthis.orderSlugs = orderSlugs; this.orderVideos = orderVideos;",
  context
);
function slugsOf(list) {
  return Array.from(list, (video) => String(video.slug));
}
function asList(value) {
  return Array.from(value, (item) => String(item));
}
const ordered = context.orderVideos(data.videos, order.slugs);
assert.deepEqual(slugsOf(ordered), ["best-pitch-deck"]);
assert.deepEqual(
  slugsOf(context.orderVideos(
    [{ slug: "a", title: "A" }, { slug: "b", title: "B" }, { slug: "c", title: "C" }],
    ["c", "missing", "a", "a"]
  )),
  ["c", "a"]
);
assert.deepEqual(asList(context.orderSlugs(["z"])), ["z"]);
assert.deepEqual(asList(context.orderSlugs({ slugs: ["z"] })), ["z"]);
const hrefStart = videosPage.indexOf("function videoHref");
const hrefEnd = videosPage.indexOf("function safeThumb");
vm.runInContext(videosPage.slice(hrefStart, hrefEnd) + "\nthis.videoHref = videoHref;", context);
assert.equal(context.videoHref("best-pitch-deck"), "/bio/best-pitch-deck");
assert.equal(context.videoHref("a b"), "/bio/a%20b");

console.log("tiktok page checks passed");
