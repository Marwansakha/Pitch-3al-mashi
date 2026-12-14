import { getStore } from "@netlify/blobs";
import roster from "../../office-a14777803c/bots.json" with { type: "json" };
import { requireOffice } from "../lib/office-auth.mjs";
import { emptyThread } from "../lib/office-thread.mjs";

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

export default async function handler(request) {
  if (!request || request.method !== "GET") return json({ error: "method" }, 405);
  const denied = await requireOffice(request);
  if (denied) return denied;
  const botId = new URL(request.url).searchParams.get("botId") || "";
  if (!IDS.has(botId)) return json({ error: "bot" }, 404);
  try {
    const store = getStore({ name: STORE, consistency: "strong" });
    const data = await store.get("thread:" + botId, { type: "json" });
    const thread = data && Array.isArray(data.messages) ? data : emptyThread();
    return json(thread, 200);
  } catch (error) {
    return json({ error: "unavailable" }, 500);
  }
}

export const config = {
  path: "/api/office-thread",
  method: ["GET"]
};
