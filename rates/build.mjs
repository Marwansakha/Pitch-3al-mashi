import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root, "rates.json"), "utf8"));
const reserved = new Set(["insights", "fonts", "featured", "about", "examples", "i18n"]);

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function money(value) {
  return Number(value).toLocaleString("en-US");
}

function aboutCopy(page) {
  if (page.description) return `<p class="prose">${esc(page.description)}</p>`;
  return `<p class="prose">A technology operator and creator focused on how modern businesses actually scale — product, team, systems, and distribution.</p>
      <p class="prose">In the regional ecosystem I’m known for breaking down the mechanics of scaling a business and for recommending the tools and platforms that genuinely move the needle for operators.</p>`;
}

function audienceCopy(page) {
  if (page.audience) return `<p class="prose">${esc(page.audience)}</p>`;
  return `<ul class="who">
        <li>${icons.professionals}<span>Professionals</span></li>
        <li>${icons.owners}<span>Business owners</span></li>
        <li>${icons.entrepreneurs}<span>Entrepreneurs</span></li>
        <li>${icons.investors}<span>Investors</span></li>
      </ul>
      <div class="stats">
        <div>
          <p class="kicker">Age</p>
          <div class="stat-table">
            <div class="stat-row"><span>24 &amp; under</span><b>11%</b></div>
            <div class="stat-row"><span>25–34</span><b>38.6%</b></div>
            <div class="stat-row"><span>35–44</span><b>30.2%</b></div>
            <div class="stat-row"><span>45–65</span><b>20.2%</b></div>
          </div>
        </div>
        <div>
          <p class="kicker">Gender</p>
          <div class="stat-table">
            <div class="stat-row"><span>Men</span><b>66%</b></div>
            <div class="stat-row"><span>Women</span><b>34%</b></div>
          </div>
        </div>
      </div>`;
}

function pageUrl(slug) {
  return slug ? `https://marwandoesai.com/rates/${slug}` : "https://marwandoesai.com/rates";
}

function icon(inner) {
  return `<svg class="ico" viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">${inner}</svg>`;
}

const icons = {
  professionals: icon(`<circle cx="20" cy="20" r="18.25" fill="none" stroke="currentColor" stroke-width="1"/><rect x="13" y="18" width="14" height="9" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M17 18v-2a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.4"/>`),
  owners: icon(`<circle cx="20" cy="20" r="18.25" fill="none" stroke="currentColor" stroke-width="1"/><path d="M14 27V16.5h12V27M12.5 16.5 20 12l7.5 4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M18.2 27v-4.2h3.6V27" fill="none" stroke="currentColor" stroke-width="1.4"/>`),
  entrepreneurs: icon(`<circle cx="20" cy="20" r="18.25" fill="none" stroke="currentColor" stroke-width="1"/><path d="M20 12.2a5.1 5.1 0 0 1 2.4 9.5V24h-4.8v-2.3A5.1 5.1 0 0 1 20 12.2z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M17.6 26.4h4.8M18.2 28.2h3.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`),
  investors: icon(`<circle cx="20" cy="20" r="18.25" fill="none" stroke="currentColor" stroke-width="1"/><path d="M12.5 26.5 18 20l4 3.2 6.2-8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M22.8 15.2h5.4v5.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`)
};

function count(value, options = {}) {
  const decimals = options.decimals || 0;
  const prefix = options.prefix || "";
  const suffix = options.suffix || "";
  const shown = options.text != null
    ? options.text
    : prefix + Number(value).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }) + suffix;
  const attrs = [
    `data-count="${value}"`,
    `data-decimals="${decimals}"`,
    `data-text="${esc(shown)}"`,
    prefix ? `data-prefix="${esc(prefix)}"` : "",
    suffix ? `data-suffix="${esc(suffix)}"` : "",
    options.metric ? `data-metric="${esc(options.metric)}"` : "",
    options.peak != null ? `data-peak="${esc(options.peak)}"` : ""
  ].filter(Boolean).join(" ");
  return `<span class="count" ${attrs}>${esc(shown)}</span>`;
}

function expandedPeak(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.abs(raw);
  if (typeof raw === "string" && /^[+-]?[\d.]+[KMB]$/i.test(raw.trim())) {
    const match = raw.trim().match(/^([+-]?)([\d.]+)([KMB])$/i);
    let n = Number(match[2]);
    const unit = match[3].toUpperCase();
    if (unit === "K") n *= 1e3;
    else if (unit === "M") n *= 1e6;
    else if (unit === "B") n *= 1e9;
    return n;
  }
  const n = Math.abs(Number(raw));
  return Number.isFinite(n) ? n : null;
}

function exact(raw, options = {}) {
  const prefix = options.prefix || "";
  const metric = options.metric || "";
  const peak = options.peak != null ? options.peak : expandedPeak(raw);
  if (options.percent) {
    const rounded = Math.round(Number(raw) * 10) / 10;
    return count(rounded, { decimals: 1, prefix, suffix: "%", text: `${prefix}${rounded.toFixed(1)}%`, metric, peak: options.peak != null ? options.peak : rounded });
  }
  if (typeof raw === "string" && /^[+-]?[\d.]+[KMB]$/i.test(raw.trim())) {
    const match = raw.trim().match(/^([+-]?)([\d.]+)([KMB])$/i);
    const sign = prefix || match[1];
    const suffix = match[3].toUpperCase();
    const decimals = match[2].includes(".") ? 1 : 0;
    const rounded = Number(match[2]);
    const body = rounded.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return count(rounded, { decimals, prefix: sign, suffix, text: `${sign}${body}${suffix}`, metric, peak });
  }
  const n = Math.abs(Number(raw));
  const text = `${prefix}${n.toLocaleString("en-US")}`;
  return count(n, { decimals: 0, prefix, text, metric, peak });
}

const seeIcon = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="1.3" fill="currentColor"/><path d="M4.8 16.2 9 12.6l2.8 2.3 3-2.8 3.6 3.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

function see(shot, box) {
  return `<a class="see" href="#shot-${shot}" data-shot="${shot}" data-track="See screenshot ${esc(shot)}" data-x="${box[0]}" data-y="${box[1]}" data-w="${box[2]}" data-h="${box[3]}" aria-label="See screenshot">${seeIcon}</a>`;
}

function statCard(figure, label, seeHtml, wide, liveKey, i18nKey) {
  const key = liveKey ? ` data-live-key="${esc(liveKey)}"` : "";
  const noteAttr = i18nKey ? ` data-i18n="${esc(i18nKey)}"` : "";
  return `<article class="stat${wide ? " wide" : ""}"${key}>
    ${seeHtml || ""}
    <p class="figure">${figure}</p>
    <p class="note"${noteAttr}>${esc(label)}</p>
  </article>`;
}

