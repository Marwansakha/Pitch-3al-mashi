import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "pef-startups/index.html"), "utf8");
const readme = fs.readFileSync(path.join(root, "pef-startups/README.md"), "utf8");
const data = JSON.parse(fs.readFileSync(path.join(root, "pef-startups/data.json"), "utf8"));
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");

assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
assert.match(html, /src="\/js\/track\.js"/);
assert.match(html, /src="\/links\/marwan\.jpg"/);
assert.match(html, /src="\/pef-startups\/pef-logo\.png"/);
assert.match(html, /<html lang="en" dir="ltr">/);
assert.match(html, /<title>Pitch على الماشي startups \| Marwan Abu Sakha<\/title>/);
assert.match(html, /<span class="en">العربية<\/span>/);
assert.match(html, /if \(l === "ar"\)/);
assert.match(html, /else setLang\("en", false\)/);
assert.match(html, /p3m-lang/);
assert.equal((html.match(/فرصة مختارة/g) || []).length, 1);
assert.equal(html.includes("موصى بها"), false);
assert.match(html, /\/pef-startups\/data\.json/);
assert.match(html, /\/pef-startups\/media\/logos\//);
assert.match(html, /\/pef-startups\/media\/episodes\//);
assert.equal(html.includes("/startups/"), false);
assert.equal(html.includes("https://marwandoesai.com/startups"), false);
assert.match(html, /https:\/\/marwandoesai\.com\/pef-startups/);
assert.match(html, /id="gate"/);
assert.match(html, /id="directoryApp" hidden/);
assert.match(html, /id="gatePass"/);
assert.match(html, /crypto\.subtle\.digest\("SHA-256"/);
assert.match(html, /4a0db70f58b0d6574b36a4b85a0608f6b86af7798abe6a2a6e5536539c393258/);
assert.match(html, /pef-startups-open/);
assert.match(html, /URLSearchParams\(location\.search\)\.get\("k"\)/);
assert.match(html, /searchParams\.delete\("k"\)/);
assert.match(html, /history\.replaceState/);
assert.match(html, /if \(!state\.data\) load\(\)/);
assert.equal((html.match(/\bload\(\)/g) || []).length, 2);
assert.equal(/^\s*load\(\);\s*$/m.test(html), false);
assert.match(html, /return startupsOf\(type\)\.length > 0/);
assert.match(html, /فرصة مختارة/);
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
assert.match(toml, /from = "\/startups"\n\s*to = "\/pef-startups\/"\n\s*status = 301\n\s*force = true/);
assert.match(toml, /from = "\/startups\/"\n\s*to = "\/pef-startups\/"\n\s*status = 301\n\s*force = true/);
assert.match(toml, /from = "\/startups\/\*"\n\s*to = "\/pef-startups\/:splat"\n\s*status = 301\n\s*force = true/);
assert.match(toml, /from = "\/pef-startups"\n\s*to = "\/pef-startups\/index\.html"\n\s*status = 200/);
assert.match(toml, /for = "\/pef-startups"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/pef-startups\/"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/pef-startups\/\*"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.equal(sitemap.includes("/startups"), false);
assert.equal(sitemap.includes("startups"), false);
assert.equal(sitemap.includes("pef-startups"), false);
assert.equal(fs.existsSync(path.join(root, "startups")), false);
assert.equal(fs.existsSync(path.join(root, "pef-startups/pef-logo.png")), true);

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
  assert.equal(fs.existsSync(path.join(root, "pef-startups/media/logos/" + startup.id + ".png")), true, startup.id + " logo");
  assert.equal(fs.existsSync(path.join(root, "pef-startups/media/episodes/" + startup.id + ".webp")), true, startup.id + " episode");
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
