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
  var KEYS = ["ff2020", "ff2022", "mlbeta", "ffkipas", "barbosa", "cekakun", "topup-ff", "topup-ml"];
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

// ===== Angka Download & Online: hanya tampil angka REALTIME (tanpa sisa angka lama) =====
// Angka disembunyikan sebentar (html.stat-wait-*), diambil langsung dari Firebase (REST)
// tanpa nunggu script.js / iklan, lalu tampil begitu angka terbaru datang (biasanya <0,3 detik).
// Tidak ada angka tersimpan yang dipakai lagi, jadi tidak mungkin muncul angka kadaluarsa.
(function () {
  var BASE = "https://ffkipas-a1e66-default-rtdb.asia-southeast1.firebasedatabase.app/";
  var d = document.documentElement;
  d.classList.add("stat-wait-dl", "stat-wait-on");
  setTimeout(function () { d.classList.remove("stat-wait-dl", "stat-wait-on"); }, 3000);   // pengaman

  var S = { dl: null, on: null };
  function fmt(n) { return Number(n).toLocaleString("id-ID"); }
  // tulis HANYA kalau angkanya beda: menulis ulang memicu MutationObserver lagi -> loop tanpa henti (web macet)
  function set(el, t) { if (el.textContent !== t) el.textContent = t; }
  function paint() {
    var a = document.getElementById("counter"), b = document.getElementById("onlineCounter");
    if (a && S.dl != null) { set(a, fmt(S.dl)); d.classList.remove("stat-wait-dl"); }
    if (b && S.on != null) { set(b, fmt(S.on)); d.classList.remove("stat-wait-on"); }
    return !!(a && b && S.dl != null && S.on != null);
  }
  var mo = null;
  try {
    mo = new MutationObserver(function () { if (paint()) mo.disconnect(); });
    mo.observe(d, { childList: true, subtree: true });
  } catch (e) {}
  document.addEventListener("DOMContentLoaded", function () { paint(); if (mo) mo.disconnect(); });

  try {
    fetch(BASE + "ffkipas_stats/totalDownloads.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (n) {
        n = Number(n);
        if (!isFinite(n) || n < 0) return;
        S.dl = n; paint();
      }).catch(function () {});
    fetch(BASE + "ffkipas_presence.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (v) {
        if (!v || typeof v !== "object") return;
        var now = Date.now(), c = 0;
        Object.keys(v).forEach(function (k) {
          var row = v[k];
          if (row && typeof row.ts === "number" && now - row.ts <= 90000) c++;
        });
        S.on = Math.max(1, c);     // pengunjung ini sendiri selalu dihitung online
        paint();
      }).catch(function () {});
  } catch (e) {}
})();

(function () {
  var MAP = {
    "/download": "download", "/topup": "topup",
    "/cekakun": "cekakun", "/cek": "cekakun",
    "/history": "history", "/riwayat": "history",
    // link per item (lihat blok LINK LANGSUNG di script.js)
    "/ff2020": "download", "/ffold": "download", "/ff2022": "download", "/barbosa": "download", "/ff2023": "download",
    "/ffkipas": "download", "/mlbeta": "download", "/ml-beta": "download"
  };
  var DEEP = {
    "/ff2020": "ff2020", "/ffold": "ff2020", "/ff2022": "ff2022", "/barbosa": "barbosa", "/ff2023": "ff2023",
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
