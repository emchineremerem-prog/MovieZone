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

    // Authorised full-length playback sources are configured as JSON in the
    // LEGAL_FILM_SOURCES Worker secret. Keys use "movie:<TMDB id>" or
    // "tv:<TMDB id>". Never infer streaming rights from TMDB metadata.
    const playbackMatch = url.pathname.match(/^\\/api\\/playback\\/(movie|tv)\\/(\\d+)$/);
    if (playbackMatch) {
      if (request.method !== "GET") {
        return json({ error: "Method not allowed." }, 405, { allow: "GET" });
      }
      if (!env.LEGAL_FILM_SOURCES) {
        return json({ error: "No authorised playback sources are configured yet." }, 404);
      }
      let sources;
      try {
        sources = JSON.parse(env.LEGAL_FILM_SOURCES);
      } catch {
        return json({ error: "The authorised playback source configuration is invalid JSON." }, 500);
      }
      const key = playbackMatch[1] + ":" + playbackMatch[2];
      const source = sources && typeof sources === "object" ? sources[key] : null;
      if (!source || source.rightsConfirmed !== true || typeof source.license !== "string" || !source.license.trim()) {
        return json({ error: "No authorised full-length video source is configured for this title." }, 404);
      }
      if (source.type === "cloudflare_stream" && typeof source.playbackId === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(source.playbackId)) {
        return json({ type: "cloudflare_stream", playbackId: source.playbackId, license: source.license, rightsConfirmed: true }, 200, { "cache-control": "no-store" });
      }
      if (source.type === "file" && typeof source.url === "string") {
        let mediaUrl;
        try { mediaUrl = new URL(source.url); } catch { return json({ error: "The configured video URL is invalid." }, 500); }
        if (mediaUrl.protocol !== "https:") return json({ error: "Video sources must use HTTPS." }, 500);
        return json({ type: "file", url: mediaUrl.toString(), license: source.license, rightsConfirmed: true }, 200, { "cache-control": "no-store" });
      }
      return json({ error: "The configured playback source type is unsupported." }, 500);
    }

    if (url.pathname === API_PREFIX || url.pathname.startsWith(API_PREFIX + "/")) {
      if (request.method !== "GET") {
        return json({ error: "Method not allowed." }, 405, { allow: "GET" });
      }

      // Use the secret already configured on this Worker. Prefer a TMDB v4
      // read token; also support a v3 API key without exposing either to visitors.
      const credential = env.TMDB_API_READ_ACCESS_TOKEN || env.TMDB_API_KEY;
      if (!credential) {
        return json({ error: "MovieZone's TMDB connection is not configured." }, 503);
      }

      const tmdbPath = url.pathname.slice(API_PREFIX.length);
      if (!tmdbPath.startsWith("/") || tmdbPath.includes("..") || tmdbPath.includes("\\\\")) {
        return json({ error: "Invalid TMDB API path." }, 400);
      }

      const upstream = new URL(TMDB_ORIGIN + tmdbPath);
      for (const [key, value] of url.searchParams) {
        if (key.toLowerCase() !== "api_key") upstream.searchParams.append(key, value);
      }

      const isV4ReadToken = credential.split(".").length === 3;
      const headers = { accept: "application/json" };
      if (isV4ReadToken) {
        headers.authorization = `Bearer ${credential}`;
      } else {
        upstream.searchParams.set("api_key", credential);
      }

      try {
        const response = await fetch(upstream.toString(), { method: "GET", headers });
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

    // All non-API requests (homepage, CSS, and JavaScript) come from the
    // Worker Static Assets binding configured in wrangler.jsonc.
    if (!env.ASSETS) return json({ error: "MovieZone static assets are not configured." }, 500);
    // Serve the static asset exactly as uploaded. Do not rewrite app.js or
    // inject page CSS here: the client-side player must reach the browser intact.
    const assetResponse = await env.ASSETS.fetch(request);
    const assetHeaders = new Headers(assetResponse.headers);
    assetHeaders.delete("content-length");
    assetHeaders.delete("content-encoding");
    assetHeaders.delete("etag");
    const contentType = assetHeaders.get("content-type") || "";
    const mediaType = contentType.split(";")[0].trim().toLowerCase();
    const isText = mediaType.startsWith("text/") ||
      mediaType === "application/javascript" ||
      mediaType === "application/json" ||
      mediaType === "application/xml" ||
      mediaType === "image/svg+xml";
    if (isText && !/\bcharset\s*=/i.test(contentType)) {
      assetHeaders.set("content-type", contentType + "; charset=utf-8");
    }
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers: assetHeaders,
    });
  },
};
