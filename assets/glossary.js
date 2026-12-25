/* glossary.js — rê chuột (hoặc chạm) vào thuật ngữ để xem giải thích.
 * Tự quét chữ trong p, li, td, th, .prompt, .aside, .rule-box của trang và bọc thuật ngữ bằng <span class="gloss">.
 * Thêm thuật ngữ mới: thêm một dòng vào G (khoá viết thường).
 */
(function () {
  var G = {
    // Yaku
    "riichi": "Yaku 1 han: tay kín đã tenpai, đặt cược 1000 điểm và tuyên bố. Sau đó không được đổi tay, được thêm cơ hội ippatsu và ura-dora.",
    "menzen tsumo": "Yaku 1 han: tay kín tự bốc được lá thắng.",
    "pinfu": "Yaku 1 han (chỉ tay kín): 4 bộ đều là dãy, đôi không phải yakuhai, thắng bằng chờ ryanmen.",
    "iipeikou": "Yaku 1 han (chỉ tay kín): hai dãy giống hệt nhau, ví dụ 234m + 234m.",
    "honitsu": "Yaku 3 han (mở: 2): tay chỉ gồm một chất (m, p hoặc s) cộng lá chữ.",
    "chinitsu": "Yaku 6 han (mở: 5): tay chỉ gồm đúng một chất, không có lá chữ.",
    "sanshoku": "Yaku 2 han (mở: 1): cùng một dãy ở cả ba chất, ví dụ 234m 234p 234s.",
    "ittsu": "Yaku 2 han (mở: 1): dãy 123-456-789 trong cùng một chất.",
    "chanta": "Yaku 2 han (mở: 1): mọi bộ và đôi đều chứa lá 1, 9 hoặc lá chữ.",
    "yakuhai": "Yaku 1 han mỗi bộ: bộ ba rồng (Bạch, Phát, Trung), gió ván, hoặc gió ghế của bạn.",
    "tanyao": "Yaku 1 han: tay chỉ có lá 2–8, không có 1, 9 hay lá chữ. Hầu hết luật cho tanyao mở.",
    "toitoi": "Yaku 2 han: 4 bộ đều là bộ ba (pon/bộ ba kín).",
    "chiitoitsu": "Yaku 2 han (chỉ tay kín): 7 đôi khác nhau.",
    "kokushi": "Yakuman: 13 lá 1/9/chữ khác nhau, có một đôi trong số đó.",
    "sanankou": "Yaku 2 han: ba bộ ba kín (tự bốc đủ, không pon).",
    "sanshoku doukou": "Yaku 2 han: cùng một bộ ba ở cả ba chất, ví dụ 777m 777p 777s.",
    "sankantsu": "Yaku 2 han: có ba kan.",
    "shousangen": "Yaku 2 han: hai bộ ba rồng + đôi rồng thứ ba. Thực tế ≥ 4 han vì hai bộ rồng là yakuhai.",
    "honroutou": "Yaku 2 han: tay chỉ gồm lá 1, 9 và lá chữ.",
    "junchan": "Yaku 3 han (mở: 2): mọi bộ và đôi đều chứa lá 1 hoặc 9, không có lá chữ.",
    "ryanpeikou": "Yaku 3 han (chỉ tay kín): hai cặp iipeikou, ví dụ 223344m + 667788p.",
    "double riichi": "Yaku 2 han: riichi ngay lượt đánh đầu tiên khi chưa ai gọi lá.",
    "haitei": "Yaku 1 han: tsumo bằng lá cuối cùng của tường.",
    "houtei": "Yaku 1 han: ron lá đánh ra cuối cùng của ván.",
    "rinshan": "Yaku 1 han: thắng bằng lá bù bốc sau khi kan.",
    "chankan": "Yaku 1 han: ron lá người khác thêm vào bộ pon để thành kan.",
    "daisangen": "Yakuman: đủ ba bộ ba rồng (Bạch, Phát, Trung).",
    "suuankou": "Yakuman: bốn bộ ba kín.",
    "tsuuiisou": "Yakuman: tay toàn lá chữ.",
    "ryuuiisou": "Yakuman: tay chỉ gồm 2s, 3s, 4s, 6s, 8s và Phát.",
    "chinroutou": "Yakuman: tay chỉ gồm lá 1 và 9.",
    "chuuren": "Yakuman (chuuren poutou): 1112345678999 cùng một chất cộng một lá cùng chất, tay kín.",
    "gió ván": "Đông ở ván Đông, Nam ở ván Nam. Bộ ba gió ván là yakuhai.",
    "gió ghế": "Gió vị trí của bạn: nhà cái là Đông, rồi Nam, Tây, Bắc theo thứ tự đánh. Bộ ba gió ghế là yakuhai.",
    "yaku": "Điều kiện để được thắng. Tay không có ít nhất một yaku thì không ron, không tsumo được (dora không phải yaku).",
    "yakuman": "Tay giới hạn cao nhất: 32000 điểm (nhà cái 48000).",
    // Điểm
    "han": "Đơn vị giá trị của tay. Mỗi yaku và mỗi dora cộng han; han gấp đôi điểm cho tới mangan.",
    "fu": "Điểm phụ tính theo hình tay và cách thắng; quan trọng với tay ít han.",
    "dora": "Lá thưởng: mỗi lá cộng 1 han nhưng không phải yaku. Xác định bằng lá chỉ dora (lá kế tiếp lá chỉ).",
    "ura-dora": "Dora mặt dưới, chỉ người riichi thắng mới được lật và tính.",
    "aka": "Lá 5 đỏ: mỗi lá là 1 dora.",
    "ippatsu": "Yaku 1 han: thắng trong vòng một lượt sau khi riichi, không ai gọi lá xen giữa.",
    "mangan": "Tay 5 han (hoặc 4 han 40 fu trở lên / 3 han 70 fu trở lên): 8000 điểm, nhà cái 12000.",
    "haneman": "Tay 6–7 han: 12000 điểm, nhà cái 18000.",
    // Tiến độ tay
    "shanten": "Số lá còn thiếu để tenpai. 1-shanten = thêm đúng một lá tốt là tenpai.",
    "tenpai": "Tay chỉ còn thiếu 1 lá để thắng.",
    "ukeire": "Số lá (loại và tổng số) còn lại giúp tay tiến gần tenpai hơn.",
    // Hình chờ
    "ryanmen": "Chờ hai đầu: 45 chờ 3 hoặc 6 (8 lá). Chờ tốt.",
    "kanchan": "Chờ giữa: 46 chờ 5 (4 lá). Chờ xấu.",
    "penchan": "Chờ biên: 12 chờ 3, 89 chờ 7 (4 lá). Chờ xấu.",
    "shanpon": "Chờ hai đôi: một trong hai đôi thành bộ ba.",
    "tanki": "Chờ đơn: chờ lá ghép đôi với một lá lẻ.",
    "nobetan": "Hình 4 lá liền như 3456: chờ đơn hai đầu (3 hoặc 6).",
    "taatsu": "Khối hai lá còn thiếu một lá để thành bộ (ryanmen, kanchan, penchan).",
    // Riichi / phòng thủ
    "damaten": "Tenpai nhưng không tuyên bố riichi, giữ tay kín và im lặng.",
    "dama": "Viết tắt của damaten: tenpai mà không riichi.",
    "genbutsu": "Lá người riichi đã tự đánh ra (hoặc người khác đánh sau khi họ riichi mà họ không ron): an toàn tuyệt đối trước người đó.",
    "suji": "Cặp lá cách nhau 3 bậc (1-4, 2-5, 3-6, 4-7, 5-8, 6-9). Nếu một lá là genbutsu, lá kia an toàn trước chờ ryanmen.",
    "betaori": "Bỏ cuộc hoàn toàn: ngừng xây tay, chỉ đánh lá an toàn.",
    "zentsu": "Đẩy hết sức: đánh mọi lá cần thiết để thắng, bất chấp nguy hiểm.",
    "furiten": "Đang chờ một lá mà chính bạn đã đánh ra: không được ron, chỉ được tsumo.",
    "kabe": "\"Bức tường\": cả 4 lá của một số đã lộ (sông, tay bạn, lá chỉ dora, bộ đã gọi). Không ai còn ryanmen đi qua số đó, nên lá kế bên thành no-chance.",
    "no-chance": "Lá mà mọi chờ ryanmen có thể ăn nó đều bị kabe (hoặc suji) chặn. An toàn ngang suji 4/5/6 (hạng A), nhưng vẫn thua được shanpon/tanki.",
    "double one-chance": "Hai số liền nhau đều đã lộ 3 lá: đối thủ cần đúng lá cuối của cả hai. An toàn hơn one-chance, kém no-chance.",
    "mawashi-uchi": "Đánh vòng: vẫn cố vào tenpai nhưng chỉ đánh lá đủ an toàn; lá cần bỏ quá nguy hiểm thì đổi hướng tay.",
    "oikake": "Riichi đuổi: tuyên bố riichi sau khi đối thủ đã riichi.",
    "tedashi": "Đánh một lá rút từ trong tay, giữ lại lá vừa bốc: tay vừa thay đổi.",
    "tsumogiri": "Bốc lá nào đánh ngay lá đó: tay không thay đổi.",
    "sakigiri": "Bỏ sớm một lá sẽ nguy hiểm về sau, khi nó còn an toàn.",
    "keishiki tenpai": "Tenpai về hình thức: đủ hình nhưng có thể không có yaku. Khi hoà ván vẫn được tính là tenpai.",
    "uma": "Điểm thưởng/phạt theo thứ hạng cuối trận. Mức cụ thể tuỳ luật, ví dụ +15, +5, −5, −15.",
    "tobi": "Có người âm điểm: trận kết thúc ngay.",
    "honba": "Số ván nối do nhà cái thắng hoặc hoà. Mỗi honba cộng 300 điểm cho tay thắng.",
    "sotogawa": "\"Phía ngoài\": lá xa số 5 hơn so với một lá người riichi bỏ sớm (bỏ 3s sớm → 1s, 2s tương đối an toàn). Kém tin cậy hơn suji.",
    "one-chance": "Đã lộ 3 lá của một số: chỉ còn 1 lá để đối thủ có ryanmen đi qua đó. Khá an toàn đầu ván, gần như lá thường ở cuối ván.",
    "ron": "Thắng bằng lá người khác đánh ra. Người đánh trả toàn bộ điểm.",
    "tsumo": "Thắng bằng lá tự bốc. Ba người còn lại chia nhau trả.",
    // Gọi lá
    "pon": "Lấy lá vừa bị đánh (của bất kỳ ai) ghép với đôi trong tay thành bộ ba. Làm tay mở.",
    "chii": "Lấy lá của người bên trái ghép thành dãy. Làm tay mở.",
    "kan": "Bộ bốn lá giống nhau; được bốc thêm lá bù và lật thêm dora.",
    "kuisagari": "Yaku bị giảm 1 han khi tay mở (honitsu, sanshoku, ittsu, chanta…).",
    "menzen": "Tay kín: chưa gọi pon/chii/minkan.",
    "naki": "Gọi lá (pon/chii/kan), làm tay mở.",
    "kamicha": "Người ngồi bên trái bạn: đánh ngay trước lượt bạn, chii được lá của họ.",
    "toimen": "Người ngồi đối diện.",
    "shimocha": "Người ngồi bên phải: đánh ngay sau lượt bạn."
  };
  // Ví dụ bằng lá bài, hiện trong tooltip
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

  // Một tooltip dùng chung, đặt bằng JS để luôn nằm trong màn hình.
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
    // Phản hồi bài tập được chèn sau (qua MJ.autoRender): bọc thuật ngữ trong đó luôn.
    var ar = window.MJ.autoRender;
    if (ar) window.MJ.autoRender = function (root) { ar(root); if (root) wrap(root); };
  });
})();
