/* defense.js — xếp hạng độ an toàn của lá bài trước một người đã riichi (đơn giản hoá từ RB1 bảng 8.5).
 * Bài 8 thêm kabe / one-chance (RB1 §8.2.3): bật bằng {kabe:true} ở từng câu. Cần shanten.js; drill cần thêm tiles.js.
 *
 * MJ.safety(id, genbutsuCounts, discardedCounts) → {score, label}
 *   genbutsuCounts: mảng 34 — lá trong sông của người riichi
 *   discardedCounts: mảng 34 — mọi lá đã bị đánh ra trên bàn (mọi người), dùng để đếm lá chữ
 * MJ.safetyDrill(el, [{river:"mpsz theo thứ tự, lá cuối = lá riichi", others:"mpsz", hand:"14 lá", ctx, explain,
 *                      kabe:true, dora:"lá chỉ dora", called:"bộ người khác đã gọi", late:true}], {key})
 */
(function (root) {
  var MJ = root.MJ || (typeof require !== "undefined" ? require("./shanten.js") : null);

  // Mỗi loại lá: [score, nhãn, hạng RB1 bảng 8.5]
  var K = {
    gb:   [100, "Genbutsu — an toàn tuyệt đối", "100%"],
    h2:   [90, "Lá chữ, đã có ≥ 2 lá bị đánh ra", "AAA"],
    s19:  [85, "Suji 1/9", "AA"],
    nc19: [85, "No-chance 1/9 (kabe chặn ryanmen)", "AA"],
    h1:   [80, "Lá chữ, đã có 1 lá bị đánh ra", "A+"],
    nc:   [70, "No-chance (kabe chặn mọi ryanmen)", "A"],
    s456: [70, "Suji 4/5/6 (cả hai đầu suji đều là genbutsu)", "A"],
    s28:  [65, "Suji 2/8", "BBB"],
    doc:  [64, "Double one-chance", "BBB-"],
    s37:  [60, "Suji 3/7", "BB+"],
    oc:   [60, "One-chance (đầu/giữa ván)", "BB+"],
    h0:   [55, "Lá chữ chưa ai đánh", "BB-"],
    t:    [50, "1/9 không suji", "B"],
    ocl:  [40, "One-chance (cuối ván, gần như lá thường)", "CC"],
    n28:  [30, "2/8 không suji", "C"],
    n37:  [20, "3/7 không suji", "DDD"],
    n456: [10, "4/5/6 không suji — nguy hiểm nhất", "DD"]
  };
  var TIERS = Object.keys(K).map(function (k) { return K[k]; });
  function mk(k) { return { score: K[k][0], label: K[k][1], rank: K[k][2], kind: k }; }

  // vis (tuỳ chọn): mảng 34 — mọi lá bạn nhìn thấy (sông cả bàn, tay mình, lá chỉ dora, bộ đã gọi).
  // Có vis thì tính thêm kabe (4 lá lộ = no-chance) và one-chance (3 lá lộ).
  function safety(id, gb, disc, vis, late) {
    if (gb[id]) return mk("gb");
    if (id >= 27) return mk(disc[id] >= 2 ? "h2" : disc[id] === 1 ? "h1" : "h0");
    var n = id % 9 + 1, b = id - (n - 1);
    // các hình ryanmen có thể chờ lá n: [lá 1, lá 2, lá chờ còn lại]
    var shapes = [];
    if (n <= 6) shapes.push([b + n, b + n + 1, b + n + 2]);       // (n+1,n+2) chờ n & n+3
    if (n >= 4) shapes.push([b + n - 3, b + n - 2, b + n - 4]);   // (n-2,n-1) chờ n-3 & n
    var lv = shapes.map(function (s) {
      if (gb[s[2]]) return "suji";
      if (!vis) return "none";
      if (vis[s[0]] >= 4 || vis[s[1]] >= 4) return "kabe";
      if (vis[s[0]] >= 3 && vis[s[1]] >= 3) return "d2";
      if (vis[s[0]] >= 3 || vis[s[1]] >= 3) return "d1";
      return "none";
    });
    var allSuji = lv.every(function (x) { return x === "suji"; });
    var base = (n === 1 || n === 9) ? (allSuji ? "s19" : "t") : (n === 2 || n === 8) ? (allSuji ? "s28" : "n28") :
      (n === 3 || n === 7) ? (allSuji ? "s37" : "n37") : (allSuji ? "s456" : "n456");
    if (allSuji) return mk(base);
    var alt = null;
    if (lv.every(function (x) { return x === "suji" || x === "kabe"; })) alt = (n === 1 || n === 9) ? "nc19" : "nc";
    else if (lv.indexOf("none") < 0) alt = lv.indexOf("d1") >= 0 ? (late ? "ocl" : "oc") : "doc";
    return alt && K[alt][0] > K[base][0] ? mk(alt) : mk(base);
  }

  // extra: {kabe:true, dora:"lá chỉ dora", called:"bộ đã gọi trên bàn", late:true}
  function rank(handStr, riverStr, othersStr, extra) {
    extra = extra || {};
    var gb = MJ.toCounts(MJ.parse(riverStr));
    var disc = MJ.toCounts(MJ.parse(riverStr + (othersStr || "")));
    var vis = extra.kabe ? MJ.toCounts(MJ.parse(riverStr + (othersStr || "") + handStr + (extra.dora || "") + (extra.called || "").replace(/\s+/g, ""))) : null;
    var c = MJ.toCounts(MJ.parse(handStr)), out = [];
    for (var i = 0; i < 34; i++) if (c[i]) { var r = safety(i, gb, disc, vis, extra.late); r.id = i; out.push(r); }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function safetyDrill(el, items, opts) {
    opts = opts || {};
    var key = opts.key ? "mj-safety-" + opts.key : null, saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) {}
    var right = 0, done = 0, sc = document.createElement("div"); sc.className = "score";
    function line() { sc.textContent = "Điểm: " + right + " / " + done + (done < items.length ? "  (còn " + (items.length - done) + " câu)" : "  — xong!"); }

    items.forEach(function (it, qi) {
      var res = rank(it.hand, it.river, it.others, it);
      var best = res[0].score;
      var box = document.createElement("div"); box.className = "q";
      box.innerHTML = '<div class="prompt">Tình huống ' + (qi + 1) + '. Đối thủ riichi. Bạn bỏ cuộc — đánh lá nào an toàn nhất?</div>' +
        (it.ctx ? '<div class="ctx">' + it.ctx + "</div>" : "") +
        '<div class="ctx">Sông bài của người riichi (lá xoay ngang = lá riichi):</div>';
      var river = document.createElement("div"); river.className = "hand river mat";
      var rt = MJ.parse(it.river);
      rt.forEach(function (t, i) { var e = MJ.tileEl(t.id, { small: true, red: t.red }); if (i === rt.length - 1) e.classList.add("riichi-tile"); river.appendChild(e); });
      box.appendChild(river);
      if (it.others) {
        var o = document.createElement("div"); o.className = "ctx"; o.textContent = "Người khác đã đánh ra:"; box.appendChild(o);
        var od = document.createElement("div"); MJ.renderHand(od, it.others, { small: true }); od.className = "hand"; box.appendChild(od);
      }
      if (it.called) {
        var cl = document.createElement("div"); cl.className = "ctx"; cl.textContent = "Bộ đã gọi trên bàn (của người khác):"; box.appendChild(cl);
        var cd = document.createElement("div"); MJ.renderHand(cd, it.called, { small: true }); cd.className = "hand"; box.appendChild(cd);
      }
      if (it.dora) {
        var dl = document.createElement("div"); dl.className = "ctx"; dl.textContent = "Lá chỉ dora:"; box.appendChild(dl);
        var dd = document.createElement("div"); MJ.renderHand(dd, it.dora, { small: true }); dd.className = "hand"; box.appendChild(dd);
      }
      var lab = document.createElement("div"); lab.className = "ctx"; lab.textContent = "Tay của bạn:"; box.appendChild(lab);
      var hand = document.createElement("div"); hand.className = "hand mat";
      var fb = document.createElement("div"); fb.className = "fb";
      var answered = false;
      MJ.parse(it.hand).sort(function (a, b) { return a.id - b.id; }).forEach(function (t) {
        var e = MJ.tileEl(t.id, { red: t.red }); e.classList.add("click");
        MJ.press(e, function () {
          if (answered) return; answered = true;
          var mine = res.filter(function (r) { return r.id === t.id; })[0], ok = mine.score === best;
          e.classList.add("picked");
          hand.querySelectorAll(".tile").forEach(function (x) {
            x.classList.remove("click");
            var r = res.filter(function (r) { return r.id === +x.dataset.id; })[0];
            if (r.score === best) x.classList.add("best");
          });
          MJ.rings(hand);
          var html = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Đúng." : "Chưa an toàn nhất.") + "</span> " +
            MJ.tileName(t.id) + ": " + mine.label + ".";
          html += '<table class="uk-table"><tr><th>Lá</th><th>Hạng</th><th>Lý do</th></tr>';
          var seen = {};
          res.forEach(function (r) {
            if (seen[r.score] >= 2) return; seen[r.score] = (seen[r.score] || 0) + 1;
            html += '<tr class="' + (r.score === best ? "isbest" : "") + '"><td><span data-tile="' + MJ.name(r.id) + '"></span></td><td>' + r.rank + "</td><td>" + r.label + "</td></tr>";
          });
          html += "</table>" + (it.explain || "");
          fb.innerHTML = html; fb.classList.add("show"); MJ.autoRender(fb);
          done++; if (ok) right++; line(); MJ.progress(el.id || "safety", done, right, items.length); if (MJ.clack) MJ.clack(ok ? 1.3 : 0.6);
          if (key) { saved[qi] = { pick: t.id, ok: ok, at: Date.now() }; try { localStorage.setItem(key, JSON.stringify(saved)); } catch (err) {} }
        });
        hand.appendChild(e);
      });
      box.appendChild(hand); box.appendChild(fb); el.appendChild(box);
    });
    line(); el.appendChild(sc);
    var prev = Object.keys(saved).length;
    if (prev) { var p = document.createElement("p"); p.className = "meta"; p.textContent = "Lần trước bạn làm " + prev + " tình huống. Làm lại từ trí nhớ."; el.appendChild(p); }
  }

  var api = { safety: safety, safetyRank: rank, safetyDrill: safetyDrill, SAFETY_TIERS: TIERS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MJ = Object.assign(root.MJ || {}, api);
})(typeof window !== "undefined" ? window : this);
