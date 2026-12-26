const MAP = {
  "a.js": "https://accountut.com/1/85b5c2fe6104b465c6e6f5bb4deb3a22",
  "b.js": "https://bellnewyork.org/14/2006c7c18b1bd25a644a2f8799d58457",
};

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const key = parts[1] || "";
  const target = MAP[key];

  if (!target) {
    return new Response("not found", { status: 404 });
  }

  try {
    const upstream = await fetch(target, {
      headers: {
        "User-Agent": context.request.headers.get("User-Agent") || "Mozilla/5.0",
        "Accept": "*/*",
        "Referer": url.origin + "/",
      },
      cf: { cacheTtl: 300, cacheEverything: true },
    });

    const body = await upstream.arrayBuffer();
    const headers = new Headers();
    headers.set("Content-Type", "application/javascript; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=300");
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(body, {
      status: upstream.status,
      headers,
    });
  } catch (e) {
    return new Response("// proxy error", {
      status: 502,
      headers: { "Content-Type": "application/javascript" },
    });
  }
}
