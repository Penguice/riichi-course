/* stage.js — khung động dùng chung. Cần shanten.js + tiles.js.
 *
 * MJ.split(ids)            → chia tay thành khối: [{type, ids}] (type: run set ryanmen kanchan penchan pair float)
 * new MJ.Board()           → bàn giữ nguyên từng lá giữa hai lần vẽ, nên lá tự bay từ chỗ cũ sang chỗ mới (FLIP)
 *   board.set([{zone:el, str:"234m 56m", mark:{good:"3m", hot:"", dim:""}, tile:fn(el,id,key)}], {from: el})
 * MJ.scene(el, {title, intro, steps:[…]}) → cảnh nhiều bước có nút Lùi / Tự chạy / Tiếp
 *   bước: {t:"tên bước", p:"HTML", hand, meld, pool, river, good, hot, dim, g:{"Shanten":1}, ask:{tile:"3s8s", no:"gợi ý khi sai"}}
 *   pool = khay giữa bàn (lá mới bốc, lá đang nói tới). ask = người học phải bấm đúng lá trên tay thì cảnh mới đi tiếp.
 * MJ.cards(el, [thẻ], {small:true}) → lưới thẻ minh hoạ thay cho danh sách nhiều chữ
 *   thẻ: {t:"tên", tag:"1 han", p:"giải thích", f:[khung,…]}; khung: {hand, meld, in, river, good, hot, dim, say, l:{in:"nhãn"}}
 *   Nhiều khung: tự chạy một lần khi cuộn tới, bấm vào thảm hoặc nút để xem tiếp.
 * MJ.lessons, thanh trên cùng và thanh phần học tự chèn khi trang mở.
 */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var base = (document.currentScript.getAttribute("src") || "").replace(/assets\/stage\.js.*$/, "");

  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(txt, cls, fn) { var b = h("button", "btn " + (cls || ""), txt); b.type = "button"; b.onclick = fn; return b; }

  /* ---------- Âm "cạch" khi đặt lá (mặc định tắt) ---------- */
  var ac, soundOn = false; try { soundOn = !!localStorage.getItem("mj-sound"); } catch (e) {}
  function clack(p) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var n = ac.sampleRate * 0.045, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 7);
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; f.type = "bandpass"; f.frequency.value = (p || 1) * 2100; f.Q.value = 1.4; g.gain.value = 0.7;
      s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
    } catch (e) {}
  }

  /* ---------- Chia khối ---------- */
  var VAL = { run: 100, set: 100, ryanmen: 60, pair: 41, kanchan: 40, penchan: 35, float: 0 };
  function split(ids) {
    var c = MJ.toCounts(ids), best = null, bestV = -1, cur = [];
    function score() {
      var v = [], pair = false;
      cur.forEach(function (b) { if (b.type === "pair" && !pair) { pair = true; v.push(66); } else v.push(VAL[b.type]); });
      v.sort(function (a, b) { return b - a; });
      return v.reduce(function (s, x, i) { return s + (i < 5 ? x : x ? 1 : 0); }, 0);
    }
    function take(type, arr, i) { arr.forEach(function (k) { c[k]--; }); cur.push({ type: type, ids: arr }); dfs(i); cur.pop(); arr.forEach(function (k) { c[k]++; }); }
    function dfs(i) {
      while (i < 34 && !c[i]) i++;
      if (i === 34) { var v = score(); if (v > bestV) { bestV = v; best = cur.slice(); } return; }
      var num = i < 27, p = i % 9;
      if (c[i] >= 3) take("set", [i, i, i], i);
      if (num && p < 7 && c[i + 1] && c[i + 2]) take("run", [i, i + 1, i + 2], i);
      if (c[i] >= 2) take("pair", [i, i], i);
      if (num && p < 8 && c[i + 1]) take(p === 0 || p === 7 ? "penchan" : "ryanmen", [i, i + 1], i);
      if (num && p < 7 && c[i + 2]) take("kanchan", [i, i + 2], i);
      take("float", [i], i);
    }
    dfs(0);
    return best;
  }
  var BLOCK_VI = { run: "dãy", set: "bộ ba", ryanmen: "ryanmen", kanchan: "kanchan", penchan: "penchan", pair: "đôi", float: "lá lẻ" };

  /* ---------- Gộp viền của các lá cùng dấu nằm cạnh nhau ---------- */
  function mark(e) { return !e || !e.classList || !e.classList.contains("tile") ? "" : e.classList.contains("hot") ? "hot" : e.classList.contains("best") ? "best" : e.classList.contains("good") ? "good" : ""; }
  function rings(root) {
    [].forEach.call(root.querySelectorAll(".tile"), function (e) {
      var m = mark(e), same = function (x) { return !!m && mark(x) === m && x.offsetTop === e.offsetTop; };
      e.classList.toggle("jl", same(e.previousElementSibling)); e.classList.toggle("jr", same(e.nextElementSibling));
    });
  }
  var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { rings(document); }, 150); });

  /* ---------- Board: lá giữ nguyên danh tính, di chuyển bằng FLIP ---------- */
  function Board() { this.els = {}; }
  function inList(str) { var m = {}; if (str) MJ.parse(str.replace(/\s/g, "")).forEach(function (t) { m[t.id] = 1; }); return m; }
  Board.prototype.set = function (zones, opt) {
    opt = opt || {};
    var self = this, old = {}, next = {}, count = {}, order = [];
    Object.keys(this.els).forEach(function (k) { var e = self.els[k]; if (e.isConnected) old[k] = e.getBoundingClientRect(); });
    Object.keys(this.els).forEach(function (k) { self.els[k].getAnimations().forEach(function (a) { if (!(a instanceof CSSTransition)) a.cancel(); }); });
    var sr = opt.from && opt.from.getBoundingClientRect(), src = sr && { left: sr.left + sr.width / 2 - 14, top: sr.top + sr.height / 2 - 18, width: 28 };
    zones.forEach(function (z) {
      var good = inList(z.good), hot = inList(z.hot), dim = inList(z.dim), first = true;
      z.zone.innerHTML = "";
      (z.str || "").split(/\s+/).filter(Boolean).forEach(function (chunk) {
        if (!first) z.zone.appendChild(h("span", "gap")); first = false;
        MJ.parse(chunk).forEach(function (t) {
          var f = t.id + (t.red ? "r" : ""), i = count[f] = (count[f] || 0) + 1, k = f + "#" + i;
          var e = self.els[k] || MJ.tileEl(t.id, { red: t.red });
          e.className = e.className.replace(/ (good|hot|dim|click|picked|best|nope|ghost|riichi-tile|melded)/g, "");
          e.onclick = e.onkeydown = null; e.removeAttribute("tabindex"); e.setAttribute("role", "img");
          if (good[t.id]) e.classList.add("good"); if (hot[t.id]) e.classList.add("hot"); if (dim[t.id]) e.classList.add("dim");
          if (z.cls) e.classList.add(z.cls);
          if (z.tile) z.tile(e, t, k);
          z.zone.appendChild(e); next[k] = e; order.push(k);
        });
      });
    });
    this.els = next; zones.forEach(function (z) { rings(z.zone); });
    if (reduce || opt.still) return;
    var fresh = 0;
    order.forEach(function (k) {
      var e = next[k], r = e.getBoundingClientRect(), o = old[k], delay = 0, isNew = false;
      if (!o) { isNew = true; delay = Math.min(fresh++ * 28, 420); o = src || { left: r.left, top: r.top - 60, width: r.width }; }
      var dx = o.left - r.left, dy = o.top - r.top, s = o.width / (r.width || 1);
      if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(s - 1) < 0.02) return;
      var far = Math.hypot(dx, dy) > 90;
      e.style.zIndex = far ? 5 : ""; 
      var fr = [{ transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")", transformOrigin: "0 0", opacity: isNew && !src ? 0 : 1 }];
      if (far) fr.push({ transform: "translate(" + dx * 0.42 + "px," + (dy * 0.42 - 26) + "px) scale(" + (1.12 + s) / 2 + ")", transformOrigin: "0 0", opacity: 1, offset: 0.5 });
      fr.push({ transform: "none", transformOrigin: "0 0", opacity: 1 });
      e.animate(fr, { duration: far ? 430 : 300, delay: delay, easing: "cubic-bezier(.25,.9,.35,1)", fill: "backwards" }).onfinish = function () { e.style.zIndex = ""; };
    });
  };

  /* ---------- Đồng hồ số ---------- */
  function gauges(root, names) {
    var map = {};
    names.forEach(function (n) { var g = h("div", "gauge", "<b>–</b><span>" + n + "</span>"); root.appendChild(g); map[n] = g; });
    return function (vals) {
      names.forEach(function (n) {
        var v = vals[n] == null ? "–" : String(vals[n]), b = map[n].firstChild;
        if (b.textContent === v) return;
        var a = parseFloat(b.textContent), z = parseFloat(v), pure = /^\d+$/.test(v) && !isNaN(a);
        map[n].classList.remove("up"); void map[n].offsetWidth; map[n].classList.add("up");
        if (pure && !reduce && Math.abs(z - a) > 1) countUp(b, a, z); else b.textContent = v;
      });
    };
  }
  function countUp(el, a, z, ms) {
    var id = el._cu = (el._cu || 0) + 1, t0 = performance.now(); ms = ms || 380;
    setTimeout(function () { if (el._cu === id) { el._cu++; el.textContent = z; } }, ms + 60);
    (function f(t) { if (el._cu !== id) return; var p = Math.min(1, (t - t0) / ms); el.textContent = Math.round(a + (z - a) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
  }

  /* ---------- Cảnh nhiều bước ---------- */
  function scene(root, cfg) {
    root.classList.add("stage");
    var steps = cfg.steps, i = 0, timer = null, board = new Board();
    var names = []; steps.forEach(function (s) { Object.keys(s.g || {}).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
    var head = h("div", "stage-head"), l = h("div", "", "<h3>" + cfg.title + "</h3>" + (cfg.intro ? "<p>" + cfg.intro + "</p>" : "")), gz = h("div", "gauges");
    head.appendChild(l); head.appendChild(gz); root.appendChild(head);
    var setG = gauges(gz, names), body = h("div", "scene-body"), zone = {};
    ["pool", "hand", "meld", "river"].forEach(function (z) {
      if (!steps.some(function (s) { return s[z]; })) return;
      zone[z] = h("div", "zone " + (z === "river" ? "river" : z === "hand" ? "fit" : ""));
      var wrap = h("div"); 
      if (z === "river" || z === "pool") wrap.appendChild(h("div", "zone-label", (cfg.labels && cfg.labels[z]) || (z === "river" ? "Sông bài" : "Bốc lên")));
      wrap.appendChild(zone[z]); body.appendChild(wrap);
    });
    root.appendChild(body);
    var text = h("div", "scene-text"); text.setAttribute("aria-live", "polite"); root.appendChild(text);
    var ctl = h("div", "row"), dots = h("div", "steps");
    var back = btn("Lùi", "", function () { stop(); go(i - 1); }), play = btn("Tự chạy", "", toggle), next = btn("Tiếp", "go", function () { stop(); go(i + 1 < steps.length ? i + 1 : 0); });
    steps.forEach(function (s, k) { var d = h("button"); d.type = "button"; d.title = s.t; d.setAttribute("aria-label", "Bước " + (k + 1) + ": " + s.t); d.onclick = function () { stop(); go(k); }; dots.appendChild(d); });
    [back, dots, play, next].forEach(function (x) { ctl.appendChild(x); }); root.appendChild(ctl);

    function stop() { clearTimeout(timer); timer = null; play.textContent = "Tự chạy"; }
    function toggle() { if (timer) return stop(); play.textContent = "Dừng"; if (i === steps.length - 1) go(0); tick(); }
    function tick() { timer = setTimeout(function () { if (i < steps.length - 1 && !steps[i].ask) { go(i + 1); tick(); } else stop(); }, 1500 + (steps[i].p || "").replace(/<[^>]+>/g, "").length * 38); }
    function go(k, still) {
      i = Math.max(0, Math.min(steps.length - 1, k)); var s = steps[i], ans = s.ask && inList(s.ask.tile);
      board.set(Object.keys(zone).map(function (z) {
        return {
          zone: zone[z], str: s[z], good: s.good, hot: s.hot, dim: s.dim, cls: z === "meld" ? "melded" : "",
          tile: ans && z === "hand" ? function (e, t) {
            e.classList.add("click");
            MJ.press(e, function () {
              if (ans[t.id]) { clack(); stop(); go(i + 1); }
              else { e.classList.remove("nope"); void e.offsetWidth; e.classList.add("nope"); hint.textContent = s.ask.no || "Chưa đúng, thử lá khác."; }
            });
          } : null
        };
      }), { still: still });
      Object.keys(zone).forEach(function (z) { zone[z].parentNode.classList.toggle("void", !s[z]); });
      if (!still) clack(1.1);
      setG(s.g || {});
      text.innerHTML = "<h4>" + s.t + "</h4><p>" + (s.p || "") + "</p>";
      var hint = h("div", "hint", s.ask ? "Bấm một lá trên tay để trả lời." : ""); if (s.ask) text.appendChild(hint);
      MJ.autoRender(text);
      [].forEach.call(dots.children, function (d, k) { d.className = k < i ? "past" : k === i ? "now" : ""; });
      back.disabled = i === 0;
      next.textContent = i === steps.length - 1 ? "Xem lại từ đầu" : s.ask ? "Xem đáp án" : "Tiếp: " + steps[i + 1].t;
    }
    root.tabIndex = -1;
    root.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { stop(); go(i + 1); } if (e.key === "ArrowLeft") { stop(); go(i - 1); } });
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", function () { go(0, true); }) : go(0, true);
  }

  /* ---------- Thẻ minh hoạ ---------- */
  var seenIO = window.IntersectionObserver && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seenIO.unobserve(e.target); e.target._auto && e.target._auto(); } }); }, { threshold: 0.75 });
  var LB = { in: "Lá tới", hand: "", meld: "Bộ đã gọi", river: "Đánh ra" };
  function cards(root, list, opt) {
    opt = opt || {}; root.classList.add("cards"); if (opt.small) root.classList.add("small");
    list.forEach(function (c) {
      var el = h("div", "card"), hd = h("div", "card-h", "<strong>" + c.t + "</strong>" + (c.tag ? "<span>" + c.tag + "</span>" : "")), mat = h("div", "card-mat"), say = h("div", "card-say"), i = 0, board = new Board(), z = {}, tm, many = c.f.length > 1, b;
      ["in", "hand", "meld", "river"].forEach(function (k) {
        if (!c.f.some(function (f) { return f[k]; })) return;
        var w = h("div", "cz"); w.lb = h("div", "zone-label"); z[k] = h("div", "zone"); w.appendChild(w.lb); w.appendChild(z[k]); mat.appendChild(w); z[k].w = w;
      });
      el.appendChild(hd); el.appendChild(mat); if (c.f.some(function (f) { return f.say; })) mat.appendChild(say); el.appendChild(h("p", "", c.p));
      function go(k, still) {
        i = k; var f = c.f[i];
        board.set(Object.keys(z).map(function (n) { return { zone: z[n], str: f[n], good: f.good, hot: f.hot, dim: f.dim, cls: n === "meld" ? "melded" : "" }; }), { still: still });
        Object.keys(z).forEach(function (n) { var t = (f.l && f.l[n]) || (c.l && c.l[n]) || LB[n]; z[n].w.lb.textContent = t; z[n].w.classList.toggle("void", !f[n]); z[n].w.lb.style.display = t ? "" : "none"; });
        say.innerHTML = f.say || "&nbsp;"; if (b) b.textContent = i === c.f.length - 1 ? "Xem lại" : "Tiếp " + (i + 1) + "/" + c.f.length;
      }
      function step() { clack(); go((i + 1) % c.f.length); }
      if (many) {
        b = h("button", "card-b"); b.type = "button"; b.onclick = function (e) { e.stopPropagation(); clearTimeout(tm); step(); }; hd.appendChild(b); mat.classList.add("can"); mat.onclick = b.onclick;
        el._auto = function () { if (reduce) return; (function n() { tm = setTimeout(function () { if (i < c.f.length - 1) { go(i + 1); n(); } }, 1500); })(); };
        if (seenIO) seenIO.observe(el);
      }
      root.appendChild(el);
      document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", function () { go(0, true); }) : go(0, true);
    });
  }

  /* ---------- Thanh trên cùng, thanh phần học ---------- */
  var LESSONS = [
    ["0000-basics", "Luật cơ bản", "Lá bài, lượt chơi, cách thắng", "123m"],
    ["0001-five-block-method", "Năm khối", "Chia tay thành khối, bỏ đúng lá thừa", "456p"], ["0002-complex-shapes", "Hình phức hợp", "Nhận ra hình 3–4 lá đáng giữ", "345m"],
    ["0003-riichi-judgement", "Riichi hay damaten", "Chọn chờ, quyết định riichi", "678s"], ["0004-defense-basics", "Đẩy hay bỏ cuộc", "Genbutsu, suji, bản đồ an toàn", "147p"],
    ["0005-calling", "Mở tay", "Khi nào pon, chii, khi nào để trôi qua", "777z"], ["0006-hand-value", "Tăng giá trị tay", "Xếp han, đọc bảng điểm", "340p"],
    ["0007-yaku-map", "Bản đồ yaku", "Nhận diện yaku, chọn hướng tay", "567z"], ["0008-defense-2", "Phòng thủ 2", "Kabe, đánh vòng, đọc tay mở", "333s"],
    ["0009-reading-discards", "Đọc sông bài", "Đoán tay đối thủ từ lá họ bỏ", "8m3s6m"], ["0010-hand-direction", "Chọn hướng tay", "Tay thường, chiitoitsu, toitoi, honitsu", "11m99p"],
    ["0011-bad-hands", "Tay xấu", "Chạy, đắt hay thủ", "1m5p4z"], ["0012-placement", "Chiến lược thứ hạng", "Uma, ván cuối, sudden death", "1234z"],
    ["0013-advanced-efficiency", "Hiệu quả nâng cao", "1-shanten nào ra chờ tốt", "667s"], ["0014-self-review", "Tự phân tích", "Máy phân tích, sổ lỗi, kiểm tra tổng hợp", "0m0p0s"]
  ];
  var num = function (l) { return +l[0].slice(0, 4); };
  var getProg = function () { try { return JSON.parse(localStorage.getItem("mj-progress") || "{}"); } catch (e) { return {}; } };

  function chrome() {
    var cur = (location.pathname.match(/(\d{4}-[^/.]*)/) || [])[1], prog = getProg();
    var bar = h("div", "topbar"), in_ = h("div"); bar.appendChild(in_);
    var home = h("a", "home"); home.href = base + "index.html"; home.setAttribute("aria-label", "Mục lục khoá học"); home.appendChild(MJ.tileEl(32)); home.appendChild(h("span", "nm", "Riichi lên trình")); in_.appendChild(home);
    var nav = h("nav"); nav.setAttribute("aria-label", "Bài học");
    LESSONS.forEach(function (l) {
      var a = h("a", (l[0] === cur ? "on " : "") + (prog[l[0].slice(0, 4)] ? "did" : ""), num(l)); a.href = base + "lessons/" + l[0] + ".html"; a.title = "Bài " + num(l) + ": " + l[1]; nav.appendChild(a);
    });
    in_.appendChild(nav); setTimeout(function () { var on = nav.querySelector(".on"); if (on) nav.scrollLeft = on.offsetLeft - nav.clientWidth / 2; }, 0);
    var pop = h("div", "tools-pop"), more = h("button", "more", "Tuỳ chọn"); more.type = "button"; more.setAttribute("aria-expanded", false);
    more.onclick = function (e) { e.stopPropagation(); more.setAttribute("aria-expanded", pop.classList.toggle("open")); };
    document.addEventListener("click", function (e) { if (!pop.contains(e.target)) { pop.classList.remove("open"); more.setAttribute("aria-expanded", false); } });
    // Đổi ngôn ngữ, giữ nguyên bài và phần đang đọc
    var en = document.documentElement.lang === "en", rel = (location.pathname.match(/((?:lessons|reference)\/[^/]*)$/) || [0, "index.html"])[1], lg = h("a", "lang", en ? "VI" : "EN");
    lg.href = base + (en ? "../" : "en/") + rel; lg.lang = en ? "vi" : "en"; lg.title = en ? "Ti\u1ebfng Vi\u1ec7t" : "English"; lg.setAttribute("aria-label", lg.title);
    lg.onclick = function () { var k = -1; [].forEach.call(document.querySelectorAll(".part"), function (x, j) { if (x.getBoundingClientRect().top < 140) k = j; }); if (k >= 0) lg.href = lg.href.replace(/#.*/, "") + "#part-" + (k + 1); };
    in_.appendChild(lg); in_.appendChild(more); in_.appendChild(pop);
    function tool(label, on, fn) { var b = h("button", "opt-tool", label); b.type = "button"; if (on != null) b.setAttribute("aria-pressed", on); b.onclick = function () { fn(b); }; pop.appendChild(b); }
    var root = document.documentElement;
    function save(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
    tool("Số trên lá", !root.classList.contains("noidx"), function (b) { var off = root.classList.toggle("noidx"); b.setAttribute("aria-pressed", !off); save("mj-noidx", off ? "1" : ""); });
    tool("Âm thanh", soundOn, function (b) { soundOn = !soundOn; b.setAttribute("aria-pressed", soundOn); save("mj-sound", soundOn ? "1" : ""); clack(); });
    tool("Sáng / tối", null, function () { var d = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); root.dataset.theme = d === "dark" ? "light" : "dark"; save("mj-theme", root.dataset.theme); });
    document.body.insertBefore(bar, document.body.firstChild);

    // Đóng khung: mỗi h2 thành một .part có tiêu đề bám theo khi cuộn, mỗi h3 trong đó thành một .sub
    var KIND = { review: "Ôn bài", practice: "Luyện tập", lab: "Thử nghiệm", learn: "Kiến thức" };
    var hs = [].slice.call(document.querySelectorAll("main > h2:not(.wide)")), inLesson = /lessons\//.test(location.pathname);
    hs = hs.map(function (x, n) {
      var t = x.textContent, k = /^(Ôn |Review( of|$))/.test(t) ? "review" : /^(Luyện tập|Kiểm tra|Practice|Quick check|Final)/.test(t) ? "practice" : /^(Bàn tập|Thử |Bản đồ an toàn|Sổ lỗi|Free practice|Try |Safety map|Your mistake)/.test(t) ? "lab" : "learn";
      var sec = h("section", "part " + k); sec.id = "part-" + (n + 1); var hd = h("div", "part-h"), cur_ = sec, e = x.nextSibling; x.parentNode.insertBefore(sec, x);
      if (inLesson) hd.appendChild(h("span", "kind", KIND[k])); hd.appendChild(x); if (inLesson) hd.appendChild(h("span", "pos", n + 1 + "/" + hs.length)); sec.appendChild(hd);
      while (e && !(e.nodeType === 1 && (e.tagName === "H2" || e.tagName === "FOOTER" || /^(source|callout ask)$/.test(e.className)))) {
        var nx_ = e.nextSibling; if (e.tagName === "H3") { cur_ = h("div", "sub"); sec.appendChild(cur_); } cur_.appendChild(e); e = nx_;
      }
      return sec;
    });
    rings(document); if (/^#part-/.test(location.hash)) { var tg = document.querySelector(location.hash); if (tg) setTimeout(function () { tg.scrollIntoView({ behavior: "auto" }); }, 60); }
    if (!cur || !/lessons\//.test(location.pathname) || hs.length < 3) return;
    var name = function (s) { return s.querySelector("h2").textContent; };
    var pb = h("div", "partbar"), pi = h("div"), dots = h("div", "dots"), nx = btn("", "nextpart"), now = -1; pb.appendChild(pi); pi.appendChild(dots); pi.appendChild(nx); document.body.appendChild(pb);
    function to(k) { hs[k].scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
    hs.forEach(function (x, k) { var d = h("button"); d.type = "button"; d.title = name(x); d.setAttribute("aria-label", "Đến phần " + name(x)); d.onclick = function () { to(k); }; dots.appendChild(d); });
    var li = LESSONS.map(function (l) { return l[0]; }).indexOf(cur), nl = LESSONS[li + 1];
    nx.onclick = function () { if (now + 1 < hs.length) to(now + 1); else location.href = base + (nl ? "lessons/" + nl[0] + ".html" : "index.html"); };
    function spy() {
      var k = -1; hs.forEach(function (x, j) { if (x.getBoundingClientRect().top < 140) k = j; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = hs.length - 1;
      if (k === now && nx.textContent) return; now = k;
      [].forEach.call(dots.children, function (d, j) { d.className = j < k ? "past" : j === k ? "now" : ""; });
      nx.textContent = k + 1 < hs.length ? "Tiếp: " + name(hs[k + 1]).replace(/^(Luyện tập|Kiểm tra tổng hợp|Practice|Final test) ([A-D])\W.*/, "$1 $2").slice(0, 34) : nl ? "Sang bài " + num(nl) + ": " + nl[1] : "Về mục lục";
    }
    addEventListener("scroll", spy, { passive: true }); spy();
  }
  document.addEventListener("DOMContentLoaded", chrome);
  // Học offline: chỉ bật trên trang đã đăng (https)
  if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", function () { navigator.serviceWorker.register(base + (document.documentElement.lang === "en" ? "../" : "") + "sw.js").catch(function () {}); });

  window.MJ = Object.assign(window.MJ || {}, { split: split, BLOCK_VI: BLOCK_VI, Board: Board, scene: scene, cards: cards, rings: rings, gauges: gauges, countUp: countUp, clack: clack, lessons: LESSONS, getProgress: getProg, ui: { h: h, btn: btn, reduce: reduce } });
})();
