/* widgets2.js — bàn thử cho bài 9–14. Cần shanten.js, tiles.js, stage.js.
 *   MJ.riverRead(el)     xem sông bài hiện dần, đoán tay đối thủ (bài 9)      dữ liệu: MJ.RIVERS
 *   MJ.directions(el)    tay này gần hướng nào nhất (bài 10)                  MJ.dirShanten(ids) → {std, tan, toi, chi, hon:{m,p,s}}
 *   MJ.badClock(el)      còn kịp tenpai không (bài 11)                       MJ.TENPAI_P: mô phỏng 61.716 tay, chỉ tự bốc
 *   MJ.rankPt(el)        điểm rank Hololive Mahjong (bài 12)                 MJ.rankPoints(place, score, hanchan, base4)
 *   MJ.lastHand(el)      ván cuối cần tay bao nhiêu (bài 12)                 MJ.overtake(scores, me, dealer, target)
 *   MJ.oneShanten(el)    so các dạng 1-shanten (bài 13)
 *   MJ.analyzer(el)      nhập tay của bạn, máy phân tích (bài 14)
 *   MJ.payTable(el), MJ.gapBars(el)   ai trả bao nhiêu (bài 6) · ba cách vượt (bài 12)
 *   MJ.mistakes(el)      sổ lỗi, lưu trong localStorage "mj-mistakes" (bài 14)
 */
