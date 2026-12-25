/* calls.js — bài tập "gọi hay bỏ qua" (pon / chii). Cần shanten.js; drill cần thêm tiles.js.
 *
 * MJ.callOptions(hand, tile, from, meldCount) → [{id, label, take:[ids], shanten, total, kinds, discard}]
 *   hand: chuỗi mpsz các lá trong tay (13 - 3*meldCount lá), tile: lá vừa bị đánh ra,
 *   from: "left" | "opposite" | "right" (chỉ người bên trái mới cho chii).
 *   "pass" = giữ nguyên tay (shanten/ukeire của tay hiện tại). Mỗi phương án gọi lấy lá đánh tốt nhất sau khi gọi.
 *   Máy tính chỉ đo TỐC ĐỘ. Giá trị tay, yaku, phòng thủ là phần người học tự cân — đáp án do bài học quy định.
 *
 * MJ.callDrill(el, [{hand, melds:"666z 789s", tile:"5p", from:"left", ctx, answer:"pass"|"pon"|"chii:46"|[...], explain}], {key})
 *   chii:46 = dùng hai lá số 4 và 6 cùng chất với lá được đánh.
 */
(function (root) {
  var MJ = root.MJ || (typeof require !== "undefined" ? require("./shanten.js") : null);
  var FROM = { left: "người bên trái (kamicha)", opposite: "người đối diện (toimen)", right: "người bên phải (shimocha)" };

  function best(c, melds) {
    var r = MJ.analyze(c, { melds: melds });
    return r[0];
  }

  function callOptions(hand, tile, from, meldCount) {
    meldCount = meldCount || 0;
    var t = MJ.parse(tile)[0].id;
    var c = MJ.toCounts(MJ.parse(hand));
    var out = [];
    var u = MJ.ukeire(c, { melds: meldCount });
    out.push({ id: "pass", label: "Bỏ qua", take: [], shanten: u.shanten, total: u.total, kinds: u.kinds, discard: null });

    function tryCall(id, label, take) {
      take.forEach(function (k) { c[k]--; });
      var b = best(c, meldCount + 1);
      take.forEach(function (k) { c[k]++; });
      out.push({ id: id, label: label, take: take, shanten: b.shanten, total: b.total, kinds: b.kinds, discard: b.discard });
    }
    if (c[t] >= 2) tryCall("pon", "Pon", [t, t]);
    if (from === "left" && t < 27) {
      var p = t % 9, suit = "mps"[Math.floor(t / 9)];
      [[-2, -1], [-1, 1], [1, 2]].forEach(function (d) {
        var a = p + d[0], b = p + d[1];
        if (a < 0 || b > 8) return;
        var ia = t + d[0], ib = t + d[1];
        if (c[ia] && c[ib]) tryCall("chii:" + (a + 1) + (b + 1), "Chii " + (a + 1) + "-" + (b + 1) + suit, [ia, ib]);
      });
    }
    return out;
  }

  var SH = function (s) { return s < 0 ? "Hoà" : s === 0 ? "Tenpai" : s + "-shanten"; };

  function callDrill(rootEl, items, opts) {
    opts = opts || {};
    var key = opts.key ? "mj-call-" + opts.key : null;
    var saved = {};
    try { saved = (key && JSON.parse(localStorage.getItem(key) || "{}")) || {}; } catch (e) {}
    var right = 0, done = 0;
    var sc = document.createElement("div"); sc.className = "score";
    function score() { sc.textContent = "Điểm: " + right + " / " + done + (done < items.length ? "  (còn " + (items.length - done) + " tình huống)" : "  — xong!"); }

    items.forEach(function (it, qi) {
      var meldStrs = (it.melds || "").split(/\s+/).filter(Boolean);
      var options = callOptions(it.hand, it.tile, it.from, meldStrs.length);
      var answers = [].concat(it.answer);
      var box = document.createElement("div"); box.className = "q";
      var head = document.createElement("div"); head.className = "prompt";
      head.innerHTML = (qi + 1) + ". " + (it.ctx || "") +
        '<br><span class="meta">' + FROM[it.from] + ' vừa đánh</span> <span data-tile="' + it.tile + '"></span>';
      box.appendChild(head);
      var hw = document.createElement("div");
      MJ.renderHand(hw, it.hand); hw.classList.add("hand", "mat");
      meldStrs.forEach(function (m) {
        var g = document.createElement("span"); g.className = "gap"; hw.appendChild(g);
        MJ.parse(m).forEach(function (x) { var e = MJ.tileEl(x.id, { red: x.red }); e.classList.add("melded"); hw.appendChild(e); });
      });
      box.appendChild(hw);
      var list = document.createElement("div"); list.className = "opts";
      var fb = document.createElement("div"); fb.className = "fb";

      function finish(choice, record) {
        var ok = answers.indexOf(choice) >= 0;
        list.querySelectorAll("button").forEach(function (b) {
          b.disabled = true;
          if (answers.indexOf(b.dataset.id) >= 0) b.classList.add("right");
          else if (b.dataset.id === choice) b.classList.add("wrong");
        });
        var rows = options.map(function (o) {
          return "<tr" + (answers.indexOf(o.id) >= 0 ? ' class="isbest"' : "") + "><td>" + o.label + "</td><td>" +
            (o.discard == null ? "—" : '<span data-tile="' + MJ.name(o.discard) + '"></span>') + "</td><td>" + SH(o.shanten) +
            "</td><td>" + o.total + " lá</td></tr>";
        }).join("");
        fb.innerHTML = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Đúng." : "Chưa đúng.") + "</span> " +
          (it.explain || "") +
          '<table class="uk-table"><tr><th>Lựa chọn</th><th>Đánh ra</th><th>Sau đó</th><th>Ukeire</th></tr>' + rows + "</table>" +
          '<p class="meta">Bảng chỉ đo tốc độ (máy tính). Giá trị tay và yaku là phần bạn phải tự cân.</p>';
        fb.classList.add("show");
        MJ.autoRender(fb);
        done++; if (ok) right++; score(); if (record) { MJ.progress(rootEl.id || "calls", done, right, items.length); if (MJ.clack) MJ.clack(ok ? 1.3 : 0.6); }
        if (record && key) { saved[qi] = choice; try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {} }
      }

      options.forEach(function (o) {
        var b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.dataset.id = o.id;
        b.textContent = o.label;
        if (o.take.length) {
          var w = document.createElement("span"); w.className = "hand"; w.style.display = "inline-flex"; w.style.margin = "0 0 0 8px";
          o.take.concat(MJ.parse(it.tile)[0].id).sort(function (x, y) { return x - y; })
            .forEach(function (id) { w.appendChild(MJ.tileEl(id, { small: true })); });
          b.appendChild(w);
        }
        b.onclick = function () { finish(o.id, true); };
        list.appendChild(b);
      });
      box.appendChild(list); box.appendChild(fb); rootEl.appendChild(box);
      if (saved[qi] != null) finish(saved[qi], false);
    });
    score(); rootEl.appendChild(sc);
  }

  var api = { callOptions: callOptions, callDrill: callDrill };
  if (typeof module !== "undefined" && module.exports) module.exports = Object.assign(MJ, api);
  else root.MJ = Object.assign(root.MJ || {}, api);
})(typeof window !== "undefined" ? window : this);
