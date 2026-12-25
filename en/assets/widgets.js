
(function () {
  var h = MJ.ui.h, btn = MJ.ui.btn, nm = MJ.name, TOUCH = window.matchMedia && matchMedia("(hover: none)").matches;
  function str(ids) { return ids.map(function (x) { return x.red ? "0" + nm(x.id)[1] : nm(x.id === undefined ? x : x.id); }).join(""); }
  function head(root, title, intro) {
    root.classList.add("stage");
    var a = h("div", "stage-head"), l = h("div", "", "<h3>" + title + "</h3><p>" + (intro || "") + "</p>"), g = h("div", "gauges");
    a.appendChild(l); a.appendChild(g); root.appendChild(a); return g;
  }
  var SHN = function (s) { return s < 0 ? "Win" : s === 0 ? "Tenpai" : s; };
  function small(id) { return MJ.tileEl(id, { small: true }).outerHTML; }

  
  function lab(root, o) {
    o = o || {};
    var g = head(root, o.title || "Practice table: draw and discard", o.intro || (TOUCH ? "Tap a tile to inspect it: what the hand accepts without it. Tap again to discard." : "Hover over a tile to see what the hand accepts without it. Click to discard."));
    var setG = MJ.gauges(g, ["Shanten", "Ukeire", "Optimal"]);
    var wallrow = h("div", "wallrow"), river = h("div", "zone river"), say = h("div", "say"), acc = h("div", "accept"), stick = h("div", "stick off"), hand = h("div", "zone fit");
    say.setAttribute("aria-live", "polite");
    [h("div", "zone-label", "18 draws"), wallrow, river, stick, say, hand].forEach(function (x) { root.appendChild(x); });
    var row = h("div", "row mid"), riB = btn("Riichi", "go", riichi), auto = btn("Autoplay", "", toggleAuto), un = btn("Undo", "", undo), sp = btn("Split blocks", "ghost", function () { blocks = !blocks; sp.setAttribute("aria-pressed", blocks); draw(); }),
      xr = btn("X-ray", "ghost", function () { xray = !xray; xr.setAttribute("aria-pressed", xray); draw(); });
    [btn("New hand", "", deal), un, auto, sp, xr, riB].forEach(function (b) { row.appendChild(b); }); root.appendChild(row); root.appendChild(acc);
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
      say.innerHTML = "<p>A new hand. Which discard moves it forward fastest?</p>"; draw(true);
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
      setG({ Shanten: S.end === "win" ? "Win" : r ? SHN(r.shanten) : "–", Ukeire: S.end ? "–" : xray && r ? r.total : S.riichi ? "–" : "?", "Optimal": S.n ? S.ok + "/" + S.n : "–" });
      if (!r || !xray || S.end) return;
      acc.appendChild(h("span", "meta", idle ? "With the best discard, you accept:" : "Cut " + nm(r.discard) + ", you accept:"));
      r.kinds.slice(0, 16).forEach(function (k, i) { if (r.left[i]) acc.appendChild(h("span", "n", small(k) + "×" + r.left[i])); });
      if (r.kinds.length > 16) acc.appendChild(h("span", "meta", "and " + (r.kinds.length - 16) + " more kinds"));
    }
    function tileFn(e, t) {
      e.classList.add("click");
      MJ.press(e, function (ev) {
        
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
        say.innerHTML = ok ? '<p><span class="tag ok">Optimal</span> ' + (mine.shanten === 0 ? "Tenpai! You are waiting on " + mine.total + " tiles." : "No discard keeps more than " + mine.total + " tiles.") + "</p>"
          : '<p><span class="tag no">' + (mine.shanten > best.shanten ? "Back 1 shanten" : "Missed " + (best.total - mine.total) + " tiles") + "</span> Cutting " + small(best.discard) + " means " + (best.shanten === 0 ? "tenpai on " : "accepting ") + best.total + " tiles.</p>";
      }
      var pool = S.hand.concat([S.drawn]), i = pool.indexOf(t); if (i < 0) i = pool.findIndex(function (x) { return x.id === t.id; });
      S.river.push(pool.splice(i, 1)[0]); S.hand = pool; S.drawn = null; MJ.clack();
      if (S.turn >= 18) { S.end = "out"; say.innerHTML = "<p>All 18 draws are gone. " + (MJ.shanten(MJ.toCounts(S.hand)) === 0 ? "You were tenpai, just unlucky." : "You didn't reach tenpai: that is normal, even for strong players.") + "</p>"; draw(); stopAuto(); return; }
      draw(); S.turn++;
      setTimeout(function () { if (S.drawn || S.end) return; S.drawn = S.wall.pop(); if (MJ.shanten(counts()) < 0) win(); else { draw(); if (S.riichi) later(); } }, MJ.ui.reduce ? 0 : 330);
    }
    function win() {
      S.end = "win"; stopAuto(); draw(); MJ.clack(0.7); setTimeout(MJ.clack, 90);
      say.innerHTML = '<p><span class="tag win">Tsumo!</span> You won on turn ' + S.turn + " with " + small(S.drawn.id) + "." + (S.n ? " Optimal discards: " + S.ok + "/" + S.n + " turns." : "") + "</p>";
      if (!MJ.ui.reduce) [].forEach.call(hand.querySelectorAll(".tile"), function (e, i) { e.animate([{ translate: "0 0" }, { translate: "0 -20px" }, { translate: "0 0" }], { duration: 420, delay: 380 + i * 45, easing: "ease-out" }); });
    }
    function riichi() {
      stopAuto(); var t = res[0]; S.riichi = true;
      discard({ id: t.discard }, true);
      say.innerHTML = '<p><span class="tag win">Riichi!</span> Your hand is locked. From now on you discard what you draw, waiting on ' + t.kinds.map(small).join(" ") + "</p>";
    }
    function later() { timer = setTimeout(function () { if (S.riichi && !S.end) discard(S.drawn, true); }, 620); }
    function toggleAuto() { if (timer) return stopAuto(); auto.textContent = "Stop"; (function f() { timer = setTimeout(function () { if (S.end) return stopAuto(); if (S.drawn) discard({ id: res[0].discard }, true); if (!S.end) f(); }, 950); })(); say.innerHTML = "<p>The machine always cuts the tile that keeps the most ukeire. Watch what it throws first and last.</p>"; }
    function stopAuto() { clearTimeout(timer); timer = null; auto.textContent = "Autoplay"; }
    function undo() { if (!hist.length) return; stopAuto(); S = hist.pop(); S.riichi = false; say.innerHTML = "<p>One turn undone. The next draw stays the same, so try another path.</p>"; draw(); }
    onReady(deal);
  }
  function onReady(f) { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", f) : f(); }

  
  function shapeLab(root) {
    var SH = [["3456p", "Nobetan"], ["3445p", "Nakabukure"], ["3457p", "Skip shape"], ["344p", "Ryanmen + 1"], ["557p", "Kanchan + 1"], ["122p", "Penchan + 1"], ["34p", "Ryanmen"], ["46p", "Kanchan"]];
    var g = head(root, "Try draws on each shape", "Choose a shape, then click a tile below to draw it. Outlined tiles move the shape forward.");
    var setG = MJ.gauges(g, ["Tile type", "Tiles"]), chips = h("div", "chips"), zone = h("div", "zone"), say = h("div", "say"), draws = h("div", "zone"), cur = 0, board = new MJ.Board(), drawn = null;
    SH.forEach(function (s, i) { chips.appendChild(btn(s[1], "ghost", function () { cur = i; drawn = null; draw(); })); });
    [chips, h("div", "zone-label", "&nbsp;"), zone, say, h("div", "zone-label", "Click to draw"), draws].forEach(function (x) { root.appendChild(x); });
    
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
          say.innerHTML = "<p>Draw " + small(drawn) + ": <strong>makes a " + (ev.set[0] === ev.set[1] ? "triplet" : "run") + "</strong>" + (ev.rest.length > 1 ? " + " + MJ.BLOCK_VI[ev.type] : ev.rest.length ? ", with one spare to discard" : "") + "." + (ev.v === 4 ? " What is left is a good wait." : "") + "</p>";
        } else { s = str(ids) + " " + nm(drawn); say.innerHTML = "<p>Draw " + small(drawn) + ": it fits nothing. Throw it back.</p>"; }
      } else say.innerHTML = "<p>" + (strong.length ? "Of these, " + strong.map(small).join(" ") + " leave a ryanmen." : "This shape accepts " + tot + " tiles.") + "</p>";
      setG({ "Tile type": kinds, "Tiles": tot });
      board.set([{ zone: zone, str: s, good: drawn != null ? nm(drawn) : "" }], { still: still === true });
      draws.innerHTML = "";
      for (k = 9; k < 18; k++) (function (k) {
        var e = MJ.tileEl(k); e.classList.add("click"); if (good.indexOf(k) >= 0) e.classList.add("good"); else e.classList.add("dim");
        MJ.press(e, function () { drawn = k; MJ.clack(); draw(); }); draws.appendChild(e);
      })(k);
    }
    onReady(function () { draw(true); });
  }

  
  function waitRace(root) {
    var W = [["Three-sided, 11 tiles left", 11], ["Ryanmen, 8 tiles left", 8], ["Nobetan, 6 tiles left", 6], ["Kanchan / shanpon, 4 tiles left", 4], ["Tanki, 3 tiles left", 3], ["Nearly dead wait, 2 tiles left", 2]];
    head(root, "How much better is a good wait?", "Each cell is one hand already in tenpai. Lit cells: drew the winning tile in time. Ron isn't counted, so real win rates are higher.");
    var ctl = h("div", "row mid"), turns = 9, race = h("div", "race"), say = h("div", "say"), run = btn("Run 400 hands", "go", go), t1;
    ctl.innerHTML = '<label><b class="tn">9</b> draws left <input type="range" min="2" max="16" value="9" style="vertical-align:middle"></label>'; ctl.appendChild(run);
    root.appendChild(ctl); root.appendChild(race); root.appendChild(say);
    var L = [1, 3].map(function (d) {
      var l = h("div", "lane"), s = h("select"), c = h("canvas"), b = h("b", "", "–"); s.setAttribute("aria-label", "Type of wait");
      W.forEach(function (w, i) { s.appendChild(new Option(w[0], i, false, i === d)); }); s.onchange = reset; c.width = 800; c.height = 96;
      l.appendChild(s); l.appendChild(c); l.appendChild(b); race.appendChild(l); return { s: s, c: c, b: b };
    });
    var sl = ctl.querySelector("input"); sl.oninput = function () { turns = +sl.value; ctl.querySelector(".tn").textContent = turns; reset(); };
    function exact(n) { var p = 1; for (var i = 0; i < turns; i++) p *= (122 - n - i) / (122 - i); return 1 - p; }
    function reset() { cancelAnimationFrame(t1); L.forEach(function (l) { var x = l.c.getContext("2d"); x.clearRect(0, 0, 800, 96); l.b.textContent = "–"; }); say.innerHTML = "<p>Choose two waits, then run.</p>"; }
    function go() {
      reset(); var i = 0, N = 400, hit = [0, 0];
      (function f() {
        for (var z = 0; z < (MJ.ui.reduce ? N : 3) && i < N; z++, i++) L.forEach(function (l, j) {
          var n = W[l.s.value][1], win = false; for (var t = 0; t < turns; t++) if (Math.random() < n / (122 - t)) { win = true; break; }
          if (win) hit[j]++; var x = l.c.getContext("2d"); x.fillStyle = win ? "#dd9f2c" : "rgba(255,255,255,.13)"; x.fillRect((i % 50) * 16 + 2, Math.floor(i / 50) * 12 + 1, 12, 9);
        });
        L.forEach(function (l, j) { l.b.textContent = Math.round(hit[j] / i * 100) + "%"; });
        if (i < N) t1 = requestAnimationFrame(f);
        else { var a = exact(W[L[0].s.value][1]), b = exact(W[L[1].s.value][1]); say.innerHTML = "<p>Exact values from the formula: <strong>" + Math.round(a * 100) + "%</strong> and <strong>" + Math.round(b * 100) + "%</strong>. " + (Math.max(a, b) / Math.min(a, b) > 1.08 ? "The wider wait hits " + (Math.max(a, b) / Math.min(a, b)).toFixed(1) + " times as often, less than its tile count suggests." : "Nearly equal: now look at hand value instead.") + "</p>"; }
      })();
    }
    reset();
  }

  
  function riichiRule(root) {
    head(root, "Put down the riichi stick?", "Toggle the three conditions and watch the stick.");
    var c = [false, false, false], names = ["1 han besides riichi", "Good wait", "You are the dealer"], row = h("div", "chips"), st = h("div", "stick off"), say = h("div", "say");
    names.forEach(function (n, i) { var b = btn(n, "ghost", function () { c[i] = !c[i]; b.setAttribute("aria-pressed", c[i]); MJ.clack(); draw(); }); b.setAttribute("aria-pressed", false); row.appendChild(b); });
    [row, h("div", "", "<br>"), st, say].forEach(function (x) { root.appendChild(x); });
    function draw() {
      var k = c.filter(Boolean).length; st.classList.toggle("off", !k);
      say.innerHTML = k ? "<p><strong>Riichi now.</strong> " + (k === 1 ? "One condition is enough: " + names[c.indexOf(true)].toLowerCase() + "." : "Meets " + k + "/3 conditions, nothing to think about.") + "</p>"
        : "<p><strong>Dama.</strong> The only combination without riichi: non-dealer, riichi only, bad wait. Hold the hand and look for improvement.</p>";
    }
    draw();
  }

  
  function lvColor(s) { return s >= 85 ? "#5fe0a0" : s >= 64 ? "#b5dd6a" : s >= 50 ? "#f0c04a" : s >= 30 ? "#ef8a45" : "#e64f45"; }
  function safetyMap(root, o) {
    o = o || {};
    var g = head(root, o.kabe ? "Safety map with kabe" : "Safety map", o.intro || "Click a tile to have the riichi player discard it. The whole map changes color.");
    var setG = MJ.gauges(g, ["Safe tiles (A or better)"]), river = [], seen = new Array(34).fill(0), mode = "river", late = false, last = {}, board = new MJ.Board();
    var ctl = h("div", "row mid"), lab_ = h("div", "zone-label", "Riichi player's discards"), rv = h("div", "zone river"), map = h("div", "smap"), say = h("div", "say");
    var PRE = o.presets || [["Sample discards", "1z9m2s8p4m6p"], ["4m out", "4m"], ["1m and 7m out", "17m"]], mB, lB;
    if (o.kabe) {
      mB = btn("Click = visible tile", "ghost", function () { mode = mode === "river" ? "seen" : "river"; mB.setAttribute("aria-pressed", mode === "seen"); mB.textContent = mode === "seen" ? "Click = visible tile" : "Click = riichi discard"; draw(); }); mode = "seen"; mB.setAttribute("aria-pressed", true);
      lB = btn("Late hand", "ghost", function () { late = !late; lB.setAttribute("aria-pressed", late); draw(); }); lB.setAttribute("aria-pressed", false); ctl.appendChild(mB); ctl.appendChild(lB);
    }
    PRE.forEach(function (p) { ctl.appendChild(btn(p[0], "", function () { river = MJ.parse(p[1] || "").map(function (t) { return t.id; }); seen = MJ.toCounts(MJ.parse(p[2] || "")); draw(); if (p[3]) say.innerHTML = "<p>" + p[3] + "</p>"; })); });
    ctl.appendChild(btn("Clear all", "", function () { river = []; seen.fill(0); draw(); }));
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
      setG({ "Safe tiles (A or better)": n + "/34" });
      board.set([{ zone: rv, str: river.map(nm).join("") }], { from: at != null ? cells[at] : null });
      if (at != null) tell(at); else say.innerHTML = "<p>Green is safe, red is dangerous. " + (TOUCH ? "Tap" : "Hover over") + " a tile to see why.</p>";
    }
    onReady(function () { draw(); });
  }

  
  function callTable(root) {
    var HAND = "46m55p13567s3377z", D = { left: ["5m", "2s", "9p"], opposite: ["5p", "7z", "5m"], right: ["3z", "2s", "5p"] };
    var NAME = { left: "Left player", opposite: "Opposite player", right: "Right player", me: "You" }, ORDER = ["me", "right", "opposite", "left"];
    head(root, "Who discards, and what can you call?", "Click an opponent's tile to make them discard it. Try the same tile from two different seats.");
    var t = h("div", "table4"), seat = {}, zone = {}, mid = h("div", "mid"), midz = h("div", "zone"), say = h("div"), board = new MJ.Board(), st, row = h("div", "row mid");
    [["opposite", "top"], ["left", "left"], ["right", "right"], ["me", "me"]].forEach(function (x) { var s = h("div", "seat", NAME[x[0]]); s.style.gridArea = x[1]; zone[x[0]] = h("div", "zone"); s.appendChild(zone[x[0]]); seat[x[0]] = s; t.appendChild(s); });
    zone.meld = h("div", "zone"); seat.me.appendChild(zone.meld); mid.style.gridArea = "mid"; mid.appendChild(midz); mid.appendChild(say); t.appendChild(mid); root.appendChild(t); root.appendChild(row);
    function reset() { st = { hand: HAND, meld: "", mid: "", from: null }; say.innerHTML = "<p>An opponent's turn.</p>"; row.innerHTML = ""; draw(); mark([], null); }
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
      say.innerHTML = "<p>" + (ops.length ? "You can call " + small(MJ.parse(x)[0].id) + "." : all ? "You can't call: <strong>chii only takes from the player on the left</strong>." : "It doesn't fit your hand.") + "</p>";
      ops.forEach(function (o) { row.appendChild(btn(o.label, "go", function () { call(o); })); }); if (ops.length) row.appendChild(btn("Pass", "", reset));
    }
    function call(o) {
      var ids = MJ.parse(HAND).map(function (t) { return t.id; }); o.take.forEach(function (k) { ids.splice(ids.indexOf(k), 1); });
      st.hand = str(ids); st.meld = str(o.take.concat(MJ.parse(st.mid)[0].id).sort(function (a, b) { return a - b; })); var f = st.from; st.mid = ""; MJ.clack(0.8); draw(); row.innerHTML = "";
      var skip = [], j = ORDER.indexOf(f); while ((j = (j + 1) % 4) !== 0) skip.push(ORDER[j]);
      mark(skip, "me");
      say.innerHTML = "<p>" + (skip.length ? "<strong>" + skip.map(function (s) { return NAME[s]; }).join(" and ").replace(/ và N/, " and n") + " skipped.</strong> " : "Nobody is skipped. ") + "You discard, then it is the right player's turn." + (/z/.test(st.meld) && /7/.test(st.meld) ? " This Chun triplet is yakuhai: you already have a yaku." : "") + "</p>";
      row.appendChild(btn("Try another tile", "", reset));
    }
    onReady(reset);
  }

  
  function hanStack(root) {
    var Y = [["Riichi", 1], ["Ippatsu", 1, "Riichi"], ["Pinfu", 1], ["Tanyao", 1], ["Iipeikou", 1], ["Sanshoku", 2], ["Dora", 1, null, 1], ["Red five", 1, null, 1]];
    head(root, "Stack han into points", "Closed hand, ron, 30 fu, Hololive Mahjong rules. Click to add, click a block in the column to remove it.");
    var on = [], dealer = false, chips = h("div", "chips"), grid = h("div", "han-grid"), left = h("div"), col = h("div", "han-col"), right = h("div"), big = h("div", "gauge", "<b style='font-size:3.2rem'>0</b><span>points</span>"), tiers = h("div", "tiers"), say = h("div", "say");
    var T = [[1, 1000, 1500, "1 han"], [2, 2000, 2900, "2 han"], [3, 3900, 5800, "3 han"], [4, 8000, 12000, "Mangan 4–5"], [6, 12000, 18000, "Haneman 6–7"], [8, 16000, 24000, "Baiman 8–10"], [11, 24000, 36000, "Sanbaiman"], [13, 32000, 48000, "Yakuman"]];
    Y.forEach(function (y) { chips.appendChild(btn(y[0] + " +" + y[1], "", function () { if (!y[3] && on.indexOf(y) >= 0) return; if (y[3] && on.filter(function (x) { return x === y; }).length >= (y[0] === "Dora" ? 6 : 3)) return; if (y[2] && !on.some(function (x) { return x[0] === y[2]; })) on.push(Y[0]); on.push(y); MJ.clack(0.8 + on.length * 0.08); draw(true); })); });
    var db = btn("Dealer", "ghost", function () { dealer = !dealer; db.setAttribute("aria-pressed", dealer); draw(); }); db.setAttribute("aria-pressed", false); chips.appendChild(db); chips.appendChild(btn("Clear", "ghost", function () { on = []; draw(); }));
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
      say.innerHTML = "<p>" + (!on.length ? "The column is empty. Start with Riichi." : !yaku ? "<strong>You can't win.</strong> Dora and red fives add han but are not yaku." : "<strong>" + han + " han.</strong> " + (!nx ? "Top of the scale." : step === 1 ? "One more han: +" + gain + " points." + (gain >= pts * 0.9 ? " Nearly double, worth slowing down a little." : "") : "One more han: <strong>+0 points</strong>. You need " + step + " more han for the next step. Go for speed now.")) + "</p>";
    }
    draw();
  }

  
  function yakuMorph(root) {
    var Y = [
      ["Tanyao", "1", "1", "234m 567m 345p 678s 55s", "", "Only tiles 2 to 8."], ["Pinfu", "1", "—", "123m 456p 789p 345s 99s", "", "Four runs, a valueless pair, a ryanmen win."],
      ["Yakuhai", "1", "1", "555z 234m 678p 345s 22s", "5z", "A triplet of dragons, the round wind or your seat wind."], ["Iipeikou", "1", "—", "234m 234m 567p 789s 99p", "234m", "Two identical runs."],
      ["Sanshoku", "2", "1", "345m 345p 345s 789m 22p", "345m345p345s", "The same run in all three suits."], ["Ittsu", "2", "1", "123p 456p 789p 234s 55m", "123456789p", "1 to 9 in one suit."],
      ["Chanta", "2", "1", "123m 789p 123s 111z 99m", "19m19p1s1z", "Every block has a 1, 9 or honor."], ["Toitoi", "2", "2", "222m 888p 444s 777z 33s", "", "Four triplets. Every pon is progress."],
      ["Chiitoitsu", "2", "—", "11m 44m 77p 99p 33s 66s 44z", "", "Seven different pairs. The exception to 4 sets + 1 pair."], ["Honitsu", "3", "2", "123p 456p 999p 666z 11z", "", "One suit plus honors."],
      ["Junchan", "3", "2", "123m 789m 123p 999s 11s", "19m1p19s", "Like chanta but without honors."], ["Chinitsu", "6", "5", "123s 456s 678s 888s 55s", "", "A single suit, no honors."],
      ["Daisangen", "Yakuman", "Yakuman", "555z 666z 777z 234m 99p", "567z", "Three dragon triplets."], ["Kokushi", "Yakuman", "—", "19m 19p 19s 1234567z 7z", "", "One of every 1, 9 and honor, plus one duplicate."]
    ];
    var g = head(root, "One hand, fourteen shapes", "Choose a yaku and watch the hand rearrange itself.");
    var setG = MJ.gauges(g, ["Han closed", "Han open"]), chips = h("div", "chips"), z = h("div", "zone fit"), say = h("div", "say"), board = new MJ.Board();
    Y.forEach(function (y) { chips.appendChild(btn(y[0], "ghost", function () { MJ.clack(); show(y); })); });
    [chips, h("br"), z, say].forEach(function (x) { root.appendChild(x); });
    function show(y, still) {
      [].forEach.call(chips.children, function (b) { b.setAttribute("aria-pressed", b.textContent === y[0]); });
      board.set([{ zone: z, str: y[3], good: y[4] }], { still: still }); setG({ "Han closed": y[1], "Han open": y[2] });
      say.innerHTML = "<p><strong>" + y[0] + ".</strong> " + y[5] + (y[2] === "—" ? " Lost when open." : y[1] !== y[2] ? " 1 han less when open." : "") + "</p>";
    }
    onReady(function () { show(Y[0], true); });
  }

  window.MJ = Object.assign(window.MJ, { lab: lab, shapeLab: shapeLab, waitRace: waitRace, riichiRule: riichiRule, safetyMap: safetyMap, callTable: callTable, hanStack: hanStack, yakuMorph: yakuMorph });
})();
