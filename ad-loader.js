/* =========================================================
   AD LOADER — bypass DNS filter / AdBlock domain block
   Script & smartlink di-load lewat path first-party:
     /cdn/pu  → popunder  (accountut)
     /cdn/sb  → socialbar (bellnewyork)
     /cdn/sm  → smartlink (asiafilm)
   DNS client hanya lihat domain WEBSITE kamu → filter list domain ad network tidak kena.
   Backend HARUS reverse-proxy path di atas ke origin iklan (lihat nginx / _worker.js).
   ========================================================= */
(function () {
  "use strict";

  // path first-party (sama origin dengan site)
  var POPUNDER_SRC = "/cdn/pu";
  var SOCIALBAR_SRC = "/cdn/sb";
  var SMART_SRC     = "/cdn/sm";

  // fallback langsung ke origin kalau proxy belum hidup (dev lokal)
  var ORIGIN_PU = "https://accountut.com/1/85b5c2fe6104b465c6e6f5bb4deb3a22";
  var ORIGIN_SB = "https://bellnewyork.org/14/2006c7c18b1bd25a644a2f8799d58457";
  var ORIGIN_SM = "https://asiafilm.org/4/ec8887add33b3b61bb14fe98134465e5";

  var LOAD_TIMEOUT = 4000;
  var RETRIES = 2;
  var useProxy = true; // di-set false otomatis kalau /cdn/* 404

  window.__AD_SMART__ = function () {
    return useProxy ? SMART_SRC : ORIGIN_SM;
  };
  window.__AD_SMART_ALL__ = [SMART_SRC, ORIGIN_SM];

  function inject(src, attempt, cb) {
    attempt = attempt || 0;
    var done = false;
    var s = document.createElement("script");
    s.async = true;
    s.setAttribute("data-cfasync", "false");
    s.setAttribute("src", src);

    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      try { s.remove(); } catch (e) {}
      fail();
    }, LOAD_TIMEOUT);

    function fail() {
      if (attempt < RETRIES) {
        setTimeout(function () { inject(src, attempt + 1, cb); }, 700 + attempt * 500);
      } else {
        cb(new Error("blocked"));
      }
    }

    s.onload = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cb(null);
    };
    s.onerror = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { s.remove(); } catch (e) {}
      fail();
    };

    (document.head || document.documentElement).appendChild(s);
  }

  function tryProxyThenOrigin(proxySrc, originSrc, label) {
    // probe: HEAD/GET singkat lewat Image/fetch supaya tahu proxy hidup
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 2000);

    function load(src) {
      inject(src, 0, function (err) {
        if (err && src === proxySrc) {
          useProxy = false;
          inject(originSrc, 0, function () {});
        }
      });
    }

    if (typeof fetch === "function") {
      fetch(proxySrc, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined
      }).then(function () {
        clearTimeout(timer);
        load(proxySrc);
      }).catch(function () {
        clearTimeout(timer);
        // no-cors sering "opaque" sukses — tetap coba proxy dulu
        load(proxySrc);
      });
    } else {
      load(proxySrc);
    }
  }

  function bootAds() {
    setTimeout(function () {
      tryProxyThenOrigin(POPUNDER_SRC, ORIGIN_PU, "pu");
    }, 250 + Math.random() * 350);
    setTimeout(function () {
      tryProxyThenOrigin(SOCIALBAR_SRC, ORIGIN_SB, "sb");
    }, 800 + Math.random() * 400);
  }

  window.__openAdSmart = function (forceUrl) {
    var url = forceUrl || (useProxy ? SMART_SRC : ORIGIN_SM);
    // smartlink lewat proxy: buka /cdn/sm yang di-proxy ke asiafilm
    try {
      var w = window.open(url, "_blank", "noopener,noreferrer");
      if (w) return;
    } catch (e) {}
    try {
      var a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0;";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 400);
      return;
    } catch (e) {}
    try {
      var f = document.createElement("form");
      f.method = "GET";
      f.action = url;
      f.target = "_blank";
      f.style.display = "none";
      document.body.appendChild(f);
      f.submit();
      setTimeout(function () { try { f.remove(); } catch (e) {} }, 400);
    } catch (e2) {}
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAds);
  } else {
    bootAds();
  }
})();
