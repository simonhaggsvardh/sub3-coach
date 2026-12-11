// Sub 3-coach: liten server för Strava.
// Client secret finns bara här (som hemlighet i Cloudflare), aldrig i appen.
// Secrets i Cloudflare: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET

const STRAVA = "https://www.strava.com";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

// Skicka bara tillbaka det appen behöver
const slim = (t) => ({
  access_token: t.access_token,
  refresh_token: t.refresh_token,
  expires_at: t.expires_at,
  athlete: t.athlete ? { id: t.athlete.id, firstname: t.athlete.firstname } : undefined,
});

async function tokenCall(env, params) {
  const r = await fetch(STRAVA + "/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: String(env.STRAVA_CLIENT_ID).trim(),
      client_secret: String(env.STRAVA_CLIENT_SECRET).trim(),
      ...params,
    }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) return json({ error: t.message || "strava_error" }, 400);
  return json(slim(t));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);

    // Bara anrop från appen själv
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "forbidden" }, 403);
    const missing = ["STRAVA_CLIENT_ID", "STRAVA_CLIENT_SECRET"].filter((k) => !env[k]);
    if (missing.length) {
      const found = Object.keys(env).filter((k) => k !== "ASSETS").join(", ") || "inga";
      return json({ error: `Saknas i Cloudflare: ${missing.join(", ")}. Workern ser: ${found}` }, 500);
    }

    if (url.pathname === "/api/config") return json({ client_id: String(env.STRAVA_CLIENT_ID).trim() });

    if (url.pathname === "/api/token" && req.method === "POST") {
      const { code } = await req.json().catch(() => ({}));
      if (!code || typeof code !== "string") return json({ error: "code saknas" }, 400);
      return tokenCall(env, { code, grant_type: "authorization_code" });
    }

    if (url.pathname === "/api/refresh" && req.method === "POST") {
      const { refresh_token } = await req.json().catch(() => ({}));
      if (!refresh_token || typeof refresh_token !== "string") return json({ error: "token saknas" }, 400);
      return tokenCall(env, { refresh_token, grant_type: "refresh_token" });
    }

    if (url.pathname === "/api/activities" && req.method === "GET") {
      const auth = req.headers.get("authorization") || "";
      const after = parseInt(url.searchParams.get("after") || "0", 10) || 0;
      const r = await fetch(`${STRAVA}/api/v3/athlete/activities?per_page=100&after=${after}`, {
        headers: { authorization: auth },
      });
      const body = await r.text();
      return new Response(body, {
        status: r.status,
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }

    return json({ error: "not_found" }, 404);
  },
};
