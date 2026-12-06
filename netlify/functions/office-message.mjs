import { getStore } from "@netlify/blobs";
import roster from "../../office-a14777803c/bots.json" with { type: "json" };
import { requireOffice } from "../lib/office-auth.mjs";
import { appendThread } from "../lib/office-thread.mjs";

const STORE = "office";
const IDS = new Set((roster.bots || []).map((bot) => bot.id));

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

function envGet(name) {
  try {
    if (typeof Netlify !== "undefined" && Netlify.env && Netlify.env.get) {
      const value = Netlify.env.get(name);
      if (value) return value;
    }
  } catch (error) {
    /* tests */
  }
  return (typeof process !== "undefined" && process.env && process.env[name]) || "";
}

function hookSuffix(botId) {
  return String(botId).replace(/-/g, "_").toUpperCase();
}

export function replyInstructions(botId, messageId) {
  return "Append a reply to Netlify Blobs store \"office\", key \"thread:" + botId + "\", as {id, from:\"bot\", text, at, replyTo:\"" + messageId + "\"}. From this repo: node office-a14777803c/scripts/reply.mjs " + botId + " " + messageId + " \"your reply\"";
}

async function saveMessage(store, key, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await store.getWithMetadata(key, { type: "json" });
    const next = appendThread(current && current.data, message);
    const options = current && current.etag ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
    const result = await store.setJSON(key, next, options);
    if (result && result.modified) return next;
  }
  throw new Error("conflict");
}

export default async function handler(request) {
  if (!request || request.method !== "POST") return json({ error: "method" }, 405);
  const denied = await requireOffice(request);
  if (denied) return denied;
  let body = {};
  try {
    body = await request.json();
  } catch (error) {
    return json({ error: "body" }, 400);
  }
  const botId = body && typeof body.botId === "string" ? body.botId : "";
  const text = body && typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
  if (!IDS.has(botId)) return json({ error: "bot" }, 404);
  if (!text) return json({ error: "text" }, 400);
  const message = {
    id: crypto.randomUUID(),
    from: "marwan",
    text: text,
    at: new Date().toISOString()
  };
  let store;
  try {
    store = getStore({ name: STORE, consistency: "strong" });
    await saveMessage(store, "thread:" + botId, message);
  } catch (error) {
    return json({ error: "unavailable" }, 500);
  }
  const url = envGet("OFFICE_HOOK_" + hookSuffix(botId));
  const key = envGet("OFFICE_HOOK_KEY_" + hookSuffix(botId));
  if (!url || !/^https:\/\//i.test(url)) return json({ queued: true, delivered: false, id: message.id }, 200);
  let delivered = false;
  try {
    const headers = { "content-type": "application/json" };
    if (key) headers.authorization = "Bearer " + key;
    const hook = await fetch(url, {
      method: "POST",
      headers: headers,
      body: JSON.stringify({
        botId: botId,
        messageId: message.id,
        text: text,
        replyInstructions: replyInstructions(botId, message.id)
      })
    });
    delivered = hook.ok;
  } catch (error) {
    delivered = false;
  }
  return json({ queued: true, delivered: delivered, id: message.id }, 200);
}

export const config = {
  path: "/api/office-message",
  method: ["POST"],
  rateLimit: {
    action: "rate_limit",
    windowLimit: 30,
    windowSize: 60,
    aggregateBy: ["ip"]
  }
};
