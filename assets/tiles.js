/* tiles.js — vẽ lá bài từ ký hiệu mpsz (SVG tự vẽ). Cần shanten.js (MJ.parse) nạp trước.
 * HTML: <div class="hand" data-hand="23m456m 34p"></div>  (dấu cách = khoảng trống giữa các khối)
 *       <span data-tile="5z"></span>  (một lá)
 * JS:   MJ.tileEl(id, {small, red, back}) ; MJ.renderHand(el, "123m", opts)
 *       MJ.press(el, fn)            — biến phần tử thành nút (chuột + bàn phím)
 *       MJ.progress(part, done, ok, total) — lưu tiến độ của bài (mục lục đọc lại)
 */
(function () {
  var MAN = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
  var HON = ["東", "南", "西", "北", "", "發", "中"];
  var HON_VI = ["Đông", "Nam", "Tây", "Bắc", "Bạch (Trắng)", "Phát (Xanh)", "Trung (Đỏ)"];
  var G = "#1d7a4f", B = "#22509f", R = "#c2332c", K = "#1b1f1d";
  var CJK = "'Yu Mincho','Hiragino Mincho ProN','Noto Serif CJK JP','MS Mincho','SimSun',serif";

  try {
    var th = localStorage.getItem("mj-theme"); if (th) document.documentElement.dataset.theme = th;
    if (localStorage.getItem("mj-noidx")) document.documentElement.classList.add("noidx");
  } catch (e) {}

  function pin(x, y, r, c) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.66 +
      '" fill="none" stroke="#fdfcf5" stroke-width="' + r * 0.2 + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.2 + '" fill="#fdfcf5"/>';
  }
  function stick(x, y, c, len, rot) {
    len = len || 13;
    return '<g transform="translate(' + x + " " + y + ")" + (rot ? " rotate(" + rot + ")" : "") + '"><rect x="-1.9" y="' + -len / 2 + '" width="3.8" height="' + len +
      '" rx="1.9" fill="' + c + '"/><rect x="-2.5" y="-1" width="5" height="2" rx="1" fill="' + c + '"/><path d="M0 ' + (-len / 2 + 2) + "V-2M0 2V" + (len / 2 - 2) + '" stroke="#fdfcf5" stroke-width=".9" stroke-linecap="round"/></g>';
  }
  var PIN = {
    2: [[15, 11, G], [15, 29, B]], 3: [[7.5, 8.5, B], [15, 20, R], [22.5, 31.5, G]],
    4: [[9, 11, B], [21, 11, G], [9, 29, G], [21, 29, B]], 5: [[8, 9, B], [22, 9, G], [15, 20, R], [8, 31, G], [22, 31, B]],
    6: [[9.5, 8, G], [20.5, 8, G], [9.5, 21, R], [20.5, 21, R], [9.5, 32, R], [20.5, 32, R]],
    7: [[7, 6, G], [15, 9.5, G], [23, 13, G], [10, 23.5, R], [20, 23.5, R], [10, 33.5, R], [20, 33.5, R]],
    8: [[10, 6, B], [20, 6, B], [10, 15.3, B], [20, 15.3, B], [10, 24.7, B], [20, 24.7, B], [10, 34, B], [20, 34, B]],
    9: [[6.8, 8, G], [15, 8, G], [23.2, 8, G], [6.8, 20, R], [15, 20, R], [23.2, 20, R], [6.8, 32, B], [15, 32, B], [23.2, 32, B]]
  };
  var SOU = {
    2: [[15, 11, G], [15, 29, B]], 3: [[15, 11, B], [9, 29, G], [21, 29, G]],
    4: [[9, 11, B], [21, 11, G], [9, 29, G], [21, 29, B]], 5: [[7.5, 11, G], [22.5, 11, B], [15, 20, R], [7.5, 29, B], [22.5, 29, G]],
    6: [[7.5, 11, G], [15, 11, G], [22.5, 11, G], [7.5, 29, B], [15, 29, B], [22.5, 29, B]],
    7: [[15, 7, R, 10], [7.5, 20, G, 10], [15, 20, B, 10], [22.5, 20, G, 10], [7.5, 33, G, 10], [15, 33, B, 10], [22.5, 33, G, 10]],
    8: [[6, 11, G], [12, 11, G, 14, -28], [18, 11, G, 14, 28], [24, 11, G], [6, 29, B], [12, 29, B, 14, 28], [18, 29, B, 14, -28], [24, 29, B]],
    9: [[7.5, 7.5, R, 10], [7.5, 20, R, 10], [7.5, 32.5, R, 10], [15, 7.5, B, 10], [15, 20, B, 10], [15, 32.5, B, 10], [22.5, 7.5, G, 10], [22.5, 20, G, 10], [22.5, 32.5, G, 10]]
  };
  var BIRD = '<path d="M8 33C6 24 9 17 14 13l6 9c-2 6-6 10-12 11z" fill="' + G + '"/><path d="M9 32l-3 5M12 30l0 7M15 28l3 7" stroke="' + B + '" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="17" cy="11" r="5.6" fill="' + R + '"/><path d="M21.6 9.4l5 1.8-5 1.9z" fill="#d99a24"/><circle cx="18.6" cy="9.8" r="1.1" fill="#fdfcf5"/><path d="M12 19c3 0 5 2 5 5" stroke="#fdfcf5" stroke-width="1.2" fill="none"/>';

  function face(id, red) {
    var n = id % 9 + 1, s = "";
    if (id >= 27) {
      var h = id - 27;
      if (h === 4) s = '<rect x="6" y="7" width="18" height="26" rx="2" fill="none" stroke="' + B + '" stroke-width="1.8"/><rect x="9" y="10" width="12" height="20" rx="1" fill="none" stroke="' + B + '" stroke-width=".8"/>';
      else s = '<text x="15" y="28.5" text-anchor="middle" font-size="24" font-weight="700" font-family="' + CJK + '" fill="' + (h === 5 ? G : h === 6 ? R : K) + '">' + HON[h] + "</text>";
    } else if (id < 9) {
      s = '<text x="15" y="18" text-anchor="middle" font-size="16.5" font-weight="700" font-family="' + CJK + '" fill="' + (red ? R : K) + '">' + MAN[n - 1] +
        '</text><text x="15" y="36" text-anchor="middle" font-size="16" font-weight="700" font-family="' + CJK + '" fill="' + R + '">萬</text>';
    } else if (id < 18) {
      if (n === 1) s = pin(15, 20, 10.5, B) + '<circle cx="15" cy="20" r="4" fill="' + R + '"/>';
      else s = PIN[n].map(function (p) { return pin(p[0], p[1], n >= 8 ? 4 : n === 7 ? 4 : n === 2 ? 6 : 4.9, red ? R : p[2]); }).join("");
    } else {
      s = n === 1 ? BIRD : SOU[n].map(function (p) { return stick(p[0], p[1], red ? R : p[2], p[3], p[4]); }).join("");
    }
    return '<svg class="face" viewBox="0 0 30 40" aria-hidden="true">' + s + "</svg>" + (id < 27 ? '<i class="idx">' + n + "</i>" : "");
  }

  function tileEl(id, opts) {
    opts = opts || {};
    var el = document.createElement("span");
    var suit = id >= 27 ? "z" : "mps"[Math.floor(id / 9)];
    el.className = "tile " + suit + (opts.small ? " sm" : "") + (opts.red ? " red" : "") + (opts.back ? " back" : "");
    el.innerHTML = face(id, opts.red);
    if (opts.back) { el.setAttribute("aria-hidden", "true"); return el; }
    var nm = tileName(id) + (opts.red ? " đỏ" : "");
    el.title = nm; el.setAttribute("role", "img"); el.setAttribute("aria-label", nm);
    el.dataset.id = id;
    return el;
  }

  function tileName(id) {
    if (id >= 27) return HON_VI[id - 27];
    return (id % 9 + 1) + " " + ["Vạn", "Đồng", "Sách"][Math.floor(id / 9)] + " (" + MJ.name(id) + ")";
  }

  function press(el, fn) {
    el.setAttribute("role", "button"); el.tabIndex = 0;
    el.onclick = fn;
    el.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.onclick && el.onclick(e); } };
    return el;
  }

  function renderHand(el, str, opts) {
    el.innerHTML = "";
    str.split(/\s+/).filter(Boolean).forEach(function (chunk, i) {
      if (i > 0) { var g = document.createElement("span"); g.className = "gap"; el.appendChild(g); }
      MJ.parse(chunk).forEach(function (t) { el.appendChild(tileEl(t.id, Object.assign({}, opts, { red: t.red }))); });
    });
    return el;
  }

  function autoRender(root) {
    (root || document).querySelectorAll("[data-hand]").forEach(function (el) {
      el.classList.add("hand");
      renderHand(el, el.dataset.hand, { small: el.hasAttribute("data-small") });
    });
    (root || document).querySelectorAll("[data-tile]").forEach(function (el) {
      var t = MJ.parse(el.dataset.tile)[0];
      el.replaceWith(tileEl(t.id, { small: true, red: t.red }));
    });
  }

  // Tiến độ: localStorage "mj-progress" = { "0004": { push: {done, ok, total, at} } }
  function progress(part, done, ok, total) {
    var m = location.pathname.match(/(\d{4})-[^/]*$/); if (!m || !done) return;
    try {
      var all = JSON.parse(localStorage.getItem("mj-progress") || "{}"), l = all[m[1]] = all[m[1]] || {}, old = l[part];
      if (!old || done >= old.done || done === total) l[part] = { done: done, ok: ok, total: total, at: Date.now() };
      localStorage.setItem("mj-progress", JSON.stringify(all));
    } catch (e) {}
  }

  window.MJ = Object.assign(window.MJ || {}, { tileEl: tileEl, tileName: tileName, renderHand: renderHand, autoRender: autoRender, press: press, progress: progress });
  document.addEventListener("DOMContentLoaded", function () { autoRender(); });
})();
