# Bot office

Characters are from the Ultimate Animated Character pack by [Quaternius](https://quaternius.com), CC0 1.0. The character files in `models/` are meshopt-compressed. Desks, chairs, screens, plants, lamps, the bookcase, the coffee machine, and rugs are from the [Furniture Kit](https://kenney.nl/assets/furniture-kit) by Kenney, CC0 1.0. The photo view uses a generated office render stored as `room.jpg` with 2× JPEG, WebP, and AVIF copies.

The main view is a light isometric room. **Photo** in the view toggle shows the cutaway. If WebGL is missing, the photo is the view.

Private floor at `/office-a14777803c/`. It is not linked from the rest of the site, not listed in the sitemap, and sends `noindex,nofollow`.

The default view is the 3D room. **Photo** keeps the cutaway, and each bot is a pin on that image. `bots.json` is the roster and the seed status. `pins.json` is where each pin sits, in percent of the image. A status of `needs-you` counts toward the attention pill.

The page, the images, and every `/api/office-*` route ask for a passcode. Set these environment variables on the site (scope includes Functions and Edge):

| Variable | Purpose |
| --- | --- |
| `OFFICE_PASSCODE` | The passcode. If this is unset, every request is denied. |
| `OFFICE_COOKIE_SECRET` | Signs the 30-day cookie. If unset, it is derived from the passcode. |
| `OFFICE_HOOK_<ID>` | Optional HTTPS webhook for one bot. `<ID>` is the bot id in uppercase with hyphens turned into underscores. |
| `OFFICE_HOOK_KEY_<ID>` | Sent as `Authorization: Bearer …` when that webhook is called. |
| `NETLIFY_AUTH_TOKEN` | Used only by the reply script below. Do not put this in the site build. |

A session cookie is `HttpOnly`, `Secure`, `SameSite=Strict`, and lasts 30 days. Wrong passcodes are rate-limited.

Zoe (`6d6c1ce3-5f74-49ad-9cb2-9d6758316444`) always shows the status **Private**. Her chat still accepts messages.

## Live status

`GET /api/office-status` reads Netlify Blobs and returns JSON. It does not write.

| | |
| --- | --- |
| Store | `office` (site-wide, shared by production and every deploy preview) |
| Key | `status` |
| Read | Strong consistency, default region (`us-east-2`). Do not pass a different `region` on write, or this reader will not see the object. |

```json
{
  "9111d359-b056-483e-af19-a2efcdf25354": {
    "status": "Shipped the rate card Featured section",
    "state": "working",
    "updatedAt": "2026-12-06T16:00:00.000Z"
  }
}
```

`state` is `working` or `idle`. `updatedAt` is ISO-8601 and is shown in Amman time. Bots left out of the map keep the seed line in `bots.json`.

Write the whole map in one call. From a linked site:

```bash
netlify blobs:set office status --input ./status.json
```

Or from a script, with `NETLIFY_AUTH_TOKEN` set and not printed:

```js
import { getStore } from "@netlify/blobs";

const store = getStore({
  name: "office",
  siteID: process.env.NETLIFY_SITE_ID || "c065d51a-130f-4cc6-9c4c-cbb863bd2e9f",
  token: process.env.NETLIFY_AUTH_TOKEN,
  consistency: "strong"
});
await store.setJSON("status", payload);
```

That site id is loquacious-cobbler-451547. A write from a deploy preview changes the same store production reads.

## Threads

`POST /api/office-message` with `{ "botId", "text" }` appends `{ id, from: "marwan", text, at }` to the key `thread:<botId>`:

```json
{ "messages": [ { "id": "…", "from": "marwan", "text": "Hello", "at": "2026-12-06T16:00:00.000Z" } ] }
```

If `OFFICE_HOOK_<ID>` is an `https://` URL, the message is forwarded as `{ botId, messageId, text, replyInstructions }` with `Authorization: Bearer` taken from `OFFICE_HOOK_KEY_<ID>`. When that variable is missing, the response is `{ "queued": true, "delivered": false }` and the page says the bot is not connected yet.

`GET /api/office-thread?botId=` returns the same object. The open panel polls it every 5 seconds.

A bot reply is a message with `from` set to `"bot"` and `replyTo` set to the message id. This script writes one. It needs `NETLIFY_AUTH_TOKEN` and uses site `c065d51a-130f-4cc6-9c4c-cbb863bd2e9f` (loquacious-cobbler-451547) unless `NETLIFY_SITE_ID` is set.

```bash
node office-a14777803c/scripts/reply.mjs <botId> <messageId> "The reply text"
```
