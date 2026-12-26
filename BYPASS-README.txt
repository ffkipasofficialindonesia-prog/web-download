# Bypass DNS filter / AdBlock (first-party proxy)

DNS filter (AdGuard DNS, NextDNS, Pi-hole, VPN DNS) memblok **nama domain**.
Kalau browser request ke accountut.com / bellnewyork.org / asiafilm.org dan domain itu ada di blocklist → gagal total.
Client-side JS tidak bisa menembus itu.

Solusi: browser hanya request ke **domain website kamu**.
Server / Cloudflare Worker meneruskan (reverse proxy) ke origin iklan.

## Path yang dipakai ad-loader.js
| Path site        | Origin iklan |
|------------------|--------------|
| /cdn/pu          | accountut.com/1/85b5c2fe6104b465c6e6f5bb4deb3a22 |
| /cdn/sb          | bellnewyork.org/14/2006c7c18b1bd25a644a2f8799d58457 |
| /cdn/sm          | asiafilm.org/4/ec8887add33b3b61bb14fe98134465e5 |

## Pilih salah satu backend

### A. Nginx (VPS)
1. Copy isi `BYPASS-nginx.conf` ke server block domain kamu.
2. `nginx -t && systemctl reload nginx`
3. Tes: `curl -I https://DOMAIN-KAMU/cdn/pu` → harus 200 (bukan 404).

### B. Cloudflare Worker
1. CF Dashboard → Workers → Create → paste `BYPASS-cloudflare-worker.js`
2. Triggers → Add route: `domain-kamu.com/cdn/*`
3. Tes sama seperti di atas.

### C. Cloudflare Pages Functions
Rename/sesuaikan worker jadi `functions/cdn/[[path]].js` dan map path di dalam code.

## Frontend
`ad-loader.js` sudah mengarah ke `/cdn/pu`, `/cdn/sb`, `/cdn/sm`.
Kalau proxy belum hidup, otomatis fallback ke URL origin (dev).

## Catatan
- move2link.co di HTML (link download berbayar/gratis) tidak di-proxy; itu bukan script iklan.
- Kalau script iklan setelah load masih XHR ke domain aslinya, tambah location proxy untuk path asset (contoh di comment nginx).
- Beberapa network cek HTTP Referer / Host — header di nginx/worker sudah di-set ke origin iklan.
