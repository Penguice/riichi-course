/* shanten.js — tính shanten & ukeire cho tay riichi (chuẩn, chiitoitsu, kokushi).
 * Ký hiệu mpsz: "123m456p789s1122z". z: 1=Đông 2=Nam 3=Tây 4=Bắc 5=Trắng 6=Lục 7=Đỏ. 0 = năm đỏ (tính như 5).
 * Chỉ số ô: 0-8 vạn (m), 9-17 đồng (p), 18-26 sách (s), 27-33 chữ (z).
 * Dùng chung cho mọi bài học: window.MJ (trình duyệt) hoặc require() (node).
 */
(function (root) {
  var SUITS = "mpsz";

  function parse(str) {
    var out = [], digits = [];
    for (var k = 0; k < str.length; k++) {
      var ch = str[k];
      if (ch >= "0" && ch <= "9") digits.push(+ch);
      else if (SUITS.indexOf(ch) >= 0) {
        var base = SUITS.indexOf(ch) * 9;
        digits.forEach(function (d) {
          out.push({ id: base + (d === 0 ? 4 : d - 1), red: d === 0 });
        });
        digits = [];
      }
    }
    return out; // [{id, red}]
  }

  function toCounts(tiles) {
    var c = new Array(34).fill(0);
    tiles.forEach(function (t) { c[typeof t === "number" ? t : t.id]++; });
    return c;
  }

  function name(id) {
    if (id >= 27) return (id - 26) + "z";
    return (id % 9 + 1) + SUITS[Math.floor(id / 9)];
  }

  /* melds = số bộ đã gọi (pon/chii) nằm ngoài tay: chỉ cần ghép 4 - melds bộ từ các lá trong c. */
  function regular(c, melds) {
    melds = melds || 0;
    var best = 8;
    function dfs(i, m, t, h) {
      while (i < 34 && c[i] === 0) i++;
      if (i === 34) {
        var tt = Math.min(t, 4 - m);
        var s = 8 - 2 * m - tt - h;
        if (s < best) best = s;
        return;
      }
      var num = i < 27, pos = i % 9;
      if (c[i] >= 3) { c[i] -= 3; dfs(i, m + 1, t, h); c[i] += 3; }
      if (num && pos <= 6 && c[i + 1] && c[i + 2]) {
        c[i]--; c[i + 1]--; c[i + 2]--; dfs(i, m + 1, t, h); c[i]++; c[i + 1]++; c[i + 2]++;
      }
      if (c[i] >= 2) {
        c[i] -= 2;
        if (h === 0) dfs(i, m, t, 1);
        dfs(i, m, t + 1, h);
        c[i] += 2;
      }
      if (num && pos <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; dfs(i, m, t + 1, h); c[i]++; c[i + 1]++; }
      if (num && pos <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; dfs(i, m, t + 1, h); c[i]++; c[i + 2]++; }
      c[i]--; dfs(i, m, t, h); c[i]++;
    }
    dfs(0, melds, 0, 0);
    return best;
  }

  function chiitoi(c) {
    var pairs = 0, kinds = 0;
    for (var i = 0; i < 34; i++) { if (c[i]) kinds++; if (c[i] >= 2) pairs++; }
    return 6 - pairs + Math.max(0, 7 - kinds);
  }

  var YAOCHU = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  function kokushi(c) {
    var kinds = 0, pair = 0;
    YAOCHU.forEach(function (i) { if (c[i]) kinds++; if (c[i] >= 2) pair = 1; });
    return 13 - kinds - pair;
  }

  function shanten(c, opts) {
    opts = opts || {};
    var s = regular(c, opts.melds);
    if (!opts.regularOnly && !opts.melds) s = Math.min(s, chiitoi(c), kokushi(c));
    return s;
  }

  /* ukeire của tay 13 lá: danh sách loại ô làm giảm shanten + tổng số lá còn lại (chỉ trừ lá trong tay). */
  function ukeire(c, opts) {
    var s0 = shanten(c, opts), kinds = [], total = 0;
    for (var k = 0; k < 34; k++) {
      if (c[k] >= 4) continue;
      c[k]++;
      if (shanten(c, opts) < s0) { kinds.push(k); total += 4 - (c[k] - 1); }
      c[k]--;
    }
    return { shanten: s0, kinds: kinds, total: total };
  }

  /* Phân tích mọi lá có thể đánh từ tay 14 lá. Sắp: shanten tăng dần, ukeire giảm dần. */
  function analyze(c, opts) {
    var res = [];
    for (var i = 0; i < 34; i++) {
      if (!c[i]) continue;
      c[i]--;
      var u = ukeire(c, opts);
      c[i]++;
      res.push({ discard: i, shanten: u.shanten, kinds: u.kinds, total: u.total });
    }
    res.sort(function (a, b) { return a.shanten - b.shanten || b.total - a.total; });
    return res;
  }

  var api = { parse: parse, toCounts: toCounts, name: name, shanten: shanten, ukeire: ukeire, analyze: analyze, regular: regular };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MJ = Object.assign(root.MJ || {}, api);
})(typeof window !== "undefined" ? window : this);
