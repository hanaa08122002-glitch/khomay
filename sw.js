/* Kho máy VIETANH 02 - giữ app trong máy để mở được khi mất mạng. */
var BAN = 'khomay-1.1.2';
var TEP = ['./', './index.html', './manifest.webmanifest', './jsQR.js', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(BAN).then(function (c) { return c.addAll(TEP.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== BAN; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Tệp của app: lấy bản trong máy cho nhanh, đồng thời tải bản mới (lần mở sau dùng bản mới).
   Yêu cầu tới Google (dữ liệu sổ) không đi qua đây. */
var GOC = new URL('./', self.location).pathname;
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' && url.pathname !== GOC && url.pathname !== GOC + 'index.html') {
    /* Trang khác (cập nhật, kiểm tra): lấy bản mới, mất mạng thì lấy bản trong máy nếu có */
    e.respondWith(fetch(req).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || Response.error(); }); }));
    return;
  }
  var khoa = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(BAN).then(function (c) {
    return c.match(khoa, { ignoreSearch: true }).then(function (daCo) {
      var moi = fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(function (res) {
        if (res && res.ok && res.type === 'basic') c.put(khoa, res.clone());
        return res;
      }).catch(function () { return daCo || Response.error(); });
      if (daCo) { e.waitUntil(moi.catch(function () {})); return daCo; }
      return moi;
    });
  }));
});
