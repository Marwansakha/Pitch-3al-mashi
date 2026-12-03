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

const start = videosPage.indexOf("function postedTime");
const end = videosPage.indexOf("function safeThumb");
assert.ok(start > 0 && end > start);
const context = { Date, String };
vm.createContext(context);
vm.runInContext(
  videosPage.slice(start, end) +
    "\nthis.postedTime = postedTime; this.sortVideos = sortVideos; this.videoHref = videoHref;",
  context
);
const sorted = context.sortVideos(data.videos.filter((video) => video && video.slug && video.title));
assert.equal(sorted[0].slug, "ai-usage-arab-countries");
assert.equal(sorted[1].slug, "buffett-munger-partner");
assert.ok(context.postedTime(sorted[0]) >= context.postedTime(sorted[1]));
assert.equal(context.videoHref("invest-or-not-5"), "/bio/invest-or-not-5");
assert.equal(context.videoHref("a b"), "/bio/a%20b");
for (let i = 1; i < sorted.length; i++) {
  assert.ok(context.postedTime(sorted[i - 1]) >= context.postedTime(sorted[i]));
}

console.log("tiktok page checks passed");