(function () {
  var W = typeof window !== "undefined", h = W && MJ.ui.h, btn = W && MJ.ui.btn, M = W ? MJ : global.MJ, nm = M.name;
  function ids(s) { return M.parse(s.replace(/\s/g, "")).map(function (t) { return t.id; }); }
  function str(a) { return a.map(nm).join(""); }
  function small(id) { return MJ.tileEl(id, { small: true }).outerHTML; }
  function ready(f) { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", f) : f(); }
  function head(root, title, intro) {
    root.classList.add("stage");
    var a = h("div", "stage-head"), l = h("div", "", "<h3>" + title + "</h3><p>" + (intro || "") + "</p>"), g = h("div", "gauges");
    a.appendChild(l); a.appendChild(g); root.appendChild(a); return g;
  }
  function put(root, list) { list.forEach(function (x) { root.appendChild(x); }); }
  function pressed(chips, i) { [].forEach.call(chips.children, function (b, k) { b.setAttribute("aria-pressed", k === i); }); }

  /* ================= Bài 9: đọc sông ================= */
  // river: mỗi lá + "t" (tedashi, rút từ tay) hoặc "g" (tsumogiri, lá vừa bốc). calls: {sau lá thứ n: bộ}
  var RIVERS = [
    { ans: 0, river: "8mt 3st 6mt 7st 5mt 4st 9mg 2pt", calls: { 4: "666z", 6: "345p" }, hand: "78p 999p 11z", clue: [
      [3, "Ba lá đầu đều là lá giữa của vạn và sách. Người chơi thường bỏ lá chữ trước, người này thì không."], [4, "Pon Phát: đã có 1 han. Vẫn chưa thấy lá đồng nào."], [6, "Chii đồng. Vạn và sách bị bỏ sạch."], [8, "Lá đồng đầu tiên bị đánh, lại là rút từ tay: tay đã đủ, đang chỉnh chờ."]],
      end: "Honitsu đồng + Phát = 3 han. Từ lá thứ 8 phải coi là tenpai: tránh mọi lá đồng và lá chữ còn sống." },
    { ans: 1, river: "9pt 1zt 6st 7st 3pt 5pt 8mt 2zg", calls: { 2: "222m", 5: "999s", 7: "444p" }, hand: "33s 77z", clue: [
      [2, "Pon 2m: không phải yakuhai. Vậy yaku ở đâu?"], [4, "Bỏ 6s rồi 7s: phá hẳn một ryanmen đẹp. Người đi dãy không làm vậy."], [5, "Pon 9s: hết tanyao. Pon lần hai mà vẫn không có yaku nào khác."], [7, "Ba bộ ba ở ba chất. Chỉ còn toitoi là hợp lý."]],
      end: "Toitoi, chờ shanpon 3s và Trung. Suji và kabe vô dụng. Lá chữ còn sống là lá nguy hiểm nhất." },
    { ans: 2, river: "1zt 9mt 4zt 1pt 9st 2zt 1mg 7zg", calls: { 5: "456p", 6: "555s" }, hand: "34m 678s 66p", clue: [
      [3, "Chữ và 1/9 ra trước. Bình thường, chưa nói lên gì."], [5, "Chii 456p, không có bộ rồng nào: yaku phải là thứ khác."], [6, "Pon 5s: mọi lá phơi ra đều từ 2 đến 8, mọi lá bỏ đi đều là 1, 9, chữ."], [8, "Hai lá cuối là tsumogiri: tay không đổi nữa."]],
      end: "Tanyao mở, thường chỉ 1000–2000. Đếm lá đỏ và dora: nếu bạn thấy đủ cả thì không cần bỏ cuộc." },
    { ans: 3, river: "5mt 4pt 6st 5pt 4mt 6mt 5sg 4sg", calls: { 5: "789s", 6: "123p" }, hand: "99m 111z 12m", clue: [
      [3, "Bỏ 5m, 4p, 6s ngay đầu ván: đó là những lá dễ ghép nhất. Người này không cần lá giữa."], [5, "Chii 789s. Vẫn chưa bỏ lá 1, 9 hay chữ nào."], [6, "Chii 123p: khối nào cũng dính lá biên."], [8, "Lá giữa bốc lên là đánh ngay."]],
      end: "Chanta mở, 1 han, thường rẻ. Lá giữa 4, 5, 6 gần như an toàn trước tay này; lá 1, 2, 3, 7, 8, 9 và chữ thì không." },
    { ans: 4, river: "1zt 9pt 2zt 8st 3st 5st 1mg 7zg 9mg 4sg 8pg", calls: {}, hand: "234m 678m 567s 34p 99s", clue: [
      [3, "Đầu ván bình thường."], [6, "8s, 3s, 5s đều rút từ tay: tay đang được chỉnh."], [9, "Ba lượt liền tsumogiri. Lá biên thì chưa nói lên nhiều."], [11, "4s, 8p là lá giữa mà vẫn đánh ngay không nghĩ. Tay này không cần gì thêm, trừ lá thắng."]],
      end: "Tenpai pinfu, giữ dama. RB1 khuyên bỏ qua khả năng dama vì hiếm và khó đoán, nhưng chuỗi tsumogiri lá giữa là lúc nên cẩn thận hơn." },
    { ans: 5, river: "3zt 9sg 1pt 4zt 9mg 2zt", calls: {}, hand: "34m 577m 468p 3567s 5z", clue: [
      [3, "Gió và lá 1/9 ra trước."], [6, "Đủ kiểu: rút từ tay có, bốc đánh có. Không chất nào bị giữ lại."]],
      end: "Tay thường, 2-shanten. Phần lớn sông bài trông như thế này. Đọc sông là để nhận ra lúc nó KHÁC thế này." }
  ];
  var KIND = ["Honitsu", "Toitoi", "Tanyao mở", "Chanta", "Dama tenpai", "Tay thường, còn xa"];
  function riverRead(root) {
    var g = head(root, "Đoán tay từ sông bài", "Lật từng lá. Đoán được lúc nào thì bấm lúc đó: càng sớm càng giỏi. Lá mờ là tsumogiri (bốc gì đánh nấy).");
    var setG = MJ.gauges(g, ["Ca", "Lá đã xem", "Đoán đúng"]), hand = h("div", "zone fit"), meld = h("div", "zone"), rv = h("div", "zone river"), say = h("div", "say"), row = h("div", "row mid"), gs = h("div", "chips"), k = 0, n, done, right = 0, tried = 0, board;
    say.setAttribute("aria-live", "polite");
    var nx = btn("Lật lá tiếp", "go", function () { if (done) { k = (k + 1) % RIVERS.length; start(); } else step(); }); row.appendChild(nx);
    KIND.forEach(function (t, i) { gs.appendChild(btn(t, "ghost", function () { guess(i); })); });
    put(root, [h("div", "zone-label", "Tay đối thủ"), hand, meld, h("div", "zone-label", "Sông bài"), rv, say, row, h("div", "zone-label", "Bạn đoán"), gs]);
    function start() { n = 0; done = false; board = new MJ.Board(); nx.textContent = "Lật lá tiếp"; [].forEach.call(gs.children, function (b) { b.disabled = false; b.className = "btn ghost"; }); say.innerHTML = "<p>Ca " + (k + 1) + ". Lật lá đầu tiên.</p>"; draw(); }
    function parts() { return RIVERS[k].river.split(" "); }
    function draw(reveal) {
      var R = RIVERS[k], ps = parts().slice(0, n), cs = Object.keys(R.calls).filter(function (x) { return +x <= n; }).map(function (x) { return R.calls[x]; });
      var left = 13 - 3 * cs.length;
      board.set([{ zone: meld, str: cs.join(" "), cls: "melded" }, { zone: rv, str: ps.map(function (x) { return x.slice(0, 2); }).join("") }].concat(reveal ? [{ zone: hand, str: R.hand }] : []), { from: hand });
      [].forEach.call(rv.querySelectorAll(".tile"), function (e, i) { e.classList.toggle("ghost", ps[i][2] === "g"); });
      if (!reveal) { hand.innerHTML = ""; for (var i = 0; i < left; i++) hand.appendChild(MJ.tileEl(0, { back: true })); }
      setG({ "Ca": (k + 1) + "/" + RIVERS.length, "Lá đã xem": n, "Đoán đúng": tried ? right + "/" + tried : "–" });
    }
    function step() {
      if (n >= parts().length) { say.innerHTML = "<p>Hết lá để xem. Đoán đi.</p>"; return; }
      n++; MJ.clack(); draw(); var c = RIVERS[k].clue.filter(function (x) { return x[0] === n; })[0];
      if (c) say.innerHTML = "<p>" + c[1] + "</p>"; else if (n === 1) say.innerHTML = "<p>Để ý chất nào bị bỏ, chất nào vắng mặt.</p>";
      if (n >= parts().length) nx.disabled = true;
    }
    function guess(i) {
      if (done) return; if (!n) { say.innerHTML = "<p>Lật ít nhất một lá đã.</p>"; return; }
      done = true; tried++; var R = RIVERS[k], ok = i === R.ans, at = n; if (ok) right++; n = parts().length;
      [].forEach.call(gs.children, function (b, j) { b.disabled = true; if (j === R.ans) { b.className = "btn go"; b.style.opacity = 1; } else b.style.opacity = ""; });
      draw(true); MJ.clack(ok ? 1.3 : 0.6); nx.disabled = false; nx.textContent = k === RIVERS.length - 1 ? "Chơi lại từ ca 1" : "Ca tiếp theo";
      say.innerHTML = '<p><span class="tag ' + (ok ? "ok" : "no") + '">' + (ok ? "Đúng, chỉ cần " + at + "/" + n + " lá" : "Là " + KIND[R.ans].toLowerCase()) + "</span> " + R.end + "</p>";
      MJ.progress("river", tried, right, RIVERS.length);
    }
    ready(start);
  }

  /* ================= Bài 10: hướng tay ================= */
  function keep(c, f) { return c.map(function (n, i) { return f(i) ? n : 0; }); }
  function dirShanten(list) {
    var c = M.toCounts(list), m = 0, p = 0, pairs = 0, kinds = 0;
    c.forEach(function (n) { if (n >= 3) m++; else if (n === 2) p++; if (n >= 2) pairs++; if (n) kinds++; });
    m = Math.min(m, 4);
    var suit = function (s) { return M.regular(keep(c, function (i) { return i >= 27 || Math.floor(i / 9) === s; })); };
    return { std: M.regular(c), tan: M.regular(keep(c, function (i) { return i < 27 && i % 9 > 0 && i % 9 < 8; })), toi: 8 - 2 * m - Math.min(p, 5 - m), chi: 6 - pairs + Math.max(0, 7 - kinds), hon: { m: suit(0), p: suit(1), s: suit(2) } };
  }
  var DHANDS = [["Nhiều đôi", "1144m2288p446s135z"], ["Một chất", "12357899p5566z2m8s"], ["Tay phẳng", "23467m34678p3455s"], ["Đôi có giá", "222m3388p46s5577z9s"], ["Lẫn lộn", "1479m258p368s1246z"]];
  function directions(root) {
    var g = head(root, "Tay này gần hướng nào?", "Bấm vào một hướng để thấy lá nào được giữ. Bấm một lá để đánh nó và bốc lá mới, xem các thanh đổi theo.");
    var setG = MJ.gauges(g, ["Gần nhất"]), chips = h("div", "chips"), hand = h("div", "zone fit"), list = h("div", "dirs"), say = h("div", "say"), board = new MJ.Board(), cur, sel = null, wall;
    DHANDS.forEach(function (d) { chips.appendChild(btn(d[0], "ghost", function () { load(ids(d[1])); mark(this); })); });
    chips.appendChild(btn("Chia ngẫu nhiên", "", function () { var w = []; for (var i = 0; i < 136; i++) w.push(i >> 2); w.sort(function () { return Math.random() - 0.5; }); load(w.slice(0, 14)); mark(null); }));
    put(root, [chips, h("br"), hand, say, list]);
    function mark(b) { [].forEach.call(chips.children, function (x) { x.setAttribute("aria-pressed", x === b); }); }
    function load(a) { cur = a.slice(); sel = null; draw(); }
    var SV = { m: "vạn", p: "đồng", s: "sách" };
    function rows() {
      var d = dirShanten(cur), best = ["m", "p", "s"].sort(function (a, b) { return d.hon[a] - d.hon[b]; })[0], c = M.toCounts(cur), si = "mps".indexOf(best);
      return [["Tay thường", d.std, "riichi 1+", function (i) { return MJ.split(cur).some(function (b) { return b.type !== "float" && b.ids.indexOf(i) >= 0; }); }],
        ["Tanyao", d.tan, "1 / mở 1", function (i) { return i < 27 && i % 9 > 0 && i % 9 < 8; }],
        ["Chiitoitsu", d.chi, "2 / không mở", function (i) { return c[i] >= 2; }],
        ["Toitoi", d.toi, "2 / mở 2", function (i) { return c[i] >= 2; }],
        ["Honitsu " + SV[best], d.hon[best], "3 / mở 2", function (i) { return i >= 27 || Math.floor(i / 9) === si; }]];
    }
    function draw() {
      cur.sort(function (a, b) { return a - b; }); var R = rows(), mn = Math.min.apply(null, R.map(function (r) { return r[1]; })), f = sel != null ? R[sel][3] : null;
      board.set([{ zone: hand, str: str(cur), dim: f ? str(cur.filter(function (i) { return !f(i); })) : "", tile: function (e, t) { e.classList.add("click"); MJ.press(e, function () { swap(t.id); }); } }]);
      list.innerHTML = "";
      R.forEach(function (r, i) {
        var b = h("button", "dir" + (r[1] === mn ? " best" : ""), "<b>" + r[0] + "</b><em><i style='width:" + Math.max(4, 100 - r[1] * 15) + "%'></i></em><span>" + (r[1] <= 0 ? "tenpai" : r[1] + "-shanten") + "</span><small>" + r[2] + "</small>");
        b.type = "button"; b.setAttribute("aria-pressed", sel === i); b.onclick = function () { sel = sel === i ? null : i; MJ.clack(); draw(); }; list.appendChild(b);
      });
      var near = R.filter(function (r) { return r[1] === mn; }).map(function (r) { return r[0]; }); setG({ "Gần nhất": mn <= 0 ? "Tenpai" : mn + "-shanten" });
      var c = M.toCounts(cur), v = [31, 32, 33].filter(function (i) { return c[i] >= 2; }).length;
      say.innerHTML = "<p>Gần nhất: <strong>" + near.join(", ") + "</strong>." + (near.length > 1 ? " Ngang nhau thì chọn hướng nhiều han hơn, hoặc hướng còn mở được." : "") + (v ? " Có " + v + " đôi rồng: một lần pon là có yaku." : "") + "</p>";
    }
    function swap(id) { cur.splice(cur.indexOf(id), 1); var c = M.toCounts(cur), p = []; for (var i = 0; i < 34; i++) for (var j = c[i]; j < 4; j++) p.push(i); cur.push(p[Math.floor(Math.random() * p.length)]); MJ.clack(); mark(null); draw(); }
    ready(function () { load(ids(DHANDS[0][1])); mark(chips.children[0]); });
  }

  /* ================= Bài 11: còn kịp không ================= */
  // P(tenpai trong d lượt bốc nữa) %, theo shanten hiện tại. Mô phỏng: 61.716 tay, tự bốc, đánh lá ukeire cao nhất, không gọi.
  var TENPAI_P = { 1: [12, 24, 33, 42, 50, 56, 62, 67, 72, 75, 79, 82, 84, 86, 88, 89, 89, 89], 2: [0, 2, 7, 12, 18, 25, 31, 38, 44, 50, 55, 60, 65, 69, 73, 76, 79, 81], 3: [0, 0, 1, 3, 6, 10, 15, 21, 27, 33, 39, 45, 50, 56, 60, 65, 69, 72],
    4: [0, 0, 0, 0, 2, 4, 7, 11, 17, 22, 28, 34, 40, 46, 52, 57, 61, 65], 5: [0, 0, 0, 0, 0, 1, 3, 6, 9, 14, 19, 25, 31, 37, 43, 49, 54, 59], 6: [0, 0, 0, 0, 0, 0, 1, 2, 4, 7, 11, 18, 24, 29, 34, 40, 47, 52] };
  function badClock(root) {
    var g = head(root, "Còn kịp tenpai không?", "Kéo hai thanh. 100 ô là 100 ván giống hệt thế này, ô sáng là ván kịp tenpai nếu chỉ tự bốc và luôn đánh đúng.");
    var setG = MJ.gauges(g, ["Kịp tenpai"]), sh = 4, turn = 4, ctl = h("div", "row mid"), dots = h("div", "dots100"), say = h("div", "say"), i;
    ctl.innerHTML = '<label>Tay đang <b class="a"></b> <input type="range" min="1" max="6" value="4"></label><label>Lượt <b class="b"></b> <input type="range" min="0" max="17" value="4"></label>';
    for (i = 0; i < 100; i++) dots.appendChild(h("i"));
    var order = []; for (i = 0; i < 100; i++) order.push((i * 37 + 11) % 100);
    put(root, [ctl, dots, say]); var inp = ctl.querySelectorAll("input"); inp[0].oninput = function () { sh = +this.value; draw(); }; inp[1].oninput = function () { turn = +this.value; draw(); };
    function draw() {
      var p = TENPAI_P[sh][17 - turn]; ctl.querySelector(".a").textContent = sh + "-shanten"; ctl.querySelector(".b").textContent = turn ? turn : "0 (mới chia)";
      setG({ "Kịp tenpai": p + "%" }); order.forEach(function (x, k) { dots.children[x].className = k < p ? "on" : ""; });
      say.innerHTML = "<p>" + (p >= 50 ? "<strong>Còn kịp.</strong> Cứ xây tay bình thường." : p >= 20 ? "<strong>Lưng chừng.</strong> Chỉ đi tiếp nếu tay đắt, hoặc gọi được để nhanh lên. Bắt đầu giữ lại một hai lá an toàn." : "<strong>Gần như không kịp.</strong> Đổi mục tiêu: không đâm pháo. Giữ lá chữ đã ra, đánh lá giữa nguy hiểm trước khi có người riichi.") + "</p>";
    }
    draw();
  }

  /* ================= Bài 12: điểm rank ================= */
  var UMA = [15, 5, -5, -15];
  function rankPoints(place, score, hanchan, base4) { var b = (hanchan ? [40, 20, 0] : [20, 10, 0]).concat(-base4)[place - 1], s = Math.ceil((score - 25000) / 1000 - 1e-9); return { base: b, uma: UMA[place - 1], soten: s, total: b + UMA[place - 1] + s }; }
  function rankPt(root) {
    var g = head(root, "Một trận đáng bao nhiêu điểm xếp hạng?", "Ví dụ theo Hololive Mahjong, phòng Bronze, 4 người. Chọn hạng và kéo điểm cuối trận.");
    var setG = MJ.gauges(g, ["Điểm rank"]), place = 2, score = 26000, han = false, b4 = 10, ctl = h("div", "chips"), sl = h("div", "row mid"), bars = h("div", "ptbars"), say = h("div", "say"), pb = [];
    [1, 2, 3, 4].forEach(function (p) { var b = btn("Hạng " + p, "ghost", function () { place = p; draw(); }); pb.push(b); ctl.appendChild(b); });
    var hb = btn("Hanchan", "ghost", function () { han = !han; b4 = han ? 20 : 10; r[1].max = han ? 40 : 20; r[1].min = han ? 10 : 5; r[1].value = b4; draw(); }); ctl.appendChild(hb);
    sl.innerHTML = '<label>Điểm cuối trận <b class="s"></b> <input type="range" min="0" max="60000" step="100" value="26000"></label><label>Phạt hạng 4: <b class="f"></b> <input type="range" min="5" max="20" value="10"></label>';
    put(root, [ctl, sl, bars, say]); var r = sl.querySelectorAll("input"); r[0].oninput = function () { score = +this.value; draw(); }; r[1].oninput = function () { b4 = +this.value; draw(); };
    for (var i = 0; i < 4; i++) bars.appendChild(h("div", "", "<span>Hạng " + (i + 1) + "</span><em><i></i></em><b></b>"));
    function sg(n) { return n > 0 ? "+" + n : String(n).replace("-", "−"); }
    function draw() {
      pb.forEach(function (b, i) { b.setAttribute("aria-pressed", i + 1 === place); }); hb.setAttribute("aria-pressed", han); sl.querySelector(".s").textContent = score; sl.querySelector(".f").textContent = "−" + b4;
      var x = rankPoints(place, score, han, b4), mx = 90; setG({ "Điểm rank": sg(x.total) });
      [].forEach.call(bars.children, function (d, i) { var y = rankPoints(i + 1, score, han, b4).total, e = d.querySelector("i"); d.className = i + 1 === place ? "now" : ""; e.className = y < 0 ? "neg" : ""; e.style.width = Math.min(50, Math.abs(y) / mx * 50) + "%"; e.style.left = y < 0 ? 50 - Math.min(50, -y / mx * 50) + "%" : "50%"; d.lastChild.textContent = sg(y); });
      say.innerHTML = "<p>" + sg(x.base) + " cơ bản, " + sg(x.uma) + " uma, " + sg(x.soten) + " từ điểm số. Cùng số điểm này, lên một hạng đáng giá " + (place > 1 ? rankPoints(place - 1, score, han, b4).total - x.total : "—") + (place > 1 ? " điểm rank, bằng " + (rankPoints(place - 1, score, han, b4).total - x.total) + "000 điểm trên bàn." : ".") + "</p>";
    }
    draw();
  }

  /* ================= Bài 12: ván cuối ================= */
  var HV = [["1 han", 30, 1], ["1 han 40 fu", 40, 1], ["2 han", 30, 2], ["2 han 40 fu", 40, 2], ["3 han", 30, 3], ["3 han 40 fu", 40, 3], ["Mangan (4–5 han)", 0, 2000], ["Haneman (6 han)", 0, 3000], ["Baiman (8 han)", 0, 4000], ["Sanbaiman (11 han)", 0, 6000], ["Yakuman", 0, 8000]];
  var up = function (x) { return Math.ceil(x / 100) * 100; };
  function baseOf(v) { return v[1] ? v[1] * Math.pow(2, v[2] + 2) : v[2]; }
  function overtake(sc, me, dealer, target) {
    var gap = sc[target] - sc[me], out = { gap: gap, ron: null, tsumo: null, direct: null };
    HV.forEach(function (v) {
      var b = baseOf(v), r = up(b * (me === dealer ? 6 : 4)), pay = function (p) { return me === dealer || p === dealer ? up(b * 2) : up(b); }, gain = 0;
      for (var p = 0; p < 4; p++) if (p !== me) gain += pay(p);
      if (!out.ron && r > gap) out.ron = { v: v[0], pts: r };
      if (!out.direct && 2 * r > gap) out.direct = { v: v[0], pts: r };
      if (!out.tsumo && gain + pay(target) > gap) out.tsumo = { v: v[0], pts: gain, diff: gain + pay(target) };
    });
    return out;
  }
  function lastHand(root) {
    head(root, "Nam 4: cần tay bao nhiêu để vượt?", "Sửa điểm theo trận của bạn. Máy tính tay nhỏ nhất cho từng cách thắng, có tính kiriage mangan.");
    var N = ["Bạn", "Bên phải", "Đối diện", "Bên trái"], sc = [22900, 25100, 13000, 39000], dealer = 3, row = h("div", "scores"), out = h("div", "ovt"), say = h("div", "say"), pre = h("div", "row mid"), inp = [], rk = [], db = [];
    N.forEach(function (n, i) { var d = h("div", "pl", "<b>" + n + "</b><small></small>"), x = h("input"), b = btn("Nhà cái", "ghost", function () { dealer = i; draw(); }); x.type = "number"; x.step = 100; x.setAttribute("aria-label", "Điểm của " + n.toLowerCase()); x.oninput = function () { sc[i] = +x.value || 0; draw(true); }; d.appendChild(x); d.appendChild(b); row.appendChild(d); inp.push(x); rk.push(d.children[1]); db.push(b); });
    [["Hạng 3, sát nút", [22900, 25100, 13000, 39000], 3], ["Bét, cách 1800", [18200, 35000, 26800, 20000], 1], ["Nhì, cách 9500", [27000, 20000, 16500, 36500], 1], ["Dẫn đầu dưới 30000", [28500, 26000, 24500, 21000], 2]].forEach(function (p) { pre.appendChild(btn(p[0], "", function () { sc = p[1].slice(); dealer = p[2]; draw(); })); });
    put(root, [pre, h("br"), row, out, say]);
    function draw(typing) {
      if (!typing) inp.forEach(function (x, i) { x.value = sc[i]; });
      var ord = [0, 1, 2, 3].sort(function (a, b) { return sc[b] - sc[a]; }), mine = ord.indexOf(0); ord.forEach(function (p, i) { rk[p].textContent = "Hạng " + (i + 1); }); db.forEach(function (b, i) { b.setAttribute("aria-pressed", i === dealer); });
      var html = ""; ord.slice(0, mine).reverse().forEach(function (t) {
        var o = overtake(sc, 0, dealer, t), c = function (x, l) { return "<td>" + (x ? "<strong>" + x.v + "</strong><br><small>" + x.pts + (x.diff ? " điểm, thu hẹp " + x.diff : " điểm") + "</small>" : "không đủ") + "</td>"; };
        html += "<tr><td>Vượt <strong>" + N[t].toLowerCase() + "</strong><br><small>đang cách " + o.gap + "</small></td>" + c(o.ron) + c(o.tsumo) + c(o.direct) + "</tr>";
      });
      out.innerHTML = html ? "<table><tr><th></th><th>Ron người khác</th><th>Tsumo</th><th>Ron đúng người đó</th></tr>" + html + "</table>" : "";
      var tot = sc.reduce(function (a, b) { return a + b; }, 0), top = sc[ord[0]];
      say.innerHTML = "<p>" + (mine === 0 ? "Bạn đang nhất. " + (top < 30000 ? "Nhưng chưa ai có 30000: trận chưa kết thúc. Cần thêm " + (30000 - top) + " điểm để chốt." : "Hơn người thứ hai " + (sc[0] - sc[ord[1]]) + " điểm. Tay rẻ và nhanh là đủ.") : "Lấy cột <strong>Ron người khác</strong> làm mốc: đòi hỏi nhất nhưng thực tế nhất.") + (tot % 100000 ? " (Tổng điểm đang là " + tot + ", thường phải là 100000.)" : "") + "</p>";
    }
    draw();
  }

  /* ================= Bài 13: các dạng 1-shanten ================= */
  var ONE = [["Hoàn hảo", "123m 456p 667s 34p 99m", "Hai ryanmen, một cái kèm lá đệm tạo đôi thứ hai. Tenpai kiểu gì cũng giữ được một ryanmen."], ["Hai ryanmen + lá an toàn", "123m 456p 67s 34p 99m 4z", "Ít lá hơn một chút, nhưng có sẵn một lá để đánh khi bị riichi."],
    ["Lá lẻ nở ra", "123m 789p 234s 99m 4p 6s", "Ba bộ và đôi đã xong, chờ một trong hai lá lẻ kết bạn. Nhận rất nhiều lá, nhưng hay ra chờ xấu."], ["Chưa có đôi", "123m 456p 789m 45s 9p 1s", "Ghép đôi thì được ryanmen, hoàn thành dãy thì phải chờ tanki."],
    ["Ryanmen + kanchan", "123m 567m 78s 35p 11s 4z", "Nếu ryanmen vào trước thì còn lại kanchan."], ["Hai chờ xấu", "123m 567m 68s 35p 11s 4z", "Đi đường nào cũng ra kanchan."], ["Chiitoitsu", "11m 44m 77p 99p 33s 6s 2z 5z", "Ba lá lẻ, mỗi lá còn 3. Luôn kết thúc ở chờ tanki."]];
  function oneShanten13(s) {
    var c = M.toCounts(ids(s)), u = M.ukeire(c), good = 0, draws = [];
    u.kinds.forEach(function (k) {
      c[k]++; var left = 5 - c[k], r = M.analyze(c)[0], ok = r.kinds.length >= 2 && r.total >= 5; c[k]--;
      if (ok) good += left; draws.push({ id: k, left: left, discard: r.discard, waits: r.kinds, total: r.total, good: ok });
    });
    return { total: u.total, shanten: u.shanten, good: Math.round(good / u.total * 100), draws: draws };
  }
  function oneShanten(root) {
    var g = head(root, "Bảy kiểu 1-shanten", "Cùng là 1-shanten nhưng rất khác nhau. Chọn một kiểu, rồi bấm lá ở dưới để bốc và xem chờ cuối cùng.");
    var setG = MJ.gauges(g, ["Ukeire", "Ra chờ tốt"]), chips = h("div", "chips"), pool = h("div", "zone"), hand = h("div", "zone fit"), say = h("div", "say"), dr = h("div", "accept"), board = new MJ.Board(), i = 0, d = null, lab = h("div", "zone-label", "&nbsp;");
    ONE.forEach(function (o, k) { chips.appendChild(btn(o[0], "ghost", function () { i = k; d = null; draw(); })); });
    put(root, [chips, lab, pool, hand, say, dr]);
    function draw() {
      pressed(chips, i); var R = oneShanten13(ONE[i][1]), c = ids(ONE[i][1]), s = ONE[i][1]; setG({ "Ukeire": R.total, "Ra chờ tốt": R.good + "%" });
      if (d) { c.push(d.id); c.splice(c.indexOf(d.discard), 1); s = MJ.split(c).map(function (b) { return str(b.ids); }).join(" "); }
      board.set([{ zone: hand, str: s, good: d ? nm(d.id) : "" }, { zone: pool, str: d ? str(d.waits) : "", good: d ? str(d.waits) : "" }]); lab.innerHTML = d ? "Chờ " + d.total + " lá" : "&nbsp;";
      say.innerHTML = "<p>" + (d ? "Bốc " + small(d.id) + ", bỏ " + small(d.discard) + ": tenpai, <strong>" + (d.good ? "chờ tốt" : "chờ xấu") + "</strong>." : ONE[i][2]) + "</p>";
      dr.innerHTML = ""; R.draws.forEach(function (x) { var w = h("span", "n"), e = MJ.tileEl(x.id); e.style.setProperty("--tw", "36px"); e.classList.add("click"); if (x.good) e.classList.add("good"); MJ.press(e, function () { d = x; MJ.clack(); draw(); }); w.appendChild(e); w.appendChild(document.createTextNode("×" + x.left)); dr.appendChild(w); });
    }
    ready(draw);
  }

  /* ================= Bài 14: máy phân tích ================= */
  function analyzer(root) {
    var g = head(root, "Máy phân tích tay của bạn", "Bấm lá ở bảng dưới để thêm vào tay, bấm lá trên tay để bỏ ra. Đủ lá là có kết quả.");
    var setG = MJ.gauges(g, ["Số lá", "Shanten"]), hand = h("div", "zone fit"), out = h("div", "ana"), say = h("div", "say"), ctl = h("div", "row mid"), map = h("div", "smap mini"), a = [], melds = 0, seen = new Array(34).fill(0), mode = false, board = new MJ.Board(), cells = [];
    var txt = h("input", "mp"); txt.placeholder = "hoặc gõ: 234m56m345p77p3568s"; txt.setAttribute("aria-label", "Nhập tay bằng ký hiệu mpsz"); txt.onchange = function () { a = ids(txt.value).slice(0, 14); draw(); };
    var mb = btn("Đã gọi: 0 bộ", "", function () { melds = (melds + 1) % 5; mb.textContent = "Đã gọi: " + melds + " bộ"; draw(); }), sb = btn("Đánh dấu lá đã lộ", "ghost", function () { mode = !mode; sb.setAttribute("aria-pressed", mode); draw(); }); sb.setAttribute("aria-pressed", false);
    [txt, mb, sb, btn("Xoá tay", "", function () { a = []; txt.value = ""; draw(); }), btn("Xoá lá lộ", "", function () { seen.fill(0); draw(); })].forEach(function (x) { ctl.appendChild(x); });
    for (var i = 0; i < 34; i++) (function (i) { var c = h("button", "cell"); c.type = "button"; c.appendChild(MJ.tileEl(i)); c.appendChild(h("span", "rk", "")); c.onclick = function () { var inH = a.filter(function (x) { return x === i; }).length; if (mode) seen[i] = (seen[i] + 1) % (5 - inH); else if (a.length < 14 - 3 * melds && inH + seen[i] < 4) a.push(i); MJ.clack(); draw(i); }; cells.push(c); map.appendChild(c); })(i);
    put(root, [hand, say, out, ctl, map]);
    function draw(at) {
      a.sort(function (x, y) { return x - y; }); var need = 14 - 3 * melds, c = M.toCounts(a);
      board.set([{ zone: hand, str: str(a), tile: function (e, t) { e.classList.add("click"); MJ.press(e, function () { a.splice(a.indexOf(t.id), 1); draw(); }); } }], { from: at != null && !mode ? cells[at] : null });
      cells.forEach(function (x, i) { x.lastChild.textContent = seen[i] ? "lộ " + seen[i] : c[i] ? "tay " + c[i] : ""; });
      var tot = function (r) { return r.kinds.reduce(function (s, k) { return s + Math.max(0, 4 - c[k] + (r.discard === k ? 1 : 0) - seen[k]); }, 0); }, S = function (s) { return s < 0 ? "Thắng" : s === 0 ? "Tenpai" : s; };
      out.innerHTML = ""; var o = { melds: melds };
      if (a.length === need) {
        var sh = M.shanten(c, o), R = M.analyze(c, o).map(function (r) { r.t = tot(r); return r; }).sort(function (x, y) { return x.shanten - y.shanten || y.t - x.t; });
        setG({ "Số lá": a.length + "/" + need, "Shanten": S(sh) }); say.innerHTML = sh < 0 ? "<p><strong>Tay đã đủ 4 bộ và 1 đôi.</strong> Nhớ kiểm tra yaku.</p>" : "<p>Nhanh nhất: bỏ " + small(R[0].discard) + ". Máy chỉ đo tốc độ, chưa tính han và an toàn.</p>";
        out.innerHTML = "<table><tr><th>Bỏ</th><th>Còn</th><th>Nhận</th><th>Lá tiến tay</th></tr>" + R.slice(0, 6).map(function (r) { return "<tr" + (r.t === R[0].t && r.shanten === R[0].shanten ? ' class="isbest"' : "") + "><td>" + small(r.discard) + "</td><td>" + (r.shanten === 0 ? "Tenpai" : r.shanten + "-shanten") + "</td><td>" + r.t + " lá</td><td>" + r.kinds.slice(0, 12).map(small).join("") + (r.kinds.length > 12 ? " …" : "") + "</td></tr>"; }).join("") + "</table>";
      } else if (a.length === need - 1) { var u = M.ukeire(c, o); u.discard = -1; setG({ "Số lá": a.length + "/" + need, "Shanten": S(u.shanten) }); say.innerHTML = "<p>" + (u.shanten === 0 ? "Tenpai, chờ " : "Tay nhận ") + "<strong>" + tot(u) + " lá</strong>: " + u.kinds.slice(0, 14).map(small).join("") + "</p>"; }
      else { setG({ "Số lá": a.length + "/" + need, "Shanten": "–" }); say.innerHTML = "<p>" + (a.length > need ? "Thừa lá so với số bộ đã gọi. Bấm lá trên tay để bỏ bớt." : "Còn thiếu " + (need - 1 - a.length) + " lá để tính ukeire, " + (need - a.length) + " lá để chọn lá đánh.") + "</p>"; }
    }
    ready(function () { a = ids("4568m237p34566s35z"); draw(); });
  }

  /* ================= Bài 14: sổ lỗi ================= */
  var CAT = [["Đánh sai lá", "0001-five-block-method"], ["Riichi / dama", "0003-riichi-judgement"], ["Đẩy khi nên bỏ", "0004-defense-basics"], ["Bỏ khi nên đẩy", "0004-defense-basics"], ["Gọi lá sai", "0005-calling"], ["Chọn hướng tay", "0010-hand-direction"], ["Tính sai ván cuối", "0012-placement"], ["Bấm nhầm, vội", "0014-self-review"]];
  function mistakes(root) {
    head(root, "Sổ lỗi", "Sau mỗi trận ghi tối đa 3 lỗi. Sau 10 trận, thanh dài nhất là bài cần học lại.");
    var L = []; try { L = JSON.parse(localStorage.getItem("mj-mistakes") || "[]"); } catch (e) {}
    var chips = h("div", "chips"), form = h("div", "row mid"), inp = h("input", "mp"), bars = h("div", "ptbars plain"), list = h("ul", "mlist"), tools = h("div", "row mid"), cat = 0; inp.placeholder = "Chuyện gì xảy ra? Ví dụ: Đ3, giữ 5s không suji, đâm mangan"; inp.maxLength = 160; inp.setAttribute("aria-label", "Mô tả lỗi");
    CAT.forEach(function (c, i) { chips.appendChild(btn(c[0], "ghost", function () { cat = i; pressed(chips, i); })); }); pressed(chips, 0);
    function add() { L.unshift({ c: cat, t: inp.value.trim(), at: Date.now() }); inp.value = ""; save(); MJ.clack(); draw(); }
    inp.onkeydown = function (e) { if (e.key === "Enter") add(); }; form.appendChild(inp); form.appendChild(btn("Ghi lỗi", "go", add));
    var cp = btn("Chép sổ lỗi", "", function () { var t = "Sổ lỗi riichi\n" + L.map(function (x) { return "- " + CAT[x.c][0] + (x.t ? ": " + x.t : ""); }).join("\n"); navigator.clipboard.writeText(t).then(function () { cp.textContent = "Đã chép"; }, function () { prompt("Chép dòng này:", t); }); }); tools.appendChild(cp);
    put(root, [chips, form, bars, list, tools]);
    function save() { try { localStorage.setItem("mj-mistakes", JSON.stringify(L)); } catch (e) {} }
    function draw() {
      var n = CAT.map(function (_, i) { return L.filter(function (x) { return x.c === i; }).length; }), mx = Math.max.apply(null, n.concat(1)); bars.innerHTML = ""; list.innerHTML = ""; tools.style.display = L.length ? "" : "none";
      n.map(function (v, i) { return [v, i]; }).filter(function (x) { return x[0]; }).sort(function (a, b) { return b[0] - a[0]; }).forEach(function (x, k) { var d = h("div", k ? "" : "now", '<span><a href="' + CAT[x[1]][1] + '.html">' + CAT[x[1]][0] + "</a></span><em><i style='left:0;width:" + x[0] / mx * 100 + "%'></i></em><b>" + x[0] + "</b>"); bars.appendChild(d); });
      if (!L.length) list.appendChild(h("li", "", "Chưa có lỗi nào. Chọn loại lỗi, viết một câu, bấm Ghi lỗi."));
      L.slice(0, 12).forEach(function (x, i) { var li = h("li"); li.textContent = CAT[x.c][0] + (x.t ? ": " + x.t : "") + " "; var b = h("button", "x", "bỏ"); b.type = "button"; b.onclick = function () { L.splice(i, 1); save(); draw(); }; li.appendChild(b); list.appendChild(li); });
    }
    draw();
  }

  /* ================= Bài 6: ai trả bao nhiêu ================= */
  function payTable(root) {
    var g = head(root, "Ai trả cho bạn bao nhiêu?", "Đổi cách thắng và chỗ ngồi. Điểm bay từ người trả sang bạn."), setG = MJ.gauges(g, ["Bạn nhận"]);
    var N = ["Bên phải", "Đối diện", "Bên trái"], dealer = false, win = "ron", han = 2, ctl = h("div", "row mid"), t = h("div", "table4"), seat = [], mid = h("div", "mid"), say = h("div", "say"), who = 1;
    var B = [btn("Ron", "ghost", function () { win = "ron"; draw(); }), btn("Tsumo", "ghost", function () { win = "tsumo"; draw(); }), btn("Bạn là nhà cái", "ghost", function () { dealer = !dealer; draw(); })]; B.forEach(function (b) { ctl.appendChild(b); });
    [1, 2, 3, 4, 6].forEach(function (n) { var b = btn(n === 4 ? "Mangan" : n === 6 ? "Haneman" : n + " han", "", function () { han = n; draw(); }); b.dataset.h = n; ctl.appendChild(b); });
    ["right", "top", "left"].forEach(function (a, i) { var s = h("div", "seat pay", "<span>" + N[i] + "</span><small></small><b></b>"); s.style.gridArea = a; t.appendChild(s); seat.push(s); s.onclick = function () { who = i; draw(); }; });
    mid.style.gridArea = "mid"; t.appendChild(mid); var me = h("div", "seat pay turn", "<span>Bạn</span><small></small><b></b>"); me.style.gridArea = "me"; t.appendChild(me); put(root, [ctl, h("br"), t, say]);
    function draw() {
      var b = han === 4 ? 2000 : han === 6 ? 3000 : 30 * Math.pow(2, han + 2), D = dealer ? -1 : 0, p = [0, 1, 2].map(function (i) { return win === "ron" ? (i === who ? up(b * (dealer ? 6 : 4)) : 0) : up(b * (dealer || i === D ? 2 : 1)); }), sum = p[0] + p[1] + p[2];
      B[0].setAttribute("aria-pressed", win === "ron"); B[1].setAttribute("aria-pressed", win === "tsumo"); B[2].setAttribute("aria-pressed", dealer); [].forEach.call(ctl.querySelectorAll("[data-h]"), function (x) { x.classList.toggle("go", +x.dataset.h === han); });
      seat.forEach(function (s, i) { s.children[1].textContent = i === D ? "nhà cái" : win === "ron" && i === who ? "đánh lá bạn cần" : ""; var e = s.lastChild; e.textContent = p[i] ? "−" + p[i] : "0"; s.classList.toggle("skip", !p[i]);
        if (p[i] && !MJ.ui.reduce) { var a = s.getBoundingClientRect(), z = me.getBoundingClientRect(), c = h("i", "coin", p[i]); s.appendChild(c); c.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + (z.left + z.width / 2 - a.left - a.width / 2) + "px," + (z.top - a.top) + "px)", opacity: 0 }], { duration: 750, easing: "ease-in" }).onfinish = function () { c.remove(); }; } });
      me.children[1].textContent = dealer ? "nhà cái" : "nhà con"; me.lastChild.textContent = "+" + sum; setG({ "Bạn nhận": sum }); mid.innerHTML = "<p>" + (win === "ron" ? "Một người trả hết" : "Ba người chia nhau") + "</p>";
      say.innerHTML = "<p>" + (win === "ron" ? "Bấm vào một người khác để đổi người đánh lá đó: số điểm bạn nhận không đổi, chỉ người trả đổi." : dealer ? "Bạn là nhà cái: ba người trả bằng nhau." : "Nhà cái (bên phải) trả gấp đôi hai người kia. Vì vậy ngồi ghế cái lúc người khác tsumo là thiệt.") + "</p>";
    }
    ready(draw);
  }

  /* ================= Bài 12: khoảng cách thu hẹp ================= */
  function gapBars(root) {
    head(root, "Cùng một tay mangan, ba kết quả", "Bạn 20000, đối thủ 34000. Bấm từng cách thắng.");
    var ctl = h("div", "row mid"), bars = h("div", "ptbars plain"), say = h("div", "say"), O = [["Ron người khác", 8000, 0], ["Tsumo", 8000, 2000], ["Ron đúng người đó", 8000, 8000]], cur = -1;
    O.forEach(function (o, i) { ctl.appendChild(btn(o[0], "ghost", function () { cur = i; MJ.clack(); draw(); })); }); ctl.appendChild(btn("Đặt lại", "", function () { cur = -1; draw(); }));
    ["Bạn", "Đối thủ"].forEach(function (n) { bars.appendChild(h("div", "", "<span>" + n + "</span><em><i style='left:0'></i></em><b></b>")); }); put(root, [ctl, bars, say]);
    function draw() {
      pressed(ctl, cur); var o = cur < 0 ? ["", 0, 0] : O[cur], a = 20000 + o[1], b = 34000 - o[2]; bars.className = "ptbars plain"; bars.children[0].className = "now";
      [a, b].forEach(function (v, i) { bars.children[i].querySelector("i").style.width = v / 40000 * 100 + "%"; MJ.countUp(bars.children[i].lastChild, parseInt(bars.children[i].lastChild.textContent, 10) || v, v, 450); });
      say.innerHTML = "<p>" + (cur < 0 ? "Đang cách 14000." : "Thu hẹp <strong>" + (o[1] + o[2]) + "</strong>. " + (a > b ? "Bạn vượt lên, hơn " + (a - b) + "." : "Vẫn còn kém " + (b - a) + ".")) + "</p>";
    }
    draw();
  }

  var api = { RIVERS: RIVERS, dirShanten: dirShanten, DHANDS: DHANDS, TENPAI_P: TENPAI_P, rankPoints: rankPoints, overtake: overtake, ONE: ONE, oneShanten13: oneShanten13 };
  if (W) Object.assign(window.MJ, api, { riverRead: riverRead, directions: directions, badClock: badClock, rankPt: rankPt, lastHand: lastHand, oneShanten: oneShanten, analyzer: analyzer, mistakes: mistakes, payTable: payTable, gapBars: gapBars });
  else module.exports = api;
})();
