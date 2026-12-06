import { getStore } from "@netlify/blobs";
import path from "node:path";
import { appendThread, botReply } from "../../netlify/lib/office-thread.mjs";

const SITE_ID = process.env.NETLIFY_SITE_ID || "c065d51a-130f-4cc6-9c4c-cbb863bd2e9f";
const STORE = "office";

export async function writeReply(store, botId, messageId, text) {
  const key = "thread:" + botId;
  const current = await store.getWithMetadata(key, { type: "json" });
  const next = appendThread(current && current.data, botReply(text, messageId));
  const options = current && current.etag ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
  const result = await store.setJSON(key, next, options);
  if (!result || !result.modified) throw new Error("The thread changed while writing. Run the reply again.");
  return next;
}

async function main() {
  const botId = process.argv[2];
  const messageId = process.argv[3];
  const text = process.argv.slice(4).join(" ").trim();
  if (!botId || !messageId || !text) {
    console.error("Usage: node office-a14777803c/scripts/reply.mjs <botId> <messageId> <text>");
    process.exit(1);
  }
  const token = process.env.NETLIFY_AUTH_TOKEN;
  if (!token) {
    console.error("NETLIFY_AUTH_TOKEN is not set");
    process.exit(1);
  }
  const store = getStore({
    name: STORE,
    siteID: SITE_ID,
    token: token,
    consistency: "strong"
  });
  await writeReply(store, botId, messageId, text);
  console.log("Replied on thread:" + botId);
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (invoked) main();
