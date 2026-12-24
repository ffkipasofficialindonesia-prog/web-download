/* Pasang class halaman (spa-home / spa-topup / ...) sedetik sebelum konten
   digambar, supaya web langsung tampil saat refresh tanpa nunggu script.js
   dan script iklan/Firebase selesai dimuat. */
// Trending disembunyikan dulu sampai urutannya final (dibuka oleh script.js);
// pengaman: apa pun yang terjadi, dibuka paksa setelah 3 detik.
(function () {
  var d = document.documentElement;
  d.classList.add("trend-wait");
  setTimeout(function () { d.classList.remove("trend-wait"); }, 3000);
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