function barList(parts, scale, group, labelKey) {
  const share = group === "countries" ? "percent" : scale;
  const max = share === "max" ? Math.max(...parts.map((part) => part.value)) : 100;
  const rows = parts.map((part) => {
    const width = (part.value / max) * 100;
    const resolvedKey = labelKey ? labelKey(part.label) : "";
    const keyAttr = resolvedKey ? ` data-i18n="${esc(resolvedKey)}"` : "";
    const ltr = resolvedKey.indexOf("labelAge") === 0;
    const ltrAttr = ltr ? ` data-i18n-ltr="1"` : "";
    const labelHtml = ltr ? `<bdi dir="ltr">${esc(part.label)}</bdi>` : esc(part.label);
    return `<div class="bar-row" data-metric-group="${esc(group)}" data-metric-label="${esc(part.label)}" data-scale="${share}">
      <span class="bar-label"${keyAttr}${ltrAttr}>${labelHtml}</span>
      <span class="bar-track"><span class="bar-fill" style="--w:${width.toFixed(2)}%"></span></span>
      <span class="bar-val">${Number(part.value).toFixed(1)}%</span>
    </div>`;
  }).join("");
  return `<div class="bars">${rows}</div>`;
}

function growthChart(points) {
  const top = 3;
  const height = 28;
  const coords = points.map((value, index) => {
    const x = (index / (points.length - 1)) * 100;
    const y = top + (1 - value) * height;
    return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(" ");
  const base = top + height;
  return `<div class="chart">
    <div class="chart-plot">
      <div class="chart-y"><span>78.9K</span><span>70.4K</span></div>
      <svg viewBox="0 0 100 34" role="img" aria-label="Follower growth from 70.4K on 26 October to 78.9K on 24 November 2026">
        <path class="growth-fill" d="${coords} L100 ${base} L0 ${base} Z"></path>
        <path class="growth-line" pathLength="1" d="${coords}"></path>
      </svg>
    </div>
    <div class="chart-x"><span>Oct 26</span><span>Nov 9</span><span>Nov 24</span></div>
  </div>`;
}

function insightsSection(data) {
  const non = data.nonFollowerViews;
  const fol = data.followerViews;
  const nonShare = (non / (non + fol)) * 100;
  const folShare = 100 - nonShare;
  const men = data.gender.find((part) => part.label === "Men").value;
  const shots = data.shots.map((shot) => `<figure id="shot-${shot.id}">
      <button type="button" class="shot-open" data-shot="${shot.id}" aria-label="${esc(shot.caption)}">
        <img src="${esc(shot.src)}" width="${shot.width}" height="${shot.height}" alt="${esc(shot.alt)}" loading="lazy" decoding="async">
      </button>
      <figcaption>${esc(shot.caption)}</figcaption>
    </figure>`).join("");

  return `<section class="insights" aria-labelledby="insights-title">
    <h2 id="insights-title" class="insights-title"><span class="mark">Instagram insights </span><span class="range">· last 30 days (26 Oct – 24 Nov 2026)</span></h2>
    <p class="live-note" hidden></p>
    <div class="tablist" role="tablist" aria-label="Insight groups">
      <button type="button" role="tab" id="tab-reach" aria-controls="panel-reach" aria-selected="true">Reach</button>
      <button type="button" role="tab" id="tab-audience" aria-controls="panel-audience" aria-selected="false" tabindex="-1">Audience</button>
      <button type="button" role="tab" id="tab-where" aria-controls="panel-where" aria-selected="false" tabindex="-1">Where they are</button>
    </div>
    <div class="panel" role="tabpanel" id="panel-reach" aria-labelledby="tab-reach">
      <div class="stat-grid">
        ${statCard(exact(data.views, { metric: "views" }), "Views in the last 30 days", see("8", [0.025, 0.181, 0.36, 0.115]), false, "views")}
        ${statCard(exact(data.viewers, { metric: "viewers" }), "Viewers", see("8", [0.39, 0.181, 0.34, 0.115]), false, "viewers")}
        ${statCard(exact(data.reelsViews, { metric: "reelsViews" }), "Reel views", see("6", [0.02, 0.2, 0.96, 0.17]), false, "reelsViews")}
        ${statCard(exact(data.storiesViews, { metric: "storiesViews" }), "Story views", see("6", [0.02, 0.2, 0.96, 0.17]), false, "storiesViews")}
        ${statCard(exact(data.reelsInteractions, { metric: "reelsInteractions" }), "Reel interactions", see("5", [0.02, 0.391, 0.96, 0.17]), false, "reelsInteractions")}
        ${statCard(exact(data.profileVisits, { metric: "profileVisits" }), "Profile visits", see("5", [0.02, 0.59, 0.96, 0.27]), false, "profileVisits")}
        <article class="stat wide" data-live-key="nonFollowerViews followerViews">
          ${see("7", [0.02, 0.175, 0.96, 0.13])}
          <div class="pair">
            <div>
              <p class="figure">${exact(data.nonFollowerViews, { metric: "nonFollowerViews" })}</p>
              <p class="note">Views from non-followers</p>
            </div>
            <div>
              <p class="figure">${exact(data.followerViews, { metric: "followerViews" })}</p>
              <p class="note">Views from followers</p>
            </div>
          </div>
          <div class="split-bar" aria-hidden="true">
            <span class="split-non" style="--w:${nonShare.toFixed(2)}%"></span>
            <span class="split-fol" style="--w:${folShare.toFixed(2)}%"></span>
          </div>
        </article>
      </div>
    </div>
    <div class="panel" role="tabpanel" id="panel-audience" aria-labelledby="tab-audience" hidden>
      <div class="stat-grid">
        <article class="stat wide">
          ${see("4", [0.02, 0.17, 0.96, 0.36])}
          <div class="trio">
            <div data-live-key="followers">
              <p class="figure">${exact(data.followers, { metric: "followers" })}</p>
              <p class="note">Followers</p>
            </div>
            <div data-live-key="growthPct">
              <p class="figure">${exact(data.growthPct, { percent: true, prefix: "+", metric: "growthPct" })}</p>
              <p class="note">Growth since Oct 25</p>
            </div>
            <div data-live-key="netFollowers">
              <p class="figure">${exact(data.netFollowers, { prefix: "+", metric: "netFollowers" })}</p>
              <p class="note">Net new followers</p>
            </div>
          </div>
          <div class="shot-backed">
            <p class="insights-note">From the ${esc(data.screenshotsTaken || "26 Nov 2026")} screenshots</p>
            ${growthChart(data.growth)}
          </div>
        </article>
        <article class="stat wide" data-live-key="gender">
          <div class="stat-top"><p class="kicker">Gender</p>${see("3", [0.02, 0.15, 0.96, 0.18])}</div>
          <div class="gender-layout">
            <svg class="donut" viewBox="0 0 120 120" aria-hidden="true">
              <circle class="donut-track" cx="60" cy="60" r="46"></circle>
              <circle class="donut-arc" cx="60" cy="60" r="46" pathLength="100" style="--men:${men}"></circle>
            </svg>
            <div class="gender-copy">
              ${barList(data.gender, "percent", "gender")}
            </div>
          </div>
        </article>
        <article class="stat wide" data-live-key="age">
          <div class="stat-top"><p class="kicker">Age</p>${see("3", [0.02, 0.36, 0.96, 0.42])}</div>
          ${barList(data.age, "percent", "age")}
        </article>
      </div>
    </div>
    <div class="panel" role="tabpanel" id="panel-where" aria-labelledby="tab-where" hidden>
      <div class="stat-grid">
        <article class="stat wide" data-live-key="countries">
          <div class="stat-top"><p class="kicker">Top countries</p>${see("2", [0.02, 0.2, 0.96, 0.3])}</div>
          ${barList(data.countries, "percent", "countries")}
        </article>
        <article class="stat wide" data-live-key="languages">
          <div class="stat-top"><p class="kicker">Languages</p>${see("2", [0.02, 0.52, 0.96, 0.18])}</div>
          ${barList(data.languages, "percent", "languages")}
        </article>
      </div>
    </div>
    <div class="gallery-head">
      <div>
        <p class="kicker">Screenshots</p>
        ${data.screenshotsTaken ? `<p class="insights-note">Screenshots taken the morning of ${esc(data.screenshotsTaken)}</p>` : ""}
        <p class="insights-lead">Swipe through the dashboard for the same 30 days.</p>
      </div>
      <div class="gallery-nav">
        <button type="button" data-gallery="prev" aria-label="Previous screenshot">←</button>
        <button type="button" data-gallery="next" aria-label="Next screenshot">→</button>
      </div>
    </div>
    <div class="gallery">${shots}</div>
  </section>
  <div class="lightbox" hidden>
    <div class="lb-dialog" role="dialog" aria-modal="true" aria-labelledby="lb-title">
      <div class="lb-bar">
        <p id="lb-title">Instagram insights</p>
        <button type="button" class="lb-close" data-close>Close</button>
      </div>
      <div class="lb-scroll">
        <div class="lb-frame">
          <img alt="">
          <i class="hl" hidden></i>
        </div>
      </div>
    </div>
  </div>`;
}

function simpleMetrics(src) {
  if (!src) return "";
  return `<figure class="metrics-figure">
    <figcaption class="kicker">Account insights</figcaption>
    <img src="${esc(src)}" alt="Account insights">
  </figure>`;
}

function productFitBlock(page) {
  if (!page.productFit) return "";
  return `\n    <section class="product-fit" aria-labelledby="product-fit-title">
      <p class="kicker" id="product-fit-title">Why it fits</p>
      <p class="prose">${esc(page.productFit)}</p>
    </section>`;
}

function staticStatsSection(data) {
  const figures = (data.items || []).map((item) => `<div>
              <p class="figure">${esc(item.value)}</p>
              <p class="note">${esc(item.label)}</p>
            </div>`).join("");
  const range = data.range || "last 30 days";
  return `<section class="insights" aria-labelledby="insights-title">
    <h2 id="insights-title" class="insights-title"><span class="mark">Instagram insights </span><span class="range">· ${esc(range)}</span></h2>
    <div class="stat-grid">
      <article class="stat wide">
        <div class="trio">
          ${figures}
        </div>
      </article>
    </div>
  </section>`;
}

function rateItem(item, currency, bundle) {
  const detail = item.detail ? `<p class="detail">— ${esc(item.detail)}</p>` : "";
  const where = item.channels ? `<span class="where">${esc(item.channels)}</span>` : "";
  return `<li class="item${bundle ? " bundle" : ""}">
    <div>
      <h3>${esc(item.title)}</h3>
      ${detail}
      <p class="desc">${esc(item.description)}</p>
    </div>
    <p class="price"><span class="price-main">${money(item.price)}<span class="cur">${esc(currency)}</span></span>${where}</p>
  </li>`;
}

function featuredSection(items) {
  const list = items || [];
  if (!list.length) return "";
  const cards = list.map((item) => {
    const position = esc(item.position || "center");
    return `      <a class="featured-card" href="${esc(item.href)}" target="_blank" rel="noopener">
        <img src="${esc(item.image)}" width="${Number(item.width)}" height="${Number(item.height)}" alt="${esc(item.alt)}" loading="lazy" decoding="async" style="object-position:${position}">
        <span class="featured-label">${esc(item.label)}</span>
        <span class="featured-source">${esc(item.source)}</span>
      </a>`;
  }).join("\n");
  return `    <section class="featured" aria-labelledby="featured-title">
      <p class="kicker" id="featured-title">Featured</p>
      <div class="featured-row" tabindex="0" aria-label="Featured">
${cards}
      </div>
    </section>`;
}

function render(page) {
  const url = pageUrl(page.slug);
  const description = `Collaboration rates for Marwan Abu Sakha. Prices in ${page.currency}, excluding tax. Effective January 2026.`;
  const usageFirst = page.storiesIncluded
    ? "Organic rights on my own channels only. Stories are included: I reshare the content on my stories."
    : "Organic rights on my own channels only. I reshare the content on my stories.";
  const items = page.items.map((item) => rateItem(item, page.currency, false)).join("");
  const bundle = page.bundle ? rateItem(page.bundle, page.currency, true) : "";
  const metrics = page.staticStats
    ? staticStatsSection(page.staticStats)
    : page.insights
      ? insightsSection(page.insights)
      : simpleMetrics(page.metricsImage);
  const insights = page.insights && !page.staticStats ? `<script src="/rates/highwater.js" defer></script>\n<script src="/rates/insights.js" defer></script>\n` : "";
  const script = `${insights}<script src="/js/track.js" defer></script>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<title>Marwan Abu Sakha · Rate Card</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<meta property="og:title" content="Marwan Abu Sakha · Rate Card">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="https://marwandoesai.com/rates/og.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Marwan Abu Sakha rate card">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Marwan Abu Sakha · Rate Card">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="https://marwandoesai.com/rates/og.jpg">
<meta name="twitter:image:alt" content="Marwan Abu Sakha rate card">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/rates/fonts/fraunces-italic-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/rates/fonts/fraunces-roman-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/rates/card.css">
<!-- Boosthis speed and error monitor -->
<script defer src="https://www.boosthis.com/kit.js" data-key="bksend_db5142df452ede2d8309a00d1746e9c1f22a03e0d5cd002c8136c295d1dcff81" data-install="3c8a353c-9664-46b2-8522-bd028eac1a31" data-project="Stella dashboard" onerror="console.error('[boosthis] Boosthis did not load: '+this.src+' never arrived, so nothing is measuring. Check the address, the network, and any Content-Security-Policy.')"></script>
</head>
<body>
<a class="skip" href="#rates">Skip to rates</a>
<article class="sheet">
  <header class="mast">
    <p class="mast-name">Marwan Abu Sakha</p>
    <p class="mast-meta">Rate card · Effective ${esc(config.effective)}</p>
  </header>
  <div class="layout">
    <div class="hero">
    <div class="col-a">
    <figure class="portrait">
      <img src="/rates/marwan.jpg" width="576" height="634" alt="Marwan Abu Sakha in a light suit, smiling">
      <figcaption>Marwan Abu Sakha</figcaption>
    </figure>
    <section class="about" aria-labelledby="about-title">
      <p class="kicker">About</p>
      <h2 id="about-title">Builder<br><em><span class="amp">&amp;</span> operator.</em></h2>
      ${page.description ? "" : `<p class="roles">Founder — Creator — Speaker</p>`}
      ${aboutCopy(page)}
    </section>
    </div>
    <div class="col-b">
    <section class="rates" id="rates" aria-labelledby="rates-title">
      <p class="kicker quiet">Collaboration rates</p>
      <h1 class="rate-title" id="rates-title"><em>Rate</em><br>Card</h1>
      <p class="lede">Transparent, flat rates for brand collaborations. Prices are in ${esc(page.currency)} and exclude applicable taxes. Scope confirmed in writing before any work begins.</p>
      <ul class="items">
        ${items}
        ${bundle}
      </ul>
    </section>
    <section class="usage" aria-labelledby="usage-title">
      <p class="kicker" id="usage-title">Usage &amp; rights</p>
      <p class="prose">${esc(usageFirst)}</p>
      <p class="fine">Repurposing is included for the first month after posting. To keep using the video after that, 30% of the reel’s contract value is charged.</p>
    </section>
    </div>
    </div>
${featuredSection(config.featured)}
    <section class="audience" aria-labelledby="audience-title">
      <p class="kicker" id="audience-title">Audience</p>
      ${audienceCopy(page)}
    </section>${productFitBlock(page)}
  </div>
  ${metrics}
  <section class="fit" aria-labelledby="fit-title">
    <p class="kicker" id="fit-title">Not a fit</p>
    <p>I don’t work with <em>bidding platforms, unverified vendors, or anything otherwise sketchy</em>, and I don’t give <em>direct investment advice</em>. Consumer products such as <em>e-commerce</em> and <em>food</em> aren’t the best fit for my audience.</p>
  </section>
  <footer class="foot">
    <p class="signoff">Let’s build something worth watching.</p>
    <div class="contact email"><span class="k">Email</span><a href="mailto:marwandoesai@gmail.com" data-track="Email">marwandoesai@gmail.com</a></div>
    <div class="contact"><span class="k">UAE</span><a href="tel:+97155916162" data-track="UAE phone">+971 55 916 162</a></div>
    <div class="contact"><span class="k">KSA</span><a href="tel:+966559812870" data-track="KSA phone">+966 55 981 2870</a></div>
    <div class="contact"><span class="k">Jordan</span><a href="tel:+962792082000" data-track="Jordan phone">+962 79 208 2000</a></div>
  </footer>
</article>
${script}
</body>
</html>
`;
}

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

function repoFile(urlPath) {
  return path.join(path.dirname(root), String(urlPath).replace(/^\//, ""));
}

function localJpeg(urlPath, position) {
  if (!urlPath) return null;
  const file = repoFile(urlPath);
  if (!fs.existsSync(file)) return null;
  const dims = jpegSize(fs.readFileSync(file));
  return { src: urlPath, width: dims.width, height: dims.height, position: position || "" };
}

function byNewest(videos) {
  return [...videos].sort((a, b) => String(b.postedAt || b.date || "").localeCompare(String(a.postedAt || a.date || "")));
}

function isPitchVideo(video) {
  return (video.tags || []).some((tag) => tag.trim().toLowerCase() === "pitch 3al mashi");
}

function isAiOrGrokVideo(video) {
  return (video.tags || []).some((tag) => /\bai\b/i.test(tag) || /grok/i.test(tag));
}

function isReel(video) {
  return typeof video.videoUrl === "string" && /instagram\.com\/reel\//i.test(video.videoUrl);
}

function isTutorial(video) {
  const desc = `${video.description || ""} ${video.descriptionEn || ""}`;
  // A preview that defers the method to the next video is not the tutorial.
  if (/how-to comes in the next video|الطريقة بالفيديو الجاي/.test(desc)) return false;
  const blob = `${video.slug || ""} ${video.title || ""} ${video.titleEn || ""} ${desc}`;
  return /tutorial|how[- ]to|howto|خطوة|كيف ت/i.test(blob);
}

function isStoryFeature(video) {
  const url = `${video.videoUrl || ""} ${video.url || ""}`;
  if (/instagram\.com\/stories\//i.test(url)) return true;
  return (video.tags || []).some((tag) => /^(stories|story|story features)$/i.test(tag.trim()));
}

function pickTutorials(videos) {
  const pool = byNewest(videos.filter((video) => isReel(video) && isAiOrGrokVideo(video) && isTutorial(video)));
  const grok = pool.find((video) => (video.tags || []).some((tag) => /grok/i.test(tag)));
  const other = pool.find((video) => video !== grok);
  const picked = byNewest([grok, other].filter(Boolean));
  return (picked.length ? picked : pool).slice(0, 2);
}

function stripMoney(value) {
  return String(value)
    .replace(/[$€£¥﷼]\s*[\d.,]*\s*[KMB]?/gi, "")
    .replace(/\b(?:AED|SAR|USD|JOD)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function exampleAnchor(item) {
  const image = item.image
    ? `<img src="${esc(item.image.src)}" width="${item.image.width}" height="${item.image.height}" alt="${esc(item.alt)}" loading="lazy" decoding="async"${item.image.position ? ` style="object-position:${esc(item.image.position)}"` : ""}>`
    : "";
  return `<a class="example" href="${esc(item.href)}" target="_blank" rel="noopener" aria-label="${esc(item.aria)}">${image}<span>Watch</span></a>`;
}

function workArticle(card) {
  const shots = card.examples.length
    ? `<div class="examples">${card.examples.map(exampleAnchor).join("")}</div>`
    : "";
  return `<article class="work">
      <h3>${esc(card.title)}</h3>
      <p class="prose">${esc(card.text)}</p>
      ${shots}${card.more || ""}
    </article>`;
}

function reelExample(video, alt, aria) {
  return {
    href: video.videoUrl,
    image: localJpeg(video.thumbnail || ""),
    alt,
    aria
  };
}

function renderMediaKit() {
  const repo = path.dirname(root);
  const library = JSON.parse(fs.readFileSync(path.join(repo, "content/videos.json"), "utf8"));
  const videos = library.videos || [];
  const profile = library.profile || {};
  if (!profile.handle || !profile.handleUrl) {
    throw new Error("Media kit needs the profile handle from content/videos.json");
  }

  const tiktok = fs.readFileSync(path.join(repo, "tiktok/index.html"), "utf8");
  const channelMatch = tiktok.match(/https:\/\/www\.youtube\.com\/@Marwantalksbiz\/?/);
  if (!channelMatch) throw new Error("Media kit needs the YouTube podcast link from tiktok/index.html");
  const channelUrl = channelMatch[0];

  const podcast = (config.featured || []).find((item) => item.label === "Podcast host");
  if (!podcast) throw new Error("Media kit needs the podcast item from the Featured row");

  // The media kit keeps its own saved snapshot, so updating the a8 card does not change /rates/about.
  const highWater = config.mediaKitSource || config.pages.find((page) => page.slug === "a8");
  if (!highWater?.staticStats?.items?.length || !highWater.audience) {
    throw new Error("Media kit metrics and audience come from the a8 card");
  }

  const founders = byNewest(videos.filter((video) => isReel(video) && isPitchVideo(video))).slice(0, 2);
  const talking = byNewest(videos.filter((video) => isReel(video) && !isPitchVideo(video) && !isAiOrGrokVideo(video))).slice(0, 2);
  const tutorials = pickTutorials(videos);
  const stories = byNewest(videos.filter((video) => isStoryFeature(video) && (isReel(video) || /instagram\.com\/stories\//i.test(video.videoUrl || "")))).slice(0, 2);
  if (founders.length < 1 || talking.length < 1 || tutorials.length < 1) {
    throw new Error("Media kit is missing a real example reel");
  }

  const founderExamples = founders.map((video, index) => reelExample(
    video,
    index === 0 ? "Pitch 3al Mashi founder episode" : "Another Pitch 3al Mashi founder episode",
    index === 0 ? "Watch a Pitch 3al Mashi founder episode" : "Watch another Pitch 3al Mashi founder episode"
  ));
  const talkingExamples = talking.map((video, index) => reelExample(
    video,
    index === 0 ? "Talking-head reel" : "Another talking-head reel",
    index === 0 ? "Watch a talking-head reel" : "Watch another talking-head reel"
  ));
  const tutorialExamples = tutorials.map((video) => {
    const grok = (video.tags || []).some((tag) => /grok/i.test(tag));
    return reelExample(
      video,
      grok ? "Grok Bot tutorial reel" : "AI tutorial reel",
      grok ? "Watch a Grok Bot tutorial" : "Watch an AI tutorial"
    );
  });
  const storyExamples = stories.map((video, index) => reelExample(
    video,
    index === 0 ? "Story feature" : "Another story feature",
    index === 0 ? "Watch a story feature" : "Watch another story feature"
  ));

  const podcastImage = localJpeg(podcast.image, podcast.position);
  if (!podcastImage) throw new Error("Podcast thumbnail is missing: " + podcast.image);
  const portrait = localJpeg("/rates/marwan.jpg");
  if (!portrait) throw new Error("Portrait is missing");

  const cards = [
    {
      title: "Talking-head reels",
      text: "Short videos on business, entrepreneurship, and everyday money.",
      examples: talkingExamples
    },
    {
      title: "Pitch 3al Mashi founder episodes",
      text: "A founder or company executive pitches their business in the on-the-move format. Posted on Instagram, TikTok and LinkedIn.",
      examples: founderExamples
    },
    {
      title: "YouTube podcast",
      text: "A YouTube podcast.",
      examples: [{
        href: podcast.href,
        image: podcastImage,
        alt: podcast.alt,
        aria: "Watch the YouTube podcast episode"
      }],
      more: `<p class="channel"><a href="${esc(channelUrl)}" target="_blank" rel="noopener">youtube.com/@Marwantalksbiz</a></p>`
    },
    {
      title: "AI and Grok Bot tutorials",
      text: "Short tutorials on AI and Grok Bot.",
      examples: tutorialExamples
    },
    {
      title: "Story features",
      text: "Stories on Instagram. I reshare the content on my stories.",
      examples: storyExamples
    }
  ];

  const press = (config.featured || []).map((item) => ({
    ...item,
    label: stripMoney(item.label),
    source: stripMoney(item.source),
    alt: stripMoney(item.alt)
  }));

  const url = pageUrl("about");
  const title = "Marwan Abu Sakha · Media kit";
  const description = "Marwan Abu Sakha makes short videos on business and entrepreneurship in Arabic. He hosts Pitch 3al Mashi and a YouTube podcast.";
  const metrics = staticStatsSection(highWater.staticStats).replace(
    '<section class="insights"',
    '<section class="insights" id="metrics"'
  );

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="https://marwandoesai.com/rates/marwan.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${portrait.width}">
<meta property="og:image:height" content="${portrait.height}">
<meta property="og:image:alt" content="Marwan Abu Sakha in a light suit, smiling">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="https://marwandoesai.com/rates/marwan.jpg">
<meta name="twitter:image:alt" content="Marwan Abu Sakha in a light suit, smiling">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/rates/fonts/fraunces-italic-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/rates/fonts/fraunces-roman-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/rates/card.css">
<!-- Boosthis speed and error monitor -->
<script defer src="https://www.boosthis.com/kit.js" data-key="bksend_db5142df452ede2d8309a00d1746e9c1f22a03e0d5cd002c8136c295d1dcff81" data-install="3c8a353c-9664-46b2-8522-bd028eac1a31" data-project="Stella dashboard" onerror="console.error('[boosthis] Boosthis did not load: '+this.src+' never arrived, so nothing is measuring. Check the address, the network, and any Content-Security-Policy.')"></script>
</head>
<body>
<a class="skip" href="#intro">Skip to about</a>
<article class="sheet kit">
  <header class="mast">
    <p class="mast-name">Marwan Abu Sakha</p>
    <p class="mast-meta">Media kit</p>
  </header>
  <div class="layout">
    <section class="about" id="intro" aria-labelledby="about-title">
      <div class="kit-intro">
        <figure class="portrait">
          <img src="${esc(portrait.src)}" width="${portrait.width}" height="${portrait.height}" alt="Marwan Abu Sakha in a light suit, smiling">
          <figcaption>Marwan Abu Sakha</figcaption>
        </figure>
        <div class="kit-heading">
          <p class="kicker">About</p>
          <h1 id="about-title">Business,<br><em>in Arabic.</em></h1>
          <p class="handle"><a href="${esc(profile.handleUrl)}" target="_blank" rel="noopener">${esc(profile.handle)}</a></p>
        </div>
        <div class="kit-copy">
          <p class="prose">I make short videos on business and entrepreneurship in Arabic, and I share everyday money and life lessons in Jordanian Arabic.</p>
          <p class="prose">I host Pitch 3al Mashi and a YouTube podcast.</p>
        </div>
      </div>
    </section>
    <section class="makes" id="makes" aria-labelledby="makes-title">
      <p class="kicker" id="makes-title">What he makes</p>
      <div class="work-grid">
        ${cards.map(workArticle).join("\n")}
      </div>
    </section>
    ${metrics}
    <section class="audience" aria-labelledby="audience-title">
      <p class="kicker" id="audience-title">Audience</p>
      <p class="prose">${esc(highWater.audience)}</p>
    </section>
${featuredSection(press)}
  </div>
  <footer class="foot">
    <p class="signoff">Let’s build something worth watching.</p>
    <div class="contact email"><span class="k">Email</span><a href="mailto:marwandoesai@gmail.com" data-track="Email">marwandoesai@gmail.com</a></div>
    <div class="contact"><span class="k">UAE</span><a href="tel:+97155916162" data-track="UAE phone">+971 55 916 162</a></div>
    <div class="contact"><span class="k">KSA</span><a href="tel:+966559812870" data-track="KSA phone">+966 55 981 2870</a></div>
    <div class="contact"><span class="k">Jordan</span><a href="tel:+962792082000" data-track="Jordan phone">+962 79 208 2000</a></div>
  </footer>
</article>
<script src="/js/track.js" defer></script>
</body>
</html>
`;

  const dir = path.join(root, "about");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  console.log("wrote /rates/about");
}

for (const item of config.featured || []) {
  for (const key of ["label", "source", "href", "image", "alt", "width", "height"]) {
    if (item[key] == null || item[key] === "") throw new Error("Featured item missing " + key);
  }
  const width = Number(item.width);
  const height = Number(item.height);
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    throw new Error("Featured image dimensions must be numbers");
  }
  if (!String(item.image).startsWith("/rates/featured/")) {
    throw new Error("Featured images must be files under /rates/featured/: " + item.image);
  }
  if (!/^https:\/\//.test(item.href)) throw new Error("Featured link must be https: " + item.href);
}

function peakDateLabel(iso) {
  if (!iso) return "";
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function loadCopy(slug) {
  const data = JSON.parse(fs.readFileSync(path.join(root, "i18n", slug + ".json"), "utf8"));
  if (!data.en || !data.ar) throw new Error(slug + " strings need en and ar");
  for (const key of Object.keys(data.en)) {
    if (!Object.prototype.hasOwnProperty.call(data.ar, key)) throw new Error(slug + " Arabic missing " + key);
  }
  return data;
}

function featuredFromCopy(items, copy) {
  return (items || []).map((item, index) => ({
    ...item,
    label: copy.en["featuredLabel" + index] || item.label,
    source: copy.en["featuredSource" + index] || item.source,
    alt: copy.en["featuredAlt" + index] || item.alt
  }));
}

function copyText(copy, key) {
  const value = copy.en[key];
  if (value == null || value === "") throw new Error("Missing string " + key);
  return value;
}

function reelSub(copy, rowKey, n) {
  if (rowKey !== "rowPitch") return "";
  const key = "ex" + n + "Sub";
  const value = copy.en[key];
  if (value == null || value === "") return "";
  return `\n        <span class="reel-sub" data-i18n="${key}" data-i18n-bidi="latin">${esc(value)}</span>`;
}

function i18nAttr(key, mode) {
  return ` data-i18n="${key}"${mode ? ` data-i18n-mode="${mode}"` : ""}`;
}

const audienceLabelKeys = {
  "Men": "labelMen",
  "Women": "labelWomen",
  "18–24": "labelAge1824",
  "25–34": "labelAge2534",
  "35–44": "labelAge3544",
  "45–54": "labelAge4554",
  "55–64": "labelAge5564",
  "Jordan": "labelJordan",
  "Saudi Arabia": "labelSaudi",
  "UAE": "labelUae",
  "Egypt": "labelEgypt",
  "Palestine": "labelPalestine",
  "Arabic": "labelArabic",
  "English": "labelEnglish"
};

function showcaseHero(hero, portrait, copy) {
  const paragraphs = ["brief1", "brief2", "brief3"].map((key) => `<p class="prose"${i18nAttr(key)}>${esc(copyText(copy, key))}</p>`).join("\n          ");
  return `<section class="about" aria-labelledby="about-title">
      <div class="kit-intro">
        <figure class="portrait">
          <img src="${esc(portrait.src)}" width="${portrait.width}" height="${portrait.height}" alt="${esc(copyText(copy, "portraitAlt"))}" data-i18n-alt="portraitAlt">
          <figcaption data-i18n="portraitCaption">${esc(copyText(copy, "portraitCaption"))}</figcaption>
        </figure>
        <div class="kit-heading">
          <p class="kicker" data-i18n="aboutKicker">${esc(copyText(copy, "aboutKicker"))}</p>
          <h2 id="about-title"><span class="headline-lead" data-i18n="headlineLead">${esc(copyText(copy, "headlineLead"))}</span><span class="headline-rest" data-i18n="headlineRest">${esc(copyText(copy, "headlineRest"))}</span></h2>
          <p class="handle"><a href="${esc(hero.handleUrl)}" target="_blank" rel="noopener" data-track="Instagram">${esc(hero.handle)}</a></p>
        </div>
        <div class="kit-copy">
          ${paragraphs}
        </div>
      </div>
    </section>`;
}

function showcaseStats(stats, copy) {
  if (stats.followers == null || stats.followers === "") {
    throw new Error("Set stats.followers to the followers peak");
  }
  const order = ["views", "storiesViews", "reelsInteractions", "profileVisits"];
  const byKey = new Map((stats.items || []).map((item) => [item.key, item]));
  const cards = order.map((key) => {
    const item = byKey.get(key);
    if (!item) throw new Error("Missing showcase stat " + key);
    const labelKey = "stat_" + key;
    return statCard(exact(item.value, { metric: key, peak: item.value }), copyText(copy, labelKey), "", false, key, labelKey);
  });
  cards.push(statCard(
    exact(stats.followers, { metric: "followers", peak: stats.followers }),
    copyText(copy, "stat_followers"),
    "",
    false,
    "followers",
    "stat_followers"
  ));
  const captured = peakDateLabel(stats.asOf);
  const note = captured
    ? `<p class="live-note" data-captured="${esc(captured)}" data-i18n="peakNote">${esc(copyText(copy, "peakNote"))}</p>`
    : `<p class="live-note" hidden></p>`;
  return `<h2 id="insights-title" class="insights-title"><span class="mark" data-i18n="statsTitle">${esc(copyText(copy, "statsTitle"))} </span><span class="range" data-i18n="statsRange">${esc(copyText(copy, "statsRange"))}</span></h2>
    ${note}
    <div class="stat-grid metrics">
        ${cards.join("\n")}
    </div>`;
}

function showcaseAudience(data, copy) {
  const men = data.gender.find((part) => part.label === "Men").value;
  const labelKey = (label) => audienceLabelKeys[label] || "";
  const tags = [1, 2, 3, 4, 5, 6].map((n) => `<li data-i18n="who${n}">${esc(copyText(copy, "who" + n))}</li>`).join("");
  return `<h2 id="audience-insights-title" class="insights-title" data-i18n="audienceTitle">${esc(copyText(copy, "audienceTitle"))}</h2>
    <div class="stat-grid">
      <article class="stat wide" data-live-key="gender">
        <p class="kicker" data-i18n="kickerGender">${esc(copyText(copy, "kickerGender"))}</p>
        <div class="gender-layout">
          <svg class="donut" viewBox="0 0 120 120" aria-hidden="true">
            <circle class="donut-track" cx="60" cy="60" r="46"></circle>
            <circle class="donut-arc" cx="60" cy="60" r="46" pathLength="100" style="--men:${men}"></circle>
          </svg>
          <div class="gender-copy">
            ${barList(data.gender, "percent", "gender", labelKey)}
          </div>
        </div>
      </article>
      <article class="stat wide" data-live-key="age">
        <p class="kicker" data-i18n="kickerAge">${esc(copyText(copy, "kickerAge"))}</p>
        ${barList(data.age, "percent", "age", labelKey)}
      </article>
      <article class="stat wide" data-live-key="countries">
        <p class="kicker" data-i18n="kickerCountries">${esc(copyText(copy, "kickerCountries"))}</p>
        ${barList(data.countries, "percent", "countries", labelKey)}
      </article>
      <article class="stat wide" data-live-key="languages">
        <p class="kicker" data-i18n="kickerLanguages">${esc(copyText(copy, "kickerLanguages"))}</p>
        ${barList(data.languages, "percent", "languages", labelKey)}
      </article>
    </div>
    <div class="watchers">
      <h3 id="who-title" data-i18n="whoTitle">${esc(copyText(copy, "whoTitle"))}</h3>
      <p class="watch-line" data-i18n="whoLine">${esc(copyText(copy, "whoLine"))}</p>
      <ul class="watch-tags">${tags}</ul>
    </div>`;
}

function showcaseExamples(examples, copy) {
  const groups = [];
  (examples || []).forEach((item, index) => {
    const image = localJpeg(item.image);
    if (!image) throw new Error("Cover image is missing: " + (item.image || "(blank)"));
    const numbered = String(item.image || "").match(/ex-(\d+)\.jpg$/);
    const n = numbered ? numbered[1] : String(index + 1);
    const rowKey = /pitch/i.test(item.row || "") ? "rowPitch" : "rowMost";
    const tile = { ...item, image, n };
    const last = groups[groups.length - 1];
    if (last && last.rowKey === rowKey) last.items.push(tile);
    else groups.push({ rowKey, items: [tile] });
  });
  const body = groups.map((group) => {
    const label = `<p class="reel-row" data-i18n="${group.rowKey}">${esc(copyText(copy, group.rowKey))}</p>`;
    const tiles = group.items.map((item) => `<a class="reel" href="${esc(item.href)}" target="_blank" rel="noopener" data-track="${esc(item.title)}">
        <span class="reel-cover">
          <img src="${esc(item.image.src)}" width="${item.image.width}" height="${item.image.height}" alt="${esc(copyText(copy, "ex" + item.n + "Alt"))}" data-i18n-alt="ex${item.n}Alt" loading="lazy" decoding="async">
          <span class="reel-views"><span class="num">${esc(item.viewsLabel)}</span> <span data-i18n="viewsWord">${esc(copyText(copy, "viewsWord"))}</span></span>
        </span>
        <span class="reel-title" data-i18n="ex${item.n}Title" data-i18n-bidi="latin">${esc(copyText(copy, "ex" + item.n + "Title"))}</span>${reelSub(copy, group.rowKey, item.n)}
      </a>`).join("\n");
    return `${label}\n${tiles}`;
  }).join("\n");
  return `<section class="reels" id="content" aria-labelledby="content-title">
      <h2 id="content-title" class="insights-title" data-i18n="contentTitle">${esc(copyText(copy, "contentTitle"))}</h2>
      <div class="reel-grid">
        ${body}
      </div>
    </section>`;
}

function renderShowcase(page) {
  if (!page.hero || !page.stats || !page.audience || !Array.isArray(page.examples) || !page.examples.length) {
    throw new Error("Showcase page needs hero, stats, audience, and examples");
  }
  const copy = loadCopy(page.slug);
  const portrait = localJpeg("/rates/marwan.jpg");
  if (!portrait) throw new Error("Portrait is missing: /rates/marwan.jpg");
  const url = pageUrl(page.slug);
  const description = copyText(copy, "pageDescription");
  const price = page.items && page.items[0] ? page.items[0].price : null;
  if (price == null) throw new Error("Showcase page needs one package price");
  const i18nJson = JSON.stringify(copy).replace(/</g, "\\u003c");
  const script = `<script type="application/json" id="${page.slug}-i18n">${i18nJson}</script>\n<script src="/rates/${page.slug}-lang.js" defer></script>\n<script src="/rates/highwater.js" defer></script>\n<script src="/rates/insights.js" defer></script>\n<script src="/js/track.js" defer></script>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<title>Marwan Abu Sakha · Rate Card</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<meta property="og:title" content="Marwan Abu Sakha · Rate Card">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="https://marwandoesai.com/rates/og.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Marwan Abu Sakha rate card">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Marwan Abu Sakha · Rate Card">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="https://marwandoesai.com/rates/og.jpg">
<meta name="twitter:image:alt" content="Marwan Abu Sakha rate card">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/rates/fonts/fraunces-italic-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/rates/fonts/fraunces-roman-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/rates/card.css">
<!-- Boosthis speed and error monitor -->
<script defer src="https://www.boosthis.com/kit.js" data-key="bksend_db5142df452ede2d8309a00d1746e9c1f22a03e0d5cd002c8136c295d1dcff81" data-install="3c8a353c-9664-46b2-8522-bd028eac1a31" data-project="Stella dashboard" onerror="console.error('[boosthis] Boosthis did not load: '+this.src+' never arrived, so nothing is measuring. Check the address, the network, and any Content-Security-Policy.')"></script>
</head>
<body>
<a class="skip" href="#rates" data-i18n="skip">${esc(copyText(copy, "skip"))}</a>
<article class="sheet showcase">
  <div class="lang-bar">
    <div class="lang-switch" dir="ltr" role="group" data-i18n-aria="langLabel" aria-label="${esc(copyText(copy, "langLabel"))}">
      <button type="button" data-set-lang="en" aria-pressed="true">EN</button>
      <button type="button" data-set-lang="ar" aria-pressed="false">عربي</button>
    </div>
  </div>
  <header class="mast">
    <p class="mast-name" data-i18n="mastName">${esc(copyText(copy, "mastName"))}</p>
    <p class="mast-meta" data-i18n="mastMeta">${esc(copyText(copy, "mastMeta"))}</p>
  </header>
  <div class="layout">
    ${showcaseHero(page.hero, portrait, copy)}
    <section class="insights" data-mode="highwater" aria-labelledby="insights-title">
    ${showcaseStats(page.stats, copy)}
    ${showcaseAudience(page.audience, copy)}
    </section>
    ${showcaseExamples(page.examples, copy)}
    <section class="rates" id="rates" aria-labelledby="rates-title">
      <p class="kicker quiet" data-i18n="ratesKicker">${esc(copyText(copy, "ratesKicker"))}</p>
      <h1 class="rate-title" id="rates-title" data-i18n="rateTitle" data-i18n-mode="html">${copyText(copy, "rateTitle")}</h1>
      <p class="lede" data-i18n="lede">${esc(copyText(copy, "lede"))}</p>
      <ul class="items">
        <li class="item">
          <div>
            <h3 data-i18n="packageTitle">${esc(copyText(copy, "packageTitle"))}</h3>
            <p class="detail">— <span data-i18n="packageDetail">${esc(copyText(copy, "packageDetail"))}</span></p>
            <p class="desc" data-i18n="packageDesc">${esc(copyText(copy, "packageDesc"))}</p>
          </div>
          <p class="price"><span class="price-main">${money(price)}<span class="cur">${esc(page.currency)}</span></span><span class="where" data-i18n="packageChannels">${esc(copyText(copy, "packageChannels"))}</span></p>
        </li>
      </ul>
    </section>
    <section class="usage" aria-labelledby="usage-title">
      <p class="kicker" id="usage-title" data-i18n="usageTitle">${esc(copyText(copy, "usageTitle"))}</p>
      <p class="prose" data-i18n="usageBody">${esc(copyText(copy, "usageBody"))}</p>
      <p class="fine" data-i18n="usageFine">${esc(copyText(copy, "usageFine"))}</p>
    </section>
${featuredSection(page.slug === "h5" ? featuredFromCopy(config.featured, copy) : config.featured)}
  </div>
  <section class="fit" aria-labelledby="fit-title">
    <p class="kicker" id="fit-title" data-i18n="notFitKicker">${esc(copyText(copy, "notFitKicker"))}</p>
    <p data-i18n="notFit" data-i18n-mode="html">${copyText(copy, "notFit")}</p>
  </section>
  <footer class="foot">
    <p class="signoff" data-i18n="signoff">${esc(copyText(copy, "signoff"))}</p>
    <div class="contact email"><span class="k" data-i18n="contactEmail">${esc(copyText(copy, "contactEmail"))}</span><a href="mailto:marwandoesai@gmail.com" dir="ltr" data-track="Email"><bdi>marwandoesai@gmail.com</bdi></a></div>
    <div class="contact"><span class="k" data-i18n="contactUae">${esc(copyText(copy, "contactUae"))}</span><a href="tel:+97155916162" dir="ltr" data-track="UAE phone"><bdi>+971 55 916 162</bdi></a></div>
    <div class="contact"><span class="k" data-i18n="contactKsa">${esc(copyText(copy, "contactKsa"))}</span><a href="tel:+966559812870" dir="ltr" data-track="KSA phone"><bdi>+966 55 981 2870</bdi></a></div>
    <div class="contact"><span class="k" data-i18n="contactJordan">${esc(copyText(copy, "contactJordan"))}</span><a href="tel:+962792082000" dir="ltr" data-track="Jordan phone"><bdi>+962 79 208 2000</bdi></a></div>
  </footer>
</article>
${script}
</body>
</html>
`;
}

// a8 only: every number uses Inter 700, upright, tabular figures (approved page standard, 14 Dec 2026).
function a8NumberFont(html) {
  const style = `<style>
@font-face{font-family:"Inter";font-style:normal;font-weight:700;font-display:swap;src:url("/rates/fonts/inter-700.woff2") format("woff2")}
@font-face{font-family:"Inter";font-style:normal;font-weight:800;font-display:swap;src:url("/rates/fonts/inter-800.woff2") format("woff2")}
.price-main,.figure,.n{font-family:"Inter",sans-serif!important;font-weight:700!important;font-style:normal!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum" 1,"lnum" 1}
.n{letter-spacing:0}
</style>
`;
  const parts = html.split(/(<[^>]+>)/);
  let inSkip = 0;
  const out = parts.map((part) => {
    if (part.startsWith("<")) {
      if (/^<(script|style)\b/i.test(part)) inSkip++;
      else if (/^<\/(script|style)>/i.test(part)) inSkip = Math.max(0, inSkip - 1);
      return part;
    }
    if (inSkip || !/\d/.test(part)) return part;
    return part.replace(/(?<![\p{L}\d])\+?\d[\d,]*(?:[.\u2013-]\d+)*[%KMBW]?(?![\p{L}\d])/gu, (m) => `<span class="n">${m}</span>`);
  });
  const result = out.join("");
  const link = '<link rel="stylesheet" href="/rates/card.css">\n';
  return result.replace(link, link + style);
}

// h5 only. Same Inter rule as a8, kept on this page after the Arabic switch,
// with phone and email links held on one line at a narrow footer.
function h5NumberFont(html) {
  const style = `<style>
@font-face{font-family:"Inter";font-style:normal;font-weight:700;font-display:swap;src:url("/rates/fonts/inter-700.woff2") format("woff2")}
@font-face{font-family:"Inter";font-style:normal;font-weight:800;font-display:swap;src:url("/rates/fonts/inter-800.woff2") format("woff2")}
.price-main,.figure,.count,.bar-val,.reel-views,.num,.cur,.n,
html[dir="rtl"] .sheet.showcase .count,
html[dir="rtl"] .sheet.showcase .figure,
html[dir="rtl"] .sheet.showcase .price-main,
html[dir="rtl"] .sheet.showcase .bar-val,
html[dir="rtl"] .sheet.showcase .reel-views,
html[dir="rtl"] .sheet.showcase .num,
html[dir="rtl"] .sheet.showcase .cur,
html[dir="rtl"] .n{font-family:"Inter",sans-serif!important;font-weight:700!important;font-style:normal!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum" 1,"lnum" 1}
.n{letter-spacing:0}
html[dir="rtl"] .n{direction:ltr;unicode-bidi:isolate}
a[href^="tel:"],a[href^="mailto:"]{white-space:nowrap}
@media (max-width:860px){
  .foot{grid-template-columns:minmax(0,1fr) repeat(4,max-content);column-gap:10px;row-gap:12px}
  .foot .contact a{font-size:13px}
}
</style>
`;
  const parts = html.split(/(<[^>]+>)/);
  let inSkip = 0;
  const out = parts.map((part) => {
    if (part.startsWith("<")) {
      if (/^<(script|style)\b/i.test(part)) inSkip++;
      else if (/^<\/(script|style)>/i.test(part)) inSkip = Math.max(0, inSkip - 1);
      return part;
    }
    if (inSkip || !/\d/.test(part)) return part;
    return part.replace(/(?<![\p{L}\d])\+?\d[\d,]*(?:[.\u2013-]\d+)*[%KMBW]?(?![\p{L}\d])/gu, (m) => `<span class="n">${m}</span>`);
  });
  const result = out.join("");
  const link = '<link rel="stylesheet" href="/rates/card.css">\n';
  return result.replace(link, link + style);
}

const slugs = new Set();
for (const page of config.pages) {
  if (page.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug)) {
    throw new Error("Slug must be lowercase letters, numbers, and hyphens: " + page.slug);
  }
  if (reserved.has(page.slug)) throw new Error("Reserved slug: " + page.slug);
  slugs.add(page.slug);
  const dir = page.slug ? path.join(root, page.slug) : root;
  fs.mkdirSync(dir, { recursive: true });
  let html = page.layout === "showcase" ? renderShowcase(page) : render(page);
  if (page.slug === "a8") html = a8NumberFont(html);
  if (page.slug === "h5") html = h5NumberFont(html);
  fs.writeFileSync(path.join(dir, "index.html"), html);
  console.log("wrote", page.slug ? `/rates/${page.slug}` : "/rates");
}

for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || reserved.has(entry.name) || slugs.has(entry.name)) continue;
  const index = path.join(root, entry.name, "index.html");
  if (fs.existsSync(index)) fs.rmSync(path.join(root, entry.name), { recursive: true });
}

renderMediaKit();
