import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseIntake, publicIntake, intakeSubmitted, validIntentId } from "../netlify/functions/lib/intake.mjs";
import { PRODUCT_CATALOG, compactOrderSummary } from "../netlify/functions/lib/ziina-store.mjs";
import { createZiinaIntakeHandler } from "../netlify/functions/ziina-intake.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(root, "grok-workshop/complete-signup/index.html"), "utf8");
const congrats = fs.readFileSync(path.join(root, "grok-workshop/payment-confirmed/index.html"), "utf8");
const admin = fs.readFileSync(path.join(root, "admin-ai4e/index.html"), "utf8");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const checkout = fs.readFileSync(path.join(root, "netlify/functions/ziina-checkout.mjs"), "utf8");

assert.equal(PRODUCT_CATALOG["grok-workshop"].successPath, "/grok-workshop/complete-signup");
assert.equal(PRODUCT_CATALOG["grok-workshop-200usd"].successPath, "/grok-workshop/complete-signup");
assert.match(checkout, /successPath/);
assert.match(page, /<html lang="ar" dir="rtl">/);
assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
assert.match(page, /خطوة وحدة كمان لتكميل تسجيلك/);
assert.match(page, /حتى نظبّط الورشة على احتياجك قد ما نقدر/);
assert.match(page, /id="age"/);
assert.match(page, /id="job"/);
assert.match(page, /id="employees"/);
assert.match(page, /id="useCase"/);
assert.match(page, /id="goal"/);
assert.match(page, /IBM\+Plex\+Sans\+Arabic/);
assert.match(page, /family=Inter:wght@700;800/);
assert.match(page, /font-variant-numeric:tabular-nums/);
assert.match(page, /\/api\/ziina\/verify/);
assert.match(page, /\/api\/ziina\/intake/);
assert.match(page, /intake-form-start/);
assert.match(page, /intake-form-submit/);
assert.match(page, /src="\/js\/track.js"/);
assert.match(page, /payment_intent_id/);
assert.match(congrats, /complete-signup/);
assert.match(congrats, /intakeSubmitted/);
assert.match(admin, /intake\.job/);
assert.match(admin, /Intake: pending/);
assert.match(toml, /from = "\/grok-workshop\/complete-signup"/);
assert.match(toml, /from = "\/api\/ziina\/intake"/);
assert.match(toml, /for = "\/grok-workshop\/complete-signup"[\s\S]*?X-Robots-Tag = "noindex, nofollow"/);

assert.equal(validIntentId("3842314c-d2c1-4110-b545-e46c0e33c10c"), true);
assert.equal(validIntentId("bad id"), false);

const bad = parseIntake({ age: 12, job: "", employees: -1, useCase: "short", goal: "no" });
assert.equal(bad.ok, false);
assert.equal(bad.errors.age, "age");

const good = parseIntake({
  age: "34",
  job: "مدير عمليات",
  employees: "12",
  useCase: "بدي أتمتة تقارير الفريق كل أسبوع",
  goal: "أطلع بمساعد يتابع الإيميلات والمهام"
});
assert.equal(good.ok, true);
assert.equal(good.intake.age, 34);
assert.equal(good.intake.employees, 12);

assert.equal(intakeSubmitted({ intake: { submittedAt: "2026-12-25T00:00:00.000Z" } }), true);
assert.equal(publicIntake({ age: 34, submittedAt: "2026-12-25T00:00:00.000Z" }).age, 34);

const summary = compactOrderSummary({
  paymentIntentId: "abc12345",
  amountFils: 26700,
  intake: { ...good.intake, submittedAt: "2026-12-25T00:00:00.000Z" }
});
assert.equal(summary.intake.job, "مدير عمليات");

function memoryStore(seed) {
  const data = new Map(Object.entries(seed || {}));
  return {
    async get(key) { return data.has(key) ? data.get(key) : null; },
    async setJSON(key, value) { data.set(key, value); }
  };
}

const paidOrder = {
  paymentIntentId: "intent-paid-1",
  status: "completed",
  buyer: { email: "paid@example.com", name: "Paid Buyer" },
  amountFils: 26700
};
const store = memoryStore({
  "orders:intent-paid-1": paidOrder,
  "orders:index": []
});
const handler = createZiinaIntakeHandler({ store });

const missing = await handler(new Request("https://example.com/api/ziina/intake", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ paymentIntentId: "intent-paid-1", age: 20 })
}));
assert.equal(missing.status, 400);

const saved = await handler(new Request("https://example.com/api/ziina/intake", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    paymentIntentId: "intent-paid-1",
    age: 34,
    job: "Founder",
    employees: 8,
    useCase: "Automate weekly client follow-up emails",
    goal: "Leave with a working assistant for the team"
  })
}));
assert.equal(saved.status, 200);
const savedJson = await saved.json();
assert.equal(savedJson.ok, true);
assert.equal(savedJson.intake.employees, 8);

const again = await handler(new Request("https://example.com/api/ziina/intake?payment_intent_id=intent-paid-1"));
const againJson = await again.json();
assert.equal(againJson.intakeSubmitted, true);

const unpaidStore = memoryStore({
  "orders:intent-pending": { paymentIntentId: "intent-pending", status: "pending" }
});
const unpaid = await createZiinaIntakeHandler({ store: unpaidStore })(new Request("https://example.com/api/ziina/intake", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    paymentIntentId: "intent-pending",
    age: 34,
    job: "Founder",
    employees: 8,
    useCase: "Automate weekly client follow-up emails",
    goal: "Leave with a working assistant for the team"
  })
}));
assert.equal(unpaid.status, 409);

console.log("intake checks passed");
