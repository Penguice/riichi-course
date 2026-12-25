
(function () {
  var h = MJ.ui.h, btn = MJ.ui.btn, nm = MJ.name;
  function small(id) { return MJ.tileEl(id, { small: true }).outerHTML; }
  function head(root, title, intro) { root.classList.add("stage"); root.appendChild(h("div", "stage-head", "<div><h3>" + title + "</h3><p>" + intro + "</p></div>")); }
  function ready(f) { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", f) : f(); }

  function tileChart(root) {
    head(root, "34 kinds of tiles, 4 copies each", "Click a tile to see its name and the sets it can form.");
    var map = h("div", "smap"), say = h("div", "say chart-say"), cells = []; say.setAttribute("aria-live", "polite");
    function show(id) {
      cells.forEach(function (c, i) { c.classList.toggle("in", i === id); c.setAttribute("aria-pressed", i === id); });
      var s = "<p><strong>" + MJ.tileName(id) + "</strong></p>", n = id % 9, r = [];
      if (id < 27) {
        for (var a = Math.max(0, n - 2); a <= Math.min(6, n); a++) r.push('<span class="hand">' + [0, 1, 2].map(function (k) { return small(id - n + a + k); }).join("") + "</span>");
        s += '<div class="runs">' + r.join("") + "</div><p>" + (r.length === 1 ? "An edge tile: it belongs to only one run." : r.length === 2 ? "It belongs to two runs." : "It belongs to three runs. The closer to the middle, the easier a tile connects.") + "</p>";
      } else s += '<div class="runs"><span class="hand">' + small(id) + small(id) + small(id) + "</span></div><p>" + (id < 31 ? "A wind tile." : "A dragon tile.") + " Honors can't form runs, only triplets or pairs.</p>";
      say.innerHTML = s;
    }
    for (var i = 0; i < 34; i++) (function (i) {
      var c = h("button", "cell"); c.type = "button"; c.appendChild(MJ.tileEl(i)); c.appendChild(h("span", "rk", nm(i))); c.setAttribute("aria-label", MJ.tileName(i));
      c.onclick = function () { MJ.clack(); show(i); }; cells.push(c); map.appendChild(c);
    })(i);
    root.appendChild(map); root.appendChild(say); ready(function () { show(4); });
  }

  
  function done(c, n) {
    if (!n) return c.some(function (x) { return x === 2; });
    for (var i = 0; i < 34; i++) if (c[i]) {
      if (c[i] > 2) { c[i] -= 3; var a = done(c, n - 1); c[i] += 3; if (a) return true; }
      if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; var b = done(c, n - 1); c[i]++; c[i + 1]++; c[i + 2]++; if (b) return true; }
    }
    return false;
  }
  function isSet(a) { a = a.slice().sort(function (x, y) { return x - y; }); return (a[0] === a[1] && a[1] === a[2]) || (a[0] < 27 && a[0] % 9 < 7 && a[1] === a[0] + 1 && a[2] === a[0] + 2); }

  function setHunt(root, list) {
    head(root, "Sort 14 tiles into 4 sets and 1 pair", "Click three tiles that form a set. After four sets, the last two tiles are the pair.");
    var chips = h("div", "chips"), out = h("div", "hunt"), hand = h("div", "zone fit"), say = h("div", "say"), cur = 0, rest, pick, n;
    say.setAttribute("aria-live", "polite");
    list.forEach(function (_, i) { chips.appendChild(btn("Hand " + (i + 1), "ghost", function () { cur = i; deal(); })); });
    [chips, out, hand, say].forEach(function (x) { root.appendChild(x); });
    var row = h("div", "row mid"), again = btn("Start over", "", deal), next = btn("Next hand", "go", function () { cur = (cur + 1) % list.length; deal(); }); row.appendChild(again); row.appendChild(next); root.appendChild(row);
    function deal() {
      [].forEach.call(chips.children, function (b, i) { b.setAttribute("aria-pressed", i === cur); });
      out.innerHTML = hand.innerHTML = ""; pick = []; n = 0; next.style.display = "none";
      for (var i = 0; i < 5; i++) out.appendChild(h("div", "slot" + (i === 4 ? " pair" : "")));
      rest = MJ.parse(list[cur].replace(/\s/g, "")).map(function (t) { return t.id; }).sort(function (a, b) { return a - b; }).map(function (id) {
        var e = MJ.tileEl(id); e.classList.add("click"); var o = { id: id, e: e }; MJ.press(e, function () { tap(o); }); hand.appendChild(e); return o;
      });
      say.innerHTML = "<p>Start with the set you see most clearly.</p>";
    }
    function move(os, slot) {
      os.forEach(function (o) {
        var a = o.e.getBoundingClientRect(), t = MJ.tileEl(o.id); slot.appendChild(t); hand.removeChild(o.e); rest.splice(rest.indexOf(o), 1);
        var b = t.getBoundingClientRect(); if (!MJ.ui.reduce) t.animate([{ transformOrigin: "0 0", transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + a.width / b.width + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: 380, easing: "cubic-bezier(.25,.9,.35,1)" });
      });
      slot.classList.add("full"); MJ.clack();
    }
    function tap(o) {
      if (n === 4) return;
      var i = pick.indexOf(o); if (i >= 0) pick.splice(i, 1); else pick.push(o);
      o.e.classList.toggle("picked", i < 0); MJ.clack(); if (pick.length < 3) return;
      var os = pick, a = os.map(function (x) { return x.id; }); pick = []; os.forEach(function (x) { x.e.classList.remove("picked"); });
      if (!isSet(a)) return no(os, a.every(function (x) { return x > 26; }) || a.some(function (x) { return x > 26; }) ? "Honors only work when all three tiles are identical." : Math.floor(a[0] / 9) !== Math.floor(a[1] / 9) || Math.floor(a[1] / 9) !== Math.floor(a[2] / 9) ? "These tiles are from different suits. A set must stay in one suit." : "Not a set yet: you need three numbers in a row or three identical tiles.");
      var c = MJ.toCounts(rest.filter(function (x) { return os.indexOf(x) < 0; }).map(function (x) { return { id: x.id }; }));
      if (!done(c, 3 - n)) return no(os, "That is a set, but taking it out leaves tiles that can't all be sorted. Try another way.");
      move(os, out.children[n++]);
      say.innerHTML = "<p>" + (a[0] === a[1] ? "A triplet." : "A run.") + " Sets left: " + (4 - n) + " </p>";
      if (n === 4) { move(rest.slice(), out.children[4]); say.innerHTML = '<p><span class="tag win">Done!</span> 4 sets + 1 pair: the shape of a winning hand.</p>'; next.style.display = cur < list.length - 1 ? "" : "none"; }
    }
    function no(os, why) { os.forEach(function (x) { x.e.classList.remove("nope"); void x.e.offsetWidth; x.e.classList.add("nope"); }); say.innerHTML = "<p>" + why + "</p>"; }
    ready(deal);
  }
  Object.assign(MJ, { tileChart: tileChart, setHunt: setHunt });
})();
