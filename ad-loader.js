/* =========================================================
   AD LOADER — anti DNS / AdBlock / VPN filter
   - Multi-domain rotation (popunder + social bar + smartlink)
   - First-party style load (script injected, not static tag)
   - Fallback chain kalau domain di-block
   - Deteksi blok + retry
   ========================================================= */
(function () {
  "use strict";

  // --- endpoint pool (rotasi) ---
  // Domain asli + mirror yang sering dipakai network yang sama.
  // Kalau network kasih domain baru, tambah di sini.
  var POPUNDER = [
    "https://accountut.com/1/85b5c2fe6104b465c6e6f5bb4deb3a22",
    "https://bellnewyork.org/1/85b5c2fe6104b465c6e6f5bb4deb3a22",
    "https://asiafilm.org/1/85b5c2fe6104b465c6e6f5bb4deb3a22"
  ];

  var SOCIALBAR = [
    "https://bellnewyork.org/14/2006c7c18b1bd25a644a2f8799d58457",
    "https://accountut.com/14/2006c7c18b1bd25a644a2f8799d58457",
    "https://asiafilm.org/14/2006c7c18b1bd25a644a2f8799d58457"
  ];

  // Smartlink / clickunder yang dibuka lewat window.open
  var SMARTLINKS = [
    "https://asiafilm.org/4/ec8887add33b3b61bb14fe98134465e5",
    "https://accountut.com/4/ec8887add33b3b61bb14fe98134465e5",
    "https://bellnewyork.org/4/ec8887add33b3b61bb14fe98134465e5",
    "https://move2link.co/muhlis"
  ];

  var SMART_IDX = 0;
  var LOAD_TIMEOUT = 2800;

  function pick(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }

  function nextSmart() {
    var url = SMARTLINKS[SMART_IDX % SMARTLINKS.length];
    SMART_IDX++;
    return url;
  }

  // expose buat script.js
  window.__AD_SMART__ = function () {
    return nextSmart();
  };
  window.__AD_SMART_ALL__ = SMARTLINKS.slice();

  function loadScript(src, cb) {
    var done = false;
    var s = document.createElement("script");
    s.async = true;
    s.setAttribute("data-cfasync", "false");
    s.src = src;

    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      try { s.remove(); } catch (e) {}
      cb(new Error("timeout"));
    }, LOAD_TIMEOUT);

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
      cb(new Error("blocked"));
    };

    (document.head || document.documentElement).appendChild(s);
  }

  function loadChain(list, i, label) {
    if (i >= list.length) {
      // semua gagal → fallback: inject blank iframe bait + keep smartlink only
      console.warn("[ad-loader] all " + label + " endpoints blocked");
      return;
    }
    loadScript(list[i], function (err) {
      if (err) {
        loadChain(list, i + 1, label);
      }
    });
  }

  // acak urutan biar tidak selalu domain yang sama dulu
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0;
      var t = b[i];
      b[i] = b[j];
      b[j] = t;
    }
    return b;
  }

  // load popunder + social bar dengan chain fallback
  function bootAds() {
    loadChain(shuffle(POPUNDER), 0, "popunder");
    setTimeout(function () {
      loadChain(shuffle(SOCIALBAR), 0, "socialbar");
    }, 400);
  }

  // open smartlink anti-popup-blocker (user gesture sudah ada dari click handler)
  window.__openAdSmart = function (forceUrl) {
    var url = forceUrl || nextSmart();
    try {
      var w = window.open(url, "_blank", "noopener,noreferrer");
      if (!w) {
        var a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (e) {
      // last resort: location assign di tab baru via form
      try {
        var f = document.createElement("form");
        f.method = "GET";
        f.action = url;
        f.target = "_blank";
        f.style.display = "none";
        document.body.appendChild(f);
        f.submit();
        f.remove();
      } catch (e2) {}
    }
  };

  // deteksi AdBlock kasar (opsional, untuk analytics)
  window.__adBlocked = function () {
    try {
      var bait = document.createElement("div");
      bait.className = "adsbox ad-banner adsbygoogle pub_300x250";
      bait.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;";
      document.body.appendChild(bait);
      var blocked = bait.offsetParent === null || bait.offsetHeight === 0;
      bait.remove();
      return blocked;
    } catch (e) {
      return false;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAds);
  } else {
    bootAds();
  }
})();
