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
    const assetResponse = await env.ASSETS.fetch(request);
    const assetHeaders = new Headers(assetResponse.headers);
    assetHeaders.delete("content-length");
    assetHeaders.delete("content-encoding");
    assetHeaders.delete("etag");
    const contentType = assetHeaders.get("content-type") || "";
    const assetPath = url.pathname;

    // MovieZone is catalogue-only: block embedded movie/trailer playback.
    if (assetPath === "/app.js" && assetResponse.ok) {
      let source = await assetResponse.text();
      source = source.replace(
        "function play(name,key){$('#playerTitle').textContent=name+' — Trailer';$('#trailerFrame').src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(key)+'?autoplay=1&rel=0';$('#openYoutube').onclick=()=>window.open('https://www.youtube.com/watch?v='+encodeURIComponent(key),'_blank','noopener');$('#playerModal').showModal();}",
        "function play(){return;}"
      );
      source = source.replace(
        /  const legalFilm=\(!tv&&LEGAL_FILM_SOURCES\[String\(m\.id\)\]\)\|\|null;[\s\S]*?\n  }\n/,
        ""
      );
      return new Response(source, {status: assetResponse.status, headers: assetHeaders});
    }
    if (assetPath === "/" || assetPath === "/index.html") {
      let page = await assetResponse.text();
      page = page.replace(
        "</head>",
        '<style>#heroTrailer,.detail-trailer,.poster-play,[data-detail-action="trailer"],#playerModal{display:none!important}</style></head>'
      );
      return new Response(page, {status: assetResponse.status, headers: assetHeaders});
    }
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
