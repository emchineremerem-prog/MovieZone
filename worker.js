const TMDB_ORIGIN = "https://api.themoviedb.org/3";
const API_PREFIX = "/api/tmdb";

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === API_PREFIX || url.pathname.startsWith(API_PREFIX + "/")) {
      if (request.method !== "GET") {
        return json({ error: "Method not allowed." }, 405, { allow: "GET" });
      }

      // TMDB Read Access Tokens must be sent as Bearer credentials.
      const token = env.TMDB_API_READ_ACCESS_TOKEN;
      if (!token) {
        return json({
          error: "MovieZone is not configured. Add the TMDB_API_READ_ACCESS_TOKEN secret to this Cloudflare Worker.",
        }, 503);
      }

      const tmdbPath = url.pathname.slice(API_PREFIX.length);
      if (!tmdbPath.startsWith("/") || tmdbPath.includes("..") || tmdbPath.includes("\\")) {
        return json({ error: "Invalid TMDB API path." }, 400);
      }

      const upstream = new URL(TMDB_ORIGIN + tmdbPath);
      for (const [key, value] of url.searchParams) {
        // Never forward API credentials supplied by a browser.
        if (key.toLowerCase() !== "api_key") upstream.searchParams.append(key, value);
      }

      try {
        const response = await fetch(upstream.toString(), {
          method: "GET",
          headers: {
            accept: "application/json",
            authorization: `Bearer ${token}`,
          },
        });
        const body = await response.text();
        return new Response(body, {
          status: response.status,
          headers: {
            "content-type": response.headers.get("content-type") || "application/json; charset=utf-8",
            "cache-control": response.ok ? "public, max-age=300, s-maxage=300" : "no-store",
            "x-content-type-options": "nosniff",
          },
        });
      } catch {
        return json({ error: "MovieZone could not reach TMDB. Please try again." }, 502);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
