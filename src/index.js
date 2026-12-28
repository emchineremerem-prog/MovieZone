const TMDB_API = "https://api.themoviedb.org/3";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      if (request.method !== "GET") {
        return Response.json({ error: "Method not allowed" }, { status: 405 });
      }
      if (!env.TMDB_API_KEY) {
        return Response.json(
          { error: "MovieZone is being configured. Please try again shortly." },
          { status: 503, headers: { "Cache-Control": "no-store" } }
        );
      }

      const tmdbPath = url.pathname.slice(4);
      if (!/^\/(trending|movie|tv|search|discover)(\/|$)/.test(tmdbPath)) {
        return Response.json({ error: "Unsupported API endpoint" }, { status: 404 });
      }

      const upstream = new URL(TMDB_API + tmdbPath);
      upstream.search = url.search;
      const response = await fetch(upstream, {
        headers: {
          Authorization: "Bearer " + env.TMDB_API_KEY,
          Accept: "application/json"
        }
      });

      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "public, max-age=120, s-maxage=300");
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
    }

    return env.ASSETS.fetch(request);
  }
};
