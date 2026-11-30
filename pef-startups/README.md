# Startups directory

The page at `/pef-startups` reads `data.json` in this folder after the visitor unlocks it. English is the default. The language toggle uses the same `p3m-lang` save as the rest of the site, and a first visit does not write that save. `?lang=ar` opens the page in Arabic.

To regenerate the directory, replace `data.json` with a new export. Keep the same shape: `generated_at`, `source_sheet`, `types`, and `startups`. No HTML edit is required. Types with no startups stay hidden.

The partner mark is `pef-logo.png` in this folder.

The page is unlisted. It is not in the nav or the sitemap, and Netlify sends `X-Robots-Tag: noindex, nofollow` for `/pef-startups` and everything under it. `/startups` and `/startups/*` redirect to this directory. A browser password check runs before `data.json` is fetched. A flag in localStorage skips that check on a later visit.
