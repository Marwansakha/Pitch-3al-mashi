import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "startups/index.html"), "utf8");
const readme = fs.readFileSync(path.join(root, "startups/README.md"), "utf8");
const data = JSON.parse(fs.readFileSync(path.join(root, "startups/data.json"), "utf8"));
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");

assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
assert.match(html, /src="\/js\/track\.js"/);
assert.match(html, /src="\/links\/marwan\.jpg"/);
assert.match(html, /src="\/startups\/pef-logo\.png"/);
assert.match(html, /p3m-lang/);
assert.match(html, /\/startups\/data\.json/);
assert.match(html, /return startupsOf\(type\)\.length > 0/);
assert.match(html, /فرصة موصى بها/);
assert.match(html, /فرصة ممتازة: تراكشن قوي، مؤسسين أكفاء وتقييم معقول/);
assert.match(html, /شركة ناشئة في مرحلة التوسع/);
assert.equal(html.includes("فرصة استثمارية من الفئة A"), false);
assert.equal(html.includes("شركة كبيرة بإمكانيات عالية"), false);
assert.equal(html.includes("A-class"), false);
assert.equal(html.includes("High-potential"), false);
assert.match(html, /شركات كبيرة جمعت جولات استثمار، راسخة وعندها مجال تكبر/);
assert.match(html, /شركة ناشئة بتكبر/);
assert.match(html, /فرصة جيدة، الشركة بتكبر وتستاهل المتابعة/);
assert.match(html, /صغيرة بس بإمكانيات عالية/);
assert.match(html, /شركة صغيرة وأرقامها ببدايتها، بس المؤسس قوي والسوق كبير/);
assert.match(html, /مرحلة مبكرة/);
assert.match(html, /ببداياتها وممكن يكون إلها مستقبل/);
assert.match(html, /Big: "كبيرة", Growing: "بتكبر", Small: "صغيرة", Early: "مبكرة"/);
assert.match(html, /شاهد الحلقة/);
assert.match(html, /Watch the episode/);
assert.equal(html.includes("شاهد على "), false);
assert.equal(html.includes("Watch on Pitch 3al Mashi"), false);
assert.equal(html.includes("startup.episode"), false);
assert.equal(html.includes("Not for investment"), false);
assert.equal(/diligence|as stated|العناية|حسب المؤسس/i.test(html), false);
assert.equal(/diligence|as stated|العناية|حسب المؤسس/i.test(readme), false);
assert.match(readme, /data\.json/);
assert.match(toml, /from = "\/startups"/);
assert.match(toml, /to = "\/startups\/index\.html"/);
assert.match(toml, /for = "\/startups"[\s\S]*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/startups\/"[\s\S]*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/startups\/\*"[\s\S]*X-Robots-Tag = "noindex, nofollow"/);
assert.equal(sitemap.includes("/startups"), false);
assert.equal(sitemap.includes("startups"), false);

for (const file of [
  "index.html",
  "links/index.html",
  "grok-workshop/index.html",
  "grok-workshop/register/index.html",
  "grok-workshop/thanks/index.html",
  "mirofish-howto/index.html",
  "robots.txt",
]) {
  const text = fs.readFileSync(path.join(root, file), "utf8");
  assert.equal(text.includes("/startups"), false, file + " links to /startups");
  assert.equal(text.includes("startups/"), false, file + " links to startups/");
}

const counts = {};
for (const startup of data.startups) counts[startup.opportunity_type] = (counts[startup.opportunity_type] || 0) + 1;
assert.equal(data.startups.length, 23);
for (const type of data.types) assert.equal(counts[type.name] || 0, type.count, type.name);
assert.equal(data.types.find((type) => type.id === "a-class-investment-opportunity").name, "Recommended opportunity");
assert.equal(data.types.find((type) => type.id === "high-potential-big-startup").name, "Scaling startup");
assert.equal(JSON.stringify(data).includes("A-class"), false);
assert.equal(JSON.stringify(data).includes("High-potential"), false);
const countryCounts = {};
for (const startup of data.startups) {
  const key = startup.country || "(none)";
  countryCounts[key] = (countryCounts[key] || 0) + 1;
  if (startup.country && /;| and |live in|sold in|plans for|exports|opening in|team from/.test(startup.country)) {
    throw new Error(startup.id + " still has a multi-country value");
  }
}
assert.deepEqual(countryCounts, { Jordan: 14, UAE: 2, UK: 2, "Saudi Arabia": 3, Qatar: 1, "(none)": 1 });
assert.equal(data.types.find((type) => type.id === "early-watch").count, 0);
assert.equal(data.types.some((type) => /not for investment/i.test(type.name)), false);

const mada = data.startups.find((startup) => startup.id === "mada");
assert.equal(mada.traction, "21M+ JOD of purchases financed; valuation $50M+");
assert.equal(mada.funding, "Raising a $5M seed round now; said investors who come through Marwan get special terms");
assert.equal(mada.sector_ar, "تقنيات مالية (اشترِ الآن وادفع لاحقاً)");
assert.equal(mada.country_ar, "الأردن");
assert.equal(mada.stage_ar, "توسّع (أكثر من دولة أو جمعوا استثمار)");
assert.equal(mada.traction_ar, "تمويل مشتريات بقيمة أكثر من 21 مليون دينار؛ التقييم أكثر من 50 مليون دولار");
assert.equal(mada.funding_ar, "بجمعوا حالياً جولة Seed بقيمة 5 مليون دولار، والمستثمرين اللي بيجوا عن طريق مروان إلهم شروط خاصة");
assert.match(html, /localized\(startup, "sector"\)/);
assert.match(html, /localized\(startup, "country"\)/);
assert.match(html, /localized\(startup, "stage"\)/);
assert.match(html, /localized\(startup, "traction"\)/);
assert.match(html, /localized\(startup, "funding"\)/);
assert.match(html, /field \+ "_ar"/);
assert.equal(mada.founders[1].linkedin, null);

const genskin = data.startups.find((startup) => startup.id === "genskin");
assert.equal(genskin.website, null);
assert.equal(genskin.app_url, "https://apps.apple.com/us/app/genskin/id6739266712");

const noSite = data.startups.filter((startup) => !startup.website).map((startup) => startup.id);
assert.deepEqual(noSite, ["genskin"]);

const noLinkedIn = data.startups
  .filter((startup) => startup.founders.every((founder) => !founder.linkedin))
  .map((startup) => startup.id);
assert.deepEqual(noLinkedIn, ["bridge", "madeed", "b-bronze", "fundingfactory"]);

console.log("startups tests passed (" + data.startups.length + " startups)");
