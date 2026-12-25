
(function () {
  var G = {
    
    "riichi": "1-han yaku: a closed tenpai hand bets 1000 points and declares. The hand is then locked, with chances for ippatsu and ura-dora.",
    "menzen tsumo": "1-han yaku: a closed hand draws its own winning tile.",
    "pinfu": "1-han yaku (closed only): all 4 sets are runs, the pair isn't yakuhai, and you win on a ryanmen wait.",
    "iipeikou": "1-han yaku (closed only): two identical runs, e.g. 234m + 234m.",
    "honitsu": "3-han yaku (open: 2): one suit (m, p or s) plus honors.",
    "chinitsu": "6-han yaku (open: 5): exactly one suit, no honors.",
    "sanshoku": "2-han yaku (open: 1): the same run in all three suits, e.g. 234m 234p 234s.",
    "ittsu": "2-han yaku (open: 1): the runs 123-456-789 in one suit.",
    "chanta": "2-han yaku (open: 1): every set and the pair contain a 1, 9 or honor.",
    "yakuhai": "1 han per triplet: dragons (Haku, Hatsu, Chun), the round wind, or your seat wind.",
    "tanyao": "1-han yaku: only tiles 2–8, no 1s, 9s or honors. Most rules allow it open.",
    "toitoi": "2-han yaku: all 4 sets are triplets (called or closed).",
    "chiitoitsu": "2-han yaku (closed only): 7 different pairs.",
    "kokushi": "Yakuman: 13 different 1/9/honor tiles, with one of them paired.",
    "sanankou": "2-han yaku: three closed triplets (self-drawn, no pon).",
    "sanshoku doukou": "2-han yaku: the same triplet in all three suits, e.g. 777m 777p 777s.",
    "sankantsu": "2-han yaku: three kans.",
    "shousangen": "2-han yaku: two dragon triplets + a pair of the third. Really ≥ 4 han, since both triplets are yakuhai.",
    "honroutou": "2-han yaku: only 1s, 9s and honors.",
    "junchan": "3-han yaku (open: 2): every set and the pair contain a 1 or 9, no honors.",
    "ryanpeikou": "3-han yaku (closed only): two sets of iipeikou, e.g. 223344m + 667788p.",
    "double riichi": "2-han yaku: riichi on your very first discard, before any call.",
    "haitei": "1-han yaku: tsumo on the last tile of the wall.",
    "houtei": "1-han yaku: ron on the last discard of the hand.",
    "rinshan": "1-han yaku: win on the replacement tile drawn after a kan.",
    "chankan": "1-han yaku: ron the tile someone adds to their pon to make a kan.",
    "daisangen": "Yakuman: triplets of all three dragons (Haku, Hatsu, Chun).",
    "suuankou": "Yakuman: four closed triplets.",
    "tsuuiisou": "Yakuman: all honors.",
    "ryuuiisou": "Yakuman: only 2s, 3s, 4s, 6s, 8s and Hatsu.",
    "chinroutou": "Yakuman: only 1s and 9s.",
    "chuuren": "Yakuman (chuuren poutou): 1112345678999 in one suit plus one more tile of it, closed.",
    "round wind": "East in the East round, South in the South round. A triplet of the round wind is yakuhai.",
    "seat wind": "The wind of your seat: the dealer is East, then South, West, North in turn order. A triplet of your seat wind is yakuhai.",
    "yaku": "What allows you to win. Without at least one yaku you can't ron or tsumo (dora is not a yaku).",
    "yakuman": "The highest limit hand: 32000 points (48000 for the dealer).",
    
    "han": "The unit of hand value. Every yaku and dora adds han; each han doubles the score until mangan.",
    "fu": "Small points for the hand's shape and how you won; they matter for low-han hands.",
    "dora": "Bonus tiles: 1 han each, but not a yaku. The dora is the tile after the indicator.",
    "ura-dora": "Dora from underneath, revealed and counted only for a riichi winner.",
    "aka": "A red 5: each one is 1 dora.",
    "ippatsu": "1-han yaku: win within one go-around after riichi, with no calls in between.",
    "mangan": "5 han (or 4 han with 40+ fu / 3 han with 70+ fu): 8000 points, 12000 for the dealer.",
    "haneman": "6–7 han: 12000 points, 18000 for the dealer.",
    
    "shanten": "How many tiles you are from tenpai. 1-shanten = exactly one useful tile away.",
    "tenpai": "One tile away from winning.",
    "ukeire": "The tiles (kinds and total) still out there that bring the hand closer to tenpai.",
    
    "ryanmen": "Two-sided wait: 45 waits on 3 or 6 (8 tiles). A good wait.",
    "kanchan": "Middle wait: 46 waits on 5 (4 tiles). A bad wait.",
    "penchan": "Edge wait: 12 waits on 3, 89 on 7 (4 tiles). A bad wait.",
    "shanpon": "Two-pair wait: either pair becomes a triplet.",
    "tanki": "Single wait: waiting for the tile that pairs a lone tile.",
    "nobetan": "Four tiles in a row like 3456: a single wait on either end (3 or 6).",
    "taatsu": "A two-tile block needing one more to become a set (ryanmen, kanchan, penchan).",
    
    "damaten": "Tenpai without declaring riichi: stay closed and say nothing.",
    "dama": "Short for damaten: tenpai without riichi.",
    "genbutsu": "A tile the riichi player discarded (or one others discarded after the riichi that they didn't ron): perfectly safe against them.",
    "suji": "Tiles three apart (1-4, 2-5, 3-6, 4-7, 5-8, 6-9). If one is genbutsu, the other is safe against a ryanmen wait.",
    "betaori": "Folding completely: stop building and cut only safe tiles.",
    "zentsu": "Full push: cut whatever is needed to win, ignoring danger.",
    "furiten": "Waiting on a tile you have already discarded: you can't ron, only tsumo.",
    "kabe": "\"The wall\": all 4 copies of a number are visible (discards, your hand, dora indicator, called sets). Nobody can have a ryanmen through it, so the tiles next to it become no-chance.",
    "no-chance": "A tile for which every possible ryanmen is blocked by kabe (or suji). As safe as suji 4/5/6 (rank A), but it can still lose to shanpon/tanki.",
    "double one-chance": "Two neighboring numbers each have 3 copies visible: the opponent needs the last copy of both. Safer than one-chance, less than no-chance.",
    "mawashi-uchi": "Weaving: still aiming for tenpai but only cutting safe enough tiles; if the needed discard is too dangerous, change course.",
    "oikake": "A chasing riichi: declaring riichi after an opponent already has.",
    "tedashi": "Discarding a tile from inside the hand and keeping the drawn one: the hand just changed.",
    "tsumogiri": "Discarding the tile just drawn: the hand didn't change.",
    "sakigiri": "Throwing early a tile that will be dangerous later, while it is still safe.",
    "keishiki tenpai": "Tenpai in form: the shape is complete but may have no yaku. It still counts as tenpai on a draw.",
    "uma": "Bonus or penalty by final placement. The amounts depend on the rules, for example +15, +5, −5, −15.",
    "tobi": "Someone drops below zero: the game ends at once.",
    "honba": "Repeat counters from dealer wins or draws. Each adds 300 points to a win.",
    "sotogawa": "\"The outside\": a tile further from 5 than one the riichi player cut early (early 3s → 1s, 2s fairly safe). Less reliable than suji.",
    "one-chance": "3 copies of a number are visible: only one is left for an opponent's ryanmen. Fairly safe early, almost ordinary late in the hand.",
    "ron": "Winning on someone's discard. The discarder pays everything.",
    "tsumo": "Winning on your own draw. The other three share the payment.",
    
    "pon": "Take a tile just discarded (by anyone) and add it to a pair in your hand to make a triplet. Opens the hand.",
    "chii": "Take a tile from the player on your left to make a run. Opens the hand.",
    "kan": "Four of a kind; you draw a replacement tile and a new dora is revealed.",
    "kuisagari": "Yaku that lose 1 han when the hand is open (honitsu, sanshoku, ittsu, chanta…).",
    "menzen": "A closed hand: no pon/chii/minkan yet.",
    "naki": "Calling a tile (pon/chii/kan), which opens the hand.",
    "kamicha": "The player on your left: plays right before you, and you can chii their discards.",
    "toimen": "The player opposite.",
    "shimocha": "The player on your right: plays right after you."
  };
  
  var EX = {
    "pinfu": "123m 456p 789p 345s 99s", "iipeikou": "234m 234m", "honitsu": "123p 456p 999p 666z 11z", "chinitsu": "123s 456s 678s 888s 55s", "sanshoku": "345m 345p 345s", "ittsu": "123p 456p 789p",
    "chanta": "123m 789p 123s 111z 99m", "yakuhai": "777z", "tanyao": "234m 567m 345p 678s 55s", "toitoi": "222m 888p 444s 777z 33s", "chiitoitsu": "11m 44m 77p 99p 33s 66s 44z", "kokushi": "19m 19p 19s 1234567z 7z",
    "sanankou": "222m 555p 888s", "sanshoku doukou": "777m 777p 777s", "sankantsu": "2222m 7777p 5555z", "shousangen": "555z 666z 77z", "honroutou": "111m 999p 111s 333z 99s", "junchan": "123m 789m 123p 999s 11s",
    "ryanpeikou": "234m 234m 678p 678p 55s", "daisangen": "555z 666z 777z", "suuankou": "222m 555p 888s 444z 99m", "tsuuiisou": "111z 222z 555z 666z 33z", "ryuuiisou": "234s 234s 666s 888s 66z", "chinroutou": "111m 999m 111p 999s 11s",
    "chuuren": "1112345678999m 5m", "chuuren poutou": "1112345678999m 5m", "ryanmen": "45s", "kanchan": "46s", "penchan": "12s", "shanpon": "55m 99p", "tanki": "5z", "nobetan": "3456m", "taatsu": "45m", "pon": "555p", "chii": "345p", "kan": "5555p", "suji": "1m 4m 7m", "kabe": "3333s"
  };
  Object.keys(EX).forEach(function (k) { if (!G[k]) delete EX[k]; });
  var keys = Object.keys(G).sort(function (a, b) { return b.length - a.length; });
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  var re = new RegExp("(?<![\\p{L}\\d-])(" + keys.map(esc).join("|") + ")(?![\\p{L}\\d-])", "giu");

  function wrap(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || p.closest("button, a, script, style, .gloss, .tile, h1, h2, h3, .crumbs, footer")) return NodeFilter.FILTER_REJECT;
        if (!p.closest("p, li, td, th, .prompt, .aside, .rule-box")) return NodeFilter.FILTER_REJECT;
        re.lastIndex = 0;
        return re.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var txt = n.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(txt))) {
        frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        var s = document.createElement("span");
        s.className = "gloss"; s.tabIndex = 0; s.textContent = m[0];
        s.setAttribute("data-tip", G[m[0].toLowerCase()]);
        frag.appendChild(s);
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(txt.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }

  
  var tip;
  function show(el) {
    if (!tip) { tip = document.createElement("div"); tip.className = "gloss-tip"; document.body.appendChild(tip); }
    tip.textContent = el.getAttribute("data-tip");
    var ex = EX[el.textContent.toLowerCase()];
    if (ex && MJ.renderHand) { var d = document.createElement("div"); d.className = "hand"; MJ.renderHand(d, ex, { small: true }); tip.appendChild(d); }
    tip.classList.add("show");
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, hgt = tip.offsetHeight, pad = 12;
    var left = Math.min(Math.max(pad, r.left + r.width / 2 - w / 2), window.innerWidth - w - pad);
    var top = r.top - hgt - 8;
    if (top < pad) top = r.bottom + 8;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function hide() { if (tip) tip.classList.remove("show"); }
  document.addEventListener("mouseover", function (e) { var g = e.target.closest && e.target.closest(".gloss"); if (g) show(g); });
  document.addEventListener("mouseout", function (e) { if (e.target.closest && e.target.closest(".gloss")) hide(); });
  document.addEventListener("focusin", function (e) { if (e.target.classList && e.target.classList.contains("gloss")) show(e.target); });
  document.addEventListener("focusout", hide);
  document.addEventListener("click", function (e) { var g = e.target.closest && e.target.closest(".gloss"); if (g) show(g); else hide(); });
  window.addEventListener("scroll", hide, { passive: true });

  window.MJ = Object.assign(window.MJ || {}, { glossary: G, glossWrap: wrap });
  document.addEventListener("DOMContentLoaded", function () {
    wrap(document.querySelector("main") || document.body);
    
    var ar = window.MJ.autoRender;
    if (ar) window.MJ.autoRender = function (root) { ar(root); if (root) wrap(root); };
  });
})();
