/* sw.js — học offline. Có mạng: luôn lấy bản mới. Mất mạng: dùng bản đã lưu. Thêm trang mới thì thêm vào FILES. */
var CACHE = "riichi-v1", FILES = [
 "./",
 "index.html",
 "lessons/0001-five-block-method.html",
 "lessons/0002-complex-shapes.html",
 "lessons/0003-riichi-judgement.html",
 "lessons/0004-defense-basics.html",
 "lessons/0005-calling.html",
 "lessons/0006-hand-value.html",
 "lessons/0007-yaku-map.html",
 "lessons/0008-defense-2.html",
 "lessons/0009-reading-discards.html",
 "lessons/0010-hand-direction.html",
 "lessons/0011-bad-hands.html",
 "lessons/0012-placement.html",
 "lessons/0013-advanced-efficiency.html",
 "lessons/0014-self-review.html",
 "reference/calling.html",
 "reference/complex-shapes.html",
 "reference/defense.html",
 "reference/five-block.html",
 "reference/hand-plan.html",
 "reference/hand-value.html",
 "reference/one-shanten.html",
 "reference/placement.html",
 "reference/reading.html",
 "reference/riichi-judgement.html",
 "reference/self-review.html",
 "reference/yaku.html",
 "assets/calls.js",
 "assets/course.css",
 "assets/defense.js",
 "assets/glossary.js",
 "assets/quiz.js",
 "assets/shanten.js",
 "assets/stage.js",
 "assets/tiles.js",
 "assets/widgets.js",
 "assets/widgets2.js",
 "manifest.webmanifest",
 "assets/icon-192.png",
 "assets/icon-512.png"
];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== CACHE; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url), font = /(^|\.)(googleapis|gstatic)\.com$/.test(u.hostname), mine = u.origin === location.origin;
  if (e.request.method !== "GET" || (!font && !mine)) return;
  var saved = function () { return caches.match(e.request, { ignoreSearch: mine }); };
  var net = function () { return fetch(e.request).then(function (r) { if (r.ok || r.type === "opaque") { var c = r.clone(), key = mine ? u.origin + u.pathname : e.request; caches.open(CACHE).then(function (x) { x.put(key, c); }); } return r; }); };
  e.respondWith(font ? saved().then(function (r) { return r || net(); }) : net().catch(function () { return saved().then(function (r) { return r || Response.error(); }); }));
});
