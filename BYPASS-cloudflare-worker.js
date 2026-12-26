/**
 * Cloudflare Worker — DNS/AdBlock bypass (first-party proxy)
 * Deploy sebagai Worker, route:
 *   yourdomain.com/cdn/*  → this worker
 *
 * Atau di CF Pages: taruh file ini sebagai functions/cdn/[[path]].js
 * (sesuaikan path mapping di bawah)
 */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    const map = {
      "/cdn/pu": "https://accountut.com/1/85b5c2fe6104b465c6e6f5bb4deb3a22",
      "/cdn/sb": "https://bellnewyork.org/14/2006c7c18b1bd25a644a2f8799d58457",
      "/cdn/sm": "https://asiafilm.org/4/ec8887add33b3b61bb14fe98134465e5",
    };

    const target = map[path];
    if (!target) {
      return new Response("not found", { status: 404 });
    }

    // teruskan query string (penting untuk smartlink tracking)
    const dest = new URL(target);
    url.searchParams.forEach((v, k) => dest.searchParams.set(k, v));

    const headers = new Headers(request.headers);
    // Host harus domain origin iklan
    const host = dest.hostname;
    headers.set("Host", host);
    headers.set("Referer", dest.origin + "/");
    // hapus header CF yang bisa bikin origin aneh
    headers.delete("cf-connecting-ip");
    headers.delete("cf-ray");
    headers.delete("x-forwarded-proto");
    headers.delete("x-real-ip");

    const init = {
      method: request.method,
      headers,
      redirect: "follow",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
    }

    const upstream = await fetch(dest.toString(), init);
    const out = new Response(upstream.body, upstream);

    // longgarkan supaya bisa di-load sebagai script dari origin kamu
    out.headers.set("Access-Control-Allow-Origin", "*");
    out.headers.set("Cache-Control", "no-store");
    out.headers.delete("content-security-policy");
    out.headers.delete("x-frame-options");
    out.headers.delete("x-content-type-options");

    return out;
  },
};
