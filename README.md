# Sub 3-coach

Träningsappen för Stockholm Marathon 2027 som egen webbapp (PWA).

- `public/` appen: `index.html`, `plan.json` (planens enda källa), ikoner, manifest, service worker
- `src/worker.js` liten Cloudflare Worker som byter Strava-koder mot tokens. Client secret ligger bara här, som hemlighet.
- `wrangler.jsonc` Cloudflare-inställningar

Hemligheter i Cloudflare (Settings → Variables and Secrets, typ Secret):
`STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`

Ändra planen: redigera `public/plan.json` och höj `version`. Cloudflare publicerar automatiskt vid push.
