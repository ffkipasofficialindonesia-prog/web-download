/* Pasang class halaman (spa-home / spa-topup / ...) sedetik sebelum konten
   digambar, supaya web langsung tampil saat refresh tanpa nunggu script.js
   dan script iklan/Firebase selesai dimuat. */
// ===== Trending langsung urut sesuai klik terbanyak, tanpa jeda =====
// 1) Urutan terakhir (localStorage) dipasang lewat CSS SEBELUM halaman digambar.
// 2) Di saat yang sama data klik terbaru diambil langsung dari Firebase (REST, tidak
//    nunggu script.js / iklan), lalu urutan dipasang begitu datang dan disimpan untuk
//    kunjungan berikutnya.
// Daftar kunci ini harus sama dengan data-app di #trendGrid (index.html) dan APPS di script.js.
(function () {
  var KEYS = ["ff2020", "ff2022", "mlbeta", "ffkipas", "cekakun", "topup-ff", "topup-ml"];
  var TOP_N = 6, CACHE = "trend_rank_v1";
  var DB = "https://ffkipas-a1e66-default-rtdb.asia-southeast1.firebasedatabase.app/ffkipas_stats/appClicks.json";
  var st = document.createElement("style");
  document.head.appendChild(st);

  function css(c) {
    var out = "";
    KEYS.map(function (k, i) { return { k: k, i: i, n: Number(c && c[k]) || 0 }; })
      .sort(function (a, b) { return b.n - a.n || a.i - b.i; })
      .forEach(function (x, r) {
        var sel = '#trendGrid .trend-item[data-app="' + x.k + '"]';
        out += sel + "{order:" + r + "}";
        if (r >= TOP_N) out += sel + "{display:none}";
      });
    return out;
  }
  function same(a, b) {
    return KEYS.every(function (k) { return (Number(a && a[k]) || 0) === (Number(b && b[k]) || 0); });
  }

  var cur = null;
  try { cur = JSON.parse(localStorage.getItem(CACHE) || "null"); } catch (e) {}
  if (!cur || typeof cur !== "object") cur = null;
  st.textContent = css(cur);

  try {
    fetch(DB, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || typeof d !== "object") return;
        try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) {}
        if (same(d, cur)) return;                 // urutan sama -> tidak ada yang berubah di layar
        cur = d;
        st.textContent = css(d);
        if (window.__trendRender) window.__trendRender(d);   // script.js sudah jalan -> sinkronkan
      })
      .catch(function () {});
  } catch (e) {}
})();

(function () {
  var MAP = {
    "/download": "download", "/topup": "topup",
    "/cekakun": "cekakun", "/cek": "cekakun",
    "/history": "history", "/riwayat": "history",
    // link per item (lihat blok LINK LANGSUNG di script.js)
    "/ff2020": "download", "/ffold": "download", "/ff2022": "download",
    "/ffkipas": "download", "/mlbeta": "download", "/ml-beta": "download"
  };
  var DEEP = {
    "/ff2020": "ff2020", "/ffold": "ff2020", "/ff2022": "ff2022",
    "/ffkipas": "ffkipas", "/mlbeta": "mlbeta", "/ml-beta": "mlbeta"
  };
  function deepKey(p) {
    p = String(p || "/").split("?")[0].split("#")[0]
      .replace(/\/index\.html$/i, "").replace(/\/+$/, "").toLowerCase();
    return DEEP[p] || null;
  }
  try {
    // dibaca di sini karena sessionStorage "spa_redirect" (dari 404.html)
    // dihapus script.js saat routing
    window.__deepLink = deepKey(location.pathname) ||
      deepKey(sessionStorage.getItem("spa_redirect"));
  } catch (e) {}
  var VALID = { download: 1, topup: 1, cekakun: 1, history: 1 };
  var page = null;

  function fromPath(p) {
    p = String(p || "/").split("?")[0].split("#")[0]
      .replace(/\/index\.html$/i, "").replace(/\/+$/, "").toLowerCase();
    return MAP[p] || null;
  }

  try {
    var go = new URLSearchParams(location.search).get("go");
    if (go && VALID[go]) page = go;
  } catch (e) {}

  if (!page) {
    try {
      var saved = sessionStorage.getItem("spa_redirect");
      if (saved) page = fromPath(saved);
    } catch (e) {}
  }

  if (!page && location.hash.length > 1) {
    var h = location.hash.slice(1);
    if (VALID[h]) page = h;
  }

  if (!page) page = fromPath(location.pathname);

  document.body.classList.add("spa-" + (page || "home"));
})();
