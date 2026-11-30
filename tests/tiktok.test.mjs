import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "tiktok/index.html"), "utf8");
const bio = fs.readFileSync(path.join(root, "links/index.html"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const profile = JSON.parse(fs.readFileSync(path.join(root, "content/videos.json"), "utf8")).profile;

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
assert.match(html, /سجل بورشة <bdi dir="ltr">Grokbot<\/bdi> لتبني اول فريق وكلاء شركاء اصطناعي/);
assert.match(html, /Join the Grok Bot workshop to build your first team of AI agent partners/);
assert.match(html, /سجّل بالورشة/);
assert.match(html, /<a class="btn" href="\/grok-workshop\/">/);
assert.equal(html.includes("/grok-workshop/register"), false);
assert.equal(html.includes("utm_"), false);
assert.equal(html.includes("?src="), false);
assert.equal(html.includes("src=tiktok"), false);

const rows = [...html.matchAll(/<a class="row" href="([^"]+)"([^>]*)>/g)].map((match) => ({
  href: match[1],
  rest: match[2]
}));
assert.deepEqual(rows.map((row) => row.href), [
  "/bio",
  "/",
  "https://www.instagram.com/sakhamarwan/",
  "https://www.youtube.com/@Marwantalksbiz",
  "https://www.linkedin.com/in/marwan-abu-sakha-948a12161",
  "https://x.com/SakhaMarwan",
  "https://www.facebook.com/1408353415700650",
  "https://www.threads.com/@sakhamarwan",
  "https://www.tiktok.com/@sakhamarwan"
]);
rows.forEach((row) => {
  const external = row.href.startsWith("http");
  assert.equal(row.rest.includes('target="_blank"'), external, row.href);
  assert.equal(row.rest.includes('rel="noopener noreferrer"'), external, row.href);
});
assert.match(html, /فيديوهاتي/);
assert.match(html, /My videos/);
assert.match(html, /Pitch 3al Mashi/);
assert.match(html, /قدّم طلبك/);
assert.match(html, /Apply to be featured/);
assert.match(html, />Facebook</);

const header = html.slice(html.indexOf('<header class="top">'), html.indexOf("</header>"));
assert.match(header, /href="\/"/);
assert.match(header, /id="langBtn"/);
assert.equal(header.includes("قدّم"), false);
assert.equal(header.includes("Apply"), false);
assert.equal(header.includes("docs.google.com"), false);
assert.equal(header.includes('class="btn'), false);

for (const forbidden of [
  "/pef-startups",
  "/startups",
  "/rates",
  "rates.marwandoesai.com",
  "marwan-content.netlify.app",
  "/mirofish-howto",
  "whatsapp",
  "mailto:",
  "docs.google.com"
]) {
  assert.equal(html.includes(forbidden), false, forbidden);
}

assert.match(html, /rel="canonical" href="https:\/\/marwandoesai\.com\/tiktok"/);
assert.match(html, /href="\/favicon\.ico"/);
assert.match(html, /href="\/apple-touch-icon\.png"/);
assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/tiktok<\/loc>/);
assert.match(readme, /TikTok link-in-bio: `\/tiktok`/);
assert.equal(bio.includes('href="/tiktok"'), false, "/bio stays free of a /tiktok nav link");

console.log("tiktok page checks passed");
