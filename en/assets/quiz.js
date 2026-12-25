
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
    el.textContent = "Score: " + right + " / " + done + (done < total ? "  ( " + (total - done) + " left)" : "  — done!");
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
          fb.innerHTML = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Correct." : "Not quite.") + "</span> " + (it.why || "");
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

  var SH = function (s) { return s <= 0 ? (s < 0 ? "Win" : "Tenpai") : s + "-shanten"; };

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
      
      var bestIds = it.accept ? MJ.parse(it.accept).map(function (t) { return t.id; }) : calcIds;

      var box = h("div", "q");
      box.appendChild(h("div", "prompt", "Hand " + (qi + 1) + ". Which tile do you cut?"));
      if (it.ctx) box.appendChild(h("div", "ctx", it.ctx));
      var hand = h("div", "hand mat");
      var fb = h("div", "fb");
      var answered = false, pick = null, split = false, board = new MJ.Board();
      tiles.sort(function (a, b) { return a.id - b.id; });
      var flat = tiles.map(function (t) { return t.red ? "0" + MJ.name(t.id)[1] : MJ.name(t.id); }).join("");

      function draw(still) {
        var str = flat;
        if (split) { 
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
        tr.appendChild(h("td", "", r.total + " tiles / " + r.kinds.length + " kinds"));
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
        var html = '<span class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Correct." : "Not optimal.") + "</span> ";
        html += "You cut " + MJ.tileName(id) + " → " + SH(mine.shanten) + ", ukeire " + mine.total + " tiles. ";
        html += "Highest ukeire: " + SH(bestSh) + ", " + bestUk + " tiles";
        if (it.accept) html += " (" + calcIds.map(MJ.name).join(", ") + "). Course answer: <strong>" + bestIds.map(MJ.name).join(", ") + "</strong>, which weighs shape quality, not just the next draw.";
        else html += ".";
        fb.innerHTML = html;
        fb.appendChild(h("div", "", it.explain || ""));
        var tbl = h("table", "uk-table");
        tbl.innerHTML = "<tr><th>Cut</th><th>Shanten</th><th>Ukeire</th><th>Tiles that move you forward</th></tr>";
        res.slice(0, 5).forEach(function (r) { tbl.appendChild(row(r)); });
        var tools = h("div", "tools"), sb = h("button", "btn", "Split blocks"); sb.type = "button";
        sb.onclick = function () { split = !split; sb.textContent = split ? "Merge" : "Split blocks"; draw(); };
        tools.appendChild(sb); tools.appendChild(h("span", "meta", "Click another tile in the hand to compare it with yours."));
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
      root.appendChild(h("p", "meta", "Last time you did " + prev + " hands, correct: " + n + ". Redo them from memory, without peeking at the answers."));
    }
  }

  window.MJ = Object.assign(window.MJ || {}, { mcq: mcq, discardDrill: discardDrill });
})();
