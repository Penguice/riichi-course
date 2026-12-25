/* widgets.js — các bàn thử tương tác. Cần shanten.js, tiles.js, stage.js (safetyMap cần defense.js, callTable cần calls.js).
 *   MJ.lab(el, {hand, title, intro})      ván tập một mình: bốc, đánh, riichi, tsumo
 *   MJ.shapeLab(el)                       bốc thử vào hình 3–4 lá (bài 2)
 *   MJ.waitRace(el)                       mô phỏng: chờ nào tự bốc trúng nhiều hơn (bài 3)
 *   MJ.riichiRule(el)                     quy tắc 3 điều kiện, bật tắt được (bài 3)
 *   MJ.safetyMap(el, {kabe:true})         bản đồ an toàn 34 lá (bài 4, 8)
 *   MJ.callTable(el)                      bàn 4 người: ai pon/chii được, ai mất lượt (bài 5)
 *   MJ.hanStack(el)                       xếp han thành điểm (bài 6)
 *   MJ.yakuMorph(el)                      tay biến hình theo từng yaku (bài 7)
 */
(function () {
  var h = MJ.ui.h, btn = MJ.ui.btn, nm = MJ.name, TOUCH = window.matchMedia && matchMedia("(hover: none)").matches;
  function str(ids) { return ids.map(function (x) { return x.red ? "0" + nm(x.id)[1] : nm(x.id === undefined ? x : x.id); }).join(""); }
  function head(root, title, intro) {
    root.classList.add("stage");
    var a = h("div", "stage-head"), l = h("div", "", "<h3>" + title + "</h3><p>" + (intro || "") + "</p>"), g = h("div", "gauges");
    a.appendChild(l); a.appendChild(g); root.appendChild(a); return g;
  }
  var SHN = function (s) { return s < 0 ? "Thắng" : s === 0 ? "Tenpai" : s; };
  function small(id) { return MJ.tileEl(id, { small: true }).outerHTML; }

  /* ================= Ván tập một mình ================= */
  function lab(root, o) {
    o = o || {};
    var g = head(root, o.title || "Bàn tập: tự bốc, tự đánh", o.intro || (TOUCH ? "Chạm một lá để soi: bỏ nó đi thì tay còn nhận gì. Chạm lần nữa để đánh." : "Đưa chuột lên một lá để xem bỏ nó đi thì tay còn nhận những lá nào. Bấm để đánh."));
    var setG = MJ.gauges(g, ["Shanten", "Ukeire", "Tối ưu"]);
    var wallrow = h("div", "wallrow"), river = h("div", "zone river"), say = h("div", "say"), acc = h("div", "accept"), stick = h("div", "stick off"), hand = h("div", "zone fit");
    say.setAttribute("aria-live", "polite");
    [h("div", "zone-label", "18 lượt bốc"), wallrow, river, stick, say, hand].forEach(function (x) { root.appendChild(x); });
    var row = h("div", "row mid"), riB = btn("Riichi", "go", riichi), auto = btn("Tự chơi", "", toggleAuto), un = btn("Đi lại", "", undo), sp = btn("Chia khối", "ghost", function () { blocks = !blocks; sp.setAttribute("aria-pressed", blocks); draw(); }),
      xr = btn("Soi lá", "ghost", function () { xray = !xray; xr.setAttribute("aria-pressed", xray); draw(); });
    [btn("Ván mới", "", deal), un, auto, sp, xr, riB].forEach(function (b) { row.appendChild(b); }); root.appendChild(row); root.appendChild(acc);
    var S, hist, blocks = false, xray = !o.blind, board, timer, hot = "";
    sp.setAttribute("aria-pressed", false); xr.setAttribute("aria-pressed", xray);

    function shuffled() {
      var w = []; for (var i = 0; i < 34; i++) for (var k = 0; k < 4; k++) w.push({ id: i, red: k === 0 && i < 27 && i % 9 === 4 });
      for (var j = w.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = w[j]; w[j] = w[r]; w[r] = t; }
      return w;
    }
    function deal() {
      stopAuto(); var w = shuffled(), tiles;
      if (o.hand && !S) {
        tiles = MJ.parse(o.hand.replace(/\s/g, ""));
        tiles.forEach(function (t) { var i = w.findIndex(function (x) { return x.id === t.id && x.red === t.red; }); if (i < 0) i = w.findIndex(function (x) { return x.id === t.id; }); w.splice(i, 1); });
      } else tiles = w.splice(0, 14);
      board = new MJ.Board(); hist = [];
      S = { wall: w, hand: tiles.slice(0, 13), drawn: tiles[13], river: [], turn: 1, ok: 0, n: 0, riichi: false, end: "" };
      if (MJ.shanten(counts()) < 0) S.end = "win";
      say.innerHTML = "<p>Tay mới. Bỏ lá nào để tay tiến nhanh nhất?</p>"; draw(true);
    }
    function counts() { return MJ.toCounts(S.hand.concat(S.drawn ? [S.drawn] : [])); }
    function clone() { return { wall: S.wall.slice(), hand: S.hand.slice(), drawn: S.drawn, river: S.river.slice(), turn: S.turn, ok: S.ok, n: S.n, riichi: S.riichi, end: S.end }; }
    function analyse() {
      var c = counts(), rv = MJ.toCounts(S.river);
      return MJ.analyze(c).map(function (r) {
        r.left = r.kinds.map(function (k) { return Math.max(0, 4 - (c[k] - (k === r.discard ? 1 : 0)) - rv[k]); });
        r.total = r.left.reduce(function (a, b) { return a + b; }, 0); return r;
      }).sort(function (a, b) { return a.shanten - b.shanten || b.total - a.total; });
    }
    var res;
    function draw(dealt) {
      var sorted = S.hand.slice().sort(function (a, b) { return a.id - b.id || a.red - b.red; }), s;
      if (blocks || S.end === "win") {
        var pool = sorted.concat(S.drawn ? [S.drawn] : []);
        var ord = { run: 0, set: 0, ryanmen: 1, kanchan: 2, penchan: 2, pair: 3, float: 4 };
        s = MJ.split(pool).sort(function (a, b) { return ord[a.type] - ord[b.type] || a.ids[0] - b.ids[0]; }).map(function (b) {
          return b.ids.map(function (id) { var i = pool.findIndex(function (t) { return t && t.id === id; }), t = pool[i]; pool[i] = null; return str([t]); }).join("");
        }).join(" ");
      } else s = str(sorted) + (S.drawn ? " " + str([S.drawn]) : "");
      res = S.drawn && !S.end ? analyse() : null; hot = "";
      board.set([{ zone: hand, str: s, good: S.end === "win" ? nm(S.drawn.id) : "", tile: S.end || S.riichi ? null : tileFn }, { zone: river, str: str(S.river) }], { from: wallrow });
      if (wallrow.children.length !== 18) { wallrow.innerHTML = ""; for (var i = 0; i < 18; i++) wallrow.appendChild(MJ.tileEl(0, { back: true })); }
      [].forEach.call(wallrow.children, function (e, k) { e.classList.toggle("gone", k >= 18 - S.turn + 1); });
      stick.classList.toggle("off", !S.riichi); stick.style.display = S.riichi ? "" : "none";
      un.disabled = !hist.length; auto.disabled = !!S.end || S.riichi; riB.style.display = res && !S.riichi && res[0].shanten === 0 ? "" : "none";
      show(res && res[0], true);
    }
    function show(r, idle) {
      acc.innerHTML = "";
      setG({ Shanten: S.end === "win" ? "Thắng" : r ? SHN(r.shanten) : "–", Ukeire: S.end ? "–" : xray && r ? r.total : S.riichi ? "–" : "?", "Tối ưu": S.n ? S.ok + "/" + S.n : "–" });
      if (!r || !xray || S.end) return;
      acc.appendChild(h("span", "meta", idle ? "Nếu đánh lá tốt nhất, tay nhận:" : "Bỏ " + nm(r.discard) + ", tay nhận:"));
      r.kinds.slice(0, 16).forEach(function (k, i) { if (r.left[i]) acc.appendChild(h("span", "n", small(k) + "×" + r.left[i])); });
      if (r.kinds.length > 16) acc.appendChild(h("span", "meta", "và " + (r.kinds.length - 16) + " loại nữa"));
    }
    function tileFn(e, t) {
      e.classList.add("click");
      MJ.press(e, function (ev) {
        // Màn cảm ứng không có rê chuột: chạm lần đầu để soi, lần hai mới đánh
        if (xray && ev.pointerType === "touch" && !e.classList.contains("picked")) {
          [].forEach.call(hand.querySelectorAll(".picked"), function (x) { x.classList.remove("picked"); });
          e.classList.add("picked"); show(res && res.filter(function (r) { return r.discard === t.id; })[0]); MJ.clack(); return;
        }
        stopAuto(); discard(t);
      });
      if (!xray) return;
      e.onmouseenter = e.onfocus = function () { show(res && res.filter(function (r) { return r.discard === t.id; })[0]); };
      e.onmouseleave = e.onblur = function () { if (res) show(res[0], true); };
    }
    function discard(t, silent) {
      if (S.end || !S.drawn) return;
      hist.push(clone());
      var best = res[0], mine = res.filter(function (r) { return r.discard === t.id; })[0], ok = mine.shanten === best.shanten && mine.total === best.total;
      if (!silent) {
        S.n++; if (ok) S.ok++;
        say.innerHTML = ok ? '<p><span class="tag ok">Tối ưu</span> ' + (mine.shanten === 0 ? "Tenpai! Tay chờ " + mine.total + " lá." : "Không lá nào giữ được nhiều hơn " + mine.total + " lá.") + "</p>"
          : '<p><span class="tag no">' + (mine.shanten > best.shanten ? "Lùi 1 shanten" : "Hụt " + (best.total - mine.total) + " lá") + "</span> Bỏ " + small(best.discard) + " thì tay " + (best.shanten === 0 ? "tenpai, chờ " : "nhận ") + best.total + " lá.</p>";
      }
      var pool = S.hand.concat([S.drawn]), i = pool.indexOf(t); if (i < 0) i = pool.findIndex(function (x) { return x.id === t.id; });
      S.river.push(pool.splice(i, 1)[0]); S.hand = pool; S.drawn = null; MJ.clack();
      if (S.turn >= 18) { S.end = "out"; say.innerHTML = "<p>Hết 18 lượt bốc. " + (MJ.shanten(MJ.toCounts(S.hand)) === 0 ? "Bạn đã tenpai, chỉ thiếu may mắn." : "Tay chưa kịp tenpai: chuyện thường, ngay cả với người giỏi.") + "</p>"; draw(); stopAuto(); return; }
      draw(); S.turn++;
      setTimeout(function () { if (S.drawn || S.end) return; S.drawn = S.wall.pop(); if (MJ.shanten(counts()) < 0) win(); else { draw(); if (S.riichi) later(); } }, MJ.ui.reduce ? 0 : 330);
    }
    function win() {
      S.end = "win"; stopAuto(); draw(); MJ.clack(0.7); setTimeout(MJ.clack, 90);
      say.innerHTML = '<p><span class="tag win">Tsumo!</span> Thắng ở lượt ' + S.turn + " bằng " + small(S.drawn.id) + "." + (S.n ? " Bạn đánh tối ưu " + S.ok + "/" + S.n + " lượt." : "") + "</p>";
      if (!MJ.ui.reduce) [].forEach.call(hand.querySelectorAll(".tile"), function (e, i) { e.animate([{ translate: "0 0" }, { translate: "0 -20px" }, { translate: "0 0" }], { duration: 420, delay: 380 + i * 45, easing: "ease-out" }); });
    }
    function riichi() {
      stopAuto(); var t = res[0]; S.riichi = true;
      discard({ id: t.discard }, true);
      say.innerHTML = '<p><span class="tag win">Riichi!</span> Tay đã khoá. Từ giờ bốc gì đánh nấy, chờ ' + t.kinds.map(small).join(" ") + "</p>";
    }
    function later() { timer = setTimeout(function () { if (S.riichi && !S.end) discard(S.drawn, true); }, 620); }
    function toggleAuto() { if (timer) return stopAuto(); auto.textContent = "Dừng"; (function f() { timer = setTimeout(function () { if (S.end) return stopAuto(); if (S.drawn) discard({ id: res[0].discard }, true); if (!S.end) f(); }, 950); })(); say.innerHTML = "<p>Máy luôn bỏ lá giữ nhiều ukeire nhất. Để ý nó bỏ gì trước, gì sau.</p>"; }
    function stopAuto() { clearTimeout(timer); timer = null; auto.textContent = "Tự chơi"; }
    function undo() { if (!hist.length) return; stopAuto(); S = hist.pop(); S.riichi = false; say.innerHTML = "<p>Đã đi lại một lượt. Lá bốc tiếp theo vẫn như cũ, thử hướng khác xem sao.</p>"; draw(); }
    onReady(deal);
  }
  function onReady(f) { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", f) : f(); }

  /* ================= Bốc thử vào hình ================= */
  function shapeLab(root) {
    var SH = [["3456p", "Nobetan"], ["3445p", "Nakabukure"], ["3457p", "Hình nhảy"], ["344p", "Ryanmen + 1"], ["557p", "Kanchan + 1"], ["122p", "Penchan + 1"], ["34p", "Ryanmen"], ["46p", "Kanchan"]];
    var g = head(root, "Bốc thử vào từng hình", "Chọn một hình, rồi bấm lá ở hàng dưới để bốc. Lá sáng viền làm hình tiến lên.");
    var setG = MJ.gauges(g, ["Loại lá", "Số lá"]), chips = h("div", "chips"), zone = h("div", "zone"), say = h("div", "say"), draws = h("div", "zone"), cur = 0, board = new MJ.Board(), drawn = null;
    SH.forEach(function (s, i) { chips.appendChild(btn(s[1], "ghost", function () { cur = i; drawn = null; draw(); })); });
    [chips, h("div", "zone-label", "&nbsp;"), zone, say, h("div", "zone-label", "Bấm để bốc"), draws].forEach(function (x) { root.appendChild(x); });
    // có bộ hoàn chỉnh + phần còn lại nối được (hoặc hình 3 lá trở xuống: chỉ cần thành bộ)
    function evalDraw(ids) {
      var best = null, rank = { ryanmen: 4, kanchan: 3, penchan: 3, pair: 3, float: 1 };
      function tryRest(set) {
        var r = ids.slice(); set.forEach(function (k) { r.splice(r.indexOf(k), 1); });
        var t = r.length === 0 ? "none" : MJ.split(r)[0].type, v = r.length < 2 ? 2 : (rank[t] || 0);
        if (MJ.split(r).length > 1) v = 0;
        if (v && (!best || v > best.v)) best = { v: v, set: set, rest: r, type: t };
      }
      ids.forEach(function (k) {
        if (ids.filter(function (x) { return x === k; }).length >= 3) tryRest([k, k, k]);
        if (k % 9 < 7 && ids.indexOf(k + 1) >= 0 && ids.indexOf(k + 2) >= 0) tryRest([k, k + 1, k + 2]);
      });
      return best;
    }
    function draw(still) {
      [].forEach.call(chips.children, function (b, i) { b.setAttribute("aria-pressed", i === cur); });
      var ids = MJ.parse(SH[cur][0]).map(function (t) { return t.id; }), c = MJ.toCounts(ids), kinds = 0, tot = 0, good = [], strong = [];
      for (var k = 9; k < 18; k++) { var e = evalDraw(ids.concat(k).sort(function (a, b) { return a - b; })); if (e) { kinds++; tot += 4 - c[k]; good.push(k); if (e.v === 4) strong.push(k); } }
      var s = SH[cur][0];
      if (drawn != null) {
        var ev = evalDraw(ids.concat(drawn).sort(function (a, b) { return a - b; }));
        if (ev) {
          s = str(ev.set) + (ev.rest.length ? " " + str(ev.rest) : "");
          say.innerHTML = "<p>Bốc " + small(drawn) + ": <strong>thành một " + (ev.set[0] === ev.set[1] ? "bộ ba" : "dãy") + "</strong>" + (ev.rest.length > 1 ? " + " + MJ.BLOCK_VI[ev.type] : ev.rest.length ? ", dư một lá để đánh" : "") + "." + (ev.v === 4 ? " Phần dư lại là chờ tốt." : "") + "</p>";
        } else { s = str(ids) + " " + nm(drawn); say.innerHTML = "<p>Bốc " + small(drawn) + ": không ghép được gì. Đánh lại nó.</p>"; }
      } else say.innerHTML = "<p>" + (strong.length ? "Trong đó " + strong.map(small).join(" ") + " để lại một ryanmen." : "Hình này nhận " + tot + " lá.") + "</p>";
      setG({ "Loại lá": kinds, "Số lá": tot });
      board.set([{ zone: zone, str: s, good: drawn != null ? nm(drawn) : "" }], { still: still === true });
      draws.innerHTML = "";
      for (k = 9; k < 18; k++) (function (k) {
        var e = MJ.tileEl(k); e.classList.add("click"); if (good.indexOf(k) >= 0) e.classList.add("good"); else e.classList.add("dim");
        MJ.press(e, function () { drawn = k; MJ.clack(); draw(); }); draws.appendChild(e);
      })(k);
    }
    onReady(function () { draw(true); });
  }

  /* ================= Đua chờ ================= */
  function waitRace(root) {
    var W = [["3 mặt, còn 11 lá", 11], ["Ryanmen, còn 8 lá", 8], ["Nobetan, còn 6 lá", 6], ["Kanchan / shanpon, còn 4 lá", 4], ["Tanki, còn 3 lá", 3], ["Chờ gần cạn, còn 2 lá", 2]];
    head(root, "Chờ tốt hơn bao nhiêu?", "Mỗi ô là một ván đã tenpai. Ô sáng: tự bốc trúng trước khi hết lượt. Chưa tính ron, nên tỉ lệ thắng thật cao hơn.");
    var ctl = h("div", "row mid"), turns = 9, race = h("div", "race"), say = h("div", "say"), run = btn("Chạy 400 ván", "go", go), t1;
    ctl.innerHTML = '<label>Còn <b class="tn">9</b> lượt bốc <input type="range" min="2" max="16" value="9" style="vertical-align:middle"></label>'; ctl.appendChild(run);
    root.appendChild(ctl); root.appendChild(race); root.appendChild(say);
    var L = [1, 3].map(function (d) {
      var l = h("div", "lane"), s = h("select"), c = h("canvas"), b = h("b", "", "–"); s.setAttribute("aria-label", "Kiểu chờ");
      W.forEach(function (w, i) { s.appendChild(new Option(w[0], i, false, i === d)); }); s.onchange = reset; c.width = 800; c.height = 96;
      l.appendChild(s); l.appendChild(c); l.appendChild(b); race.appendChild(l); return { s: s, c: c, b: b };
    });
    var sl = ctl.querySelector("input"); sl.oninput = function () { turns = +sl.value; ctl.querySelector(".tn").textContent = turns; reset(); };
    function exact(n) { var p = 1; for (var i = 0; i < turns; i++) p *= (122 - n - i) / (122 - i); return 1 - p; }
    function reset() { cancelAnimationFrame(t1); L.forEach(function (l) { var x = l.c.getContext("2d"); x.clearRect(0, 0, 800, 96); l.b.textContent = "–"; }); say.innerHTML = "<p>Chọn hai kiểu chờ rồi chạy.</p>"; }
    function go() {
      reset(); var i = 0, N = 400, hit = [0, 0];
      (function f() {
        for (var z = 0; z < (MJ.ui.reduce ? N : 3) && i < N; z++, i++) L.forEach(function (l, j) {
          var n = W[l.s.value][1], win = false; for (var t = 0; t < turns; t++) if (Math.random() < n / (122 - t)) { win = true; break; }
          if (win) hit[j]++; var x = l.c.getContext("2d"); x.fillStyle = win ? "#dd9f2c" : "rgba(255,255,255,.13)"; x.fillRect((i % 50) * 16 + 2, Math.floor(i / 50) * 12 + 1, 12, 9);
        });
        L.forEach(function (l, j) { l.b.textContent = Math.round(hit[j] / i * 100) + "%"; });
        if (i < N) t1 = requestAnimationFrame(f);
        else { var a = exact(W[L[0].s.value][1]), b = exact(W[L[1].s.value][1]); say.innerHTML = "<p>Tính đúng bằng công thức: <strong>" + Math.round(a * 100) + "%</strong> và <strong>" + Math.round(b * 100) + "%</strong>. " + (Math.max(a, b) / Math.min(a, b) > 1.08 ? "Chờ rộng hơn trúng gấp " + (Math.max(a, b) / Math.min(a, b)).toFixed(1).replace(".", ",") + " lần, không gấp đúng theo số lá." : "Gần như ngang nhau: lúc này hãy nhìn giá trị tay.") + "</p>"; }
      })();
    }
    reset();
  }

  /* ================= Quy tắc riichi ================= */
  function riichiRule(root) {
    head(root, "Có đặt que riichi không?", "Bật tắt ba điều kiện và xem que riichi tự ra bàn.");
    var c = [false, false, false], names = ["Có 1 han ngoài riichi", "Chờ tốt", "Là nhà cái"], row = h("div", "chips"), st = h("div", "stick off"), say = h("div", "say");
    names.forEach(function (n, i) { var b = btn(n, "ghost", function () { c[i] = !c[i]; b.setAttribute("aria-pressed", c[i]); MJ.clack(); draw(); }); b.setAttribute("aria-pressed", false); row.appendChild(b); });
    [row, h("div", "", "<br>"), st, say].forEach(function (x) { root.appendChild(x); });
    function draw() {
      var k = c.filter(Boolean).length; st.classList.toggle("off", !k);
      say.innerHTML = k ? "<p><strong>Riichi ngay.</strong> " + (k === 1 ? "Chỉ cần một điều kiện là đủ: " + names[c.indexOf(true)].toLowerCase() + "." : "Đủ " + k + "/3 điều kiện, không có gì phải nghĩ.") + "</p>"
        : "<p><strong>Dama.</strong> Đây là tổ hợp duy nhất không riichi: nhà con, chỉ có riichi, chờ xấu. Giữ tay và tìm cách cải thiện.</p>";
    }
    draw();
  }

  /* ================= Bản đồ an toàn ================= */
  function lvColor(s) { return s >= 85 ? "#5fe0a0" : s >= 64 ? "#b5dd6a" : s >= 50 ? "#f0c04a" : s >= 30 ? "#ef8a45" : "#e64f45"; }
  function safetyMap(root, o) {
    o = o || {};
    var g = head(root, o.kabe ? "Bản đồ an toàn, có thêm kabe" : "Bản đồ an toàn", o.intro || "Bấm vào lá để cho người riichi đánh nó ra. Cả bản đồ đổi màu theo.");
    var setG = MJ.gauges(g, ["Lá an toàn (A trở lên)"]), river = [], seen = new Array(34).fill(0), mode = "river", late = false, last = {}, board = new MJ.Board();
    var ctl = h("div", "row mid"), lab_ = h("div", "zone-label", "Sông của người riichi"), rv = h("div", "zone river"), map = h("div", "smap"), say = h("div", "say");
    var PRE = o.presets || [["Sông mẫu", "1z9m2s8p4m6p"], ["Có 4m", "4m"], ["Có 1m và 7m", "17m"]], mB, lB;
    if (o.kabe) {
      mB = btn("Bấm = lá đã lộ", "ghost", function () { mode = mode === "river" ? "seen" : "river"; mB.setAttribute("aria-pressed", mode === "seen"); mB.textContent = mode === "seen" ? "Bấm = lá đã lộ" : "Bấm = người riichi đánh"; draw(); }); mode = "seen"; mB.setAttribute("aria-pressed", true);
      lB = btn("Cuối ván", "ghost", function () { late = !late; lB.setAttribute("aria-pressed", late); draw(); }); lB.setAttribute("aria-pressed", false); ctl.appendChild(mB); ctl.appendChild(lB);
    }
    PRE.forEach(function (p) { ctl.appendChild(btn(p[0], "", function () { river = MJ.parse(p[1] || "").map(function (t) { return t.id; }); seen = MJ.toCounts(MJ.parse(p[2] || "")); draw(); if (p[3]) say.innerHTML = "<p>" + p[3] + "</p>"; })); });
    ctl.appendChild(btn("Xoá hết", "", function () { river = []; seen.fill(0); draw(); }));
    [ctl, lab_, rv, map, say].forEach(function (x) { root.appendChild(x); });
    var cells = [];
    for (var i = 0; i < 34; i++) (function (i) {
      var c = h("button", "cell"); c.type = "button"; c.appendChild(MJ.tileEl(i)); c.appendChild(h("span", "lv")); if (o.kabe) c.appendChild(h("span", "pips", "<i></i><i></i><i></i><i></i>")); c.appendChild(h("span", "rk"));
      c.onclick = function () {
        if (mode === "river") { var k = river.indexOf(i); if (k >= 0) river.splice(k, 1); else if (river.length < 18) river.push(i); }
        else seen[i] = (seen[i] + 1) % (5 - river.filter(function (x) { return x === i; }).length);
        MJ.clack(); draw(i);
      };
      c.onmouseenter = c.onfocus = function () { tell(i); };
      cells.push(c); map.appendChild(c);
    })(i);
    var cur;
    function tell(i) { var r = cur[i]; say.innerHTML = "<p>" + small(i) + " <strong>" + r.rank + "</strong> · " + r.label + "</p>"; }
    function draw(at) {
      var gb = MJ.toCounts(river), disc = MJ.toCounts(river), vis = null;
      seen.forEach(function (n, i) { disc[i] += n; }); if (o.kabe) vis = disc;
      cur = cells.map(function (_, i) { return MJ.safety(i, gb, disc, vis, late); });
      var n = 0;
      cur.forEach(function (r, i) {
        var c = cells[i]; if (r.score >= 70) n++;
        c.classList.toggle("in", !!gb[i]); c.children[1].style.background = lvColor(r.score); c.lastChild.textContent = r.rank; c.setAttribute("aria-label", MJ.tileName(i) + ", " + r.label);
        if (o.kabe) [].forEach.call(c.children[2].children, function (p, k) { p.className = k < disc[i] ? "on" : ""; });
        if (last[i] !== undefined && last[i] !== r.score) { c.classList.remove("chg"); void c.offsetWidth; c.classList.add("chg"); }
        last[i] = r.score;
      });
      setG({ "Lá an toàn (A trở lên)": n + "/34" });
      board.set([{ zone: rv, str: river.map(nm).join("") }], { from: at != null ? cells[at] : null });
      if (at != null) tell(at); else say.innerHTML = "<p>Xanh là an toàn, đỏ là nguy hiểm. " + (TOUCH ? "Chạm" : "Đưa chuột lên") + " một lá để xem lý do.</p>";
    }
    onReady(function () { draw(); });
  }

  /* ================= Bàn 4 người ================= */
  function callTable(root) {
    var HAND = "46m55p13567s3377z", D = { left: ["5m", "2s", "9p"], opposite: ["5p", "7z", "5m"], right: ["3z", "2s", "5p"] };
    var NAME = { left: "Người bên trái", opposite: "Người đối diện", right: "Người bên phải", me: "Bạn" }, ORDER = ["me", "right", "opposite", "left"];
    head(root, "Ai đánh, bạn gọi được gì?", "Bấm một lá của đối thủ để họ đánh ra. Thử cùng một lá từ hai ghế khác nhau.");
    var t = h("div", "table4"), seat = {}, zone = {}, mid = h("div", "mid"), midz = h("div", "zone"), say = h("div"), board = new MJ.Board(), st, row = h("div", "row mid");
    [["opposite", "top"], ["left", "left"], ["right", "right"], ["me", "me"]].forEach(function (x) { var s = h("div", "seat", NAME[x[0]]); s.style.gridArea = x[1]; zone[x[0]] = h("div", "zone"); s.appendChild(zone[x[0]]); seat[x[0]] = s; t.appendChild(s); });
    zone.meld = h("div", "zone"); seat.me.appendChild(zone.meld); mid.style.gridArea = "mid"; mid.appendChild(midz); mid.appendChild(say); t.appendChild(mid); root.appendChild(t); root.appendChild(row);
    function reset() { st = { hand: HAND, meld: "", mid: "", from: null }; say.innerHTML = "<p>Tới lượt đối thủ.</p>"; row.innerHTML = ""; draw(); mark([], null); }
    function mark(skip, turn) { ORDER.forEach(function (k) { seat[k].classList.toggle("skip", skip.indexOf(k) >= 0); seat[k].classList.toggle("turn", turn === k); }); }
    function draw() {
      var zs = [{ zone: zone.me, str: st.hand }, { zone: zone.meld, str: st.meld, cls: "melded" }, { zone: midz, str: st.mid, good: st.mid }];
      ["left", "opposite", "right"].forEach(function (k) {
        zone[k].innerHTML = ""; D[k].forEach(function (x) { var e = MJ.tileEl(MJ.parse(x)[0].id); e.classList.add("click"); if (st.from === k && st.mid === x) e.classList.add("dim"); MJ.press(e, function () { deal(k, x, e); }); zone[k].appendChild(e); });
      });
      board.set(zs, { from: st.src }); st.src = null;
    }
    function deal(k, x) {
      st = { hand: HAND, meld: "", mid: x, from: k, src: seat[k] }; MJ.clack(); draw(); mark([], k); row.innerHTML = "";
      var ops = MJ.callOptions(HAND, x, k, 0).filter(function (o) { return o.id !== "pass"; }), all = MJ.callOptions(HAND, x, "left", 0).length - 1;
      say.innerHTML = "<p>" + (ops.length ? "Bạn gọi được " + small(MJ.parse(x)[0].id) + "." : all ? "Không gọi được: <strong>chii chỉ lấy của người bên trái</strong>." : "Không ghép được với tay bạn.") + "</p>";
      ops.forEach(function (o) { row.appendChild(btn(o.label, "go", function () { call(o); })); }); if (ops.length) row.appendChild(btn("Bỏ qua", "", reset));
    }
    function call(o) {
      var ids = MJ.parse(HAND).map(function (t) { return t.id; }); o.take.forEach(function (k) { ids.splice(ids.indexOf(k), 1); });
      st.hand = str(ids); st.meld = str(o.take.concat(MJ.parse(st.mid)[0].id).sort(function (a, b) { return a - b; })); var f = st.from; st.mid = ""; MJ.clack(0.8); draw(); row.innerHTML = "";
      var skip = [], j = ORDER.indexOf(f); while ((j = (j + 1) % 4) !== 0) skip.push(ORDER[j]);
      mark(skip, "me");
      say.innerHTML = "<p>" + (skip.length ? "<strong>" + skip.map(function (s) { return NAME[s]; }).join(" và ").replace(/ và N/, " và n") + " mất lượt.</strong> " : "Không ai mất lượt. ") + "Bạn đánh một lá rồi tới người bên phải." + (/z/.test(st.meld) && /7/.test(st.meld) ? " Bộ Trung này là yakuhai: tay đã có yaku." : "") + "</p>";
      row.appendChild(btn("Thử lá khác", "", reset));
    }
    onReady(reset);
  }

  /* ================= Xếp han ================= */
  function hanStack(root) {
    var Y = [["Riichi", 1], ["Ippatsu", 1, "Riichi"], ["Pinfu", 1], ["Tanyao", 1], ["Iipeikou", 1], ["Sanshoku", 2], ["Dora", 1, null, 1], ["Lá đỏ", 1, null, 1]];
    head(root, "Xếp han thành điểm", "Tay kín, ron, 30 fu, luật Hololive Mahjong. Bấm để thêm, bấm khối trên cột để bỏ.");
    var on = [], dealer = false, chips = h("div", "chips"), grid = h("div", "han-grid"), left = h("div"), col = h("div", "han-col"), right = h("div"), big = h("div", "gauge", "<b style='font-size:3.2rem'>0</b><span>điểm</span>"), tiers = h("div", "tiers"), say = h("div", "say");
    var T = [[1, 1000, 1500, "1 han"], [2, 2000, 2900, "2 han"], [3, 3900, 5800, "3 han"], [4, 8000, 12000, "Mangan 4–5"], [6, 12000, 18000, "Haneman 6–7"], [8, 16000, 24000, "Baiman 8–10"], [11, 24000, 36000, "Sanbaiman"], [13, 32000, 48000, "Yakuman"]];
    Y.forEach(function (y) { chips.appendChild(btn(y[0] + " +" + y[1], "", function () { if (!y[3] && on.indexOf(y) >= 0) return; if (y[3] && on.filter(function (x) { return x === y; }).length >= (y[0] === "Dora" ? 6 : 3)) return; if (y[2] && !on.some(function (x) { return x[0] === y[2]; })) on.push(Y[0]); on.push(y); MJ.clack(0.8 + on.length * 0.08); draw(true); })); });
    var db = btn("Nhà cái", "ghost", function () { dealer = !dealer; db.setAttribute("aria-pressed", dealer); draw(); }); db.setAttribute("aria-pressed", false); chips.appendChild(db); chips.appendChild(btn("Bỏ hết", "ghost", function () { on = []; draw(); }));
    left.appendChild(col); right.appendChild(big); right.appendChild(tiers); grid.appendChild(left); grid.appendChild(right);
    [chips, h("br"), grid, say].forEach(function (x) { root.appendChild(x); });
    T.forEach(function (t) { tiers.appendChild(h("div", "", "<span>" + t[3] + "</span><em></em><span></span>")); });
    function draw() {
      while (col.children.length > on.length) col.removeChild(col.lastChild);
      on.forEach(function (y, i) { var e = col.children[i]; if (!e) { e = h("i"); col.appendChild(e); } e.textContent = y[0]; e.className = y[3] ? "dora" : ""; e.style.height = 20 * y[1] + "px"; e.style.lineHeight = 20 * y[1] + "px"; e.style.cursor = "pointer"; e.onclick = function () { on.splice(i, 1); on = on.filter(function (x) { return !x[2] || on.some(function (z) { return z[0] === x[2]; }); }); draw(); }; });
      var han = on.reduce(function (s, y) { return s + y[1]; }, 0), yaku = on.some(function (y) { return !y[3]; }), k = -1;
      T.forEach(function (t, i) { if (han >= t[0]) k = i; });
      var ok = yaku && k >= 0, pts = ok ? T[k][dealer ? 2 : 1] : 0, b = big.firstChild, max = dealer ? 48000 : 32000;
      MJ.countUp(b, parseInt(b.textContent, 10) || 0, pts, 450);
      T.forEach(function (t, i) { var d = tiers.children[i], p = t[dealer ? 2 : 1]; d.className = ok && i === k ? "now" : ""; d.children[1].style.width = p / max * 100 + "%"; d.children[2].textContent = p; });
      var nx = T[k + 1], step = nx ? nx[0] - han : 0, gain = nx ? nx[dealer ? 2 : 1] - pts : 0;
      say.innerHTML = "<p>" + (!on.length ? "Cột đang trống. Bắt đầu bằng Riichi." : !yaku ? "<strong>Không thắng được.</strong> Dora và lá đỏ thêm han nhưng không phải yaku." : "<strong>" + han + " han.</strong> " + (!nx ? "Hết thang điểm." : step === 1 ? "Thêm 1 han nữa: +" + gain + " điểm." + (gain >= pts * 0.9 ? " Gần gấp đôi, đáng chậm lại một chút." : "") : "Thêm 1 han nữa: <strong>+0 điểm</strong>. Phải thêm " + step + " han mới lên bậc. Giờ hãy ưu tiên tốc độ.")) + "</p>";
    }
    draw();
  }

  /* ================= Yaku biến hình ================= */
  function yakuMorph(root) {
    var Y = [
      ["Tanyao", "1", "1", "234m 567m 345p 678s 55s", "", "Chỉ lá 2 đến 8."], ["Pinfu", "1", "—", "123m 456p 789p 345s 99s", "", "Bốn dãy, đôi không có giá, thắng bằng ryanmen."],
      ["Yakuhai", "1", "1", "555z 234m 678p 345s 22s", "5z", "Bộ ba rồng, gió ván hoặc gió ghế."], ["Iipeikou", "1", "—", "234m 234m 567p 789s 99p", "234m", "Hai dãy giống hệt nhau."],
      ["Sanshoku", "2", "1", "345m 345p 345s 789m 22p", "345m345p345s", "Cùng một dãy ở cả ba chất."], ["Ittsu", "2", "1", "123p 456p 789p 234s 55m", "123456789p", "1 đến 9 trong một chất."],
      ["Chanta", "2", "1", "123m 789p 123s 111z 99m", "19m19p1s1z", "Khối nào cũng có 1, 9 hoặc lá chữ."], ["Toitoi", "2", "2", "222m 888p 444s 777z 33s", "", "Bốn bộ ba. Cứ pon là tiến."],
      ["Chiitoitsu", "2", "—", "11m 44m 77p 99p 33s 66s 44z", "", "Bảy đôi khác nhau. Ngoại lệ của luật 4 bộ + 1 đôi."], ["Honitsu", "3", "2", "123p 456p 999p 666z 11z", "", "Một chất cộng lá chữ."],
      ["Junchan", "3", "2", "123m 789m 123p 999s 11s", "19m1p19s", "Như chanta nhưng không có lá chữ."], ["Chinitsu", "6", "5", "123s 456s 678s 888s 55s", "", "Đúng một chất, không lá chữ."],
      ["Daisangen", "Yakuman", "Yakuman", "555z 666z 777z 234m 99p", "567z", "Ba bộ ba rồng."], ["Kokushi", "Yakuman", "—", "19m 19p 19s 1234567z 7z", "", "Mỗi loại 1, 9, chữ một lá, thêm một lá trùng."]
    ];
    var g = head(root, "Một tay, mười bốn hình dạng", "Chọn yaku, xem tay tự xếp lại thành yaku đó.");
    var setG = MJ.gauges(g, ["Han tay kín", "Han tay mở"]), chips = h("div", "chips"), z = h("div", "zone fit"), say = h("div", "say"), board = new MJ.Board();
    Y.forEach(function (y) { chips.appendChild(btn(y[0], "ghost", function () { MJ.clack(); show(y); })); });
    [chips, h("br"), z, say].forEach(function (x) { root.appendChild(x); });
    function show(y, still) {
      [].forEach.call(chips.children, function (b) { b.setAttribute("aria-pressed", b.textContent === y[0]); });
      board.set([{ zone: z, str: y[3], good: y[4] }], { still: still }); setG({ "Han tay kín": y[1], "Han tay mở": y[2] });
      say.innerHTML = "<p><strong>" + y[0] + ".</strong> " + y[5] + (y[2] === "—" ? " Mở tay là mất." : y[1] !== y[2] ? " Mở tay giảm 1 han." : "") + "</p>";
    }
    onReady(function () { show(Y[0], true); });
  }

  window.MJ = Object.assign(window.MJ, { lab: lab, shapeLab: shapeLab, waitRace: waitRace, riichiRule: riichiRule, safetyMap: safetyMap, callTable: callTable, hanStack: hanStack, yakuMorph: yakuMorph });
})();
