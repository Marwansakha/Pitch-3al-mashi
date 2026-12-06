# Bot office

Private floor at `/office-a14777803c/`. It is not linked from the rest of the site, not listed in the sitemap, and sends `noindex,nofollow`.

The page draws one desk per bot from `bots.json`. Those lines are the seed. Every load, and again every 60 seconds, the page asks `GET /api/office-status` and overlays a live line when that bot has one. If the response is empty, missing, or an error, the seed stays on the desk.

Zoe (`6d6c1ce3-5f74-49ad-9cb2-9d6758316444`) always shows the status **Private**. The page and the function both replace any other status text for her id. Her desk does not show a working state.

## Live blob

The function is read-only. It does not write, and there is no write route.

| | |
| --- | --- |
| Store | `office` (site-wide, shared by production and every deploy preview) |
| Key | `status` |
| Read | Strong consistency, default region (`us-east-2`). Do not pass a different `region` on write, or this reader will not see the object. |

The value is a JSON object keyed by bot id. Each value has only:

| Field | Meaning |
| --- | --- |
| `status` | Short line for the speech bubble and the desk panel. Plain text. |
| `state` | `working` or `idle`. Anything else is treated as `idle`. |
| `updatedAt` | ISO-8601 time, such as `2026-12-06T16:00:00.000Z`. Shown as Amman time. |

```json
{
  "9111d359-b056-483e-af19-a2efcdf25354": {
    "status": "Shipped the rate card Featured section",
    "state": "working",
    "updatedAt": "2026-12-06T16:00:00.000Z"
  },
  "b8976cc5-205e-45b4-a553-15f5b6714ba6": {
    "status": "Planning this week's reels",
    "state": "working",
    "updatedAt": "2026-12-06T16:00:00.000Z"
  }
}
```

Bots left out of the map keep the seed line in `bots.json`. `setJSON` replaces the whole key, so send every bot you want to override in one object.

A write from a deploy preview changes the same store the production office reads.

## How to write it

Use a personal access token in `NETLIFY_AUTH_TOKEN`. Do not print the token. The site id is `c065d51a-130f-4cc6-9c4c-cbb863bd2e9f` (override with `NETLIFY_SITE_ID`).

```js
import { getStore } from "@netlify/blobs";
import fs from "node:fs";

const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const store = getStore({
  name: "office",
  siteID: process.env.NETLIFY_SITE_ID || "c065d51a-130f-4cc6-9c4c-cbb863bd2e9f",
  token: process.env.NETLIFY_AUTH_TOKEN,
  consistency: "strong"
});
await store.setJSON("status", payload);
```

From a linked site, the CLI writes the same key. Pass the JSON file with `--input`:

```bash
netlify blobs:set office status --input ./status.json
```

Leave Zoe's status as `"Private"`. If a write includes any other text for her id, `GET /api/office-status` still returns `"Private"` and `state: "idle"`.
