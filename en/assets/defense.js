
(function (root) {
  var MJ = root.MJ || (typeof require !== "undefined" ? require("./shanten.js") : null);

  
  var K = {
    gb:   [100, "Genbutsu: perfectly safe", "100%"],
    h2:   [90, "Honor, ≥ 2 already discarded", "AAA"],
    s19:  [85, "Suji 1/9", "AA"],
    nc19: [85, "No-chance 1/9 (kabe blocks the ryanmen)", "AA"],
    h1:   [80, "Honor, 1 already discarded", "A+"],
    nc:   [70, "No-chance (kabe blocks every ryanmen)", "A"],
    s456: [70, "Suji 4/5/6 (both ends are genbutsu)", "A"],
    s28:  [65, "Suji 2/8", "BBB"],
    doc:  [64, "Double one-chance", "BBB-"],
    s37:  [60, "Suji 3/7", "BB+"],
    oc:   [60, "One-chance (early/mid hand)", "BB+"],
    h0:   [55, "Honor nobody has discarded", "BB-"],
    t:    [50, "Non-suji 1/9", "B"],
    ocl:  [40, "One-chance (late, almost an ordinary tile)", "CC"],
    n28:  [30, "Non-suji 2/8", "C"],
    n37:  [20, "Non-suji 3/7", "DDD"],
    n456: [10, "Non-suji 4/5/6: the most dangerous", "DD"]
  };
  var TIERS = Object.keys(K).map(function (k) { return K[k]; });
  function mk(k) { return { score: K[k][0], label: K[k][1], rank: K[k][2], kind: k }; }

  
  
  function safety(id, gb, disc, vis, late) {
    if (gb[id]) return mk("gb");
    if (id >= 27) return mk(disc[id] >= 2 ? "h2" : disc[id] === 1 ? "h1" : "h0");
    var n = id % 9 + 1, b = id - (n - 1);
    
    var shapes = [];
    if (n <= 6) shapes.push([b + n, b + n + 1, b + n + 2]);       
    if (n >= 4) shapes.push([b + n - 3, b + n - 2, b + n - 4]);   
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
    function line() { sc.textContent = "Score: " + right + " / " + done + (done < items.length ? "  ( " + (items.length - done) + " left)" : "  — done!"); }

    items.forEach(function (it, qi) {
      var res = rank(it.hand, it.river, it.others, it);
      var best = res[0].score;
      var box = document.createElement("div"); box.className = "q";
      box.innerHTML = '<div class="prompt">Situation ' + (qi + 1) + '. An opponent riichis. You are folding: which tile is safest?</div>' +
        (it.ctx ? '<div class="ctx">' + it.ctx + "</div>" : "") +
        '<div class="ctx">Riichi player\'s discards (the sideways tile is the riichi tile):</div>';
      var river = document.createElement("div"); river.className = "hand river mat";
      var rt = MJ.parse(it.river);
      rt.forEach(function (t, i) { var e = MJ.tileEl(t.id, { small: true, red: t.red }); if (i === rt.length - 1) e.classList.add("riichi-tile"); river.appendChild(e); });
      box.appendChild(river);
      if (it.others) {
        var o = document.createElement("div"); o.className = "ctx"; o.textContent = "Other players have discarded:"; box.appendChild(o);
        var od = document.createElement("div"); MJ.renderHand(od, it.others, { small: true }); od.className = "hand"; box.appendChild(od);
      }
      if (it.called) {
        var cl = document.createElement("div"); cl.className = "ctx"; cl.textContent = "Called sets on the table (other players):"; box.appendChild(cl);
        var cd = document.createElement("div"); MJ.renderHand(cd, it.called, { small: true }); cd.className = "hand"; box.appendChild(cd);
      }
      if (it.dora) {
        var dl = document.createElement("div"); dl.className = "ctx"; dl.textContent = "Dora indicator:"; box.appendChild(dl);
        var dd = document.createElement("div"); MJ.renderHand(dd, it.dora, { small: true }); dd.className = "hand"; box.appendChild(dd);
      }
      var lab = document.createElement("div"); lab.className = "ctx"; lab.textContent = "Your hand:"; box.appendChild(lab);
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
          var html = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Correct." : "Not the safest.") + "</span> " +
            MJ.tileName(t.id) + ": " + mine.label + ".";
          html += '<table class="uk-table"><tr><th>Tile</th><th>Rank</th><th>Reason</th></tr>';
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
    if (prev) { var p = document.createElement("p"); p.className = "meta"; p.textContent = "Last time you did " + prev + " situations. Redo them from memory."; el.appendChild(p); }
  }

  var api = { safety: safety, safetyRank: rank, safetyDrill: safetyDrill, SAFETY_TIERS: TIERS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MJ = Object.assign(root.MJ || {}, api);
})(typeof window !== "undefined" ? window : this);
