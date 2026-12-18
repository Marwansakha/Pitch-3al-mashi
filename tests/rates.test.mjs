import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

execFileSync(process.execPath, ["rates/build.mjs"], { cwd: root, stdio: "inherit" });

const standard = fs.readFileSync(path.join(root, "rates/index.html"), "utf8");
const mm = fs.readFileSync(path.join(root, "rates/mm/index.html"), "utf8");
const c7 = fs.readFileSync(path.join(root, "rates/c7/index.html"), "utf8");
const a8 = fs.readFileSync(path.join(root, "rates/a8/index.html"), "utf8");
assert.equal(fs.existsSync(path.join(root, "rates/kk/index.html")), false);
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const css = fs.readFileSync(path.join(root, "rates/card.css"), "utf8");

function visible(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/https?:\/\/[^"'\s]+/g, "")
    .replace(/\/rates\/mm/g, "");
}

assert.match(standard, /<meta name="robots" content="noindex">/);
assert.match(mm, /<meta name="robots" content="noindex">/);
assert.match(c7, /<meta name="robots" content="noindex">/);
assert.match(a8, /<meta name="robots" content="noindex">/);
assert.match(toml, /for = "\/rates"[\s\S]*X-Robots-Tag = "noindex"/);
assert.match(toml, /for = "\/rates\/\*"[\s\S]*X-Robots-Tag = "noindex"/);
assert.equal(sitemap.includes("/rates"), false);

assert.match(standard, /Prices are in AED/);
assert.match(standard, /5,000<span class="cur">AED<\/span>/);
assert.match(standard, /2,000<span class="cur">AED<\/span>/);
assert.match(standard, /6,000<span class="cur">AED<\/span>/);
assert.match(standard, /8,000<span class="cur">AED<\/span>/);
assert.match(standard, /Stories are included: I reshare the content on my stories\./);
assert.equal(standard.includes("Instagram insights"), false);
assert.equal(standard.includes("metrics-figure"), false);
assert.equal(standard.includes("1,500"), false);
assert.match(standard, /Entrepreneurs/);
assert.match(standard, /Founder — Creator — Speaker/);
assert.match(mm, /real interviews about how they built what they have/);
assert.match(mm, /everyday money and life lessons in Jordanian Arabic/);
assert.match(mm, /88% are 25 or older/);
assert.match(mm, /My audience is spread across Jordan, the UAE and KSA, with Amman, Riyadh, Dubai, Abu Dhabi and Jeddah as the top cities\./);
assert.equal(mm.includes("biggest market"), false);
assert.equal(standard.includes("biggest market"), false);
assert.equal(/entrepreneurs/i.test(mm), false);
assert.equal(mm.includes("Founder — Creator — Speaker"), false);
assert.equal(/founders audience/i.test(mm), false);
assert.equal(/business audience/i.test(mm), false);
assert.equal(mm.includes("technology operator"), false);

assert.match(mm, /Prices are in JOD/);
assert.match(mm, /1,500<span class="cur">JOD<\/span>/);
assert.match(mm, /1,000<span class="cur">JOD<\/span>/);
assert.match(mm, />Each</);
assert.match(mm, /3,000<span class="cur">JOD<\/span>/);
assert.match(mm, /1 reel \+ 2 stories/);
assert.equal(mm.includes("Stories are included"), false);
assert.match(mm, /I reshare the content on my stories\./);
assert.match(mm, /30% of the reel’s contract value is charged\./);
assert.match(mm, /Instagram insights/);
assert.match(mm, /last 30 days \(26 Oct – 24 Nov 2026\)/);
assert.match(mm, /Screenshots taken the morning of 26 Nov 2026/);
assert.match(mm, /class="live-note" hidden/);
assert.match(mm, /data-metric="views"/);
assert.match(mm, /data-metric="followers"/);
assert.match(mm, /data-metric-group="countries"/);
assert.equal(mm.includes('data-scale="max"'), false);
assert.equal(c7.includes('data-scale="max"'), false);
assert.match(mm, /data-metric-group="countries" data-metric-label="Jordan" data-scale="percent"[\s\S]*?style="--w:27\.60%"/);
assert.match(mm, /data-metric-group="countries" data-metric-label="Saudi Arabia" data-scale="percent"[\s\S]*?style="--w:15\.40%"/);
assert.match(c7, /data-metric-group="countries" data-metric-label="Jordan" data-scale="percent"[\s\S]*?style="--w:27\.60%"/);
assert.match(c7, /data-metric-group="gender" data-metric-label="Men" data-scale="percent"[\s\S]*?style="--w:71\.10%"/);
assert.match(mm, /data-live-key="nonFollowerViews followerViews"/);
assert.match(mm, /data-live-key="languages"/);
assert.match(mm, /From the 26 Nov 2026 screenshots/);
assert.equal(mm.includes("Live numbers updated"), false);
assert.match(mm, />89,542</);
assert.match(c7, />89,542</);
assert.match(mm, /\+20\.6%/);
assert.match(c7, /\+20\.6%/);
assert.match(mm, /\+15,290</);
assert.match(c7, /\+15,290</);
assert.match(mm, />2,675,557</);
assert.match(c7, />2,675,557</);
assert.match(mm, />1,094,298</);
assert.match(c7, />1,094,298</);
assert.match(mm, />1,547,301</);
assert.match(mm, />272,124</);
assert.match(mm, /Views in the last 30 days/);
assert.match(mm, /Net new followers/);
assert.match(mm, />2,356,699</);
assert.match(c7, />2,356,699</);
assert.equal(mm.includes("1.3M"), false);
assert.equal(c7.includes("1.3M"), false);
assert.equal(mm.includes("723,107"), false);
assert.equal(mm.includes("+12.2%"), false);
assert.equal(c7.includes("+12.2%"), false);
assert.equal(mm.includes("7,517"), false);
assert.match(mm, /84K/);
assert.match(c7, /84K/);
assert.match(mm, />186,457</);
assert.match(c7, />186,457</);
assert.match(mm, />36,322</);
assert.match(c7, />36,322</);
assert.equal(mm.includes("66K"), false);
assert.equal(mm.includes("22K"), false);
assert.equal(c7.includes("78,936"), false);
assert.equal(c7.includes("1,820,375"), false);
assert.equal(mm.includes("Bio link taps"), false);
assert.equal(mm.includes(">746<"), false);
assert.match(mm, /<figcaption>Top countries<\/figcaption>/);
assert.equal(mm.includes("<figcaption>Top cities</figcaption>"), false);
assert.equal(mm.includes("insight-1.webp"), false);
assert.equal(mm.includes("<p class=\"kicker\">Top cities</p>"), false);
assert.equal((mm.match(/<figure id="shot-/g) || []).length, 8);
assert.equal((c7.match(/<figure id="shot-/g) || []).length, 8);
assert.equal(c7.includes("Bio link taps"), false);
assert.equal(c7.includes("insight-1.webp"), false);
assert.equal(c7.includes("<figcaption>Top cities</figcaption>"), false);
assert.equal(mm.includes('data-shot="1"'), false);
assert.equal(/proof/i.test(mm), false);
assert.match(mm, /aria-label="See screenshot"/);
assert.match(mm, /71\.1%/);
assert.match(mm, /28\.9%/);
assert.match(mm, /27\.6%/);
assert.match(c7, /28\.9%/);
assert.match(c7, /71\.1%/);
assert.equal(mm.includes("21.7%"), false);
assert.match(mm, /78\.7%/);
assert.match(mm, /prefers-reduced-motion|insights\.js/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(mm, /class="see"/);
assert.match(css, /\.figure \{[\s\S]*font-family: var\(--sans\)/);
assert.match(mm, /class="gallery"/);
assert.match(mm, /class="donut"/);
assert.match(mm, /class="growth-line"/);
assert.match(mm, /<link rel="canonical" href="https:\/\/marwandoesai.com\/rates\/mm">/);

const title = mm.match(/<title>([^<]*)<\/title>/)[1];
assert.equal(title, "Marwan Abu Sakha · Rate Card");
assert.equal(title.toLowerCase().includes("mm"), false);
const alts = [...mm.matchAll(/alt="([^"]*)"/g)].map((match) => match[1]);
assert.ok(alts.length >= 8);
for (const alt of alts) assert.equal(/\bmm\b/i.test(alt), false, alt);
assert.equal(/\bmm\b/i.test(visible(mm)), false, "slug leaked outside the URL");
assert.equal(/knorr/i.test(mm), false);
assert.equal(toml.includes("/rates/kk"), false);
assert.equal(sitemap.includes("/rates/mm"), false);
assert.equal(sitemap.includes("/rates/c7"), false);
assert.equal(sitemap.includes("/rates/a8"), false);
assert.equal(toml.includes("Host ="), false);
assert.equal(toml.includes("https://rates.marwandoesai.com"), false);
assert.equal(toml.includes("conditions ="), false);
assert.match(toml, /netlify\/edge-functions\/rates-host\.mjs/);

for (let i = 1; i <= 9; i += 1) {
  const file = path.join(root, "rates/insights", `insight-${i}.webp`);
  const size = fs.statSync(file).size;
  assert.ok(size > 1000 && size < 180000, file + " " + size);
}
assert.ok(fs.statSync(path.join(root, "rates/marwan.jpg")).size > 1000);
assert.ok(fs.statSync(path.join(root, "rates/og.jpg")).size > 1000);

for (const file of ["index.html", "links/index.html", "grok-workshop/index.html"]) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  assert.equal(html.includes("/rates/mm"), false, file + " links the private page");
  assert.equal(html.includes("/rates/c7"), false, file + " links the private page");
  assert.equal(html.includes("/rates/a8"), false, file + " links the private page");
  assert.equal(html.includes("/rates/h5"), false, file + " links the private page");
  assert.equal(html.includes("/rates/about"), false, file + " links the media kit");
  assert.equal(html.includes('href="/rates"'), false, file + " links the rate card");
}
assert.equal(standard.includes("/rates/mm"), false);
assert.equal(standard.includes("/rates/c7"), false);
assert.equal(standard.includes("/rates/a8"), false);
assert.equal(mm.includes("/rates/c7"), false);
assert.equal(mm.includes("/rates/a8"), false);
assert.equal(c7.includes("/rates/a8"), false);

function section(html, className) {
  const match = html.match(new RegExp(`<section class="${className}"[\\s\\S]*?</section>`));
  assert.ok(match, className);
  return match[0];
}

assert.equal(section(c7, "about"), section(standard, "about"));
assert.equal(section(c7, "audience"), section(standard, "audience"));
assert.equal(section(c7, "usage"), section(standard, "usage"));
assert.equal(mm.includes("Top cities"), false);
assert.equal(mm.includes('data-live-key="cities"'), false);
assert.equal(mm.includes('data-metric-group="cities"'), false);
assert.equal(c7.includes("Top cities"), false);
assert.equal(c7.includes('data-live-key="cities"'), false);
assert.equal(c7.includes('data-metric-group="cities"'), false);
assert.equal(section(c7, "insights"), section(mm, "insights"));
assert.match(c7, /Prices are in AED and exclude applicable taxes/);
assert.match(c7, /Prices in AED, excluding tax/);
assert.match(c7, /10,000<span class="cur">AED<\/span>/);
const c7Items = c7.match(/<ul class="items">([\s\S]*?)<\/ul>/)[1];
assert.equal((c7Items.match(/<li class="item/g) || []).length, 1);
assert.match(c7Items, /<h3>Advertising Reel<\/h3>/);
assert.equal(c7Items.includes("<h3>Story</h3>"), false);
assert.equal(c7Items.includes("bundle"), false);
assert.equal(c7.includes("1 reel + 2 stories"), false);
assert.equal(c7.includes("88% are 25 or older"), false);
assert.equal(c7.includes("Jordanian Arabic"), false);
assert.match(c7, /<link rel="canonical" href="https:\/\/marwandoesai.com\/rates\/c7">/);
const c7Title = c7.match(/<title>([^<]*)<\/title>/)[1];
assert.equal(c7Title, "Marwan Abu Sakha · Rate Card");
assert.equal(/\bc7\b/i.test(c7Title), false);
for (const alt of [...c7.matchAll(/alt="([^"]*)"/g)].map((match) => match[1])) {
  assert.equal(/\bc7\b/i.test(alt), false, alt);
}
const visibleC7 = c7
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/https?:\/\/[^"'\s]+/g, "")
  .replace(/\/rates\/c7/g, "");
assert.equal(/\bc7\b/i.test(visibleC7), false, "slug leaked outside the URL");
assert.equal(/knorr/i.test(c7), false);

assert.equal(section(a8, "about"), section(standard, "about"));
assert.equal(section(a8, "usage"), section(standard, "usage"));
assert.match(a8, /Prices are in AED and exclude applicable taxes/);
assert.match(a8, /property="og:description" content="Collaboration rates for Marwan Abu Sakha\. Prices in AED, excluding tax\. Effective January 2026\."/);
assert.match(a8, /name="twitter:description" content="Collaboration rates for Marwan Abu Sakha\. Prices in AED, excluding tax\. Effective January 2026\."/);
assert.match(a8, /7,000<span class="cur">AED<\/span>/);
const a8Items = a8.match(/<ul class="items">([\s\S]*?)<\/ul>/)[1];
assert.equal((a8Items.match(/<li class="item/g) || []).length, 1);
assert.match(a8Items, /<h3>Instagram reel \+ story<\/h3>/);
assert.equal(a8Items.includes("<h3>Story</h3>"), false);
assert.equal(a8Items.includes("bundle"), false);
assert.match(a8, /Founders, entrepreneurs, business owners, freelancers and ambitious young professionals/);
assert.match(a8, /About 69% are aged 25–44/);
assert.match(a8, /Jordan 28\.5%, Saudi Arabia 15\.8% and the UAE 9\.4%/);
assert.match(a8, /Marwan uses a 165W laptop power bank every day for work while travelling between Amman, Jeddah and Dubai/);
assert.match(a8, /a natural fit for travel-friendly tech that keeps professionals charged on the move/);
assert.match(a8, />2\.7M</);
assert.match(a8, />823K</);
assert.match(a8, />89\.5K</);
assert.match(a8, /Views in the last 30 days/);
assert.match(a8, /Accounts reached in the last 30 days/);
assert.match(a8, />Followers</);
assert.match(a8, /· last 30 days/);
assert.equal(/ads[-\s]?excluded/i.test(a8), false);
assert.equal(/excluding ads/i.test(a8), false);
assert.equal(a8.includes("Top cities"), false);
assert.equal(a8.includes("Bio link taps"), false);
assert.equal(a8.includes("insight-1.webp"), false);
assert.equal(a8.includes("data-live-key"), false);
assert.equal(a8.includes("insights.js"), false);
assert.equal(a8.includes("1,820,375"), false);
assert.equal(a8.includes("78,936"), false);
assert.match(a8, /<link rel="canonical" href="https:\/\/marwandoesai.com\/rates\/a8">/);
const a8Title = a8.match(/<title>([^<]*)<\/title>/)[1];
assert.equal(a8Title, "Marwan Abu Sakha · Rate Card");
assert.equal(/\ba8\b/i.test(a8Title), false);
for (const alt of [...a8.matchAll(/alt="([^"]*)"/g)].map((match) => match[1])) {
  assert.equal(/\ba8\b/i.test(alt), false, alt);
}
const visibleA8 = a8
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/https?:\/\/[^"'\s]+/g, "")
  .replace(/\/rates\/a8/g, "");
assert.equal(/\ba8\b/i.test(visibleA8), false, "slug leaked outside the URL");
assert.equal(/knorr/i.test(a8), false);

const ratesConfig = JSON.parse(fs.readFileSync(path.join(root, "rates/rates.json"), "utf8"));
assert.equal(ratesConfig.featured.length, 4);
const featuredHrefs = ratesConfig.featured.map((item) => item.href);
const featuredBlocks = [];

function jpegSize(buffer) {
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

for (const item of ratesConfig.featured) {
  assert.match(item.image, /^\/rates\/featured\/[a-z0-9-]+\.jpg$/);
  assert.match(item.href, /^https:\/\//);
  assert.ok(item.alt && item.alt.length > 12, item.alt);
  assert.equal(/knorr/i.test(item.alt + item.label + item.source), false);
  const file = path.join(root, item.image.slice(1));
  const bytes = fs.readFileSync(file);
  const size = bytes.length;
  assert.ok(size > 1000 && size <= 150 * 1024, item.image + " " + size);
  const dims = jpegSize(bytes);
  const longSide = Math.max(dims.width, dims.height);
  assert.ok(longSide >= 560 && longSide <= 640, item.image + " long side " + longSide);
  assert.equal(dims.width, item.width);
  assert.equal(dims.height, item.height);
}

for (const page of ratesConfig.pages) {
  const file = page.slug ? path.join(root, "rates", page.slug, "index.html") : path.join(root, "rates/index.html");
  const html = fs.readFileSync(file, "utf8");
  const featured = section(html, "featured");
  featuredBlocks.push(featured);
  const aboutAt = html.indexOf('class="about"');
  const featuredAt = html.indexOf('class="featured"');
  const audienceAt = html.indexOf('class="audience"');
  // Showcase pages put audience insights above the rate card. Their order is
  // checked in tests/rates-showcase.test.mjs. The featured block still has to
  // match the other cards.
  if (page.layout !== "showcase") {
    assert.ok(aboutAt !== -1 && featuredAt > aboutAt && audienceAt > featuredAt, page.slug || "rates");
  }
  const links = [...featured.matchAll(/<a class="featured-card" href="([^"]+)" target="_blank" rel="noopener">/g)];
  assert.equal(links.length, 4, (page.slug || "rates") + " featured links");
  links.forEach((link, index) => assert.equal(link[1], featuredHrefs[index]));
  assert.equal((featured.match(/loading="lazy"/g) || []).length, 4);
  assert.equal(featured.includes("files.catbox.moe"), false);
  assert.equal(featured.includes("http://"), false);
  for (const alt of [...featured.matchAll(/alt="([^"]*)"/g)].map((match) => match[1])) {
    assert.ok(alt.length > 12, alt);
    assert.equal(/\b(mm|c7|a8)\b/i.test(alt), false, alt);
  }
}
assert.equal(new Set(featuredBlocks.filter((_, index) => ratesConfig.pages[index].slug !== "h5")).size, 1, "featured section is shared");
assert.match(featuredBlocks[0], /Interview/);
assert.match(featuredBlocks[0], /Roya TV \(Caravan\)/);
assert.match(featuredBlocks[0], /Featured on MAGNiTT/);
assert.match(featuredBlocks[0], /Kitchefy \$350K pre-seed/);
assert.equal(featuredBlocks[0].includes("Jordan Create"), false);
assert.equal(featuredBlocks[0].includes("jordan-create"), false);
assert.match(featuredBlocks[0], /Jordan Startup Expo/);
assert.match(featuredBlocks[0], /Podcast host/);
assert.match(featuredBlocks[0], /Pitch 3al Mashi/);
assert.match(featuredBlocks[0], /object-position:40% 42%/);
assert.match(featuredBlocks[0], /object-position:left center/);
assert.match(css, /\.featured-card img \{[\s\S]*aspect-ratio: 4 \/ 5/);
assert.match(css, /\.featured-card img \{[\s\S]*object-fit: cover/);
assert.match(css, /\.featured-card img \{[\s\S]*height: auto/);
assert.match(css, /\.featured-row \{[\s\S]*overflow-x: auto/);
assert.match(css, /grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
assert.match(css, /scroll-snap-type: x mandatory/);
assert.match(css, /scrollbar-width: none/);

const about = fs.readFileSync(path.join(root, "rates/about/index.html"), "utf8");
const videosDoc = JSON.parse(fs.readFileSync(path.join(root, "content/videos.json"), "utf8"));
const a8Page = ratesConfig.pages.find((page) => page.slug === "a8");

assert.match(about, /<meta name="robots" content="noindex">/);
assert.equal(about.match(/<title>([^<]*)<\/title>/)[1], "Marwan Abu Sakha · Media kit");
assert.match(about, /<link rel="canonical" href="https:\/\/marwandoesai\.com\/rates\/about">/);
assert.equal(about.includes("og.jpg"), false);
assert.match(about, /property="og:image" content="https:\/\/marwandoesai\.com\/rates\/marwan\.jpg"/);
assert.match(about, /property="og:image:alt" content="Marwan Abu Sakha in a light suit, smiling"/);
assert.match(about, /name="twitter:image:alt" content="Marwan Abu Sakha in a light suit, smiling"/);

const introAt = about.indexOf('id="intro"');
const makesAt = about.indexOf('id="makes"');
const metricsAt = about.indexOf('id="metrics"');
const audienceAt = about.indexOf('class="audience"');
const featuredAt = about.indexOf('class="featured"');
assert.ok(introAt !== -1 && makesAt > introAt && metricsAt > makesAt && audienceAt > metricsAt && featuredAt > audienceAt);

assert.match(about, /I make short videos on business and entrepreneurship in Arabic, and I share everyday money and life lessons in Jordanian Arabic\./);
assert.match(about, /I host Pitch 3al Mashi and a YouTube podcast\./);
assert.match(about, /href="https:\/\/www\.instagram\.com\/sakhamarwan\/"/);
assert.match(about, /@sakhamarwan/);

function workCard(html, title) {
  const cards = html.split('<article class="work">').slice(1).map((part) => {
    return `<article class="work">${part.split("</article>")[0]}</article>`;
  });
  const card = cards.find((item) => item.includes(`<h3>${title}</h3>`));
  assert.ok(card, title);
  return card;
}

const talkingCard = workCard(about, "Talking-head reels");
const founderCard = workCard(about, "Pitch 3al Mashi founder episodes");
const podcastCard = workCard(about, "YouTube podcast");
const tutorialCard = workCard(about, "AI and Grok Bot tutorials");
const storyCard = workCard(about, "Story features");
const cardOrder = [talkingCard, founderCard, podcastCard, tutorialCard, storyCard]
  .map((card) => about.indexOf(card));
assert.deepEqual(cardOrder, [...cardOrder].sort((a, b) => a - b));

function cardLinks(card) {
  return [...card.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
}

const byTag = (predicate) => videosDoc.videos.filter((video) => predicate(video) && /instagram\.com\/reel\//.test(video.videoUrl || ""));
const pitchUrls = new Set(byTag((video) => (video.tags || []).some((tag) => tag.trim().toLowerCase() === "pitch 3al mashi")).map((video) => video.videoUrl));
const aiUrls = new Set(byTag((video) => (video.tags || []).some((tag) => /\bai\b/i.test(tag) || /grok/i.test(tag))).map((video) => video.videoUrl));
const otherUrls = new Set(byTag((video) => !pitchUrls.has(video.videoUrl) && !aiUrls.has(video.videoUrl)).map((video) => video.videoUrl));

const talkingLinks = cardLinks(talkingCard);
const founderLinks = cardLinks(founderCard);
const tutorialLinks = cardLinks(tutorialCard);
assert.equal(talkingLinks.length, 2);
assert.equal(founderLinks.length, 2);
assert.equal(tutorialLinks.length, 2);
for (const href of talkingLinks) assert.ok(otherUrls.has(href), href);
for (const href of founderLinks) assert.ok(pitchUrls.has(href), href);
for (const href of tutorialLinks) assert.ok(aiUrls.has(href), href);
assert.deepEqual(founderLinks, [
  "https://www.instagram.com/reel/DhDsikwxxVu/",
  "https://www.instagram.com/reel/Dg7wzJDtCFC/"
]);
assert.deepEqual(talkingLinks, [
  "https://www.instagram.com/reel/Dgc-fK3tp7q/",
  "https://www.instagram.com/reel/DezQWvQssny/"
]);
assert.deepEqual(tutorialLinks, [
  "https://www.instagram.com/reel/DhAyjNERDM7/",
  "https://www.instagram.com/reel/DgIPod5Nx2S/"
]);
assert.match(tutorialCard, /aria-label="Watch a Grok Bot tutorial"/);
assert.match(tutorialCard, /aria-label="Watch an AI tutorial"/);
assert.match(podcastCard, /href="https:\/\/www\.youtube\.com\/watch\?v=iehVvZoCpIE"/);
assert.match(podcastCard, /href="https:\/\/www\.youtube\.com\/@Marwantalksbiz"/);
assert.match(podcastCard, /src="\/rates\/featured\/podcast\.jpg"/);
assert.equal(storyCard.includes("<a "), false);
assert.equal(storyCard.includes("href="), false);
assert.match(storyCard, /I reshare the content on my stories\./);

for (const item of a8Page.staticStats.items) {
  assert.ok(about.includes(`>${item.value}<`), item.value);
  assert.ok(about.includes(item.label), item.label);
}
assert.match(about, /Instagram insights/);
assert.match(about, /· last 30 days/);
assert.equal(/ads[-\s]?excluded/i.test(about), false);
assert.equal(/excluding ads/i.test(about), false);
assert.equal(about.includes("1,820,375"), false);
assert.equal(about.includes("78,936"), false);
assert.equal(about.includes("723,107"), false);
assert.equal(about.includes(a8Page.audience), true);
assert.match(about, /About 69% are aged 25–44/);
assert.match(about, /Jordan 28\.5%, Saudi Arabia 15\.8% and the UAE 9\.4%/);

const aboutFeatured = section(about, "featured");
const featuredLinks = [...aboutFeatured.matchAll(/<a class="featured-card" href="([^"]+)" target="_blank" rel="noopener">/g)];
assert.equal(featuredLinks.length, 4);
featuredLinks.forEach((link, index) => assert.equal(link[1], featuredHrefs[index]));
assert.match(aboutFeatured, /Roya TV \(Caravan\)/);
assert.match(aboutFeatured, /Featured on MAGNiTT/);
assert.match(aboutFeatured, /Jordan Startup Expo/);
assert.match(aboutFeatured, /Podcast host/);
assert.match(aboutFeatured, /Pitch 3al Mashi/);
assert.match(aboutFeatured, /Kitchefy pre-seed/);
assert.equal(aboutFeatured.includes("Jordan Create"), false);
assert.equal(aboutFeatured.includes("jordan-create"), false);
assert.equal(aboutFeatured.includes("$"), false);
assert.equal(about.includes("class=\"sheet kit\""), true);
for (const pageHtml of [standard, mm, c7, a8]) {
  assert.equal(pageHtml.includes("Media kit"), false);
  assert.equal(pageHtml.includes("What he makes"), false);
  assert.equal(pageHtml.includes("Story features"), false);
  assert.equal(pageHtml.includes('class="sheet kit"'), false);
}

for (const src of [...about.matchAll(/<img [^>]*src="([^"]+)"/g)].map((match) => match[1])) {
  assert.equal(src.startsWith("/"), true, src);
  assert.ok(fs.existsSync(path.join(root, src.slice(1))), src);
}

// The page is served from /rates/, so those asset and canonical paths are
// removed before the scan. Visible copy, titles, textual meta, alt text,
// and the footer still have to be free of pricing language.
const kitScan = about
  .replace(/<script[\s\S]*?<\/script>/gi, "")
  .replace(/\s(?:href|src|poster)="[^"]*"/gi, "")
  .replace(/\scontent="https?:\/\/[^"]*"/gi, "")
  .replace(/https?:\/\/[^"'\s<>]+/g, "")
  .replace(/\/rates\/[A-Za-z0-9._/-]*/g, "");
const banned = [
  /\bAED\b/i,
  /\bSAR\b/i,
  /[$€£¥﷼]/,
  /د\.إ/,
  /\brates?\b/i,
  /\bprices?\b/i,
  /\bpackages?\b/i,
  /rate card/i,
  /سعر/,
  /أسعار/,
  /اسعار/,
  /درهم/,
  /باقة/,
  /باقات/
];
for (const pattern of banned) {
  assert.equal(pattern.test(kitScan), false, String(pattern));
}
assert.equal(kitScan.toLowerCase().includes("rate"), false);
assert.equal(about.includes("$"), false);
assert.equal(/price/i.test(about), false);
assert.equal(/package/i.test(about), false);
assert.equal(/rate card/i.test(about), false);
assert.equal(/\bAED\b/.test(about), false);
assert.equal(/\bSAR\b/.test(about), false);

console.log("rates tests passed");
