/* quiz.js — hai loại bài tập dùng chung. Cần shanten.js + tiles.js nạp trước.
 *
 * 1) Trắc nghiệm:   MJ.mcq(el, [{q, opts:[...], answer:0, why:"..."}], {key})
 *    Phương án được xáo trộn. Viết các phương án dài bằng nhau để không lộ đáp án.
 *
 * 2) Bài đánh bài:  MJ.discardDrill(el, [{hand:"14 lá mpsz", ctx:"...", explain:"HTML"}], {key, regularOnly})
 *    Người học bấm một lá để đánh. Chấm tự động bằng máy tính ukeire:
 *    đúng = lá cho shanten thấp nhất và ukeire cao nhất (mọi lá hoà điểm đều đúng).
 *    Tuỳ chọn it.accept: "9m" hoặc "4m5p" — đáp án ghi đè khi chất lượng hình quan trọng hơn ukeire tức thời
 *    (luôn kiểm bằng node rằng lá được chấp nhận chỉ hoà hoặc thua ukeire rất ít).
 *    Phản hồi gồm bảng ukeire thật + lời giải thích năm khối.
 *    Trả lời xong: bấm lá khác để so sánh, hoặc "Chia khối" để tay tự tách thành khối (cần stage.js).
 */
(function () {
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null");
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function scoreLine(el, right, total, done) {
    el.textContent = "Điểm: " + right + " / " + done + (done < total ? "  (còn " + (total - done) + " câu)" : "  — xong!");
  }

  function mcq(root, items, opts) {
    opts = opts || {};
    var right = 0, done = 0;
    var sc = h("div", "score");
    items.forEach(function (it, qi) {
      var box = h("div", "q");
      box.appendChild(h("div", "prompt", (qi + 1) + ". " + it.q));
      var list = h("div", "opts");
      var order = shuffle(it.opts.map(function (_, i) { return i; }));
      var fb = h("div", "fb");
      order.forEach(function (oi) {
        var b = h("button", "opt", it.opts[oi]);
        b.type = "button";
        b.onclick = function () {
          var ok = oi === it.answer;
          list.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
          b.classList.add(ok ? "right" : "wrong");
          if (!ok) list.children[order.indexOf(it.answer)].classList.add("right");
          fb.innerHTML = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Đúng." : "Chưa đúng.") + "</span> " + (it.why || "");
          fb.classList.add("show");
          MJ.autoRender(fb);
          done++; if (ok) right++; scoreLine(sc, right, items.length, done);
          MJ.progress(root.id || "mcq", done, right, items.length); if (MJ.clack) MJ.clack(ok ? 1.3 : 0.6);
        };
        list.appendChild(b);
      });
      box.appendChild(list); box.appendChild(fb); root.appendChild(box);
    });
    scoreLine(sc, 0, items.length, 0); root.appendChild(sc);
  }

  function tilesRow(ids) {
    var w = h("span", "hand"); w.style.display = "inline-flex"; w.style.margin = "0";
    ids.forEach(function (id) { w.appendChild(MJ.tileEl(id, { small: true })); });
    return w;
  }

  var SH = function (s) { return s <= 0 ? (s < 0 ? "Hoà" : "Tenpai") : s + "-shanten"; };

  function discardDrill(root, items, opts) {
    opts = opts || {};
    var key = opts.key ? "mj-drill-" + opts.key : null;
    var saved = (key && store(key)) || {};
    var right = 0, done = 0;
    var sc = h("div", "score");

    items.forEach(function (it, qi) {
      var tiles = MJ.parse(it.hand);
      var counts = MJ.toCounts(tiles);
      var res = MJ.analyze(counts, { regularOnly: opts.regularOnly });
      var bestSh = res[0].shanten, bestUk = res[0].total;
      var calcIds = res.filter(function (r) { return r.shanten === bestSh && r.total === bestUk; }).map(function (r) { return r.discard; });
      // it.accept (mpsz) ghi đè máy tính khi đáp án dựa trên chất lượng hình chứ không chỉ ukeire tức thời.
      var bestIds = it.accept ? MJ.parse(it.accept).map(function (t) { return t.id; }) : calcIds;

      var box = h("div", "q");
      box.appendChild(h("div", "prompt", "Tay " + (qi + 1) + ". Bạn đánh lá nào?"));
      if (it.ctx) box.appendChild(h("div", "ctx", it.ctx));
      var hand = h("div", "hand mat");
      var fb = h("div", "fb");
      var answered = false, pick = null, split = false, board = new MJ.Board();
      tiles.sort(function (a, b) { return a.id - b.id; });
      var flat = tiles.map(function (t) { return t.red ? "0" + MJ.name(t.id)[1] : MJ.name(t.id); }).join("");

      function draw(still) {
        var str = flat;
        if (split) { // tách khối, giữ lá đỏ
          var pool = tiles.slice();
          str = MJ.split(tiles).sort(function (a, b) { return a.ids[0] - b.ids[0]; }).map(function (b) {
            return b.ids.map(function (id) { var i = pool.findIndex(function (t) { return t.id === id; }), t = pool.splice(i, 1)[0]; return t.red ? "0" + MJ.name(id)[1] : MJ.name(id); }).join("");
          }).join(" ");
        }
        board.set([{ zone: hand, str: str, tile: function (el, t) {
          el.classList.add("click");
          if (answered && bestIds.indexOf(t.id) >= 0) el.classList.add("best");
          MJ.press(el, function () { if (!answered) answer(t.id, el); else compare(t.id, el); });
        } }], { still: still });
      }
      draw(true);
      function compare(id, el) {
        hand.querySelectorAll(".picked").forEach(function (x) { x.classList.remove("picked"); });
        el.classList.add("picked"); if (MJ.clack) MJ.clack();
        var r = res.filter(function (x) { return x.discard === id; })[0], old = fb.querySelector("tr.cmp"); if (old) old.parentNode.removeChild(old);
        var tr = row(r); tr.classList.add("cmp"); fb.querySelector(".uk-table").appendChild(tr);
      }
      function row(r) {
        var tr = h("tr", r.shanten === bestSh && r.total === bestUk ? "isbest" : "");
        var td1 = h("td"); td1.appendChild(MJ.tileEl(r.discard, { small: true })); tr.appendChild(td1);
        tr.appendChild(h("td", "", SH(r.shanten)));
        tr.appendChild(h("td", "", r.total + " lá / " + r.kinds.length + " loại"));
        var td4 = h("td"); td4.appendChild(tilesRow(r.kinds)); tr.appendChild(td4); return tr;
      }

      function answer(id, el) {
        answered = true;
        var ok = bestIds.indexOf(id) >= 0;
        el.classList.add("picked"); if (MJ.clack) MJ.clack(ok ? 1.3 : 0.6);
        hand.querySelectorAll(".tile").forEach(function (x) {
          if (bestIds.indexOf(+x.dataset.id) >= 0) x.classList.add("best");
        });
        MJ.rings(hand);
        var mine = res.filter(function (r) { return r.discard === id; })[0];
        var html = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Đúng." : "Chưa tối ưu.") + "</span> ";
        html += "Bạn đánh " + MJ.tileName(id) + " → " + SH(mine.shanten) + ", ukeire " + mine.total + " lá. ";
        html += "Ukeire cao nhất: " + SH(bestSh) + ", " + bestUk + " lá";
        if (it.accept) html += " (" + calcIds.map(MJ.name).join(", ") + "). Đáp án khoá học: <strong>" + bestIds.map(MJ.name).join(", ") + "</strong> — xét cả chất lượng hình, không chỉ số lá trước mắt.";
        else html += ".";
        fb.innerHTML = html;
        fb.appendChild(h("div", "", it.explain || ""));
        var tbl = h("table", "uk-table");
        tbl.innerHTML = "<tr><th>Đánh</th><th>Shanten</th><th>Ukeire</th><th>Lá chờ (làm tay tiến lên)</th></tr>";
        res.slice(0, 5).forEach(function (r) { tbl.appendChild(row(r)); });
        var tools = h("div", "tools"), sb = h("button", "btn", "Chia khối"); sb.type = "button";
        sb.onclick = function () { split = !split; sb.textContent = split ? "Gộp lại" : "Chia khối"; draw(); };
        tools.appendChild(sb); tools.appendChild(h("span", "meta", "Bấm lá khác trên tay để so sánh với lá bạn chọn."));
        fb.appendChild(tools); fb.appendChild(tbl);
        fb.classList.add("show");
        MJ.autoRender(fb);
        done++; if (ok) right++; scoreLine(sc, right, items.length, done); MJ.progress(root.id || "drill", done, right, items.length);
        if (key) { saved[qi] = { pick: id, ok: ok, at: Date.now() }; store(key, saved); }
      }

      box.appendChild(hand); box.appendChild(fb); root.appendChild(box);
    });

    scoreLine(sc, 0, items.length, 0);
    root.appendChild(sc);
    var prev = Object.keys(saved).length;
    if (prev) {
      var n = Object.keys(saved).filter(function (k) { return saved[k].ok; }).length;
      root.appendChild(h("p", "meta", "Lần trước bạn làm " + prev + " tay, đúng " + n + ". Hãy làm lại từ trí nhớ — đừng xem lời giải trước."));
    }
  }

  window.MJ = Object.assign(window.MJ || {}, { mcq: mcq, discardDrill: discardDrill });
})();
