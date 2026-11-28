/* AVIERA iPad presentation — views & interactions */
(function () {
  "use strict";
  var CFG = window.AVIERA_CONFIG, UNITS = window.AVIERA_UNITS, TYPES = window.AVIERA_TYPES, SCHED = window.AVIERA_SCHEDULE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var IMG = (window.AVIERA_IMAGES || {});
  function src(path) { return IMG[path] || path; }

  /* ---------- storage (never required) ---------- */
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- language: Traditional Chinese (default) / English ----------
     The views are written in Chinese. In English mode every rendered text segment is looked up in
     window.AVIERA_EN (assets/i18n.js). Numbers are templated as {n} (or {0},{1}… to reorder), "馬幣" → "RM",
     and "N 萬" → "N×10k" (k / M), so prices and counts stay live. Unknown segments are listed in window.__I18N_MISS. */
  var EN = window.AVIERA_EN || {};
  var LANG = load("aviera_lang", "zh") === "en" ? "en" : "zh";
  var I18N_MISS = window.__I18N_MISS = {};
  var CJK = /[　-〿㐀-鿿＀-￯・「」]/;
  var PUNCT = { "（": " (", "）": ")", "，": ", ", "、": ", ", "：": ": ", "；": "; ", "。": ". ", "・": " · ", "「": "“", "」": "”", "『": "“", "』": "”", "～": "–", "！": "!", "？": "?", "＋": "+", "＝": " = ", "　": " " };
  function wanUnits(s) {
    return s.replace(/(\d[\d,]*(?:\.\d+)?)\s*萬/g, function (m, n) {
      var v = parseFloat(n.replace(/,/g, "")) * 10000;
      return v >= 1e6 ? +(v / 1e6).toFixed(2) + "M" : +(v / 1e3).toFixed(1) + "k";
    });
  }
  function trText(s) {
    if (LANG !== "en" || !s || !CJK.test(s)) return s;
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim(), nums = [];
    var key = wanUnits(core).replace(/馬幣\s?/g, "RM ").replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g, function (m) { nums.push(m); return "{n}"; });
    var out = EN[key];
    if (out == null) {
      var flat = key.replace(/[（），、：；。・「」『』～！？＋＝　]/g, function (c) { return PUNCT[c]; }).replace(/\s{2,}/g, " ").trim();
      if (!CJK.test(flat)) out = flat;
      else if (core.indexOf("・") > 0) {
        var parts = core.split("・").map(function (p) { return trText(p); });
        if (parts.every(function (p) { return !CJK.test(p); })) return lead + parts.join(" · ") + trail;
        I18N_MISS[key] = core; return s;
      } else { I18N_MISS[key] = core; return s; }
    }
    var i = 0;
    out = out.replace(/\{n\}|\{(\d)\}/g, function (m, d) { return d != null ? (nums[+d] || "") : (nums[i++] || ""); });
    return lead + out + trail;
  }
  function dec(s) { return s.replace(/&(amp|quot|#39|lt|gt|nbsp);/g, function (m, e) { return { amp: "&", quot: '"', "#39": "'", lt: "<", gt: ">", nbsp: " " }[e]; }); }
  function encT(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function encA(s) { return encT(s).replace(/"/g, "&quot;"); }
  function trHTML(h) {
    if (LANG !== "en") return h;
    return h.replace(/>([^<]+)</g, function (m, txt) { return CJK.test(txt) ? ">" + encT(trText(dec(txt))) + "<" : m; })
      .replace(/\s(aria-label|title|alt|placeholder)="([^"]*)"/g, function (m, a, v) { return CJK.test(v) ? " " + a + '="' + encA(trText(dec(v))) + '"' : m; });
  }
  var STATIC_ORIG = [];
  function trNode(root, remember) {
    if (LANG !== "en" || !root) return;
    if (root.nodeType === 3) { if (root.parentNode && /^(SCRIPT|STYLE)$/.test(root.parentNode.nodeName)) return; var tv = trText(root.nodeValue); if (tv !== root.nodeValue) { if (remember) STATIC_ORIG.push([root, null, root.nodeValue]); root.nodeValue = tv; } return; }
    if (root.nodeType !== 1 || root.nodeName === "SCRIPT" || root.nodeName === "STYLE") return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { if (x.parentNode && /^(SCRIPT|STYLE)$/.test(x.parentNode.nodeName)) return; trNode(x, remember); });
    [root].concat($$("[aria-label],[title],[alt],[placeholder]", root)).forEach(function (el) {
      ["aria-label", "title", "alt", "placeholder"].forEach(function (a) {
        var v = el.getAttribute && el.getAttribute(a); if (!v || !CJK.test(v)) return;
        var tv = trText(v); if (tv !== v) { if (remember) STATIC_ORIG.push([el, a, v]); el.setAttribute(a, tv); }
      });
    });
  }
  if ("MutationObserver" in window) {
    new MutationObserver(function (muts) {
      if (LANG !== "en") return;
      muts.forEach(function (m) {
        if (m.type === "characterData") trNode(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function (n) { trNode(n); });
      });
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  function applyStaticLang() {
    document.documentElement.lang = LANG === "en" ? "en" : "zh-Hant-TW";
    STATIC_ORIG.forEach(function (o) { if (o[1]) o[0].setAttribute(o[1], o[2]); else o[0].nodeValue = o[2]; });
    STATIC_ORIG = [];
    if (LANG === "en") { trNode($(".rail"), true); trNode($("#overlay"), true); trNode($("title"), true); }
    var b = $("#langToggle"); if (b) { b.setAttribute("aria-pressed", LANG === "en" ? "true" : "false"); b.setAttribute("aria-label", LANG === "en" ? "切換為中文" : "Switch to English"); }
  }
  var settings = load("aviera_settings", {});
  var fx = Number(settings.fx) > 0 ? Number(settings.fx) : CFG.fxRate;
  var statuses = load("aviera_status", {});
  /* ---- team sync (Netlify Function + Blobs). Falls back to this iPad only when offline / file:// ---- */
  var SYNC = { url: "/.netlify/functions/status", ok: null, at: 0, timer: 0, pending: {}, enabled: location.protocol.indexOf("http") === 0 };
  function teamPin() { try { return sessionStorage.getItem("aviera_pin") || String(CFG.teamPin); } catch (e) { return String(CFG.teamPin); } }
  function syncBadge() {
    var el = $("#syncState"); if (!el) return;
    if (!SYNC.enabled) { el.className = "sync off"; el.textContent = "本機模式（未上線）"; return; }
    if (SYNC.ok === null) { el.className = "sync"; el.textContent = "同步中…"; return; }
    if (SYNC.ok) {
      var d = new Date(SYNC.at), hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0"), ss = String(d.getSeconds()).padStart(2, "0");
      el.className = "sync on"; el.textContent = "全團隊同步・" + hh + ":" + mm + ":" + ss;
    } else { el.className = "sync off"; el.textContent = "離線：標記暫存本機，連線後自動上傳"; }
  }
  function applyStatuses(remote) {
    var next = {};
    Object.keys(remote).forEach(function (k) { if (remote[k] && remote[k].s && remote[k].s !== "open") next[k] = remote[k].s; });
    Object.keys(SYNC.pending).forEach(function (k) {
      var pv = SYNC.pending[k], rv = next[k] || "open";
      if (pv.sent && (rv === pv.v || Date.now() - pv.t > 180000)) { delete SYNC.pending[k]; return; }
      if (pv.v === "open") delete next[k]; else next[k] = pv.v;
    });
    var changed = JSON.stringify(next) !== JSON.stringify(statuses);
    statuses = next; save("aviera_status", statuses);
    if (changed) refreshStatusUI();
  }
  function refreshStatusUI() {
    refreshUnits();
    var a = $("#availN"); if (a) a.textContent = UNITS.filter(function (u) { return !statuses[u.u]; }).length;
    $$("[data-setstatus]").forEach(function (b) { b.setAttribute("aria-pressed", (statuses[b.getAttribute("data-for")] || "open") === b.getAttribute("data-setstatus")); });
  }
  function syncPull() {
    if (!SYNC.enabled) { syncBadge(); return; }
    flushPending();
    fetch(SYNC.url, { cache: "no-store" }).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (d) { SYNC.ok = true; SYNC.at = Date.now(); applyStatuses(d.statuses || {}); syncBadge(); })
      .catch(function () { SYNC.ok = false; syncBadge(); });
  }
  function syncPush(unit, status) {
    var entry = SYNC.pending[unit] = { v: status, t: Date.now(), sent: false };
    if (!SYNC.enabled) return;
    return fetch(SYNC.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ unit: unit, status: status, pin: teamPin() }) })
      .then(function (r) {
        if (r.status === 403) { delete SYNC.pending[unit]; alert("業務專區密碼已變更，請鎖定後重新輸入密碼。"); return; }
        if (!r.ok) throw r.status;
        entry.sent = true; entry.t = Date.now(); SYNC.ok = true; SYNC.at = Date.now(); syncBadge();
      })
      .catch(function () { SYNC.ok = false; syncBadge(); });
  }
  function flushPending() { Object.keys(SYNC.pending).forEach(function (k) { if (!SYNC.pending[k].sent) syncPush(k, SYNC.pending[k].v); }); }
  function startSync() {
    clearInterval(SYNC.timer);
    syncBadge(); syncPull();
    SYNC.timer = setInterval(function () { if (!document.hidden && unlocked) syncPull(); }, 8000);
  }
  function stopSync() { clearInterval(SYNC.timer); SYNC.timer = 0; }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && SYNC.timer) syncPull(); });
  window.addEventListener("online", function () { if (SYNC.timer) syncPull(); });
  var unlocked = false;
  try { unlocked = sessionStorage.getItem("aviera_unlocked") === "1"; } catch (e) {}

  /* ---------- format ---------- */
  function rm(n) { var r = Math.round(n * 100) / 100; return "馬幣 " + r.toLocaleString("en-US", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function rm2(n) { return "馬幣 " + n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function ntd(n) { return "NT$ " + Math.round(n * fx).toLocaleString("en-US"); }
  function wan(n) { var w = n * fx / 10000; return "約 NT$ " + (w >= 1000 ? Math.round(w).toLocaleString("en-US") : w.toFixed(1)) + " 萬"; }
  function floorOf(u) { return parseInt(u.split("-")[1], 10); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function rentOf(type) { return (CFG.rent || {})[type.charAt(0)] || null; }
  function INTL() { return LANG === "en"; }
  function sqftOf(ping) { return Math.round(ping * 35.58); }
  function ntdN(n) { return Math.round(n * fx).toLocaleString("en-US"); }
  function pct(x) { return (x * 100).toFixed(2) + "%"; }
  /* yield range over Star Buy units of the standard size for each series (954 / 1,338 sq ft) */
  function yieldRange(series, sqft) {
    var r = (CFG.rent || {})[series]; if (!r) return null;
    var nets = UNITS.filter(function (u) { return u.type.charAt(0) === series && u.sqft === sqft; }).map(function (u) { return u.price * (1 - CFG.discount); });
    if (!nets.length) return null;
    return { lo: r.min * 12 / Math.max.apply(null, nets), hi: r.max * 12 / Math.min.apply(null, nets) };
  }
  function calc(unit) {
    var P = unit.price, D = Math.round(P * CFG.discount), N = P - D;
    var sign = P * 0.10 - D - CFG.bookingFee;
    var mot = P * CFG.motRate;
    var fees = CFG.spaDisbursement + CFG.foreignConsentFee + mot;
    return { P: P, D: D, N: N, dep: CFG.bookingFee, sign: sign, prog: P * 0.9, mot: mot, fees: fees, total: N + fees, mgmt: unit.sqft * CFG.serviceChargePsf };
  }

  /* ---------- routes ---------- */
  var ROUTES = [
    { id: "home", label: "首頁" },
    { id: "developer", label: "開發商" },
    { id: "location", label: "地段生活圈" },
    { id: "residence", label: "樓中樓戶型" },
    { id: "vr", label: "360° VR 看房", hidden: function () { return !(CFG.vrTours || []).length && !unlocked; } },
    { id: "video", label: "影片導覽", hidden: function () { return !(CFG.videos || []).length && !unlocked; } },
    { id: "facilities", label: "公設" },
    { id: "market", label: "租賃市場" },
    { id: "process", label: "購屋流程" },
    { id: "mm2h", label: "第二家園 MM2H" },
    { id: "faq", label: "常見問題" },
    { sep: true },
    { id: "starbuy", label: "Star Buy 40", team: true }
  ];

  var BUILD = window.AVIERA_BUILD || "開發版";
  function renderNav(active) {
    var bv = $("#buildVer"); if (bv) bv.textContent = "版本 " + BUILD;
    var bl = $(".brand-logo"); if (bl && IMG["assets/logo/aviera-bangsar-south-cream.svg"]) bl.src = IMG["assets/logo/aviera-bangsar-south-cream.svg"];
    var n = 0;
    $("#nav").innerHTML = trHTML(ROUTES.map(function (r) {
      if (r.sep) return '<li class="sep" aria-hidden="true"></li>';
      if (r.hidden && r.hidden()) return "";
      n++;
      return '<li><a href="#' + r.id + '"' + (r.id === active ? ' aria-current="page"' : "") + '>' +
        '<span class="num">' + (r.team ? "" : String(n).padStart(2, "0")) + "</span>" + r.label +
        (r.team ? '<span class="lock">' + (unlocked ? "業務" : "🔒") + "</span>" : "") + "</a></li>";
    }).join(""));
  }

  function disclaimerHTML() {
    return '<div class="disclaimer">' +
      "<p>本頁所有圖片、效果圖與示意圖均為藝術家構想，僅供參考。開發商保留依主管機關核准修改、調整本案任何部分之權利；所有資訊、規格、格局與公設以最終核准為準，不構成任何陳述或契約義務。實際規格以買賣合約（SPA）為準。台幣金額以 馬幣 1 元＝NT$" + fx + " 參考換算，實際以馬幣計價及匯款時匯率為準。</p>" +
      "<p lang=\"en\">All illustrations, renderings, photographs, and visual representations are artist’s impressions and are intended for visualisation purposes only. The Developer reserves the right to amend, modify, or vary any aspect of the development as approved by the relevant authorities. All information, specifications, layouts, and facilities are subject to final approval and shall not constitute any representation or contractual obligation.</p>" +
      "<p lang=\"en\">Developer: Corpool Holdings Sdn. Bhd. (198101010723) • Address: Level 32, The Gardens South Tower, Mid Valley City, Lingkaran Syed Putra, Kuala Lumpur, Malaysia • Developer License No.: 31438/07-2031/0185(N) • Validity Period: 16/07/2026 – 15/07/2031 • Advertising &amp; Sales Permit No.: 31438-2/09-2029/0726(A)-(S) • Validity Period: 30/09/2026 – 29/09/2029 • Approving Authority: Dewan Bandaraya Kuala Lumpur (DBKL) • Building Plan No.: DBKL.JKB.BPS1OSC20260652(5) • Land Tenure: Freehold • Type of Property: Serviced Apartment • Block 1A (230 units) • Built-up: Type B – 543 sq. ft. (180 units), Type C – 807 sq. ft. (50 units) • Selling Price: RM666,000 (Min.) – RM985,000 (Max.) • Block 1B (439 units) • Built-up: Type D1–D3 – 954 sq. ft. (310 units), Type D4–D5 – 1,107 sq. ft. (2 units), Type D6–D7 – 1,168 sq. ft. (4 units), Type E1–E2 – 1,338 sq. ft. (121 units), Type E3 – 1,559 sq. ft. (1 unit), Type E4 – 1,625 sq. ft. (1 unit) • Selling Price: RM996,000 (Min.) – RM1,846,000 (Max.) • Bumiputra Discount: 5% • Land Encumbrances: None • Expected Completion: May 2031 • IKLAN INI TELAH DILULUSKAN OLEH JABATAN PERUMAHAN NEGARA</p>" +
      "<p>網頁版本：" + BUILD + "</p>" +
      "</div>";
  }
  function mood(img, en, zh) {
    return '<figure class="mood mt"><img loading="lazy" src="' + src(img) + '" alt=""><figcaption><span class="mood-en">' + en + '</span><span class="mood-zh">' + zh + '</span></figcaption><span class="mood-tag">情境示意</span></figure>';
  }
  function shortNote() { return '<p class="note mt-l">圖片為示意圖，資訊以開發商最終核准及買賣合約為準。</p>'; }

  function devLogo(cls) {
    if (!CFG.showDeveloperLogo) return "";
    return '<span class="dev-logo ' + (cls || "") + '">' +
      '<img class="logo-on-light" src="' + src("assets/logo/tan-tan-igb.svg") + '" alt="Tan &amp; Tan（An IGB Berhad company）">' +
      '<img class="logo-on-dark" src="' + src("assets/logo/tan-tan-white.png") + '" alt="" aria-hidden="true"></span>';
  }

  /* ---------- views ---------- */
  var V = {};

  V.home = function () {
    var ev = (CFG.events || []).map(function (e) { return e.date.replace(/（.*?）/, "") + " " + e.city; }).join("・");
    return '<section class="hero2">' +
      '<img class="hero-bg" src="' + src("assets/img/facade.jpg") + '" alt="Aviera Bangsar South 雙塔外觀效果圖">' +
      '<div class="hero-shade" aria-hidden="true"></div><div class="hero-lines" aria-hidden="true"></div>' +
      '<div class="hero-content">' +
        (ev ? '<div class="hero-kicker"><span class="pulse"></span>台灣首發說明會・' + ev + "</div>" : "") +
        '<h1 class="hero-logo"><img src="' + src("assets/logo/aviera-skye-cream.svg") + '" alt="AVIERA Skye" width="436" height="139"></h1>' +
        '<p class="hero-title">吉隆坡・孟沙南區<br>永久地契三房樓中樓</p>' +
        '<p class="hero-lead">把兩層透天的生活格局搬上高空。上層靜、下層動，6.2 米挑高客廳迎進整片天光。</p>' +
        '<div class="cta-row"><a class="btn cream" href="#residence">看戶型</a>' + ((CFG.vrTours || []).length ? vrButton("btn ghost-cream", "360° VR") : "") + '<a class="btn ghost-cream" href="#location">看地段</a></div>' +
      "</div>" +
      '<div class="hero-kpis">' +
        (INTL() ? '<div class="kpi"><b>954–1,625</b><span>平方呎</span></div>' : '<div class="kpi"><b>26.8–45.7</b><span>坪・954–1,625 平方呎</span></div>') +
        '<div class="kpi"><b>57</b><span>層・Aviera Skye</span></div>' +
        '<div class="kpi"><b>2031</b><span>年・預計交屋</span></div>' +
        (INTL() ? '<div class="kpi"><b>UTC+8</b><span>Kuala Lumpur time zone</span></div>' : '<div class="kpi"><b>0</b><span>小時・與台灣時差</span></div>') +
      "</div>" +
      '<div class="hero-clock" aria-live="off"><span class="lbl">KUALA LUMPUR</span><b id="klClock">--:--</b><span class="lbl">FREEHOLD・永久地契</span></div>' +
      '<span class="hero-cap">Aviera Bangsar South 外觀・效果圖</span>' +
    "</section>" +
    '<section class="luxe">' +
      '<div class="luxe-inner">' +
        '<div class="eyebrow light">By the Numbers</div><h2>一個社區，兩種生活</h2>' +
        '<div class="numbers mt">' +
          '<div class="stat"><b>3.5</b><span>英畝基地</span></div>' +
          '<div class="stat"><b>1,033</b><span>戶・兩棟合計</span></div>' +
          '<div class="stat"><b>27</b><span>項裙樓公設</span></div>' +
          '<div class="stat"><b>40</b><span>公尺泳池</span></div>' +
          '<div class="stat"><b>24</b><span>個月瑕疵保固</span></div>' +
        "</div>" +
      "</div>" +
    "</section>" +
    '<section class="section">' +
      '<div class="grid g2">' +
        '<a class="tower" href="#residence"><img loading="lazy" src="' + src("assets/img/living-e.jpg") + '" alt=""><span class="tower-body"><span class="eyebrow light">Tower B</span><b>Aviera Skye</b><span>57 層・439 戶・954–1,625 平方呎雙層樓中樓，D、E 系列 3 房，最多 4 個車位。<em>本次台灣推出</em></span></span></a>' +
        '<div class="tower muted-tower"><img loading="lazy" src="' + src("assets/img/lobby-flex.jpg") + '" alt=""><span class="tower-body"><span class="eyebrow light">Tower A</span><b>Aviera Flex</b><span>35 層・594 戶・260–807 平方呎精巧單位，搭配共享辦公空間，鎖定都市專業族群。</span></span></div>' +
      "</div>" +
      (CFG.showDeveloperLogo ? '<a class="dev-strip mt" href="#developer">' + devLogo() + '<span><span class="eyebrow">開發商</span><br>Tan &amp; Tan Developments Berhad・IGB 集團旗下・1971 年成立</span></a>' : "") +
      '<div class="band mt-l"><div class="eyebrow">名稱由來</div><p style="margin:10px 0 0">Aviera 一字同時有「空氣、氛圍」與「勇敢、無畏」的意涵——象徵開闊與自由，也代表選擇大膽生活的人那份從容自信。</p></div>' +
      disclaimerHTML() +
    "</section>";
  };

  var PROJ_IMG = { "Desa Kudalari": "kudalari", "MiCasa All Suite Hotel": "micasa", "Desa Angkasa": "angkasa", "Sri Murni": "srimurni",
    "Sierramas Resort Homes": "sierramas", "Hampshire Park": "hampshirepark", "Sri Bukit Persekutuan": "sbp", "U-Thant Residence": "uthant",
    "Hampshire Place": "hampshireplace", "Seri Ampang Hilir": "ampanghilir", "Three28 Tun Razak": "three28", "Stonor 3": "stonor3" };
  var PROJ_POS = { ampanghilir: "50% 30%", angkasa: "50% 35%", kudalari: "50% 40%" };
  function firstCard(img, title, text) {
    return '<div class="card first-card"><figure data-zoom="assets/projects/' + img + '.jpg"><img loading="lazy" src="' + src("assets/projects/" + img + ".jpg") + '" alt="' + esc(title) + ' 外觀"></figure>' +
      '<div class="tag aura">馬來西亞第一</div><h3 class="mt-s">' + esc(title) + "</h3><p>" + text + "</p></div>";
  }

  /* ---------- IGB group: 3D segment ring + international footprint map ---------- */
  var IGB_SEGS = [
    { img: "overview-retail", en: "Retail", zh: "購物商場", stat: "馬幣 83.8 億", statLbl: "三大商場估值合計",
      text: "由 IGB REIT（2012 年上市）持有三座地標商場：Mid Valley Megamall（1999 年開幕，淨出租面積 180 萬平方呎、逾 500 家商戶，估值 馬幣 40.8 億）、The Gardens Mall（2007 年，Hermès、Louis Vuitton、Cartier 等精品與 Isetan，估值 馬幣 15 億），以及新山 The Mall, Mid Valley Southkey（2019 年，約 154 萬平方呎，估值 馬幣 28 億）。" },
    { img: "overview-commercial", en: "Commercial", zh: "商業辦公", stat: "12 棟", statLbl: "商辦大樓・全數綠建築認證",
      text: "集團管理 12 棟商業大樓，分布於 Mid Valley City、吉隆坡黃金三角與新山 Southkey，全數取得綠建築認證。其中 10 棟由 IGB Commercial REIT 持有，是馬來西亞規模最大的純辦公室 REIT（2021 年上市）；Menara Tan & Tan、GTower 也在其中。" },
    { img: "overview-hotel", en: "Hospitality", zh: "酒店", stat: "11 間", statLbl: "酒店＋1 間聯營（馬尼拉）",
      text: "旗下 St Giles 與 Cititel 品牌：吉隆坡 The Gardens Hotel（五星）、The Gardens Residences、St Giles Boulevard、Cititel Mid Valley、MiCasa All Suite Hotel；檳城、怡保、新山、亞庇；澳洲雪梨 Rydges Australia Square；菲律賓馬尼拉 St Giles Makati（聯營）。Aviera 銷售中心就在 Mid Valley 的 St Giles 酒店內。" },
    { img: "overview-property", en: "Development", zh: "房地產開發", stat: "1971", statLbl: "Tan & Tan 成立",
      text: "IGB 集團 1964 年創立；1971 年起由 Tan & Tan Developments 負責房地產開發，五十年來以公寓、門禁社區與商住大樓見長，開發出 Desa Kudalari、Sierramas、Stonor 3 等指標項目，最新作品即 Aviera Bangsar South。" },
    { img: "investment-edu", en: "Education", zh: "國際教育", stat: "IB 全系列", statLbl: "馬來西亞唯一",
      text: "IGB International School（IGBIS）是馬來西亞唯一提供完整 IB 國際文憑課程（PYP、MYP、DP、CP）的學校，也是全馬唯一獲美國新英格蘭學校與大學協會（NEASC）認證的學校。" },
    { img: "investment-coliv", en: "Co-living", zh: "共居住宅", stat: "174 間", statLbl: "房間・20 層",
      text: "Coliv 是吉隆坡第一個以專業規模營運的共居住宅：獨立房間保有隱私，搭配共享廚房、交誼廳、共享辦公、健身與洗衣設施，彈性租期、全包式租金。" },
    { img: "investment-reu", en: "Assisted Living", zh: "樂齡照護", stat: "2 處", statLbl: "KL 市中心・Mid Valley",
      text: "ReU Living 結合醫療照護與飯店式服務：術後與出院照護、修養住宿、長者日間照顧與免維護退休方案，設於 ReU Living KL City Centre 與 ReU Living Mid Valley。" },
    { img: "investment-water", en: "Water Treatment", zh: "水務處理", stat: "中國", statLbl: "污水處理投資",
      text: "集團多元化投資之一，於中國經營污水與水務處理業務（據集團簡介，涵蓋上海、江蘇連雲港與山東煙台等地）。" }
  ];

  function igbBlock() {
    var n = IGB_SEGS.length;
    return '<div class="luxe igb mt-l"><div class="luxe-inner">' +
      '<div class="eyebrow light">The IGB Group</div><h2>背後是 IGB 集團</h2>' +
      '<p class="muted-light" style="max-width:62ch;margin:12px 0 0">Tan &amp; Tan 隸屬馬來西亞上市公司 IGB Berhad。IGB 從開發商起家，轉型為「持有並營運收租資產」的集團，打造出吉隆坡地標 Mid Valley City——Aviera 就在一站之遙。</p>' +
      '<div class="numbers mt">' +
        '<div class="stat"><b>1964</b><span>集團創立</span></div>' +
        '<div class="stat"><b>83.8</b><span>億馬幣・三大商場估值</span></div>' +
        '<div class="stat"><b>12</b><span>棟商辦大樓・全數綠建築</span></div>' +
        '<div class="stat"><b>11</b><span>間酒店（馬來西亞・澳洲）</span></div>' +
        '<div class="stat"><b>2</b><span>檔上市 REIT</span></div>' +
      "</div>" +

      '<h3 class="igb-h mt-l">八大業務板塊</h3><p class="note light" style="margin:4px 0 0">拖曳轉動，點選板塊看詳細介紹</p>' +
      '<div class="ring-wrap">' +
        '<button class="ring-nav prev" type="button" data-ring="-1" aria-label="上一個板塊">‹</button>' +
        '<div class="ring-stage" id="igbRing"><div class="ring">' +
          IGB_SEGS.map(function (s, i) {
            return '<button class="ring-card" type="button" data-seg="' + i + '" style="--i:' + i + '" aria-label="' + s.zh + '">' +
              '<img src="' + src("assets/igb/" + s.img + ".jpg") + '" alt="" draggable="false">' +
              '<span class="rc-body"><span class="rc-en">' + s.en + '</span><b>' + s.zh + "</b></span></button>";
          }).join("") +
          '<div class="ring-floor" aria-hidden="true"></div>' +
        "</div></div>" +
        '<button class="ring-nav next" type="button" data-ring="1" aria-label="下一個板塊">›</button>' +
      "</div>" +
      '<div class="ring-dots" aria-hidden="true">' + IGB_SEGS.map(function (s, i) { return '<i data-dot="' + i + '"></i>'; }).join("") + "</div>" +
      '<div class="seg-detail" id="segDetail" aria-live="polite"></div>' +

      '<h3 class="igb-h mt-l">國際版圖</h3>' +
      '<div class="footprint">' + footprintSVG() +
        '<div class="fp-list">' +
          '<div class="fp-item"><i class="fp-dot my"></i><div><b>馬來西亞</b><span>吉隆坡 Mid Valley City・新山 Southkey 商場與辦公；吉隆坡、檳城、怡保、新山、亞庇酒店</span></div></div>' +
          '<div class="fp-item"><i class="fp-dot au"></i><div><b>澳洲・雪梨</b><span>Rydges Australia Square（雪梨中央商業區）</span></div></div>' +
          '<div class="fp-item"><i class="fp-dot ph"></i><div><b>菲律賓・馬尼拉</b><span>St Giles Makati（聯營酒店）</span></div></div>' +
          '<div class="fp-item"><i class="fp-dot cn"></i><div><b>中國</b><span>水務與污水處理（上海、江蘇連雲港、山東煙台）</span></div></div>' +
        "</div>" +
      "</div>" +
      '<p class="note light mt">資料來源：IGB Berhad 官方網站 igbbhd.com（商場估值截至 2025 年 12 月 31 日）、The Edge Malaysia 2025 年 11 月 10 日；中國水務據集團簡介。圖片來源：igbbhd.com。</p>' +
    "</div></div>";
  }

  /* dotted Asia-Pacific map, land mask precomputed from Natural Earth 1:50m (world-atlas) */
  var LAND = {"lon0": 88, "lat0": 46, "step": 1.1, "cols": 65, "rows": 83, "hex": "fffffffffffc00000fffffffffff842000fffffffffff070000ffffffffff00e0000fffffffffc0000000fffffffcfc0080000fffffff93000c0000fffffff0380180000ffffffff0c0380000fffffffc0c0f00000fffffff81c7c00000fffffffc007000000fffffffc030000000fffffffe010000000fffffffe000000000fffffffe000000000fffffffe000000000fffffffc000000000fffffff8000000000fffffff8000000000fffffff2000000000ffffffc20000000000ffffe000000000000fffc80000000000003ff880000000000003ff980200000000003ffc003000000000037fe003000000000007fe002000000000003ff003000000000002ff0020000000000023f0042000000000821e00180000000000208000400000000002000002000000000010000170000000000080020600000000010c007800000000000ce00f0000000000006601e0000000000003a03f0000000000007d0ffbc80000000001f0fe4010000000002e0fe581e000000000f07c6002f0000000078047107fe000000038004000ff8300000180000003fdc400000e4000021fc000000007801203e60000000000020006300000000000400001800000000000080000000000000000f8600000000000001f060000000000001bf070000000000003ff078000000000007ffc7800000000000fffff800000000001fffffc00000000007fffffe0000000003fffffff0000000007fffffff000000000ffffffffc00000000ffffffffe00000000fffffffff00000000fffffffff00000000fffffffff000000007ffffffff000000007ffffffff000000007ffffffff000000003ff87fffe000000003f801bffc00000000780007ffc00000000000003ff800000000000000ff800000000000000ff800000000000000040000000000000001000000000000000008000000000000000060000000000000000400000000000000000000", "hexPerRow": 17};
  function footprintSVG() {
    var k = 10, w = (LAND.cols - 1) * LAND.step * k, h = (LAND.rows - 1) * LAND.step * k;
    function xy(lon, lat) { return [((lon - LAND.lon0) * k).toFixed(1), ((LAND.lat0 - lat) * k).toFixed(1)]; }
    var dots = "";
    for (var r = 0; r < LAND.rows; r++) {
      var row = LAND.hex.substr(r * LAND.hexPerRow, LAND.hexPerRow);
      for (var c = 0; c < LAND.cols; c++) {
        if ((parseInt(row.charAt(c >> 2), 16) >> (3 - (c & 3))) & 1) dots += '<circle cx="' + (c * LAND.step * k).toFixed(1) + '" cy="' + (r * LAND.step * k).toFixed(1) + '" r="3.1"/>';
      }
    }
    var KL = xy(101.69, 3.14);
    var pins = [
      ["吉隆坡", 101.69, 3.14, "my", "l", 1], ["檳城", 100.33, 5.41, "my", "l"], ["怡保", 101.08, 4.6, "my", "l", 0, 1], ["新山", 103.76, 1.49, "my", "r"], ["亞庇", 116.07, 5.98, "my", "r"],
      ["馬尼拉", 121.03, 14.55, "ph", "r"], ["雪梨", 151.21, -33.87, "au", "l"], ["上海", 121.47, 31.23, "cn", "r"], ["連雲港", 119.22, 34.6, "cn", "l"], ["煙台", 121.45, 37.46, "cn", "r"]
    ];
    var arcs = "", marks = "";
    pins.forEach(function (p, i) {
      var q = xy(p[1], p[2]);
      if (i > 0 && !p[6] && ["新山", "檳城"].indexOf(p[0]) < 0) {
        var mx = (+KL[0] + +q[0]) / 2, my = (+KL[1] + +q[1]) / 2, dx = q[0] - KL[0], dy = q[1] - KL[1], len = Math.sqrt(dx * dx + dy * dy);
        var cx = mx - dy / len * len * 0.22, cy = my + dx / len * len * 0.22;
        arcs += '<path class="arc ' + p[3] + '" style="--i:' + i + '" pathLength="1" d="M' + KL[0] + " " + KL[1] + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + q[0] + " " + q[1] + '"/>';
      }
      var lx = p[4] === "l" ? -12 : 12;
      marks += '<g class="pin ' + p[3] + (p[5] ? " hq" : "") + '" style="--i:' + i + '"><circle class="pulse-ring" cx="' + q[0] + '" cy="' + q[1] + '" r="9"/><circle class="core" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (p[5] ? 9 : 7) + '"/>' +
        (p[6] ? "" : '<text x="' + (+q[0] + lx) + '" y="' + (+q[1] + 5) + '" text-anchor="' + (p[4] === "l" ? "end" : "start") + '">' + p[0] + "</text>") + "</g>";
    });
    return '<svg class="fp-map" viewBox="-20 -20 ' + (w + 40) + " " + (h + 40) + '" role="img" aria-label="IGB 集團國際版圖：馬來西亞、澳洲、菲律賓、中國">' +
      '<defs><radialGradient id="fpGlow"><stop offset="0" stop-color="#E8C27A" stop-opacity=".35"/><stop offset="1" stop-color="#E8C27A" stop-opacity="0"/></radialGradient></defs>' +
      '<g class="land">' + dots + "</g>" +
      '<circle cx="' + KL[0] + '" cy="' + KL[1] + '" r="120" fill="url(#fpGlow)"/>' +
      '<g class="arcs">' + arcs + "</g>" + marks + "</svg>";
  }

  /* 3D ring behaviour */
  var ringState = null;
  function initRing(root) {
    if (ringState) { cancelAnimationFrame(ringState.raf); ringState.io && ringState.io.disconnect(); ringState = null; }
    var stage = $("#igbRing", root); if (!stage) return;
    var ring = $(".ring", stage), cards = $$(".ring-card", stage), n = cards.length, step = 360 / n;
    var st = ringState = { angle: 0, target: null, vel: 0, drag: null, raf: 0, visible: true, active: -1, idleUntil: 0 };
    function radius() { var cw = cards[0].offsetWidth || 220; return Math.round(cw / (2 * Math.tan(Math.PI / n)) * 1.18); }
    var R = radius();
    window.addEventListener("resize", function () { R = radius(); }, { passive: true });
    function norm(a) { return ((a % 360) + 540) % 360 - 180; }
    function frontIndex() { return ((Math.round(-st.angle / step) % n) + n) % n; }
    function setActive(i) {
      if (i === st.active) return; st.active = i;
      cards.forEach(function (c, j) { c.classList.toggle("on", j === i); });
      $$("[data-dot]", root).forEach(function (d, j) { d.classList.toggle("on", j === i); });
      var s = IGB_SEGS[i], box = $("#segDetail", root);
      if (box) box.innerHTML = '<div class="sd-stat"><b>' + s.stat + '</b><span>' + s.statLbl + '</span></div><div class="sd-text"><span class="eyebrow light">' + s.en + "</span><h3>" + s.zh + "</h3><p>" + s.text + "</p></div>";
    }
    function goTo(i) { var want = -i * step; st.target = st.angle + norm(want - st.angle); st.idleUntil = performance.now() + 6000; }
    function frame(ts) {
      if (st.visible) {
        if (st.drag) { /* angle follows finger */ }
        else if (st.target !== null) { var d = st.target - st.angle; st.angle += d * 0.12; if (Math.abs(d) < 0.05) { st.angle = st.target; st.target = null; } }
        else if (Math.abs(st.vel) > 0.02) { st.angle += st.vel; st.vel *= 0.94; if (Math.abs(st.vel) <= 0.02) goTo(frontIndex()); }
        else if (!REDUCE && performance.now() > st.idleUntil) st.angle -= 0.06;
        ring.style.transform = "translateZ(" + (-R) + "px) rotateY(" + st.angle + "deg)";
        cards.forEach(function (c, j) {
          var rel = norm(j * step + st.angle), f = Math.cos(rel * Math.PI / 180);   // 1 = facing us, -1 = behind
          c.style.transform = "rotateY(" + (j * step) + "deg) translateZ(" + R + "px)";
          c.style.opacity = (0.25 + 0.75 * Math.max(0, (f + 1) / 2)).toFixed(3);
          c.style.filter = "brightness(" + (0.45 + 0.55 * Math.max(0, f)).toFixed(3) + ")";
        });
        setActive(frontIndex());
      }
      st.raf = requestAnimationFrame(frame);
    }
    // drag / swipe
    stage.addEventListener("pointerdown", function (e) { st.drag = { x: e.clientX, a: st.angle, t: performance.now(), moved: false, lastX: e.clientX, lastT: performance.now() }; st.target = null; st.vel = 0; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", function (e) {
      if (!st.drag) return; var dx = e.clientX - st.drag.x; if (Math.abs(dx) > 6) st.drag.moved = true;
      var now = performance.now(); st.vel = (e.clientX - st.drag.lastX) * 0.28 / Math.max(1, (now - st.drag.lastT) / 16); st.drag.lastX = e.clientX; st.drag.lastT = now;
      st.angle = st.drag.a + dx * 0.28;
    });
    function end(e) {
      if (!st.drag) return; var moved = st.drag.moved; st.drag = null; st.idleUntil = performance.now() + 6000;
      if (!moved) { var c = e.target.closest && e.target.closest("[data-seg]"); if (c) goTo(+c.getAttribute("data-seg")); return; }
      if (Math.abs(st.vel) < 0.5) goTo(frontIndex());
    }
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
    stage.style.touchAction = "pan-y";
    $$("[data-ring]", root).forEach(function (b) { b.addEventListener("click", function () { goTo(((frontIndex() + +b.getAttribute("data-ring")) % n + n) % n); }); });
    if ("IntersectionObserver" in window) { st.io = new IntersectionObserver(function (es) { st.visible = es[0].isIntersecting; }); st.io.observe(stage); }
    setActive(0);
    st.raf = requestAnimationFrame(frame);
  }

  V.developer = function () {
    var ms = [["1984", "Desa Kudalari", "Lorong Kuda, KL"], ["1988", "MiCasa All Suite Hotel", "Taman U-Thant, KL"], ["1989", "Desa Angkasa", "Taman U-Thant, KL"], ["1993", "Sri Murni", "Bukit Damansara, KL"], ["1999", "Sierramas Resort Homes", "Sungai Buloh, Selangor"], ["1999", "Hampshire Park", "Persiaran Hampshire, KL"], ["2006", "Sri Bukit Persekutuan", "Federal Hill, KL"], ["2009", "U-Thant Residence", "Taman U-Thant, KL"], ["2010", "Hampshire Place", "Jalan Mayang Sari, KL"], ["2013", "Seri Ampang Hilir", "Taman U-Thant, KL"], ["2016", "Three28 Tun Razak", "Jalan Tun Razak, KL"], ["2019", "Stonor 3", "Jalan Stonor, KL"]];
    var aw = [["ASEAN Best Developer Award", "2025 / 2026"], ["The Edge Top Developer Award", "2025（第 16 度獲獎）"], ["The Star Developer Top-of-The-Chart Award", "2025"], ["Joint Development Award", "2023"], ["FIABCI Malaysia Award of Distinction", "2012 & 2002"]];
    return '<section class="section view">' +
      devLogo("dev-logo-lg") +
      '<div class="eyebrow">The Developer</div>' +
      "<h1>Tan &amp; Tan Developments Berhad</h1>" +
      '<p class="lead">1971 年成立，是 IGB Berhad 集團旗下的房地產開發公司。IGB 集團的業務涵蓋商用不動產投資與管理、REIT 管理，並持有及營運 Mid Valley Megamall、The Gardens Mall 等商場與飯店——就在 Aviera 一站之遙。</p>' +
      igbBlock() +
      '<div class="grid g3 mt">' +
        firstCard("kudalari", "Desa Kudalari・1984", "馬來西亞第一個公寓（Condominium）建案，開啟國內高樓住宅時代。") +
        firstCard("micasa", "MiCasa All Suite Hotel・1988", "國內第一個結合服務式公寓與飯店設施的開發案。") +
        firstCard("sierramas", "Sierramas Resort Homes・1999", "國內第一個封閉式門禁社區，安全、私密的居住環境。") +
      "</div>" +
      '<h3 class="mt-l">五十年代表作</h3>' +
      '<div class="projgrid mt-s">' + ms.map(function (m) {
        var img = PROJ_IMG[m[1]];
        return '<figure class="proj"' + (img ? ' data-zoom="assets/projects/' + img + '.jpg"' : "") + ">" +
          (img ? '<img loading="lazy" src="' + src("assets/projects/" + img + ".jpg") + '" alt="' + esc(m[1]) + ' 外觀"' + (PROJ_POS[img] ? ' style="object-position:' + PROJ_POS[img] + '"' : "") + ">" : "") +
          '<figcaption><b>' + m[0] + "</b><span>" + esc(m[1]) + "</span><small>" + esc(m[2]) + "</small></figcaption></figure>";
      }).join("") + "</div>" +
      '<p class="note">項目照片來源：Tan &amp; Tan 官方網站（tantan.com）。</p>' +
      '<div class="grid g2 mt-l">' +
        '<div><h3>獲獎紀錄</h3><table class="table mt-s"><tbody>' + aw.map(function (a) { return "<tr><td>" + a[0] + '</td><td class="num">' + a[1] + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        '<div><h3>專業團隊</h3><table class="table mt-s"><tbody>' +
          "<tr><td>建築設計</td><td>Lateral Architects<br><span class=\"note\">吉隆坡、墨爾本、金邊三地工作室</span></td></tr>" +
          "<tr><td>景觀設計</td><td>Hoda Design<br><span class=\"note\">2007 年成立的吉隆坡景觀事務所</span></td></tr>" +
          "<tr><td>公共區域室內設計</td><td>U-Studio</td></tr>" +
          "<tr><td>土木結構</td><td>SNA Consultant</td></tr>" +
          "<tr><td>機電</td><td>LEC M&amp;E Consultant</td></tr>" +
          "<tr><td>綠建築顧問</td><td>BSD Consultancy</td></tr>" +
        "</tbody></table></div>" +
      "</div>" +
      '<div class="band mt-l"><div class="eyebrow">買賣合約簽約主體</div><p style="margin:10px 0 0">Corpool Holdings Sdn. Bhd.（198101010723）<br><span class="note">Level 32, The Gardens South Tower, Mid Valley City, Kuala Lumpur・開發商執照 31438/07-2031/0185(N)・廣告及銷售許可 31438-2/09-2029/0726(A)-(S)</span></p></div>' +
      shortNote() + "</section>";
  };

  V.location = function () {
    function list(items, max) {
      return '<ul class="dist">' + items.map(function (i) { return "<li><span>" + i[0] + '</span><span class="km">' + i[1].toFixed(1) + ' km</span><span class="bar"><i style="width:' + Math.max(3, i[1] / max * 100) + '%"></i></span></li>'; }).join("") + "</ul>";
    }
    var shop = [["The Sphere", .3], ["KL Gateway Mall", .4], ["Nexus Bangsar South", .5], ["KL Eco City", 1.0], ["The Gardens Mall", 1.1], ["Mid Valley Megamall", 1.2], ["Bangsar Village", 1.8], ["NU Sentral", 3.1], ["The Exchange TRX", 6.4], ["Pavilion Kuala Lumpur", 6.4], ["Suria KLCC", 7.0]];
    var med = [["Bangsar South Medical Clinic", .3], ["Pantai Hospital Kuala Lumpur", .7], ["Universiti Malaya Medical Centre", 1.6], ["Assunta Hospital", 3.3], ["Columbia Asia Hospital PJ", 3.3], ["KPJ Damansara Specialist", 5.1], ["Tung Shin Hospital", 5.4], ["Prince Court Medical Centre", 7.2], ["Gleneagles Hospital KL", 9.6]];
    var edu = [["Universiti Malaya 馬來亞大學", 1.5], ["Stella Maris International School", 3.6], ["Alice Smith School", 4.1], ["HELP University", 4.2], ["Garden International School", 6.4], ["IMU University", 6.4], ["Taylor’s University", 7.8], ["Sunway University", 8.7], ["Monash University Malaysia", 9.1]];
    return '<section class="section view">' +
      '<div class="eyebrow">Perfectly Centred</div>' +
      "<h1>孟沙南區 Bangsar South</h1>" +
      '<p class="lead">吉隆坡西南的辦公＋住宅混合區，屬 MSC 多媒體超級走廊，聚集跨國企業區域總部、金融科技與共享服務中心。Menara TM、UOA Corporate Tower、The Vertical、KL Eco City 等辦公大樓都在步行或短程車距內，三座生活商場走路就到。</p>' +
      '<div class="grid g4 mt">' +
        '<div class="card stat"><b>緊鄰</b><span>Kerinchi LRT 站連接天橋就在基地旁</span></div>' +
        '<div class="card stat"><b>7–10 分</b><span>車程到 Mid Valley</span></div>' +
        '<div class="card stat"><b>約 15 分</b><span>車程到 KL Sentral</span></div>' +
        '<div class="card stat"><b>約 18 分</b><span>車程到 KLCC</span></div>' +
      "</div>" +
      '<div class="band mt"><h3>交通</h3><p style="margin:8px 0 0">LRT Kelana Jaya 線（Kerinchi 站、Universiti 站約 750 公尺）、鄰近 Abdullah Hukum 站可轉乘 KTM 與 LRT；開車走 Federal Highway 進出市中心與巴生谷。</p><p class="note mt-s">說明：Aviera 與 Kerinchi 站之間沒有直接連通通道，LRT 連接天橋位於基地旁。車程為一般時段參考，尖峰時段 Federal Highway 較壅塞。</p></div>' +
      lrtBlock() +
      hudBlock([["購物・生活", shop, "#E8C27A"], ["醫療", med, "#E77F6D"], ["教育", edu, "#9CC3A9"]]) +
      '<div class="grid g3 mt-l">' +
        "<div><h3>購物・生活</h3>" + list(shop, 10) + "</div>" +
        "<div><h3>醫療</h3>" + list(med, 10) + "</div>" +
        "<div><h3>教育</h3>" + list(edu, 10) + "</div>" +
      "</div>" +
      '<p class="note mt">距離為 Sales Kit 所列直線距離，僅供參考。</p>' +
      shortNote() + "</section>";
  };


  /* ---------- Location: LRT Kelana Jaya line map ---------- */
  var LRT_ST = [
    { zh: "再也花園", en: "Taman Jaya", x: 40, y: 280 },
    { zh: "馬來亞大學", en: "Universiti", x: 140, y: 280 },
    { zh: "格林芝", en: "Kerinchi", x: 245, y: 280, home: 1 },
    { zh: "阿都拉胡昆", en: "Abdullah Hukum", x: 360, y: 280, tags: ["KTM 通勤火車"] },
    { zh: "孟沙", en: "Bangsar", x: 462, y: 280 },
    { zh: "吉隆坡中央車站", en: "KL Sentral", x: 545, y: 280, tags: ["單軌列車", "KTM 通勤火車", "MRT 捷運", "機場快線"], hub: 1 },
    { zh: "中央藝術坊", en: "Pasar Seni", x: 615, y: 225, tags: ["MRT 加影線"], side: 1 },
    { zh: "占美清真寺", en: "Masjid Jamek", x: 685, y: 170, tags: ["LRT 安邦・大城堡線"], top: 1, left: 1 },
    { zh: "當旺宜", en: "Dang Wangi", x: 780, y: 170, top: 1 },
    { zh: "甘榜巴魯", en: "Kampung Baru", x: 880, y: 170, top: 1 },
    { zh: "吉隆坡城中城", en: "KLCC", x: 968, y: 170, tags: ["雙子塔"], top: 1 }
  ];
  var LRT_LINE = [[22, 280], [545, 280], [685, 170], [988, 170]];
  var LRT_DEST = [
    { id: "sentral", label: "吉隆坡中央車站", stops: 3, xfer: "不用轉車", pts: [[245, 280], [545, 280]], text: "3 站直達吉隆坡中央車站（KL Sentral），全吉隆坡最大的交通樞紐，可轉乘機場快線、MRT 捷運、KTM 通勤火車與單軌列車。" },
    { id: "klcc", label: "雙子塔 KLCC", stops: 8, xfer: "不用轉車", pts: [[245, 280], [545, 280], [685, 170], [968, 170]], text: "一路坐到底，不用轉車，8 站直達吉隆坡城中城（KLCC）的雙子塔與 Suria KLCC 購物中心。" },
    { id: "pasar", label: "中央藝術坊", stops: 4, xfer: "轉乘 MRT", pts: [[245, 280], [545, 280], [615, 225]], text: "4 站到中央藝術坊（Pasar Seni）轉乘 MRT 加影線，可前往敦拉薩國際貿易中心（TRX）與武吉免登（Bukit Bintang）。" },
    { id: "klia", label: "吉隆坡國際機場", stops: 3, xfer: "轉乘機場快線", pts: [[245, 280], [545, 280], [545, 372], [609, 372]], text: "3 站到吉隆坡中央車站，轉乘機場快線（KLIA Ekspres）直達吉隆坡國際機場，官方標示約 28 分鐘。" }
  ];
  function tagW(s) { var w = 18; for (var i = 0; i < s.length; i++) w += /[^\x00-\xff]/.test(s[i]) ? 12.5 : 7.2; return w; }
  function lrtBlock() {
    var s = '<svg class="lrt-map" viewBox="0 0 1000 420" role="img" aria-label="捷運格拉那再也線路線圖：Aviera 位於格林芝站旁，3 站到吉隆坡中央車站，8 站到雙子塔">';
    s += '<path class="lrt-base" pathLength="1" d="M22 280 H545 L685 170 H988"/>';
    s += '<path class="lrt-branch" d="M545 292 V372 H605"/>';
    s += '<g class="lrt-plane" transform="translate(629 372)"><path d="M14 0 L-6 -3 L-10 -12 L-14 -12 L-11 -3 L-17 -2 L-20 -7 L-22 -7 L-20 0 L-22 7 L-20 7 L-17 2 L-11 3 L-14 12 L-10 12 L-6 3 Z"/></g>';
    s += '<text class="lrt-air" x="657" y="368">吉隆坡國際機場 KLIA</text><text class="lrt-air sub" x="657" y="390">機場快線 KLIA Ekspres 直達・約 28 分鐘</text>';
    s += '<path class="lrt-hi" d=""/>';
    s += '<circle class="lrt-amb" r="4.5" cx="22" cy="280"/><circle class="lrt-amb" r="4.5" cx="988" cy="170"/>';
    // Aviera: two-tower silhouette traced from the official facade render; its elevated track sits on the LRT line
    var S = 0.13, TX = 245 - 761 * S, TY = 280 - 1677 * S, wins = "", seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var n = 0; n < 46; n++) {
      var b = n < 30, wx = b ? 900 + Math.floor(rnd() * 8) * 30 : 380 + Math.floor(rnd() * 10) * 33, wy = b ? 260 + Math.floor(rnd() * 34) * 40 : 930 + Math.floor(rnd() * 17) * 40;
      wins += '<rect x="' + wx + '" y="' + wy + '" width="16" height="11" style="--t:' + (rnd() * 6).toFixed(2) + 's;--d:' + (3 + rnd() * 4).toFixed(2) + 's"/>';
    }
    s += '<g class="lrt-aviera"><g transform="translate(' + TX.toFixed(1) + " " + TY.toFixed(1) + ") scale(" + S + ')">' +
      '<path class="sil" pathLength="1" vector-effect="non-scaling-stroke" d="M790 1662 V207 H826 V232 H890 V163 H1148 V440 H1178 L1188 462 V1640 H1196 V1662 Z M327 1662 V862 H370 V850 H523 V903 H545 L600 912 V966 H722 V1662 Z"/>' +
      '<path class="fins" vector-effect="non-scaling-stroke" d="M890 232 V1660 M1148 440 V1640 M370 862 V1660 M523 903 V1640 M600 966 V1640 M890 425 H1148 M890 590 H1148 M890 800 H1148 M890 1010 H1148 M890 1220 H1148 M890 1430 H1148 M370 1060 H600 M370 1270 H600 M370 1480 H600 M600 1180 H722 M600 1400 H722"/>' +
      '<g class="wins">' + wins + "</g></g>" +
      '<image href="' + src("assets/logo/aviera-bangsar-south-cream.svg") + '" x="188" y="40" width="114" height="36" preserveAspectRatio="xMidYMid meet"/></g>';
    LRT_ST.forEach(function (st, i) {
      s += '<g class="lrt-st' + (st.home ? " home" : "") + (st.tags ? " xfer" : "") + '" style="--i:' + i + '">';
      if (st.home) s += '<circle class="pulse" cx="' + st.x + '" cy="' + st.y + '" r="16"/>';
      s += '<circle class="dot" cx="' + st.x + '" cy="' + st.y + '" r="' + (st.home ? 12 : st.tags ? 9 : 7) + '"/>';
      var lx = st.x, ly = st.y + 38, anc = "middle", ey = 18;
      if (st.top) ly = st.y - 42;
      if (st.side) { lx = st.x + 18; ly = st.y + 4; anc = "start"; }
      if (st.hub) { lx = st.x + 16; anc = "start"; }
      if (st.left) { lx = st.x - 14; anc = "end"; }
      if (st.home) { ly = st.y + 40; ey = 19; }
      s += '<text class="nm" x="' + lx + '" y="' + ly + '" text-anchor="' + anc + '">' + (LANG === "en" ? st.en : st.zh) + "</text>";
      if (LANG !== "en") s += '<text class="en" x="' + lx + '" y="' + (ly + ey) + '" text-anchor="' + anc + '">' + st.en + "</text>";
      if (st.home) s += '<text class="home-t" x="' + lx + '" y="' + (ly + (LANG === "en" ? 22 : 40)) + '" text-anchor="middle">Aviera 就在站旁</text>';
      if (st.tags) {
        st.tags.forEach(function (tg, k) {
          var w = tagW(tg), tx, ty;
          if (st.hub) { tx = st.x - 20 - w / 2; ty = st.y - 40 - k * 26; }
          else if (st.top) { tx = st.x + (st.en === "KLCC" ? 0 : w / 2 - 10); ty = st.y + 30; }
          else if (st.side) { tx = st.x + 18 + w / 2; ty = st.y + 44; }
          else { tx = st.x; ty = st.y - 34; }
          s += '<g class="tag"><rect x="' + (tx - w / 2).toFixed(1) + '" y="' + (ty - 11) + '" width="' + w.toFixed(1) + '" height="22" rx="11"/><text x="' + tx.toFixed(1) + '" y="' + (ty + 4.5) + '" text-anchor="middle">' + tg + "</text></g>";
        });
      }
      s += "</g>";
    });
    s += '<circle class="lrt-train" r="7" cx="245" cy="280" style="opacity:0"/>';
    s += "</svg>";
    var list = '<ol class="lrt-v">' + LRT_ST.map(function (st, i) {
      var k = i - 2;
      return '<li class="' + (st.home ? "home" : "") + '"><span class="nm">' + (LANG === "en" ? st.en + (st.home ? "<small>Aviera 就在站旁</small>" : "") : st.zh + "<small>" + st.en + (st.home ? "・Aviera 就在站旁" : "") + "</small>") + "</span>" +
        '<b>' + (k === 0 ? "★" : Math.abs(k) + " 站") + "</b>" +
        (st.tags ? '<span class="tags">' + st.tags.map(function (tg) { return "<em>" + tg + "</em>"; }).join("") + "</span>" : "") + "</li>";
    }).join("") + "</ol>";
    return '<div class="luxe lrt mt-l" data-reveal>' +
      '<div class="lrt-head"><div><div class="eyebrow light">LRT Kelana Jaya Line</div><h2>捷運站就在旁邊</h2>' +
        '<p class="muted-light">Aviera 位於捷運格拉那再也線（Kelana Jaya Line）格林芝站（Kerinchi）旁，不用轉車就能直達吉隆坡中央車站與雙子塔。</p></div>' +
        '<div class="lrt-chips" role="group" aria-label="選擇目的地">' + LRT_DEST.map(function (d, i) {
          return '<button type="button" data-dest="' + d.id + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + d.label + "<b>" + d.stops + " 站</b></button>";
        }).join("") + "</div></div>" +
      s + list +
      '<div class="lrt-info" aria-live="polite"></div>' +
      '<p class="note light">站數依 Rapid KL 格拉那再也線路線圖，自格林芝站起算；中文站名為通用譯名，現場請以英文站名為準。機場快線時間依官方標示，實際以營運公告為準。</p>' +
    "</div>";
  }
  var lrtRaf = 0;
  function initLrt(root) {
    cancelAnimationFrame(lrtRaf);
    var w = $(".lrt", root); if (!w) return;
    var hi = $(".lrt-hi", w), train = $(".lrt-train", w), info = $(".lrt-info", w), amb = $$(".lrt-amb", w), cur = null, t0 = 0;
    var lastUser = -1e9, lastAuto = performance.now(), visible = true;
    function pathD(p) { return "M" + p.map(function (q) { return q[0] + " " + q[1]; }).join(" L"); }
    function lens(p) { var L = [0]; for (var i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; }
    function at(p, L, f) {
      var d = f * L[L.length - 1];
      for (var i = 1; i < p.length; i++) if (d <= L[i]) { var u = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]; }
      return p[p.length - 1];
    }
    var lineL = lens(LRT_LINE);
    function pick(id) {
      cur = LRT_DEST.filter(function (d) { return d.id === id; })[0] || LRT_DEST[0];
      cur.L = lens(cur.pts); t0 = performance.now();
      hi.setAttribute("d", pathD(cur.pts));
      hi.style.animation = "none"; void hi.getBoundingClientRect(); hi.style.animation = "";
      $$(".lrt-chips button", w).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-dest") === cur.id ? "true" : "false"); });
      info.innerHTML = '<div class="big"><b>' + cur.stops + "</b><span>站</span></div>" +
        '<div><div class="route">格林芝 <i>→</i> ' + cur.label + '<em>' + cur.xfer + "</em></div><p>" + cur.text + "</p></div>";
      info.classList.remove("swap"); void info.offsetWidth; info.classList.add("swap");
    }
    function loop(now) {
      if (!w.isConnected) return;
      lrtRaf = requestAnimationFrame(loop);
      if (REDUCE) { train.style.opacity = 0; amb.forEach(function (a) { a.style.opacity = 0; }); return; }
      if (!visible) return;
      // ambient trains running the whole line, both directions
      amb.forEach(function (a, i) {
        var f = ((now / 16000) + i * 0.5) % 1, pp = f < 0.5 ? f * 2 : 2 - f * 2, q = at(LRT_LINE, lineL, pp);
        a.setAttribute("cx", q[0].toFixed(1)); a.setAttribute("cy", q[1].toFixed(1));
      });
      // auto tour of destinations while nobody is touching
      if (now - lastUser > 20000 && now - lastAuto > 6000) {
        lastAuto = now;
        var idx = LRT_DEST.indexOf(cur); pick(LRT_DEST[(idx + 1) % LRT_DEST.length].id);
      }
      if (!cur) return;
      var dur = 900 + cur.stops * 320, cyc = dur + 900, f2 = ((now - t0) % cyc) / dur;
      if (f2 > 1) { train.style.opacity = 0; return; }
      var e = f2 < 0.5 ? 2 * f2 * f2 : 1 - Math.pow(-2 * f2 + 2, 2) / 2, q2 = at(cur.pts, cur.L, e);
      train.style.opacity = 1; train.setAttribute("cx", q2[0].toFixed(1)); train.setAttribute("cy", q2[1].toFixed(1));
    }
    w.addEventListener("click", function (e) { var b = e.target.closest(".lrt-chips button"); if (b) { lastUser = performance.now(); pick(b.getAttribute("data-dest")); } });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) lastAuto = performance.now(); }, { threshold: 0.3 }).observe(w);
    }
    pick("sentral");
    lrtRaf = requestAnimationFrame(loop);
  }

  /* ---------- Location: 3D holographic Living Radar (canvas) ---------- */
  var HUD_PTS = [], HUD_GROUPS = [];
  function hudBlock(groups) {
    HUD_GROUPS = groups; HUD_PTS = [];
    groups.forEach(function (g, gi) {
      var a0 = -150 + gi * 120, n = g[1].length;
      g[1].forEach(function (it, ii) {
        var ang = a0 + 14 + ii * (92 / Math.max(1, n - 1)) + ((ii * 37) % 7 - 3);
        HUD_PTS.push({ n: it[0].replace(/ 馬來亞大學$/, ""), km: it[1], g: gi, c: g[2], a: ang * Math.PI / 180 });
      });
    });
    function cnt(k) { return HUD_PTS.filter(function (p) { return p.km <= k; }).length; }
    return '<div class="luxe hud mt-l" data-reveal data-focus="all" data-skin="wine">' +
      '<canvas class="hud-cv" role="img" aria-label="Aviera 10 公里生活圈立體雷達：' + HUD_PTS.length + ' 處購物、醫療與教育設施"></canvas>' +
      '<div class="hud-top"><div><div class="eyebrow light">Living Radar</div><h2>10 公里生活圈</h2>' +
        '<p class="muted-light">以 Aviera 為中心的 ' + HUD_PTS.length + ' 處生活設施。拖曳可旋轉，點光柱看名稱與距離。</p></div>' +
        '<div class="hud-chips" role="group" aria-label="篩選類別"><button type="button" data-focus="all" aria-pressed="true">全部</button>' +
          groups.map(function (g, i) { return '<button type="button" data-focus="' + i + '" aria-pressed="false" style="--c:' + g[2] + '"><i></i>' + g[0] + "</button>"; }).join("") +
      "</div></div>" +
      '<div class="hud-info" aria-live="polite"></div>' +
      '<div class="hud-stats">' +
        '<div class="stat"><b>' + cnt(1) + '</b><span>處・1 公里內</span></div>' +
        '<div class="stat"><b>' + cnt(5) + '</b><span>處・5 公里內</span></div>' +
        '<div class="stat"><b>' + cnt(10) + '</b><span>處・10 公里內</span></div>' +
      "</div>" +
      '<p class="note light hud-note">距離依 Sales Kit 所列直線距離；方位依類別分區示意，非實際地理方向。</p>' +
    "</div>";
  }
  var hudRaf = 0;
  function initHud(root) {
    cancelAnimationFrame(hudRaf);
    var wrap = $(".hud", root); if (!wrap) return;
    var cv = $(".hud-cv", wrap), ctx = cv.getContext("2d"), info = $(".hud-info", wrap);
    if (!ctx) return;
    var pts = HUD_PTS, groups = HUD_GROUPS;
    var SKINS = {
      night: { pill: "rgba(18,11,10,.78)", text: "#FFEFCF", km: "#E8C27A", glow: "122,39,33", glowA: [0.55, 0.16], ring10: "rgba(232,194,122,.45)", ring: "rgba(255,239,207,.16)", ringLbl: "rgba(232,194,122,.8)", spoke: "rgba(255,239,207,.05)", blend: "lighter", sweep: "255,239,207", sweepA: 0.09, pulse: "232,194,122", tower: "#E8C27A", cat: null },
      wine: { pill: "rgba(58,14,12,.82)", text: "#FFEFCF", km: "#F3D293", glow: "232,194,122", glowA: [0.22, 0.07], ring10: "rgba(243,210,147,.6)", ring: "rgba(255,239,207,.22)", ringLbl: "rgba(243,210,147,.9)", spoke: "rgba(255,239,207,.07)", blend: "lighter", sweep: "255,239,207", sweepA: 0.1, pulse: "243,210,147", tower: "#F3D293", cat: null },
      light: { pill: "rgba(255,255,255,.94)", text: "#2A1A16", km: "#7A2721", glow: "122,39,33", glowA: [0.13, 0.04], ring10: "rgba(122,39,33,.5)", ring: "rgba(122,39,33,.2)", ringLbl: "rgba(122,39,33,.75)", spoke: "rgba(122,39,33,.07)", blend: "source-over", sweep: "122,39,33", sweepA: 0.05, pulse: "201,154,69", tower: "#C99A45", cat: ["#C99A45", "#D2604D", "#4F9271"] }
    };
    var PAL = SKINS.wine;
    function col(p) { return PAL.cat ? PAL.cat[p.g] : p.c; }
    function clear(hex) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + ",0)"; }
    var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 100, SIN = 0.42, F = 1500, topLimit = 0;
    var theta = -0.35, focus = "all", sel = null, visible = true, started = 0, last = 0, lastTouch = -1e9;
    var drag = null, moved = 0;
    function size() {
      var w = cv.clientWidth, h = cv.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var phone = W < 640;
      R = Math.min(W * (phone ? 0.37 : 0.36), H * (phone ? 0.62 : 0.78));
      cx = phone ? W * 0.5 : W * 0.54; cy = phone ? H * 0.6 : H * 0.55;
      topLimit = ($(".hud-top", wrap) || { offsetHeight: 0 }).offsetHeight + 10;
    }
    function rOf(km) { return Math.sqrt(Math.min(km, 10) / 10) * R; }
    function proj(x, y, z) { var k = F / (F - y * 0.9); return [cx + x * k, cy + y * SIN * k - z * k, k]; }
    function hOf(km) { return (34 + (1 - Math.sqrt(km / 10)) * 120) * Math.min(1.25, H / 620); }
    function ease(p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); }
    function alphaFor(p) { return focus === "all" || +focus === p.g ? 1 : 0.1; }
    function pill(x, y, text, km, color, a) {
      ctx.font = "500 13px Outfit, 'PingFang TC', sans-serif";
      var tw = ctx.measureText(text).width; ctx.font = "15px 'Gilda Display', serif";
      var kw = ctx.measureText(km).width, w = tw + kw + 34, h = 26, x0 = x - w / 2, y0 = y - h - 8;
      return { x0: x0, y0: y0, w: w, h: h, draw: function () {
        ctx.globalAlpha = a; ctx.fillStyle = PAL.pill; ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, w, h, 13); else ctx.rect(x0, y0, w, h); ctx.fill(); ctx.globalAlpha = a * 0.7; ctx.stroke();
        ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x0 + 13, y0 + h / 2, 3.5, 0, 7); ctx.fill();
        ctx.fillStyle = PAL.text; ctx.font = "500 13px Outfit, 'PingFang TC', sans-serif"; ctx.textBaseline = "middle"; ctx.fillText(text, x0 + 22, y0 + h / 2 + 0.5);
        ctx.fillStyle = PAL.km; ctx.font = "15px 'Gilda Display', serif"; ctx.fillText(km, x0 + 28 + tw, y0 + h / 2 + 1);
        ctx.globalAlpha = 1;
      } };
    }
    function draw(now) {
      if (!cv.isConnected) return;
      hudRaf = requestAnimationFrame(draw);
      if (!visible) { last = now; return; }
      size(); if (!W || !H) return;
      var dt = last ? Math.min(64, now - last) : 16; last = now;
      if (!started) started = now;
      var intro = REDUCE ? 1 : ease((now - started) / 1800);
      if (!REDUCE && !drag && now - lastTouch > 4000) theta += dt * 0.00008;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      PAL = SKINS[wrap.getAttribute("data-skin")] || SKINS.wine;
      ctx.globalCompositeOperation = "source-over";
      // ground glow
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, SIN);
      var gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.15);
      gg.addColorStop(0, "rgba(" + PAL.glow + "," + PAL.glowA[0] + ")"); gg.addColorStop(0.6, "rgba(" + PAL.glow + "," + PAL.glowA[1] + ")"); gg.addColorStop(1, "rgba(" + PAL.glow + ",0)");
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, R * 1.15 * intro, 0, 7); ctx.fill(); ctx.restore();
      // rings
      [1, 3, 5, 10].forEach(function (k, i) {
        var r = rOf(k) * intro; ctx.beginPath();
        for (var s = 0; s <= 96; s++) { var a = s / 96 * Math.PI * 2, q = proj(r * Math.cos(a), r * Math.sin(a), 0); if (s) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.strokeStyle = k === 10 ? PAL.ring10 : PAL.ring; ctx.lineWidth = k === 10 ? 1.4 : 1;
        ctx.setLineDash(k === 10 ? [] : [3, 6]); ctx.stroke(); ctx.setLineDash([]);
        var lq = proj(r * Math.cos(0.32), r * Math.sin(0.32), 0);
        ctx.globalAlpha = intro; ctx.fillStyle = PAL.ringLbl; ctx.font = "12px 'Gilda Display', serif"; ctx.textBaseline = "middle"; ctx.fillText(k + " km", lq[0] + 6, lq[1]); ctx.globalAlpha = 1;
      });
      // spokes + category sectors
      for (var sp = 0; sp < 12; sp++) {
        var sa = theta + sp * Math.PI / 6, e = proj(R * intro * Math.cos(sa), R * intro * Math.sin(sa), 0);
        ctx.strokeStyle = PAL.spoke; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(e[0], e[1]); ctx.stroke();
      }
      groups.forEach(function (g, gi) {
        var a0 = (-150 + gi * 120 + 8) * Math.PI / 180 + theta, a1 = a0 + 104 * Math.PI / 180, rr = R * 1.05 * intro;
        ctx.beginPath();
        for (var s = 0; s <= 40; s++) { var a = a0 + (a1 - a0) * s / 40, q = proj(rr * Math.cos(a), rr * Math.sin(a), 0); if (s) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        var gc = PAL.cat ? PAL.cat[gi] : g[2];
        ctx.strokeStyle = gc; ctx.globalAlpha = (focus === "all" || +focus === gi ? 0.8 : 0.15) * intro; ctx.lineWidth = 3; ctx.stroke();
        var am = (a0 + a1) / 2, lq = proj(R * 1.16 * Math.cos(am), R * 1.16 * Math.sin(am), 0);
        ctx.fillStyle = gc; ctx.font = "600 13px Outfit, 'PingFang TC', sans-serif"; ctx.textAlign = "center"; ctx.fillText(trText(g[0]), lq[0], lq[1]); ctx.textAlign = "start";
        ctx.globalAlpha = 1;
      });
      ctx.globalCompositeOperation = PAL.blend;
      // sweep wedge + pulse rings
      if (!REDUCE) {
        var sw = now * 0.0011;
        for (var w = 0; w < 18; w++) {
          var b0 = sw - w * 0.035, b1 = b0 - 0.035, p1 = proj(R * Math.cos(b0), R * Math.sin(b0), 0), p2 = proj(R * Math.cos(b1), R * Math.sin(b1), 0);
          ctx.fillStyle = "rgba(" + PAL.sweep + "," + (PAL.sweepA * (1 - w / 18) * intro).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath(); ctx.fill();
        }
        for (var pu = 0; pu < 2; pu++) {
          var ph = ((now / 2600) + pu / 2) % 1, pr = R * ph;
          ctx.beginPath();
          for (var s2 = 0; s2 <= 72; s2++) { var a2 = s2 / 72 * Math.PI * 2, q2 = proj(pr * Math.cos(a2), pr * Math.sin(a2), 0); if (s2) ctx.lineTo(q2[0], q2[1]); else ctx.moveTo(q2[0], q2[1]); }
          ctx.strokeStyle = "rgba(" + PAL.pulse + "," + (0.5 * (1 - ph) * intro).toFixed(3) + ")"; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }
      // beams, back to front
      var proj3 = pts.map(function (p, i) {
        var r = rOf(p.km), a = p.a + theta, x = r * Math.cos(a), y = r * Math.sin(a);
        var grow = REDUCE ? 1 : ease((now - started - 500 - i * 35) / 900);
        var b = proj(x, y, 0), tp = proj(x, y, hOf(p.km) * grow);
        return { p: p, y: y, b: b, t: tp, grow: grow, depth: (y / R + 1) / 2 };
      }).sort(function (u, v) { return u.y - v.y; });
      proj3.forEach(function (o) {
        var p = o.p, a = alphaFor(p) * (0.5 + 0.5 * o.depth) * (o.grow > 0 ? 1 : 0);
        if (a <= 0) return;
        ctx.save(); ctx.translate(o.b[0], o.b[1]); ctx.scale(1, SIN);
        var pc = col(p), bg = ctx.createRadialGradient(0, 0, 0, 0, 0, 16 * o.b[2]); bg.addColorStop(0, pc); bg.addColorStop(1, clear(pc));
        ctx.globalAlpha = a * 0.55; ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 16 * o.b[2], 0, 7); ctx.fill(); ctx.restore();
        var lg = ctx.createLinearGradient(o.b[0], o.b[1], o.t[0], o.t[1]); lg.addColorStop(0, pc); lg.addColorStop(1, clear(pc));
        ctx.globalAlpha = a; ctx.strokeStyle = lg; ctx.lineWidth = 2.6 * o.b[2]; ctx.beginPath(); ctx.moveTo(o.b[0], o.b[1]); ctx.lineTo(o.t[0], o.t[1]); ctx.stroke();
        ctx.fillStyle = pc; ctx.beginPath(); ctx.arc(o.t[0], o.t[1], 3 * o.b[2], 0, 7); ctx.fill();
        if (p.km <= 1 && !REDUCE) {
          var pp = (now / 1600 + p.km) % 1; ctx.save(); ctx.translate(o.b[0], o.b[1]); ctx.scale(1, SIN);
          ctx.strokeStyle = pc; ctx.globalAlpha = a * (1 - pp) * 0.9; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 6 + pp * 22, 0, 7); ctx.stroke(); ctx.restore();
        }
        if (sel === p) { ctx.save(); ctx.translate(o.b[0], o.b[1]); ctx.scale(1, SIN); ctx.globalAlpha = 1; ctx.strokeStyle = PAL.tower; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.stroke(); ctx.restore(); }
        ctx.globalAlpha = 1;
      });
      // AVIERA tower
      var th = hOf(0) * 1.45 * intro, top = proj(0, 0, th);
      var tg = ctx.createLinearGradient(cx, cy, top[0], top[1]); tg.addColorStop(0, PAL.tower); tg.addColorStop(0.55, "rgba(201,154,69,.55)"); tg.addColorStop(1, "rgba(201,154,69,0)");
      ctx.strokeStyle = tg; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, SIN); var cg = ctx.createRadialGradient(0, 0, 0, 0, 0, 34); cg.addColorStop(0, "rgba(232,194,122,.85)"); cg.addColorStop(1, "rgba(232,194,122,0)"); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill(); ctx.restore();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = PAL.tower; ctx.font = "15px 'Gilda Display', serif"; ctx.textAlign = "center"; ctx.globalAlpha = intro;
      ctx.fillText("A V I E R A", cx, cy + 26); ctx.textAlign = "start"; ctx.globalAlpha = 1;
      // labels with collision avoidance
      var placed = [], max = W < 640 ? 6 : 11, shown = 0;
      var order = proj3.slice().filter(function (o) { return o.grow > 0.9; }).sort(function (u, v) {
        function pri(o) { return (sel === o.p ? 1000 : 0) + (focus !== "all" && +focus === o.p.g ? 100 : 0) + o.depth * 10 - o.p.km * 0.6; }
        return pri(v) - pri(u);
      });
      order.forEach(function (o) {
        if (shown >= max && sel !== o.p) return;
        if (focus !== "all" && +focus !== o.p.g) return;
        if (o.depth < 0.32 && sel !== o.p) return;
        var L = pill(o.t[0], o.t[1], o.p.n, o.p.km.toFixed(1) + " km", col(o.p), sel === o.p ? 1 : 0.35 + 0.65 * o.depth);
        if (L.x0 < 4 || L.x0 + L.w > W - 4 || L.y0 < topLimit) return;
        for (var i = 0; i < placed.length; i++) { var q = placed[i]; if (L.x0 < q.x0 + q.w + 4 && q.x0 < L.x0 + L.w + 4 && L.y0 < q.y0 + q.h + 3 && q.y0 < L.y0 + L.h + 3) return; }
        placed.push(L); shown++;
      });
      placed.forEach(function (L) { L.draw(); });
      wrap._proj = proj3;
    }
    function pick(x, y) {
      var best = null, bd = 26;
      (wrap._proj || []).forEach(function (o) {
        if (focus !== "all" && +focus !== o.p.g) return;
        var vx = o.t[0] - o.b[0], vy = o.t[1] - o.b[1], L2 = vx * vx + vy * vy || 1, u = Math.max(0, Math.min(1, ((x - o.b[0]) * vx + (y - o.b[1]) * vy) / L2));
        var dx = o.b[0] + u * vx - x, dy = o.b[1] + u * vy - y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < bd) { bd = d; best = o.p; }
      });
      return best;
    }
    function showInfo() {
      if (!sel) { info.classList.remove("on"); return; }
      var g = groups[sel.g];
      info.innerHTML = '<i style="background:' + col(sel) + '"></i><span class="cat" style="color:' + col(sel) + '">' + g[0] + "</span><b>" + esc(sel.n) + '</b><span class="km"><em>' + sel.km.toFixed(1) + "</em> km・距 Aviera 直線距離</span>";
      info.classList.add("on");
    }
    cv.addEventListener("pointerdown", function (e) { drag = { x: e.clientX }; moved = 0; lastTouch = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch (err) {} });
    cv.addEventListener("pointermove", function (e) { if (!drag) return; var dx = e.clientX - drag.x; drag.x = e.clientX; moved += Math.abs(dx); theta += dx * 0.006; lastTouch = performance.now(); });
    cv.addEventListener("pointerup", function (e) {
      if (drag && moved < 6) { var r = cv.getBoundingClientRect(), p = pick(e.clientX - r.left, e.clientY - r.top); sel = p === sel ? null : p; showInfo(); }
      drag = null; lastTouch = performance.now();
    });
    cv.addEventListener("pointercancel", function () { drag = null; });
    $$(".hud-chips button", wrap).forEach(function (b) {
      b.addEventListener("click", function () {
        focus = b.getAttribute("data-focus"); wrap.setAttribute("data-focus", focus);
        $$(".hud-chips button", wrap).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (sel && focus !== "all" && +focus !== sel.g) { sel = null; showInfo(); }
      });
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { visible = en.isIntersecting; }); }, { threshold: 0.2 });
      io.observe(wrap); visible = false;
    }
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { hudRaf = requestAnimationFrame(draw); });
  }

  var currentType = "D2";
  V.residence = function () {
    var keys = Object.keys(TYPES);
    return '<section class="section view">' +
      '<div class="eyebrow">A Landed Sanctuary Up High</div>' +
      "<h1>天空中的透天厝</h1>" +
      '<p class="lead">Aviera Skye 把雙層透天的格局帶進高樓：下層是客餐廳與廚房，上層是臥室與家庭空間；挑高客廳讓採光與空間感加倍，一家人有共處的地方，也各自有安靜的角落。</p>' +
      mood("assets/img/mood-family.jpg", "A Landed Sanctuary Up High", "一道樓梯，連起一家人的日常") +
      '<div class="grid g4 mt">' +
        '<div class="card stat"><b>6.2 m</b><span>客廳雙層挑高・其餘空間樓板到樓板約 3.3 m</span></div>' +
        '<div class="card stat"><b>D・E 系列</b><span>954 – 1,625 平方呎，共 11 種戶型</span></div>' +
        '<div class="card stat"><b>最多 4 車位</b><span>E 系列 2–4 個獨立車位</span></div>' +
        '<div class="card stat"><b>馬幣 0.48</b><span>每平方呎每月管理費（含維修基金）</span></div>' +
      "</div>" +
      ((CFG.vrTours || []).length ? '<div class="cta-row">' + vrButton("btn", "360° VR 看房") + '</div>' : "") +
      '<h3 class="mt-l">戶型圖</h3>' +
      '<div class="chips mt-s" id="typeChips">' + keys.map(function (k) { return '<button class="chip" type="button" data-type="' + k + '" aria-pressed="' + (k === currentType) + '">' + k + "</button>"; }).join("") + "</div>" +
      '<div class="planview mt" id="planView">' + planHTML(currentType) + "</div>" +
      '<div class="grid g2 mt-l">' +
        '<figure class="gallery" style="grid-template-columns:1fr;margin:0"><figure data-zoom="assets/img/living-e.jpg"><img loading="lazy" src="' + src("assets/img/living-e.jpg") + '" alt="E 戶型客餐廳效果圖"><figcaption>E 戶型・挑高客餐廳（效果圖）</figcaption></figure></figure>' +
        '<figure class="gallery" style="grid-template-columns:1fr;margin:0"><figure data-zoom="assets/img/master-e.jpg"><img loading="lazy" src="' + src("assets/img/master-e.jpg") + '" alt="E 戶型主臥效果圖"><figcaption>E 戶型・主臥（效果圖）</figcaption></figure></figure>' +
      "</div>" +
      '<h3 class="mt-l">交屋配備</h3>' +
      '<div class="grid g3 mt-s">' +
        '<div class="card"><h3>冷氣</h3><p>D：下層客餐廳 2.0HP ×1、三間房各 1.0HP<br>E：下層客餐廳 2.5HP ×1、三間房各 1.0HP</p></div>' +
        '<div class="card"><h3>廚房</h3><p>上下櫥櫃、檯面防濺板、抽油煙機與爐具、水槽、預留冰箱位，廚房龍頭附熱水。</p></div>' +
        '<div class="card"><h3>衛浴</h3><p>每間浴室附儲熱式熱水器、淋浴拉門、面盆檯；主浴附雨淋花灑。預留免治沖洗水源。</p></div>' +
        '<div class="card"><h3>地坪</h3><p>客餐廳、廚房 60×60 拋光石英磚；臥室石英磚或工程木地板；樓梯為工程木。</p></div>' +
        '<div class="card"><h3>陽台</h3><p>D、E 系列陽台附水龍頭及插座；D4–D7、E3–E4 為私人露台。</p></div>' +
        '<div class="card"><h3>安全與智慧</h3><p>三重保全、公共區域 CCTV、室內自動灑水、光纖插座、門鈴。可養寵物（依住戶規約）。</p></div>' +
      "</div>" +
      '<p class="note mt">品牌、型號與規格尚未最終確定，以開發商最終規格表為準。</p>' +
      shortNote() + "</section>";
  };
  function planHTML(k) {
    var t = TYPES[k];
    var p = "assets/plans/" + k + ".webp";
    return '<div class="planimg" data-zoom="' + p + '"><img src="' + src(p) + '" alt="' + k + ' 戶型平面圖"></div>' +
      "<div><h2>Type " + k + '</h2><p class="muted" style="margin:4px 0 0">' + t.kind + "・雙層樓中樓</p>" +
      '<ul class="spec mt">' +
        "<li><span>建築面積</span><span>" + t.sqft.toLocaleString("en-US") + " 平方呎（約 " + (t.sqft / 35.58).toFixed(2) + " 坪）</span></li>" +
        "<li><span>格局</span><span>" + t.rooms + "</span></li>" +
        (t.lower ? "<li><span>上下層面積</span><span>" + t.lower + "・" + t.upper + "</span></li>" : "") +
        "<li><span>陽台／露台</span><span>" + t.balcony + "</span></li>" +
        "<li><span>車位</span><span>" + t.parking + "</span></li>" +
        "<li><span>管理費（估）</span><span>約 " + rm2(Math.round(t.sqft * CFG.serviceChargePsf * 100) / 100) + " / 月</span></li>" +
      "</ul>" +
      '<p class="note mt-s">點圖可放大。坪數以 1 坪 ≈ 35.58 平方呎換算；合約面積以平方公尺為準。</p></div>';
  }

  V.facilities = function () {
    var groups = [
      ["社區交誼", "The Community Hub", "社區餐廳、社區廚房、多功能廳（約 3,491 呎，可設 2 座匹克球場或 15 桌圓桌）、BBQ 區、戶外露台、涼亭、戶外休憩區、中庭平台、訪客大廳"],
      ["工作空間", "The Productivity Suite", "共享辦公室、自由座位區、咖啡吧、會議室、Podcast 錄音室"],
      ["運動", "The Active Deck", "健身房（約 2,330 呎）、瑜珈室、慢跑步道"],
      ["水岸休閒", "The Aquatic Retreat", "40 公尺長泳池、按摩池、池畔小屋、躺椅休憩區"],
      ["親子", "The Family Zone", "兒童戲水池、兒童遊戲場、小小探險家花園、攀岩牆"],
      ["綠意", "The Green Haven", "都市農園、靜心花園"]
    ];
    var pics = [["pool.jpg", "40 公尺泳池（6 樓裙樓）", "full"], ["rooftop.jpg", "53A 樓空中花園・夜景", "wide"], ["gym.jpg", "健身房（6 樓）"], ["yoga.jpg", "瑜珈室（6 樓）"], ["lobby-b.jpg", "Aviera Skye 大廳", "wide"], ["lobby-flex.jpg", "Aviera Flex 大廳", "wide"], ["coworking.jpg", "共享辦公室（6 樓）"], ["games.jpg", "遊戲室（3A 樓）"], ["playground.jpg", "兒童遊戲場・攀岩牆", "wide"]];
    return '<section class="section view">' +
      '<div class="eyebrow">Facilities</div>' +
      "<h1>27 項裙樓公設＋空中花園</h1>" +
      '<p class="lead">6 樓裙樓整層規劃六大主題公設；Aviera Skye 頂樓 53A 樓另有空中花園：社區農園、空中草坪、露營區與空中 BBQ 休憩區。</p>' +
      mood("assets/img/mood-active.jpg", "An Urban Retreat", "下樓就是健身房、瑜珈室與 40 公尺泳池") +
      '<div class="gallery mt">' + pics.map(function (p) { var s = "assets/img/" + p[0]; return '<figure class="' + (p[2] || "") + '" data-zoom="' + s + '"><img loading="lazy" src="' + src(s) + '" alt="' + p[1] + ' 效果圖"><figcaption>' + p[1] + "</figcaption></figure>"; }).join("") + "</div>" +
      '<div class="grid g3 mt-l">' + groups.map(function (g) { return '<div class="card"><div class="eyebrow">' + g[1] + "</div><h3 class=\"mt-s\">" + g[0] + "</h3><p>" + g[2] + "</p></div>"; }).join("") + "</div>" +
      '<div class="grid g2 mt">' +
        '<div class="band"><h3>53A 樓・空中花園</h3><p style="margin:8px 0 0">社區農園、空中草坪、露營區、空中 BBQ 休憩區。</p></div>' +
        '<div class="band"><h3>3A 樓・遊戲室</h3><p style="margin:8px 0 0">約 1,583 平方呎，桌球、撞球、棋藝桌與遊戲機。</p></div>' +
      "</div>" +
      shortNote() + "</section>";
  };

  function rentBlock() {
    var R = CFG.rent || {}, yd = yieldRange("D", 954), ye = yieldRange("E", 1338);
    function card(k, y) {
      var r = R[k]; if (!r) return "";
      return '<div class="card stat rent-card"><div class="eyebrow">' + k + ' 戶型・' + (INTL() ? sqftOf(r.ping).toLocaleString("en-US") + " 平方呎" : r.ping + " 坪") + "</div>" +
        '<span class="rc-lbl">預估月租</span><b>馬幣 ' + r.min.toLocaleString("en-US") + "–" + r.max.toLocaleString("en-US") + "</b>" +
        (INTL() ? "" : '<span class="rc-ntd">約 NT$ ' + ntdN(r.min) + "–" + ntdN(r.max) + " / 月・年租金約 NT$ " + ntdN(r.min * 12) + "–" + ntdN(r.max * 12) + "</span>") +
        (y ? '<span class="rc-lbl">預估年毛租金投報率</span><b class="rc-yield">' + (y.lo * 100).toFixed(2) + "–" + (y.hi * 100).toFixed(2) + "%</b>" : "") + "</div>";
    }
    return '<h3 class="mt-l">Aviera Skye 樓中樓租金預估</h3>' +
      '<div class="grid g2 mt-s">' + card("D", yd) + card("E", ye) + "</div>" +
      '<p class="note">投報率＝預估年租金（出租 12 個月）÷ 優惠後淨價 × 100%；淨價以 Star Buy 標準戶（D 954 平方呎、E 1,338 平方呎）售價扣除 ' + Math.round(CFG.discount * 100) + '% 折扣計算。台幣以 馬幣 1 元＝NT$' + fx + ' 參考換算。個別單位試算請見業務專區。</p>' +
      '<h3 class="mt">周邊全配家具租金參考</h3>' +
      '<div class="table-wrap"><table class="table mt-s"><thead><tr><th>社區</th><th class="num">面積</th><th class="num">月租（馬幣）</th>' + (INTL() ? "" : '<th class="num">約合新台幣</th>') + '<th>資料性質</th></tr></thead><tbody>' +
        (CFG.rentComps || []).map(function (c) { return "<tr><td>" + esc(c.name) + '</td><td class="num">' + (INTL() ? sqftOf(c.ping).toLocaleString("en-US") + " 平方呎" : c.ping + " 坪") + '</td><td class="num">' + c.rent.toLocaleString("en-US") + "</td>" + (INTL() ? "" : '<td class="num">NT$ ' + ntdN(c.rent) + "</td>") + "<td>" + esc(c.kind) + "</td></tr>"; }).join("") +
      "</tbody></table></div>" +
      '<p class="note">資料來源：' + esc(CFG.rentSource || "") + "預估租金與投報率僅供參考，不代表保證收益。</p>";
  }

  V.market = function () {
    return '<section class="section view">' +
      '<div class="eyebrow">Rental Market</div>' +
      "<h1>企業租客撐起的租賃需求</h1>" +
      '<p class="lead">孟沙南區的租屋需求主要來自區內的就業人口：跨國企業區域總部、金融科技、共享服務中心與醫療相關產業。這類租客多為外派人員與專業人士，租期普遍 1–3 年。</p>' +
      rentBlock() +
      '<div class="grid g3 mt-l">' +
        '<div class="card"><h3>主力租客</h3><p>企業外派家庭偏好 2–3 房、全裝修、設施完善的物件，且續租意願高。</p></div>' +
        '<div class="card"><h3>適合的持有方式</h3><p>以長期持有、穩定收租為主的配置型資產，而非短期轉手。</p></div>' +
        '<div class="card"><h3>需要知道的風險</h3><p>Federal Highway 尖峰壅塞；區域租金漲幅有限；租客集中於企業與專業人士，受景氣與企業進駐影響。</p></div>' +
      "</div>" +
      '<div class="band mt-l"><p style="margin:0">本頁為市場資訊整理，不構成投資建議，亦不保證任何租金收益、投資報酬或資本增值。</p></div>' +
      "</section>";
  };

  V.process = function () {
    var total = 0;
    return '<section class="section view">' +
      '<div class="eyebrow">For Overseas Buyers</div>' +
      "<h1>台灣買家購屋流程</h1>" +
      '<p class="lead">外國人可在吉隆坡購買本案。買賣合約可透過電子簽約遠端完成，不必專程飛到馬來西亞簽約。</p>' +
      '<ol class="steps mt">' +
        "<li><div><h3>選房・下訂</h3><p>選定單位後支付訂金 " + rm(CFG.bookingFee) + "，並提供護照等購屋人資料。訂金退款依訂購文件所列條件辦理。</p></div></li>" +
        "<li><div><h3>簽署買賣合約（SPA）</h3><p>透過 iDsaya 電子簽約平台遠端簽署，請先以訂購時登記的 Email 註冊 iDsaya，並記住 6 位數 PIN。簽約時支付合約價 10%（扣除訂金與折扣）。</p></div></li>" +
        "<li><div><h3>外國人購屋核准</h3><p>由律師代為向主管機關申請外國人購屋核准。吉隆坡外國人購屋門檻為合約價 馬幣 100 萬以上（以最新法規及律師確認為準）。</p></div></li>" +
        "<li><div><h3>工程期分期付款</h3><p>其餘 90% 依工程進度分期支付；也可洽配合銀行申請貸款，外國買家貸款成數依銀行審核。</p></div></li>" +
        "<li><div><h3>交屋（VP）</h3><p>預計 2031 年 5 月交屋，交屋後享 24 個月瑕疵保固（DLP）。</p></div></li>" +
        "<li><div><h3>產權轉讓（MOT）</h3><p>交屋後辦理產權轉讓並繳納印花稅，取得永久地契分層地契。</p></div></li>" +
      "</ol>" +
      '<h3 class="mt-l">工程進度付款表（預估）</h3>' +
      '<div class="paybar mt" role="img" aria-label="付款比例：簽約 10%，工程期 70%，交屋 12.5%，交屋後 7.5%">' +
        SCHED.map(function (s, i) { var phase = i === 0 ? "a" : s[0] === "3" ? "c" : /^[45]/.test(s[0]) ? "d" : "b"; return '<i class="ph-' + phase + '" style="flex:' + s[2] + ";--i:" + i + '"></i>'; }).join("") +
      "</div>" +
      '<ul class="paylegend"><li><i class="ph-a"></i>簽約 10%</li><li><i class="ph-b"></i>工程期 70%</li><li><i class="ph-c"></i>交屋 12.5%</li><li><i class="ph-d"></i>交屋後 7.5%</li></ul>' +
      '<div class="table-wrap"><table class="table mt-s"><thead><tr><th>階段</th><th>項目</th><th class="num">比例</th><th class="num">累計</th><th>預估時間</th></tr></thead><tbody>' +
        SCHED.map(function (s) { total += s[2]; return "<tr><td>" + s[0] + "</td><td>" + s[1] + '</td><td class="num">' + s[2] + '%</td><td class="num">' + total + "%</td><td>" + s[3] + "</td></tr>"; }).join("") +
      "</tbody></table></div>" +
      '<p class="note">時程僅供參考，實際依工程進度而定。</p>' +
      '<h3 class="mt-l">購屋相關費用（現金購屋，估算）</h3>' +
      '<div class="table-wrap"><table class="table mt-s"><tbody>' +
        '<tr><td>買賣合約代墊費用</td><td class="num">' + rm(CFG.spaDisbursement) + "</td></tr>" +
        '<tr><td>外國買家購屋核准相關費用</td><td class="num">約 ' + rm2(CFG.foreignConsentFee) + "</td></tr>" +
        '<tr><td>產權轉讓印花稅（外國買家）</td><td class="num">約合約價 ' + Math.round(CFG.motRate * 100) + "%</td></tr>" +
        '<tr><td>管理費＋維修基金</td><td class="num">馬幣 ' + CFG.serviceChargePsf + " / 平方呎 / 月</td></tr>" +
      "</tbody></table></div>" +
      '<p class="note">費用以開發商與律師最終確認為準；貸款購屋另有貸款相關費用。</p>' +
      '<a class="band mm2h-link mt-l" href="#mm2h"><span><span class="eyebrow">Malaysia My Second Home</span><h3>第二家園（MM2H）申請條件</h3><p style="margin:8px 0 0">四種類別的定存、購屋門檻、居住天數與所需文件，一頁看完。</p></span><b aria-hidden="true">→</b></a>' +
      "</section>";
  };

  /* ---------- MM2H motion graphics ---------- */
  var PLANE = "M14 0 L-6 -3 L-10 -12 L-14 -12 L-11 -3 L-17 -2 L-20 -7 L-22 -7 L-20 0 L-22 7 L-20 7 L-17 2 L-11 3 L-14 12 L-10 12 L-6 3 Z";
  function skylineSVG() {
    var W = 1200, G = 250, seed = 11, i = 0, d = [], wins = "";
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function ln(path, cls) { d.push('<path class="ln' + (cls ? " " + cls : "") + '" pathLength="1" style="--i:' + (i++) + '" d="' + path + '"/>'); }
    var skip = [[96, 164], [300, 362], [520, 692], [852, 918], [1070, 1146]], x = 4;
    while (x < W - 10) {
      var w = 26 + Math.round(rnd() * 44), h = 36 + Math.round(rnd() * 92), hit = null;
      skip.forEach(function (s) { if (x + w > s[0] && x < s[1]) hit = s; });
      if (hit) { x = hit[1] + 6; continue; }
      if (x + w > W) w = W - x;
      ln("M" + x + " " + G + " V" + (G - h) + " H" + (x + w) + " V" + G);
      for (var k = 0; k < 3; k++) if (rnd() > 0.3) wins += '<circle cx="' + (x + 5 + rnd() * (w - 10)).toFixed(0) + '" cy="' + (G - 8 - rnd() * (h - 14)).toFixed(0) + '" r="1.7" style="--t:' + (rnd() * 5).toFixed(2) + 's"/>';
      x += w + 5;
    }
    // landmarks: KL Tower, twin towers + skybridge, Merdeka 118, palms
    ln("M326 250 L327 142 M334 250 L333 142 M312 142 H348 L343 129 Q330 117 317 129 Z M330 119 V48 M323 104 H337", "lm");
    [0, 92].forEach(function (o) {
      ln("M" + (540 + o) + " 250 V122 H" + (546 + o) + " V102 H" + (552 + o) + " V82 H" + (556 + o) + " L" + (558 + o) + " 58 L" + (560 + o) + " 16 L" + (562 + o) + " 58 L" + (564 + o) + " 82 H" + (568 + o) + " V102 H" + (574 + o) + " V122 H" + (580 + o) + " V250", "lm");
    });
    ln("M580 170 H632 M580 178 H632 M580 196 L594 178 M632 196 L618 178", "lm");
    ln("M862 250 L866 120 L876 78 L885 64 L894 78 L904 120 L908 250 M866 120 L885 142 L904 120 M876 78 L885 98 L894 78 M885 64 V4", "lm");
    [[128, 1], [1106, -1]].forEach(function (p) {
      var c = p[0], s = p[1];
      ln("M" + c + " 250 Q" + (c - 4 * s) + " 210 " + (c + 6 * s) + " 176 M" + (c + 6 * s) + " 176 Q" + (c - 14 * s) + " 166 " + (c - 26 * s) + " 182 M" + (c + 6 * s) + " 176 Q" + (c + 22 * s) + " 160 " + (c + 38 * s) + " 172 M" + (c + 6 * s) + " 176 Q" + (c - 4 * s) + " 156 " + (c - 20 * s) + " 154 M" + (c + 6 * s) + " 176 Q" + (c + 16 * s) + " 150 " + (c + 32 * s) + " 148", "lm palm");
    });
    ln("M0 250 H1200", "ground");
    var fly = "M-60 128 C 280 40, 820 10, 1260 84";
    return '<svg viewBox="0 0 1200 262" preserveAspectRatio="xMidYMax meet" role="img" aria-label="吉隆坡天際線：吉隆坡塔、雙子星塔、默迪卡 118">' +
      '<defs><radialGradient id="mhMoon"><stop offset="0" stop-color="#E8C27A" stop-opacity=".45"/><stop offset="1" stop-color="#E8C27A" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="mhGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8C27A" stop-opacity=".16"/><stop offset="1" stop-color="#E8C27A" stop-opacity="0"/></linearGradient></defs>' +
      '<g class="moon"><circle cx="606" cy="70" r="120" fill="url(#mhMoon)"/><circle cx="606" cy="70" r="36"/></g>' +
      '<path class="trail" d="' + fly + '"/>' +
      (REDUCE ? "" : '<g class="mh-plane"><path d="' + PLANE + '"/><animateMotion dur="18s" repeatCount="indefinite" rotate="auto" path="' + fly + '"/></g>') +
      d.join("") + '<g class="win">' + wins + "</g>" +
      '<rect x="0" y="250" width="1200" height="12" fill="url(#mhGround)"/></svg>';
  }
  function hibiscusSVG() {
    var petals = "";
    for (var i = 0; i < 5; i++) petals += '<g transform="rotate(' + (i * 72) + ')"><path class="petal" pathLength="1" style="--i:' + i + '" d="M0 -8 C -28 -22 -44 -62 -18 -86 C -8 -95 8 -95 18 -86 C 44 -62 28 -22 0 -8 Z"/><path class="vein" pathLength="1" d="M0 -12 L0 -72 M0 -40 L-12 -62 M0 -40 L12 -62"/></g>';
    var pollen = "";
    for (var j = 0; j < 5; j++) { var a = (-60 + j * 9) * Math.PI / 180; pollen += '<circle cx="' + (40 + Math.cos(a) * 9).toFixed(1) + '" cy="' + (-52 + Math.sin(a) * 9).toFixed(1) + '" r="2.6"/>'; }
    return '<svg viewBox="-100 -100 200 200" aria-hidden="true"><g class="hib">' + petals +
      '<path class="stamen" pathLength="1" d="M0 0 Q 16 -26 40 -52"/><g class="pollen">' + pollen + '</g><circle class="core" r="6"/></g></svg>';
  }
  /* ---------- MM2H: interactive globe — fly to Kuala Lumpur from anywhere ---------- */
  var GLOBE = {"lon0":-180,"lat0":80,"step":2,"cols":180,"rows":71,"hexPerRow":45,"hex":"0000000000bffe3fffff40000f00000000a00000000000000000020c1f3fffffe800064000000000000000000000000003cc48000fffff800000000070005fe001400000000000f00300003fffe00000000060003ff0000800000000000df4c2f801fffe000000000c062fffffe0e8000007fa0a1ff30bf017ffe00001780011dffffffffffc10c0ffffff865d8fc0ffc000003ffe5ffefffffffffffff79ffffffffff0721ff00e000ffe3fffffffffffffffff003ffffffffdc3c07c01c001fbfbfffffffffffffffff01ffffffffe01c0078000007e7ffffffffffffffffffc01fd0fffffe00e0008000007f03fffffffffffffff100001003fffff01fe000000300c3ffffffffffffff006000020007ffffe0ff000000081c7fffffffffffffe00f000000017fffffbff800000643fffffffffffffffd00c000000003fffffdffe000006e7ffffffffffffffffc04000000002fffffff840000001fffffffffffffffff400000000000fffffff87000000ffffffffffffffffff000000000000fffffffd00000007fff87c7fffffffffe000000000000fffffff400000003ebf83cffffffffffc600000000000ffffffe00000003f28f11cfffffffffe0000000000000ffffff800000003e82cffe7fffffffdc08000000000007fffff000000003c0c4ffc7fffffff8400000000000003fffff0000000001f000ffffffffffe218000000000001ffffe000000001fe000ffffffffffc080000000000000ffffc000000003ffce0ffffffffffe000000000000000bff98000000007ffffffdffffffffe0000000000000005fc0400000000fffffffeffffffffe0000000000000001f80400000001fffffefe1fffffffc00000000000000017c0000000001ffffff3f60ffffff80000000000000000780200000003ffffff3ff07feffc000000000000000003c6080000003ffffff9fe01fc7f0000000000000000001fc108000003ffffff9fc01f07e02000000000000000002c000000003ffffffcf801e01f82000000000000000000f001000003ffffffec001c01f830000000000000000001830000003fffffff0000c0038080000000000000000000fe000001fffffffe000c0100100000000000000000001ff800000fffffffe000200800c0000000000000000001ff8000007efffffc00000080a80000000000000000000fff80000001ffffc00000141800000000000000000001fff80000001ffff8000001c3800000000000000000003fffc0000001ffff0000000c7a00000000000000000003ffff0000001fffc0000000c7209100000000000000003ffffe000000fffc000000020303e00000000000000007fffff000000fff8000000000001fd0000000000000001fffff8000007ffc000000003001d00000000000000001fffff0000007ffc0000000000000c0000000000000000fffff0000007ffe000000000004400000000000000000ffffc000000fffc20000000005c4000000000000000007fffe000000fffe60000000007e6000000000000000001fffc000000fff0e000000001ffe000000000000000001fffc0000007ff06000000003fff800000000000000001fffc0000007ff0c00000001ffff800000000000000001ffe00000003ff0c00000001ffffc00000000000000001ffc00000007fc0000000001ffffe00000000000000001ffc00000003fe0000000000ffffe00000000000000003ff800000001f80000000001ffffe00000000000000001ff800000000f80000000000fe7fe00000000000000003fe000000001c00000000001c01fc00000000000000003fc000000000000000000000000fc00400000000000007f8000000000000000000000000d000600000000000003e00000000000000000000000002800200000000000003800000000000000000000000001000800000000000003c0000000000000000000000000000100000000000000f000000000000000000000000000006000000000000003c000000000000000000000000000000000000000000070000000000000000000000000000000000000000000030000000000000000000000000000000000000000000010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"};
  var KUL = { zh: "吉隆坡", en: "Kuala Lumpur", lat: 2.7456, lon: 101.7099, tz: "Asia/Kuala_Lumpur" };
  var ORIGINS = [
    ["東亞", "East Asia", [["台北", "Taipei", 25.08, 121.23, "Asia/Taipei"], ["香港", "Hong Kong", 22.31, 113.92, "Asia/Hong_Kong"], ["上海", "Shanghai", 31.14, 121.81, "Asia/Shanghai"], ["北京", "Beijing", 40.08, 116.58, "Asia/Shanghai"], ["廣州", "Guangzhou", 23.39, 113.3, "Asia/Shanghai"], ["東京", "Tokyo", 35.55, 139.78, "Asia/Tokyo"], ["首爾", "Seoul", 37.46, 126.44, "Asia/Seoul"]]],
    ["東南亞", "Southeast Asia", [["新加坡", "Singapore", 1.36, 103.99, "Asia/Singapore"], ["曼谷", "Bangkok", 13.69, 100.75, "Asia/Bangkok"], ["雅加達", "Jakarta", -6.13, 106.66, "Asia/Jakarta"], ["馬尼拉", "Manila", 14.51, 121.02, "Asia/Manila"], ["胡志明市", "Ho Chi Minh City", 10.82, 106.66, "Asia/Ho_Chi_Minh"]]],
    ["南亞・中東", "South Asia & Middle East", [["孟買", "Mumbai", 19.09, 72.87, "Asia/Kolkata"], ["新德里", "New Delhi", 28.56, 77.1, "Asia/Kolkata"], ["杜拜", "Dubai", 25.25, 55.36, "Asia/Dubai"]]],
    ["大洋洲", "Oceania", [["雪梨", "Sydney", -33.94, 151.18, "Australia/Sydney"], ["墨爾本", "Melbourne", -37.67, 144.84, "Australia/Melbourne"], ["伯斯", "Perth", -31.94, 115.97, "Australia/Perth"], ["奧克蘭", "Auckland", -37.01, 174.79, "Pacific/Auckland"]]],
    ["歐洲", "Europe", [["倫敦", "London", 51.47, -0.45, "Europe/London"], ["巴黎", "Paris", 49.01, 2.55, "Europe/Paris"], ["法蘭克福", "Frankfurt", 50.03, 8.56, "Europe/Berlin"]]],
    ["北美", "North America", [["紐約", "New York", 40.64, -73.78, "America/New_York"], ["洛杉磯", "Los Angeles", 33.94, -118.41, "America/Los_Angeles"], ["溫哥華", "Vancouver", 49.19, -123.18, "America/Vancouver"]]]
  ];
  function originByEn(en) { var hit = null; ORIGINS.forEach(function (g) { g[2].forEach(function (c) { if (c[1] === en) hit = c; }); }); return hit; }
  function gcKm(a, b) { var r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * 6371 * Math.asin(Math.sqrt(h)); }
  function flightHrs(km) { return Math.max(1, Math.round((km / 820 + 0.6) * 2) / 2); }
  function tzOffset(tz) {
    var now = new Date(), p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(now).forEach(function (x) { p[x.type] = +x.value; });
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(now.getTime() / 60000) * 60000) / 60000) / 60;
  }
  function routeInfo(c) {
    var o = { lat: c[2], lon: c[3] }, km = gcKm(o, KUL), diff = 0;
    try { diff = tzOffset(KUL.tz) - tzOffset(c[4]); } catch (e) {}
    var name = INTL() ? c[1] : c[0], ad = Math.abs(diff), hs = (ad % 1 ? ad.toFixed(1) : String(ad));
    return {
      km: Math.round(km), hrs: flightHrs(km), diff: diff, diffTxt: hs,
      diffLbl: diff === 0 ? (INTL() ? "hours · same time as Kuala Lumpur" : "小時時差・與吉隆坡同一時區") : (INTL() ? "hours · Kuala Lumpur is " + (diff > 0 ? "ahead of " : "behind ") + name : "小時時差・吉隆坡比" + name + (diff > 0 ? "快" : "慢")),
      hrsLbl: INTL() ? (flightHrs(km) === 1 ? "hour" : "hours") + " · est. flight from " + name : "小時・" + name + "飛吉隆坡（估算）",
      kmLbl: INTL() ? "km · great-circle distance from " + name : "公里・" + name + "—吉隆坡大圓距離"
    };
  }
  function globeBlock() {
    var def = originByEn(INTL() ? "Singapore" : "Taipei"), ri = routeInfo(def), defRegion = INTL() ? 1 : 0;
    var tabs = ORIGINS.map(function (g, i) { return '<button type="button" class="gl-tab" data-region="' + i + '" aria-pressed="' + (i === defRegion) + '">' + (INTL() ? g[1] : g[0]) + "</button>"; }).join("");
    var cities = ORIGINS.map(function (g, i) {
      return '<div class="gl-cities" data-region="' + i + '"' + (i === defRegion ? "" : " hidden") + ">" + g[2].map(function (c) {
        return '<button type="button" class="gl-city" data-city="' + c[1] + '" aria-pressed="' + (c === def) + '">' + (INTL() ? c[1] : c[0]) + "</button>";
      }).join("") + "</div>";
    }).join("");
    return '<section class="luxe" id="mm-fly"><div class="luxe-inner">' +
      '<div class="eyebrow light">Fly to Kuala Lumpur</div><h2>' + (INTL() ? "Fly home to Kuala Lumpur from anywhere" : "從世界各地，飛回吉隆坡的家") + "</h2>" +
      '<div class="gl-pick mt" role="group" aria-label="' + (INTL() ? "Choose where you fly from" : "選擇出發城市") + '"><div class="gl-tabs">' + tabs + "</div>" + cities + "</div>" +
      '<div class="flight mt" data-reveal>' +
        '<div class="fl-map gl-wrap"><canvas class="gl-cv" role="img" aria-label="' + (INTL() ? "Globe showing the flight route to Kuala Lumpur" : "飛往吉隆坡的航線地球") + '"></canvas></div>' +
        '<div class="fl-side">' +
          '<div class="dclocks">' + clockFace(def[4], INTL() ? def[1] : def[0]) + '<div class="eq gl-eq" aria-hidden="true">' + (ri.diff === 0 ? "=" : "≠") + "</div>" + clockFace(KUL.tz, INTL() ? KUL.en : KUL.zh) + "</div>" +
          '<div class="numbers fl-nums mt">' +
            '<div class="stat"><b class="gl-diff">' + ri.diffTxt + '</b><span class="gl-diff-l">' + ri.diffLbl + "</span></div>" +
            '<div class="stat"><b class="gl-hrs">' + ri.hrs + '</b><span class="gl-hrs-l">' + ri.hrsLbl + "</span></div>" +
            '<div class="stat"><b class="gl-km">' + ri.km.toLocaleString("en-US") + '</b><span class="gl-km-l">' + ri.kmLbl + "</span></div>" +
          "</div>" +
        "</div>" +
      "</div>" +
      '<p class="note light mt">' + (INTL() ? "Flight times are estimated from distance; actual times depend on airline and routing, and some cities require a connection. Time differences update automatically, including daylight saving time." : "飛行時間依距離估算，實際依航空公司與航線而定，部分城市需轉機。時差即時計算，已含各地夏令時間。") + "</p>" +
    "</div></section>";
  }
  var globeRaf = 0;
  function initGlobe(root) {
    cancelAnimationFrame(globeRaf);
    var wrap = $("#mm-fly", root); if (!wrap) return;
    var cv = $(".gl-cv", wrap), ctx = cv.getContext("2d"); if (!ctx) return;
    var D2R = Math.PI / 180, pts = [];
    for (var r = 0; r < GLOBE.rows; r++) {
      var row = GLOBE.hex.substr(r * GLOBE.hexPerRow, GLOBE.hexPerRow), lat = GLOBE.lat0 - r * GLOBE.step;
      for (var c = 0; c < GLOBE.cols; c++) if ((parseInt(row.charAt(c >> 2), 16) >> (3 - (c & 3))) & 1) {
        var lon = GLOBE.lon0 + c * GLOBE.step + (r % 2 ? GLOBE.step / 2 : 0);
        pts.push(vec(lat, lon));
      }
    }
    function vec(lat, lon) { var a = lat * D2R, b = lon * D2R; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]; }
    function toLL(v) { return [Math.asin(Math.max(-1, Math.min(1, v[2]))) / D2R, Math.atan2(v[1], v[0]) / D2R]; }
    function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    function slerp(a, b, tt) {
      var d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), om = Math.acos(d);
      if (om < 1e-6) return a.slice();
      var s = Math.sin(om), k1 = Math.sin((1 - tt) * om) / s, k2 = Math.sin(tt * om) / s;
      return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
    }
    var kl = vec(KUL.lat, KUL.lon), cur = originByEn(INTL() ? "Singapore" : "Taipei"), org = vec(cur[2], cur[3]);
    var center = norm([kl[0] + org[0], kl[1] + org[1], kl[2] + org[2]]), from = center, to = center, tSwitch = 0, tRoute = 0;
    var W = 0, H = 0, dpr = 1, R = 100, cx = 0, cy = 0, visible = true;
    function size() {
      var w = cv.clientWidth, h = cv.clientHeight; if (w === W && h === H) return;
      W = w; H = h; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      R = Math.min(W, H) * 0.44; cx = W / 2; cy = H / 2;
    }
    var cen = { lat: 0, lon: 0, sp: 0, cp: 1 };
    function setCenter(v) { var ll = toLL(v); cen.lat = ll[0] * D2R; cen.lon = ll[1] * D2R; cen.sp = Math.sin(cen.lat); cen.cp = Math.cos(cen.lat); }
    function proj(v) {
      var ll = toLL(v), la = ll[0] * D2R, lo = ll[1] * D2R, cl = Math.cos(la), dl = lo - cen.lon;
      var z = cen.sp * Math.sin(la) + cen.cp * cl * Math.cos(dl);
      return [cx + R * cl * Math.sin(dl), cy - R * (cen.cp * Math.sin(la) - cen.sp * cl * Math.cos(dl)), z];
    }
    function ease(p) { p = Math.max(0, Math.min(1, p)); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    function pin(q, label, main, now, flip) {
      if (q[2] <= 0) return;
      if (!REDUCE) { var ph = (now / 1800 + (main ? 0 : 0.5)) % 1; ctx.strokeStyle = "rgba(243,210,147," + (0.8 * (1 - ph)).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], 6 + ph * 18, 0, 7); ctx.stroke(); }
      ctx.fillStyle = main ? "#F3D293" : "#FFEFCF"; ctx.strokeStyle = "#5A1A15"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], main ? 7 : 6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = "600 15px Outfit, 'PingFang TC', sans-serif"; ctx.textBaseline = "middle"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(78,23,19,.9)"; ctx.fillStyle = "#FFEFCF";
      var right = flip ? !(q[0] < cx + R * 0.35) : q[0] < cx + R * 0.35, tx = right ? q[0] + 14 : q[0] - 14, ty = q[1] + (flip ? -16 : 0); ctx.textAlign = right ? "left" : "right";
      ctx.strokeText(label, tx, ty); ctx.fillText(label, tx, ty); ctx.textAlign = "start";
    }
    function draw(now) {
      if (!cv.isConnected) return;
      globeRaf = requestAnimationFrame(draw);
      if (!visible) return;
      size(); if (!W) return;
      var sw = REDUCE ? 1 : ease((now - tSwitch) / 1300);
      var c0 = sw >= 1 ? to : norm(slerp(from, to, sw));
      if (!REDUCE) { var wob = Math.sin(now / 5000) * 0.04; c0 = norm([c0[0] - c0[1] * wob, c0[1] + c0[0] * wob, c0[2]]); }
      setCenter(c0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R * 1.25);
      g.addColorStop(0, "rgba(154,53,43,.85)"); g.addColorStop(0.8, "rgba(78,23,19,.85)"); g.addColorStop(1, "rgba(78,23,19,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(243,210,147,.45)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      for (var i = 0; i < pts.length; i++) {
        var q = proj(pts[i]); if (q[2] <= 0.02) continue;
        ctx.fillStyle = "rgba(255,239,207," + (0.18 + 0.55 * q[2]).toFixed(2) + ")";
        ctx.fillRect(q[0] - 1.3, q[1] - 1.3, 2.6, 2.6);
      }
      // route
      var p2 = REDUCE ? 1 : ease((now - tRoute) / 1400), N = 90, prev = null, path = [];
      ctx.lineWidth = 2.6; ctx.strokeStyle = "#F3D293"; ctx.shadowColor = "rgba(243,210,147,.8)"; ctx.shadowBlur = 8;
      for (var k = 0; k <= N; k++) {
        var tt = k / N; if (tt > p2) break;
        var v = slerp(org, kl, tt), lift = 1 + 0.12 * Math.sin(Math.PI * tt) * Math.min(1, gcKm({ lat: cur[2], lon: cur[3] }, KUL) / 6000);
        var q2 = proj(v); q2 = [cx + (q2[0] - cx) * lift, cy + (q2[1] - cy) * lift, q2[2]];
        path.push(q2);
        if (prev && q2[2] > -0.05 && prev[2] > -0.05) { ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke(); }
        prev = q2;
      }
      ctx.shadowBlur = 0;
      // plane
      if (!REDUCE && p2 >= 1 && path.length > 2) {
        var f = ((now - tRoute - 1400) / 4200) % 1, idx = Math.min(path.length - 2, Math.floor(f * (path.length - 1))), a1 = path[idx], a2 = path[idx + 1];
        if (a1[2] > 0) {
          ctx.save(); ctx.translate(a1[0], a1[1]); ctx.rotate(Math.atan2(a2[1] - a1[1], a2[0] - a1[0]));
          ctx.fillStyle = "#FFEFCF"; ctx.shadowColor = "#F3D293"; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-5, -2.5); ctx.lineTo(-8, -10); ctx.lineTo(-11, -10); ctx.lineTo(-9, -2.5); ctx.lineTo(-14, -2); ctx.lineTo(-16, -6); ctx.lineTo(-18, -6); ctx.lineTo(-16, 0); ctx.lineTo(-18, 6); ctx.lineTo(-16, 6); ctx.lineTo(-14, 2); ctx.lineTo(-9, 2.5); ctx.lineTo(-11, 10); ctx.lineTo(-8, 10); ctx.lineTo(-5, 2.5); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      }
      var qk = proj(kl), qo = proj(org), close = Math.hypot(qk[0] - qo[0], qk[1] - qo[1]) < 70;
      pin(qk, INTL() ? KUL.en : KUL.zh, true, now, false);
      pin(qo, INTL() ? cur[1] : cur[0], false, now, close);
    }
    function choose(en) {
      var c = originByEn(en); if (!c) return;
      cur = c; org = vec(c[2], c[3]);
      var target = norm([kl[0] + org[0], kl[1] + org[1], kl[2] + org[2]]);
      from = to; to = target; tSwitch = performance.now(); tRoute = tSwitch + 700;
      $$(".gl-city", wrap).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-city") === en ? "true" : "false"); });
      var ri = routeInfo(c), oc = $(".dclock", wrap);
      if (oc) { oc.setAttribute("data-tz", c[4]); $("span", oc).textContent = INTL() ? c[1] : c[0]; }
      $(".gl-eq", wrap).textContent = ri.diff === 0 ? "=" : "≠";
      [["gl-diff", ri.diffTxt, ri.diffLbl], ["gl-hrs", String(ri.hrs), ri.hrsLbl], ["gl-km", ri.km.toLocaleString("en-US"), ri.kmLbl]].forEach(function (x) {
        var b = $("." + x[0], wrap), l = $("." + x[0] + "-l", wrap);
        b.textContent = x[1]; l.textContent = x[2];
        b.classList.remove("gl-pop"); void b.offsetWidth; b.classList.add("gl-pop");
      });
      startClock();
    }
    wrap.addEventListener("click", function (e) {
      var tb = e.target.closest(".gl-tab");
      if (tb) {
        var ri = tb.getAttribute("data-region");
        $$(".gl-tab", wrap).forEach(function (b) { b.setAttribute("aria-pressed", b === tb ? "true" : "false"); });
        $$(".gl-cities", wrap).forEach(function (d) { d.hidden = d.getAttribute("data-region") !== ri; });
        var first = $('.gl-cities[data-region="' + ri + '"] .gl-city', wrap); if (first) choose(first.getAttribute("data-city"));
        return;
      }
      var cb = e.target.closest(".gl-city"); if (cb) choose(cb.getAttribute("data-city"));
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(cv);
    tSwitch = tRoute = performance.now();
    globeRaf = requestAnimationFrame(draw);
  }
  function clockFace(tz, name) {
    var ticks = "";
    for (var i = 0; i < 60; i++) { var q = i % 5 === 0; ticks += '<line class="tk' + (q ? " q" : "") + '" y1="-44" y2="' + (q ? -37 : -41) + '" transform="rotate(' + i * 6 + ')"/>'; }
    return '<div class="dclock" data-tz="' + tz + '"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="face" r="47"/>' + ticks +
      '<g class="hh"><line y1="5" y2="-24"/></g><g class="mm"><line y1="6" y2="-35"/></g><g class="ss"><line y1="9" y2="-40"/></g><circle class="pin" r="2.6"/></svg>' +
      "<b>--:--</b><span>" + name + "</span></div>";
  }
  var WHY = [
    ["clock", '0<small>小時時差</small>', "零時差", "與台灣同屬 UTC+8，聯絡家人、遠端工作、處理台灣事務都不必換算時間。"],
    ["plane", '4.5<small>小時航程</small>', "直飛就到", "台北直飛吉隆坡約 4.5 小時，往返台灣方便。"],
    ["chat", '4<small>種常用語言</small>', "華語通行", "馬來語、英語、華語、粵語皆通行，華人社群完整，生活溝通無障礙。"],
    ["sun", "24–36°C", "四季如夏", "全年溫暖，沒有冬天；吉隆坡位於颱風帶之外。"],
    ["cap", "國際教育", "子女就學", "英式、美式、IB 等國際學校選擇多；MM2H 子女可在馬就學至大專。"],
    ["heart", "醫療旅遊", "醫療完善", "私立醫院體系完善，是亞洲熱門的醫療旅遊目的地；MM2H 持證者可在馬長期就醫。"],
    ["shield", "海外收入免稅", "稅務友善", "MM2H 持證者的海外收入，以及匯入馬來西亞的資金（如定存）享免稅。"],
    ["home", "永久地契", "安心置產", "外國人可購買永久地契房產；Aviera 即為永久地契，可長期持有、傳承下一代。"]
  ];
  function whyIcon(k) {
    var P = {
      clock: '<path class="ic" pathLength="1" d="M24 6 a18 18 0 1 0 0.01 0"/><path class="ic" pathLength="1" d="M24 14 V24 L31 28"/><g class="sec"><path class="ic gold" pathLength="1" d="M24 24 V9"/></g>',
      plane: '<g class="bob"><path class="ic" pathLength="1" d="M6 30 L42 14 M42 14 L30 36 L25 27 Z M42 14 L16 25 L6 22 Z M25 27 L22 36"/></g><path class="ic gold dashy" pathLength="1" d="M4 40 Q16 44 26 40"/>',
      chat: '<path class="ic" pathLength="1" d="M10 9 H38 A5 5 0 0 1 43 14 V28 A5 5 0 0 1 38 33 H22 L13 40 V33 H10 A5 5 0 0 1 5 28 V14 A5 5 0 0 1 10 9 Z"/><circle class="dot" cx="16" cy="21" r="2.2"/><circle class="dot" cx="24" cy="21" r="2.2"/><circle class="dot" cx="32" cy="21" r="2.2"/>',
      sun: '<path class="ic" pathLength="1" d="M24 15 a9 9 0 1 0 0.01 0"/><g class="spin"><path class="ic gold" pathLength="1" d="M24 3 V9 M24 39 V45 M3 24 H9 M39 24 H45 M9 9 L13 13 M35 35 L39 39 M39 9 L35 13 M13 35 L9 39"/></g>',
      cap: '<path class="ic" pathLength="1" d="M4 18 L24 9 L44 18 L24 27 Z M12 22 V32 C12 37 36 37 36 32 V22"/><g class="swing"><path class="ic gold" pathLength="1" d="M44 18 V30 M42 30 H46"/></g>',
      heart: '<g class="beat"><path class="ic" pathLength="1" d="M24 40 C10 30 4 22 8 14 C12 6 21 7 24 13 C27 7 36 6 40 14 C44 22 38 30 24 40 Z"/></g><path class="ic gold" pathLength="1" d="M24 18 V28 M19 23 H29"/>',
      shield: '<path class="ic" pathLength="1" d="M24 5 L40 11 V23 C40 33 33 40 24 43 C15 40 8 33 8 23 V11 Z"/><path class="ic gold" pathLength="1" d="M17 24 L22 29 L31 19"/>',
      home: '<path class="ic" pathLength="1" d="M6 22 L24 8 L42 22 M11 18 V40 H37 V18"/><path class="ic gold" pathLength="1" d="M20 40 V29 H28 V40"/><rect class="glow" x="29" y="20" width="5" height="5" rx="1"/>'
    };
    return '<svg viewBox="0 0 48 48" aria-hidden="true">' + P[k] + "</svg>";
  }

  /* ---------- MM2H (Malaysia My Second Home) ---------- */
  var MM2H = {
    source: "Starlight MM2H〈MM2H Summary〉2024/11/27、〈MM2H Document Checklist〉2025/03/01",
    tiers: [
      { k: "silver", en: "Silver", zh: "白銀", age: "25 歲以上", fd: "USD 15 萬", prop: 600000, pass: "5 年", fee: "馬幣 1,000", agency: "馬幣 40,000", renew: "馬幣 1,500", helper: false, work: false },
      { k: "gold", en: "Gold", zh: "黃金", age: "25 歲以上", fd: "USD 50 萬", prop: 1000000, pass: "15 年", fee: "馬幣 3,000", agency: "馬幣 55,000", renew: "馬幣 3,000", helper: false, work: false },
      { k: "platinum", en: "Platinum", zh: "鉑金", age: "25 歲以上", fd: "USD 100 萬", prop: 2000000, pass: "20 年", fee: "馬幣 200,000", agency: "馬幣 70,000", renew: "馬幣 5,000", helper: true, work: true },
      { k: "sez", en: "Economic Zone", zh: "特區", age: "21 歲以上", fd: "USD 6.5 萬<small>21 歲以上</small>USD 3.2 萬<small>50 歲以上</small>", prop: 0, pass: "10 年", fee: "馬幣 1,000", agency: "馬幣 40,000", renew: "馬幣 300", helper: false, work: false }
    ]
  };

  var JUMPS = [["mm-why", "為什麼選馬來西亞"], ["mm-fly", "飛行與時差"], ["mm-tiers", "四種類別"], ["mm-prop", "購屋門檻"], ["mm-perks", "家屬・福利・規定"], ["mm-steps", "申請流程"], ["mm-docs", "所需文件"]];
  function jumpBar() {
    return '<nav class="mm-jump" aria-label="本頁快速跳轉"><div class="mm-jump-in">' +
      JUMPS.map(function (j) { return '<button type="button" data-jump="' + j[0] + '">' + j[1] + "</button>"; }).join("") +
      '<button type="button" class="jtop" data-jump="top" aria-label="回到本頁頂端">↑</button></div></nav>';
  }
  function railTopHeight() {
    var r = $(".rail"), rb = r && r.getBoundingClientRect();
    return rb && rb.width >= innerWidth - 2 ? r.offsetHeight : 0;
  }
  function jumpOffset(bar) { return railTopHeight() + bar.offsetHeight + 14; }
  function docTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
  function placeJump() { var bar = $(".mm-jump"); if (bar) bar.style.top = railTopHeight() + "px"; }
  var jumpTick = 0;
  function markJump() {
    jumpTick = 0;
    var bar = $(".mm-jump"); if (!bar) return;
    var off = jumpOffset(bar) + 40, cur = null;
    JUMPS.forEach(function (j) { var el = document.getElementById(j[0]); if (el && docTop(el) - scrollY <= off) cur = j[0]; });
    $$("[data-jump]", bar).forEach(function (b) {
      var on = b.getAttribute("data-jump") === cur;
      if (on && !b.hasAttribute("aria-current")) {
        b.setAttribute("aria-current", "true");
        var row = b.parentNode; row.scrollLeft = b.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2;
      } else if (!on) b.removeAttribute("aria-current");
    });
    bar.classList.toggle("stuck", bar.getBoundingClientRect().top <= parseFloat(bar.style.top || 0) + 1);
  }
  window.addEventListener("scroll", function () { if (!jumpTick) jumpTick = requestAnimationFrame(markJump); }, { passive: true });
  window.addEventListener("resize", function () { placeJump(); markJump(); });
  function initJump(root) {
    var bar = $(".mm-jump", root); if (!bar) return;
    placeJump(); markJump();
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-jump]"); if (!b) return;
      var id = b.getAttribute("data-jump"), el = document.getElementById(id);
      var y = id === "top" || !el ? 0 : docTop(el) - jumpOffset(bar);
      window.scrollTo({ top: y, behavior: REDUCE ? "auto" : "smooth" });
    });
  }

  function myr(n) { return "馬幣 " + Math.round(n).toLocaleString("en-US"); }

  V.mm2h = function () {
    var T = MM2H.tiers;
    function propTxt(x) { return x.prop ? myr(x.prop) : "依州政府規定"; }
    var STATES = [
      ["吉隆坡", "Kuala Lumpur", 1000000, "Aviera 所在地"],
      ["雪蘭莪", "Selangor", 2000000, ""],
      ["檳城島", "Penang Island", 1000000, "高樓（分層）"],
      ["檳城島", "Penang Island", 3000000, "有地住宅"],
      ["柔佛", "Johor", 1000000, ""]
    ];
    function effCell(x, s) {
      if (!x.prop) return '<td class="eff na">依特區所在州屬規定</td>';
      var st = s[2] > x.prop, v = Math.max(x.prop, s[2]);
      return '<td class="eff ' + (st ? "by-state" : "by-tier") + '"><b>' + myr(v) + "</b><small>" + (st ? "州屬門檻較高" : s[2] === x.prop ? "兩者相同" : "類別門檻較高") + "</small>" + (INTL() ? "" : '<small class="nt">約 ' + ntd(v) + "</small>") + "</td>";
    }
    function yes(b) { return b ? '<span class="yn y">可</span>' : '<span class="yn n">不可</span>'; }
    function row(label, f) { return "<tr><th scope=\"row\">" + label + "</th>" + T.map(function (x) { return "<td>" + f(x) + "</td>"; }).join("") + "</tr>"; }
    var apply = [
      ["主申請人與受撫養人護照", "護照資料頁彩色掃描，效期至少 24 個月；換發未滿一年者需附舊護照"],
      ["護照規格照片", "電子檔，白色或藍色背景"],
      ["主申請人與配偶履歷", "代辦機構提供範本"],
      ["在職證明／退休自述書", "在職證明需公司抬頭、英文姓名、護照號碼、到職年份、職稱、月薪與年薪，並由授權人簽名蓋章；退休者說明退休年份、財務狀況與生活費來源"],
      ["MM2H 申請信", "授權代辦、申請原因、財務與收入來源說明（由代辦依資料撰寫）"],
      ["IMM.12 表格", "主申請人與每位受撫養人各一份（代辦填寫）"],
      ["良民證（警察刑事紀錄證明）", "18 歲以上申請人皆需提供；非英文須翻譯並公證"],
      ["親屬關係證明", "結婚證書、子女出生證明、監護權文件、身心障礙子女醫師證明、父母／岳父母相關證明等（依同行家屬而定），須經馬來西亞駐外館處或外交部認證，認證效期 6 個月"]
    ];
    var endorse = [
      ["有條件批准信（Conditional Approval Letter）", "收到後 90 天內須完成背書"],
      ["護照正本・馬來西亞數位入境卡（MDAC）", "背書當天須攜帶所有人護照正本"],
      ["醫療保險保單與收據", "未滿 60 歲者須提供；馬來西亞或海外（全球保障）保單皆可"],
      ["定存證明與銀行確認函", "代辦協助預約銀行開戶"],
      ["體檢表（MF II）", "於馬來西亞指定診所／醫院體檢"],
      ["單身與未就業法定聲明", "21–34 歲同行子女需簽署"],
      ["保證金（Security Bond）", "須經馬來西亞內陸稅收局蓋印（代辦服務費已含）"]
    ];
    var whyList = INTL() ? [["clock", "UTC+8", "Asia’s time zone", "Malaysia shares UTC+8 with Singapore, Hong Kong, China, Taiwan and Perth — easy to keep in touch with family and business across Asia."], ["plane", "KLIA", "Global air hub", "Kuala Lumpur International Airport connects to major cities across Asia, the Middle East, Europe and Oceania."]].concat(WHY.slice(2)) : WHY;
    return '<section class="mm2h-hero view">' +
      '<div class="mh-flower" aria-hidden="true">' + hibiscusSVG() + "</div>" +
      '<div class="luxe-inner mh-text"><div class="eyebrow light">Malaysia My Second Home</div><h1>在馬來西亞，擁有第二個家</h1>' +
        '<p class="mh-lead">第二家園（MM2H）是馬來西亞政府為外國人提供的長期居留計畫。依定存金額分為四種類別，取得准證後可攜家人長住，並每 5 年續簽。</p></div>' +
      '<div class="mh-sky">' + skylineSVG() + "</div>" +
      '<div class="luxe-inner mh-nums"><div class="numbers">' +
        '<div class="stat"><b>4</b><span>種類別：白銀、黃金、鉑金、特區</span></div>' +
        '<div class="stat"><b>25</b><span>歲起可申請（特區 21 歲起）</span></div>' +
        '<div class="stat"><b>20</b><span>年・鉑金准證最長效期</span></div>' +
        '<div class="stat"><b>90</b><span>天・每年最低累計居住（50 歲以上豁免）</span></div>' +
        '<div class="stat"><b>50%</b><span>定存本金背書後可提領，用於購屋、教育、醫療</span></div>' +
      "</div></div>" +
    "</section>" +
    jumpBar() +
    '<section class="section" id="mm-why">' +
      '<div class="eyebrow">Why Malaysia</div>' +
      "<h2>為什麼選擇馬來西亞</h2>" +
      '<div class="grid g4 whys mt">' + whyList.map(function (w) {
        return '<div class="card why why-' + w[0] + '">' + whyIcon(w[0]) + "<b" + (/^[0-9]/.test(w[1]) ? "" : ' class="txt"') + ">" + w[1] + "</b><h3>" + w[2] + "</h3><p>" + w[3] + "</p></div>";
      }).join("") + "</div>" +
      '<p class="note mt">航程依航空公司與航班而定；氣候、語言、教育與醫療資訊為一般性介紹，僅供參考。</p>' +
    "</section>" +
    globeBlock() +
    '<section class="section">' +
      '<h2 id="mm-tiers">四種類別</h2>' +
      '<div class="grid g4 tiers mt">' + T.map(function (x) {
        return '<div class="card tier tier-' + x.k + '"><div class="tier-head"><span class="eyebrow">' + x.en + "</span><h3>" + x.zh + "</h3></div>" +
          '<dl><dt>定存</dt><dd class="big">' + x.fd + "</dd>" +
          "<dt>購屋門檻</dt><dd>" + propTxt(x) + (x.prop || LANG !== "en" ? '<small>' + (x.prop ? "並須符合州屬門檻，取較高者" : "依特區所在州屬規定") + "</small>" : "") + "</dd>" +
          "<dt>准證效期</dt><dd>" + x.pass + "</dd>" +
          "<dt>申請年齡</dt><dd>" + x.age + "</dd></dl></div>";
      }).join("") + "</div>" +
      '<h3 class="mt-l">條件比較</h3>' +
      '<div class="table-wrap"><table class="table mm2h-table mt-s"><thead><tr><th></th>' + T.map(function (x) { return "<th>" + x.zh + " " + x.en + "</th>"; }).join("") + "</tr></thead><tbody>" +
        row("主申請人年齡", function (x) { return x.age; }) +
        row("定存（美元或等值馬幣）", function (x) { return x.fd; }) +
        row("購屋門檻（類別）", propTxt) +
        row("吉隆坡實際門檻", function (x) { return x.prop ? myr(Math.max(x.prop, 1000000)) : "—"; }) +
        row("准證效期", function (x) { return x.pass + "（每 5 年續簽）"; }) +
        row("參與費（主申請人一次性）", function (x) { return x.fee; }) +
        row("代辦服務費", function (x) { return x.agency; }) +
        row("續簽費（含家屬）", function (x) { return x.renew; }) +
        row("聘請外籍幫傭", function (x) { return yes(x.helper); }) +
        row("在馬經商／投資／工作", function (x) { return yes(x.work); }) +
      "</tbody></table></div>" +
      '<p class="note">受撫養家屬不需另付參與費。</p>' +
      '<h3 class="mt-l" id="mm-prop">購屋門檻：類別與州屬，取較高者</h3>' +
      '<p class="sub-lead">以 MM2H 身分購屋，除了類別門檻，也必須符合房產所在州屬的外國人購屋門檻，以兩者中<b>較高者</b>為準。例如持白銀准證在吉隆坡購屋，門檻是 馬幣 100 萬，不是 馬幣 60 萬。</p>' +
      '<div class="cmp mt" data-reveal><div class="cmp-title">例：白銀 × 吉隆坡</div>' +
        '<div class="cmp-row"><span>白銀類別門檻</span><div class="cmp-bar"><i style="--w:30%"></i></div><em>馬幣 60 萬</em></div>' +
        '<div class="cmp-row win"><span>吉隆坡外國人門檻</span><div class="cmp-bar"><i style="--w:50%"></i></div><em>馬幣 100 萬 ✓ 適用</em></div>' +
      "</div>" +
      '<div class="table-wrap"><table class="table eff-table mt"><thead><tr><th>州屬</th><th class="num">州屬門檻</th>' +
        T.filter(function (x) { return x.prop; }).map(function (x) { return "<th>" + x.zh + " " + x.en + "<small>類別門檻 " + myr(x.prop) + "</small></th>"; }).join("") + "</tr></thead><tbody>" +
        STATES.map(function (s) {
          return '<tr' + (s[0] === "吉隆坡" ? ' class="home-state"' : "") + '><th scope="row">' + s[0] + "<small>" + s[1] + (s[3] ? "・" + s[3] : "") + '</small></th><td class="num">' + myr(s[2]) + "</td>" +
            T.filter(function (x) { return x.prop; }).map(function (x) { return effCell(x, s); }).join("") + "</tr>";
        }).join("") +
      "</tbody></table></div>" +
      '<p class="note">表中為各州外國人購屋門檻與 MM2H 類別門檻取較高者後的實際門檻。特區類別依特區所在州屬規定。檳城、柔佛數字整理自公開資料；柔佛部分地區（如依斯干達特區）另有規定，其他州屬（如馬六甲）請洽業務。各州門檻可能調整，購買前請以律師及州政府最新規定為準。</p>' +
      '<div class="grid g2 mt-l" id="mm-perks">' +
        '<div class="card"><h3>可同行的家屬</h3><ul class="ticks">' +
          "<li>配偶</li><li>未滿 21 歲的子女（親生、繼子女、養子女）</li><li>21–34 歲、在馬期間未婚且未就業的子女</li><li>經專科醫師證明的身心障礙子女（不限年齡）</li><li>父母及岳父母／公婆</li>" +
        "</ul></div>" +
        '<div class="card"><h3>持證福利</h3><ul class="ticks">' +
          "<li>海外收入與匯入馬來西亞的資金（如定存）免稅</li><li>可在馬來西亞長期就醫</li><li>子女可在馬來西亞就學至大專（須為政府認可院校），可使用 MM2H 准證或自動取得學生簽證</li><li>主申請人身故，准證可轉給登記在案的家屬（須於 3 個月內通報）</li>" +
        "</ul></div>" +
      "</div>" +
      '<div class="grid g3 vizs mt">' +
        '<div class="card viz"><div class="viz-fig ring-fig"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="50"/><circle class="arc" cx="60" cy="60" r="50" transform="rotate(-90 60 60)"/></svg><div class="ring-num"><b>90</b><span>/ 365 天</span></div></div>' +
          '<h3>居住天數</h3><p>每年須在馬來西亞累計居住至少 90 天。主申請人 25–49 歲：可由本人或家屬滿足；50 歲以上：豁免。</p></div>' +
        '<div class="card viz"><div class="viz-fig fd-fig"><div class="fd-labels"><span><b>50%</b> 可提領</span><span>保留 50%</span></div><div class="fdbar"><i></i></div><div class="fd-uses"><span>購屋</span><span>教育</span><span>醫療</span><span>國內旅遊</span></div></div>' +
          '<h3>定存提領</h3><p>完成背書後，憑收據或支出證明，最多可提領定存本金 50%，用於在馬來西亞購屋、教育、醫療及國內旅遊。</p></div>' +
        '<div class="card viz"><div class="viz-fig yr-fig"><div class="years">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<i style="--k:' + n + '"><em>' + n + "</em></i>"; }).join("") + '</div><div class="yr-cap"><span>10 年內不可出售</span><span class="up">可換購更高價值房產 ↗</span></div></div>' +
          '<h3>購屋規定</h3><p>所購房產 10 年內不可出售，但可換購價值更高的房產；可由主申請人與 MM2H 家屬共同持有。</p></div>' +
      "</div>" +
      '<div class="band mt-l"><div class="eyebrow">Aviera × MM2H</div><p style="margin:10px 0 0">Aviera 位於吉隆坡。以 MM2H 身分購買 Aviera，白銀與黃金須合約價 馬幣 100 萬以上、鉑金須 馬幣 200 萬以上（取類別門檻與吉隆坡外國人門檻之較高者）。單位合約價是否達標，請與業務確認。</p></div>' +
      '<h2 class="mt-l" id="mm-steps">申請流程</h2>' +
      '<ol class="steps mt">' +
        "<li><div><h3>準備文件・送件</h3><p>由 MM2H 代辦機構協助備齊文件，向 MM2H 一站式中心提出申請。</p></div></li>" +
        "<li><div><h3>審查</h3><p>所有申請皆經馬來西亞皇家警察安全審查。</p></div></li>" +
        "<li><div><h3>有條件批准</h3><p>收到有條件批准信（Conditional Approval Letter）後，90 天內須完成背書。</p></div></li>" +
        "<li><div><h3>來馬背書</h3><p>開立定存、購買醫療保險、指定醫院體檢、繳交保證金，攜護照正本辦理背書。</p></div></li>" +
        "<li><div><h3>取得准證</h3><p>依類別取得 5–20 年准證，每 5 年續簽；符合條件後依規定購屋。</p></div></li>" +
      "</ol>" +
      '<h2 class="mt-l" id="mm-docs">所需文件</h2>' +
      '<div class="grid g2 docs mt">' +
        '<div class="card"><div class="eyebrow">Step 1</div><h3>申請送件</h3><ol class="doclist">' + apply.map(function (d) { return "<li><b>" + d[0] + "</b><span>" + d[1] + "</span></li>"; }).join("") + "</ol></div>" +
        '<div class="card"><div class="eyebrow">Step 2</div><h3>背書階段（收到批准信後）</h3><ol class="doclist">' + endorse.map(function (d) { return "<li><b>" + d[0] + "</b><span>" + d[1] + "</span></li>"; }).join("") + "</ol></div>" +
      "</div>" +
      '<ul class="note mt">' +
        "<li>所有文件須為英文；非英文文件須由合格翻譯人員翻譯。</li>" +
        "<li>僅受理文件齊全的申請；送件文件不予退還。</li>" +
        "<li>提供不實資料屬違反馬來西亞移民法之罪行，可處最高 馬幣 10,000 罰款或 5 年以下徒刑，或兩者併罰。</li>" +
      "</ul>" +
      '<div class="band mt-l"><p style="margin:0">資料來源：' + MM2H.source + "。MM2H 條件由馬來西亞觀光、藝術及文化部（MOTAC）不定期調整，實際申請條件、費用與文件以官方最新公告為準。本頁不構成移民或法律意見。</p></div>" +
    "</section>";
  };

  V.faq = function () {
    var qa = [
      ["產權是永久的嗎？", "是。Aviera 為永久地契（Freehold），以分層地契（Strata Title）登記。"],
      ["什麼時候完工交屋？", "自買賣合約簽署日起 54 個月，預計 2031 年 5 月交屋。"],
      ["交屋後有保固嗎？", "有 24 個月瑕疵保固期（Defect Liability Period）。"],
      ["管理費多少？", "預估每平方呎每月 馬幣 0.48，已含維修基金。以 954 平方呎的 D 戶型為例，約 馬幣 458 / 月。"],
      ["可以養寵物嗎？", "可以，依住戶規約及相關限制。"],
      ["跟 Kerinchi 捷運站有直接連通嗎？", "沒有直接連通通道。Kerinchi 站的連接天橋就在基地旁，Universiti 站約 750 公尺。"],
      ["樓中樓可以自己加樓板嗎？", "不行。加設樓板會偏離核准的建築圖。"],
      ["可以改格局嗎？", "D、E 系列的非結構牆可在管理處核准後調整；任何單位都不得拆改戶與戶之間的分戶牆。"],
      ["室內高度多少？", "客廳為雙層挑高，約 6.2 公尺；其餘空間樓板到樓板約 3.3 公尺；無包樑處約 3.1 公尺，包樑處約 2.7 公尺；D 系列浴室約 2.4 公尺。"],
      ["有幾個車位？可以加買嗎？", "D 系列為 1 個縱列車位或 2–3 個獨立車位，E 系列 2–4 個獨立車位，依單位配置。不開放加購車位。"],
      ["有電動車充電嗎？", "地面層 Tower B 大廳前設有 10 個 AC 充電車位；個人車位無法安裝充電樁。"],
      ["電費是商用還是住宅費率？", "B、C、D、E 戶型在交屋後可申請轉為住宅電費（與商用費率約差 40–50%）。E 系列為三相電。"],
      ["有防震設計嗎？", "結構依馬來西亞建築法規與核准的工程標準設計，並非專門的防震設計。"],
      ["衛浴與熱水器是什麼品牌？", "尚未最終確定，預計為 TOTO、Hansgrohe 或同等級品牌，以最終規格表為準。"],
      ["水電怎麼繳？", "自來水由 Air Selangor 供應，D、E 系列各戶直接計費；污水由 IWK 管理。"],
      ["有綠建築認證嗎？", "Aviera Skye 目標 GreenRE 金級（Aviera Flex 為銀級），並設有雨水回收系統用於景觀澆灌。"],
      ["停車場高度多少？", "車道淨高至少 2.2 公尺，車位處至少 2.1 公尺，高於吉隆坡市政局 2.0 公尺的最低要求。"],
      ["泳池有多大？", "約 40 公尺長、7.5 公尺寬，位於 6 樓裙樓。"]
    ];
    return '<section class="section view">' +
      '<div class="eyebrow">FAQ</div><h1>常見問題</h1>' +
      '<div class="mt">' + qa.map(function (x) { return '<details class="faq"><summary>' + x[0] + "</summary><div>" + x[1] + "</div></details>"; }).join("") + "</div>" +
      '<p class="note mt">整理自開發商 FAQ（2026/10/20 版），以開發商最終確認為準。</p>' +
      "</section>";
  };

  /* ---------- video ---------- */
  function ytEmbed(url) {
    var m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    return m ? "https://www.youtube-nocookie.com/embed/" + m[1] + "?autoplay=1&playsinline=1&rel=0&modestbranding=1" : "";
  }
  V.video = function () {
    var vids = CFG.videos || [];
    var body;
    if (!vids.length) {
      body = '<div class="band mt"><h3>尚未設定影片</h3><p style="margin:8px 0 0">把 MP4 放進網站資料夾的 <code>videos/</code>，再到 <code>assets/data.js</code> 的 <code>videos</code> 填入檔名（或填 YouTube 網址），執行 <code>python3 build.py</code>。未設定前，客戶看不到這個章節。</p></div>';
    } else {
      body = '<div class="grid g3 mt">' + vids.map(function (v, i) {
        var thumb = v.poster ? '<img loading="lazy" src="' + src(v.poster) + '" alt="">' : "";
        return '<button class="vr-card video-card" type="button" data-video="' + i + '">' +
          '<span class="vr-thumb">' + thumb + '<span class="play" aria-hidden="true"></span></span>' +
          '<span class="vr-meta"><b>' + esc(v.title) + "</b><small>" + (v.youtube ? "YouTube・需網路" : "影片") + (v.vertical ? "・直式" : "") + "</small></span></button>";
      }).join("") + "</div>";
    }
    return '<section class="section view">' +
      '<div class="eyebrow">Film</div><h1>影片導覽</h1>' +
      '<p class="lead">點影片即可全螢幕播放；播放中可用畫面下方的控制列暫停或拖曳進度。</p>' +
      body + shortNote() + "</section>";
  };
  function openVideo(i) {
    var v = (CFG.videos || [])[i]; if (!v) return;
    var inner;
    if (v.youtube) {
      var e = ytEmbed(v.youtube);
      inner = e ? '<iframe src="' + esc(e) + '" title="' + esc(v.title) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>'
                : '<p class="vr-err">YouTube 網址格式不正確。</p>';
    } else {
      inner = '<video src="' + esc(v.src) + '"' + (v.poster ? ' poster="' + src(v.poster) + '"' : "") + ' controls playsinline autoplay preload="metadata"></video>';
    }
    openSheet('<div class="vr-stage video-stage' + (v.vertical ? " vertical" : "") + '">' + inner +
      '<div class="vr-bar"><b>' + esc(v.title) + "</b></div></div>", "vr");
    var el = $(".video-stage video");
    if (el) el.addEventListener("error", function () { el.insertAdjacentHTML("afterend", '<p class="vr-err">找不到影片檔：' + esc(v.src) + "<br>請確認已放進網站資料夾的 videos/。</p>"); });
  }

  /* ---------- 360° VR ---------- */
  function vrButton(cls, label) {
    var tours = CFG.vrTours || [];
    if (tours.length === 1 && tours[0].kind !== "pano") return '<a class="' + cls + '" href="' + esc(tours[0].url) + '" target="_blank" rel="noopener">' + label + "</a>";
    return '<a class="' + cls + '" href="#vr">' + label + "</a>";
  }
  V.vr = function () {
    var tours = CFG.vrTours || [];
    var body;
    if (!tours.length) {
      body = '<div class="band mt"><h3>尚未設定 VR 內容</h3><p style="margin:8px 0 0">請在 <code>assets/data.js</code> 的 <code>vrTours</code> 填入開發商提供的 VR 導覽網址，或把 360° 全景照片（2:1 JPG）放進 <code>assets/vr/</code>，再執行 <code>python3 build.py</code>。未設定前，客戶看不到這個章節。</p></div>';
    } else {
      body = '<div class="grid g3 mt">' + tours.map(function (t, i) {
        var thumb = t.thumb ? '<img loading="lazy" src="' + src(t.thumb) + '" alt="">' : '<span class="vr-badge">360°</span>';
        var inner = '<span class="vr-thumb">' + thumb + "</span>" +
          '<span class="vr-meta"><b>' + esc(t.title) + "</b><small>" + (t.type ? "Type " + esc(t.type) + "・" : "") + (t.kind === "pano" ? "360° 全景・可離線" : "VR 導覽・點擊後以新頁面開啟（需網路）") + "</small></span>";
        // external tours open as their own page: many VR hosts refuse to be embedded, and previews block iframes
        if (t.kind !== "pano") return '<a class="vr-card" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + inner + "</a>";
        return '<button class="vr-card" type="button" data-vr="' + i + '">' + inner + "</button>";
      }).join("") + "</div>";
    }
    return '<section class="section view">' +
      '<div class="eyebrow">Virtual Tour</div><h1>360° VR 看房</h1>' +
      '<p class="lead">用手指拖曳就能 360° 環顧，雙指縮放看細節；人在台灣，也能先走一趟吉隆坡的家。</p>' +
      body + shortNote() + "</section>";
  };

  function openTour(i) {
    var t = (CFG.vrTours || [])[i]; if (!t) return;
    if (t.kind === "pano") {
      openSheet('<div class="vr-stage"><canvas id="panoCanvas" aria-label="' + esc(t.title) + ' 360° 全景"></canvas>' +
        '<div class="vr-bar"><b>' + esc(t.title) + '</b><span class="vr-hint">拖曳環顧・雙指縮放</span></div></div>', "vr");
      startPano($("#panoCanvas"), src(t.src));
    } else {
      openSheet('<div class="vr-stage"><iframe src="' + esc(t.url) + '" title="' + esc(t.title) + '" allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking" allowfullscreen></iframe>' +
        '<div class="vr-bar"><b>' + esc(t.title) + '</b><a class="btn small" href="' + esc(t.url) + '" target="_blank" rel="noopener">新分頁開啟</a><span class="vr-hint">畫面空白時請改用新分頁開啟</span></div></div>', "vr");
    }
  }

  /* Minimal WebGL equirectangular viewer — no dependencies */
  var pano = null;
  function stopPano() { if (pano) { pano.stop(); pano = null; } }
  function startPano(canvas, url) {
    stopPano();
    var gl = canvas.getContext("webgl", { antialias: false }) || canvas.getContext("experimental-webgl");
    if (!gl) { canvas.insertAdjacentHTML("afterend", '<p class="vr-err">這台裝置不支援 WebGL，無法顯示 360° 全景。</p>'); return; }
    var vs = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
    var fs = "precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,fov,asp;" +
      "void main(){float k=tan(fov*.5);vec3 d=normalize(vec3(v.x*k*asp,v.y*k,-1.));" +
      "float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);" +
      "float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);" +
      "float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));" +
      "gl_FragColor=texture2D(t,vec2(lon/6.2831853+.5,.5-lat/3.1415927));}";
    function sh(type, s) { var o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["yaw", "pitch", "fov", "asp"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var st = { yaw: 0, pitch: 0, fov: 1.35, ready: false, auto: true, raf: 0, alive: true };

    var img = new Image();
    img.onload = function () {
      if (!st.alive) return;
      // resample to power-of-two so the seam wraps cleanly
      var max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192);
      var w = 1; while (w * 2 <= Math.min(max, img.naturalWidth * 1.2)) w *= 2;
      var c = document.createElement("canvas"); c.width = w; c.height = w / 2;
      c.getContext("2d").drawImage(img, 0, 0, w, w / 2);
      var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      st.ready = true;
    };
    img.onerror = function () { canvas.insertAdjacentHTML("afterend", '<p class="vr-err">全景圖載入失敗。</p>'); };
    img.src = url;

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function frame() {
      if (!st.alive) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth * dpr | 0, h = canvas.clientHeight * dpr | 0;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (st.ready) {
        if (st.auto && !reduce) st.yaw += 0.0012;
        gl.viewport(0, 0, w, h);
        gl.uniform1f(U.yaw, st.yaw); gl.uniform1f(U.pitch, st.pitch); gl.uniform1f(U.fov, st.fov); gl.uniform1f(U.asp, w / h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      st.raf = requestAnimationFrame(frame);
    }
    st.raf = requestAnimationFrame(frame);

    // pointer drag + pinch
    var pts = {}, last = null, pinch0 = 0, fov0 = st.fov;
    function clampPitch() { st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch)); }
    function clampFov() { st.fov = Math.max(0.5, Math.min(1.9, st.fov)); }
    function dist() { var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", function (e) { st.auto = false; canvas.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; last = { x: e.clientX, y: e.clientY }; if (Object.keys(pts).length === 2) { pinch0 = dist(); fov0 = st.fov; } });
    canvas.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(pts).length >= 2) { var d = dist(); if (pinch0) { st.fov = fov0 * pinch0 / d; clampFov(); } return; }
      var k = st.fov / canvas.clientHeight;
      st.yaw += (e.clientX - last.x) * k; st.pitch += (e.clientY - last.y) * k; clampPitch();
      last = { x: e.clientX, y: e.clientY };
    });
    function up(e) { delete pts[e.pointerId]; var k = Object.keys(pts); pinch0 = 0; if (k.length) last = pts[k[0]]; }
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", function (e) { e.preventDefault(); st.auto = false; st.fov *= Math.exp(e.deltaY * 0.001); clampFov(); }, { passive: false });

    pano = { stop: function () { st.alive = false; cancelAnimationFrame(st.raf); var ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } };
  }

  /* ---------- Star Buy (team) ---------- */
  var filt = { series: "all", facing: "all", zone: "all", sort: "price" };
  V.starbuy = function () {
    if (!unlocked) {
      return '<section class="section view"><div class="lockbox">' +
        '<div class="eyebrow">Team Only</div><h2>業務專區</h2>' +
        '<p class="muted">Star Buy 價格與試算僅供業務一對一說明使用，請輸入密碼。</p>' +
        '<form id="pinForm"><div class="pin"><input id="pinInput" type="password" inputmode="numeric" autocomplete="off" aria-label="密碼"></div>' +
        '<button class="btn" type="submit">進入</button><p class="note" id="pinMsg" role="status"></p></form>' +
        "</div></section>";
    }
    var D = UNITS.filter(function (u) { return u.type[0] === "D"; }), E = UNITS.filter(function (u) { return u.type[0] === "E"; });
    var minD = Math.min.apply(null, D.map(function (u) { return u.price; })), minE = Math.min.apply(null, E.map(function (u) { return u.price; }));
    var avail = UNITS.filter(function (u) { return !statuses[u.u]; }).length;
    function chip(group, val, label) { return '<button class="chip" type="button" data-f="' + group + '" data-v="' + val + '" aria-pressed="' + (filt[group] === val) + '">' + label + "</button>"; }
    return '<section class="section view">' +
      '<div class="eyebrow">Taiwan Star Buy</div><h1>40 間精選單位</h1>' +
      '<p class="lead" style="font-size:16px">售價扣除 ' + Math.round(CFG.discount * 100) + '% 折扣即為淨價；台幣以 馬幣 1 元＝NT$' + fx + ' 參考換算。點單位看戶型與完整試算。</p>' +
      '<div class="summary">' +
        '<div class="card stat"><b><span id="availN">' + avail + '</span> / 40</b><span>目前可售</span></div>' +
        (INTL() ? (function () {
          function rng(L) { var a = L.map(function (u) { return u.sqft; }); return Math.min.apply(null, a).toLocaleString("en-US") + "–" + Math.max.apply(null, a).toLocaleString("en-US"); }
          return '<div class="card stat"><b>' + D.length + ' 間</b><span>D 系列・' + rng(D) + ' 平方呎</span></div>' +
            '<div class="card stat"><b>' + E.length + ' 間</b><span>E 系列・' + rng(E) + ' 平方呎</span></div>' +
            '<div class="card stat"><b>RM ' + Math.round(minD * (1 - CFG.discount) / 1000) + 'k</b><span>D 系列淨價起</span></div>';
        })() :
        '<div class="card stat"><b>' + D.length + ' 間</b><span>D 系列・26.8–32.8 坪</span></div>' +
        '<div class="card stat"><b>' + E.length + ' 間</b><span>E 系列・37.6–45.7 坪</span></div>' +
        '<div class="card stat"><b>' + (minD * (1 - CFG.discount) * fx / 10000).toFixed(0) + ' 萬</b><span>D 系列淨價起（新台幣）</span></div>') +
      "</div>" +
      '<div class="toolbar">' +
        '<div class="chips"><span class="label">系列</span>' + chip("series", "all", "全部") + chip("series", "D", "D 系列") + chip("series", "E", "E 系列") + "</div>" +
        '<div class="chips"><span class="label">景觀</span>' + chip("facing", "all", "全部") + chip("facing", "公設", "公設景觀") + chip("facing", "城市", "城市景觀") + chip("facing", "孟沙", "孟沙南區") + "</div>" +
        '<div class="chips"><span class="label">樓層</span>' + chip("zone", "all", "全部") + chip("zone", "low", "6–18 樓") + chip("zone", "high", "40–52 樓") + "</div>" +
        '<div class="chips"><span class="label">排序</span>' + chip("sort", "price", "價格") + chip("sort", "floor", "樓層") + "</div>" +
      "</div>" +
      '<div class="units" id="units">' + unitCards() + "</div>" +
      '<div class="toolbar mt-l">' +
        (INTL() ? "" : '<label class="field">匯率 馬幣 1 元＝NT$ <input id="fxInput" type="number" step="0.01" min="1" value="' + fx + '"></label>') +
        '<span class="sync" id="syncState"></span>' +
        '<button class="btn small ghost" type="button" id="resetStatus">清除全部保留／已售標記</button>' +
        '<button class="btn small ghost" type="button" id="themeBtn">切換深色／淺色</button>' +
        '<button class="btn small" type="button" id="lockBtn">鎖定業務專區</button>' +
      "</div>" +
      '<p class="note mt-s">保留／已售標記會同步到全團隊的 iPad（通常 30 秒內更新，自己按的會立即顯示）；離線時先存在本機，恢復連線後自動上傳。標記僅供現場協調，實際銷控以開發商實時價格表為準。單位卡右下角橘點為內部備註：此單位在原始名單標示 BUMI，請先向開發商確認是否開放外國人購買。</p>' +
      "</section>";
  };
  function unitCards() {
    var list = UNITS.filter(function (u) {
      if (filt.series !== "all" && u.type[0] !== filt.series) return false;
      if (filt.facing !== "all" && u.facing.indexOf(filt.facing) < 0) return false;
      var f = floorOf(u.u);
      if (filt.zone === "low" && f > 18) return false;
      if (filt.zone === "high" && f < 40) return false;
      return true;
    }).slice().sort(function (a, b) { return filt.sort === "price" ? a.price - b.price || floorOf(a.u) - floorOf(b.u) : floorOf(a.u) - floorOf(b.u) || a.price - b.price; });
    if (!list.length) return '<p class="muted">沒有符合條件的單位。</p>';
    return list.map(function (u) {
      var c = calc(u), st = statuses[u.u] || "open";
      return '<button class="unit" type="button" data-unit="' + u.u + '" data-status="' + st + '">' +
        '<div class="no">' + u.u + "</div>" +
        '<div class="meta">' + u.type + "・" + (INTL() ? u.sqft.toLocaleString("en-US") + " 平方呎" : u.ping + " 坪") + "・" + u.facing + "</div>" +
        '<div class="price"><s>' + rm(u.price) + "</s><b>" + rm(c.N) + "</b>" + (INTL() ? "" : '<span class="ntd">' + wan(c.N) + "</span>") + "</div>" +
        (st !== "open" ? '<span class="status">' + (st === "hold" ? "保留" : "已售") + "</span>" : "") +
        (u.bumi ? '<span class="flag" title="內部備註：需確認是否開放外國人購買"></span>' : "") +
        "</button>";
    }).join("");
  }
  function rentSim(u, c) {
    var r = rentOf(u.type); if (!r) return "";
    var mid = r.min;
    return '<div class="rentsim mt" data-net="' + c.N + '" data-mgmt="' + c.mgmt + '">' +
      '<h3>租金投報試算</h3>' +
      '<label class="rs-row"><span>預估月租</span><b id="rsRent">馬幣 ' + mid.toLocaleString("en-US") + "</b></label>" +
      '<div class="rs-ntd" id="rsRentNtd"></div>' +
      '<input id="rsSlider" type="range" min="' + r.min + '" max="' + r.max + '" step="100" value="' + mid + '" aria-label="預估月租">' +
      '<div class="rs-scale"><span>馬幣 ' + r.min.toLocaleString("en-US") + "</span><span>馬幣 " + r.max.toLocaleString("en-US") + "</span></div>" +
      '<div class="rs-out">' +
        '<div><span>年毛租金投報率</span><b id="rsYield"></b></div>' +
        '<div><span>年租金（12 個月）</span><b id="rsYear"></b><small id="rsYearNtd"></small></div>' +
        '<div><span>扣管理費後投報率</span><b id="rsNet"></b><small id="rsNetNtd"></small></div>' +
      "</div>" +
      (INTL() ? '<p class="note mt-s">Estimated rent from the sales materials for Type ' + u.type.charAt(0) + " (" + sqftOf(r.ping).toLocaleString("en-US") + " sq ft): RM " + r.min.toLocaleString("en-US") + "–" + r.max.toLocaleString("en-US") + " a month" +
        (Math.abs(u.ping - r.ping) > 1 ? "; this unit is " + u.sqft.toLocaleString("en-US") + " sq ft, so actual rent may differ" : "") +
        ". Yield = annual rent ÷ net price (" + rm(c.N).replace("馬幣 ", "RM ") + ") × 100%. Estimates only, not guaranteed returns.</p>" :
      '<p class="note mt-s">預估月租依銷售素材 ' + u.type.charAt(0) + ' 戶型（' + r.ping + ' 坪）馬幣 ' + r.min.toLocaleString("en-US") + "–" + r.max.toLocaleString("en-US") +
        (Math.abs(u.ping - r.ping) > 1 ? "；本單位為 " + u.ping + " 坪，實際租金可能不同" : "") +
        "。投報率＝年租金 ÷ 優惠後淨價（" + rm(c.N) + "）× 100%。台幣以 馬幣 1 元＝NT$" + fx + " 參考換算。預估值，不代表保證收益。</p>") +
    "</div>";
  }
  function updateRentSim() {
    var box = $(".rentsim"), s = $("#rsSlider"); if (!box || !s) return;
    var rent = +s.value, net = +box.getAttribute("data-net"), mgmt = +box.getAttribute("data-mgmt");
    var yr = rent * 12;
    $("#rsRent").textContent = "馬幣 " + rent.toLocaleString("en-US");
    $("#rsYield").textContent = pct(yr / net);
    $("#rsYear").textContent = rm(yr);
    $("#rsYearNtd").textContent = INTL() ? "" : ntd(yr);
    $("#rsNet").textContent = pct((yr - mgmt * 12) / net);
    $("#rsRentNtd").textContent = INTL() ? "" : "約 NT$ " + ntdN(rent) + " / 月";
    $("#rsNetNtd").textContent = INTL() ? "" : "年淨收約 NT$ " + ntdN(yr - mgmt * 12);
  }

  function unitSheet(id) {
    var u = UNITS.filter(function (x) { return x.u === id; })[0]; if (!u) return;
    var c = calc(u), t = TYPES[u.type] || {}, st = statuses[u.u] || "open";
    var p = "assets/plans/" + u.type + ".webp";
    function row(label, val, cls) { return "<tr" + (cls ? ' class="' + cls + '"' : "") + "><td>" + label + '</td><td class="num">' + (val < 0 ? "– " + rm(-val) : rm(val)) + "</td>" + (INTL() ? "" : '<td class="num">' + (val < 0 ? "– " + ntd(-val) : ntd(val)) + "</td>") + "</tr>"; }
    openSheet(
      '<div class="eyebrow" id="sheetTitle">Star Buy・' + u.type + "</div>" +
      '<h1 style="color:var(--aura)">' + u.u + "</h1>" +
      '<p class="muted" style="margin:4px 0 0">' + u.type + "（" + (t.kind || "") + "）・" + u.sqft.toLocaleString("en-US") + " 平方呎（約 " + u.ping + " 坪）・" + u.facing + "・" + floorOf(u.u) + " 樓</p>" +
      '<div class="status-row mt">' +
        ["open:可售", "hold:保留", "sold:已售"].map(function (s) { var k = s.split(":"); return '<button class="chip" type="button" data-setstatus="' + k[0] + '" data-for="' + u.u + '" aria-pressed="' + (st === k[0]) + '">' + k[1] + "</button>"; }).join("") +
      "</div>" +
      (u.bumi ? '<p class="note" style="color:var(--warn)">內部備註：原始名單標示 BUMI，請先向開發商確認此單位是否開放外國人購買。</p>' : "") +
      '<div class="planview mt">' +
        '<div class="planimg" data-zoom="' + p + '"><img src="' + src(p) + '" alt="' + u.type + ' 戶型平面圖"></div>' +
        "<div>" +
          "<h3>現金購屋試算</h3>" +
          '<div class="table-wrap"><table class="table mt-s"><thead><tr><th>項目</th><th class="num">馬幣</th>' + (INTL() ? "" : '<th class="num">台幣</th>') + '</tr></thead><tbody>' +
            row("買賣合約價", c.P) +
            row("Star Buy 折扣 " + Math.round(CFG.discount * 100) + "%", -c.D) +
            row("優惠後房價", c.N, "total") +
          "</tbody></table></div>" +
          '<h3 class="mt">付款安排</h3>' +
          '<div class="table-wrap"><table class="table mt-s"><tbody>' +
            row("① 訂金", c.dep) +
            row("② 簽約金（10% − 折扣 − 訂金）", c.sign) +
            row("③ 工程進度款（90%）", c.prog) +
          "</tbody></table></div>" +
          '<h3 class="mt">購屋相關費用（估）</h3>' +
          '<div class="table-wrap"><table class="table mt-s"><tbody>' +
            row("買賣合約代墊費用", CFG.spaDisbursement) +
            row("外國買家購屋核准相關費用", CFG.foreignConsentFee) +
            row("產權轉讓印花稅（合約價 " + Math.round(CFG.motRate * 100) + "%）", c.mot) +
            row("房價＋費用合計", c.total, "total") +
          "</tbody></table></div>" +
          '<ul class="spec mt"><li><span>管理費＋維修基金</span><span>約 ' + rm2(Math.round(c.mgmt * 100) / 100) + " / 月</span></li><li><span>車位</span><span>" + (t.parking || "依車位配置表") + "</span></li></ul>" +
          rentSim(u, c) +
          '<p class="note mt-s">試算假設訂金已付、' + Math.round(CFG.discount * 100) + "% 折扣於簽約時全額抵扣。台幣按 馬幣 1 元＝NT$" + fx + " 參考換算，實際以馬幣計價及匯款時匯率為準。價格、折扣、付款安排及費用以開發商與律師最終確認為準。</p>" +
        "</div>" +
      "</div>"
    );
    updateRentSim();
  }

  /* ---------- overlay ---------- */
  var lastFocus = null;
  function openSheet(html, full) {
    lastFocus = document.activeElement;
    var sh = $(".sheet");
    sh.classList.toggle("full", !!full);
    sh.classList.toggle("vr", full === "vr");
    $("#sheetBody").innerHTML = html;
    $("#overlay").hidden = false;
    document.body.style.overflow = "hidden";
    $("#sheetClose").focus();
  }
  function closeSheet() {
    stopPano();
    $("#sheetBody").innerHTML = "";
    $("#overlay").hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function zoom(path) { openSheet('<img src="' + src(path) + '" alt="放大圖">', true); }


  /* ---------- motion: count-up numbers, reveal, growing bars ---------- */
  var REDUCE = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clockTimer = 0;
  function fmtNum(v, dec, comma) { var s = v.toFixed(dec); if (comma) { var p = s.split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); s = p.join("."); } return s; }
  function wrapNumbers(el) {
    if (el.getAttribute("data-wrapped")) return; el.setAttribute("data-wrapped", "1");
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], nd;
    while ((nd = walker.nextNode())) nodes.push(nd);
    nodes.forEach(function (node) {
      var txt = node.nodeValue, re = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g, m, last = 0, frag = document.createDocumentFragment(), hit = false;
      while ((m = re.exec(txt))) {
        hit = true;
        frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        var raw = m[0], comma = raw.indexOf(",") >= 0, num = parseFloat(raw.replace(/,/g, "")), dec = (raw.split(".")[1] || "").length;
        var year = !comma && dec === 0 && num >= 1900 && num <= 2100;
        var sp = document.createElement("span"); sp.className = "countup";
        sp.setAttribute("data-to", num); sp.setAttribute("data-from", year ? num - 12 : 0); sp.setAttribute("data-dec", dec); if (comma) sp.setAttribute("data-comma", "1");
        sp.textContent = REDUCE ? raw : fmtNum(year ? num - 12 : 0, dec, comma);
        frag.appendChild(sp); last = m.index + raw.length;
      }
      if (!hit) return;
      frag.appendChild(document.createTextNode(txt.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  function countUp(sp, delay) {
    var to = +sp.getAttribute("data-to"), from = +sp.getAttribute("data-from"), dec = +sp.getAttribute("data-dec"), comma = !!sp.getAttribute("data-comma");
    var dur = 1500, t0 = 0;
    setTimeout(function () {
      function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(2, -10 * p); sp.textContent = fmtNum(from + (to - from) * (p === 1 ? 1 : e), dec, comma); if (p < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    }, delay || 0);
  }
  function initMotion(root) {
    $$(".stat b, .fact b, .kpi b, .timeline b, .proj figcaption b, .unit .ntd, .why b, .ring-num b, .fd-labels b", root).forEach(wrapNumbers);
    // stagger reveal for common blocks
    var groups = [".grid", ".gallery", ".steps", ".numbers", ".hero-kpis", ".timeline", ".summary", ".projgrid", ".segs"];
    groups.forEach(function (g) { $$(g, root).forEach(function (p) { Array.prototype.forEach.call(p.children, function (c, i) { c.setAttribute("data-reveal", ""); c.style.setProperty("--d", Math.min(i, 10) * 70 + "ms"); }); }); });
    $$(".section > h1, .section > h2, .section > .lead, .section > h3, .mood, .footprint, .ring-wrap, .band, .dist, .paybar, .table-wrap, .planview, .radar-wrap, .luxe-inner > h2, .hud-top h2, .lrt-head h2, .dev-strip, .tower, .mm2h-hero h1, .mh-lead", root).forEach(function (el) { el.setAttribute("data-reveal", ""); });
    $$(".dist", root).forEach(function (l) { $$("li", l).forEach(function (li, i) { li.style.setProperty("--k", i); }); });
    var targets = $$("[data-reveal]", root);
    if (REDUCE || !("IntersectionObserver" in window)) { targets.forEach(function (el) { el.classList.add("in"); }); return; }
    document.documentElement.classList.add("motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; el.classList.add("in"); io.unobserve(el);
        $$(".countup", el).forEach(function (sp, i) { countUp(sp, parseInt(getComputedStyle(el).getPropertyValue("--d"), 10) + 120 + i * 60 || 120); });
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el) { io.observe(el); });
    // count-ups not inside a reveal target
    $$(".countup", root).forEach(function (sp) { if (!sp.closest("[data-reveal]")) countUp(sp, 300); });
  }
  function startClock() {
    clearInterval(clockTimer);
    var el = $("#klClock"), dc = $$(".dclock[data-tz]");
    if (!el && !dc.length) return;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function parts(tz) { var p = {}; new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "numeric", second: "numeric", hour12: false, timeZone: tz }).formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; }); return p; }
    function tick() {
      if (el) { try { el.textContent = new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kuala_Lumpur" }).format(new Date()); } catch (e) { el.textContent = ""; } }
      dc.forEach(function (c) {
        try {
          var p = parts(c.getAttribute("data-tz")), h = p.hour % 24;
          c.querySelector(".hh").setAttribute("transform", "rotate(" + ((h % 12) * 30 + p.minute * 0.5) + ")");
          c.querySelector(".mm").setAttribute("transform", "rotate(" + (p.minute * 6 + p.second * 0.1) + ")");
          c.querySelector(".ss").setAttribute("transform", "rotate(" + p.second * 6 + ")");
          c.querySelector("b").textContent = pad(h) + ":" + pad(p.minute);
        } catch (e) {}
      });
    }
    tick(); clockTimer = setInterval(tick, dc.length ? 1000 : 15000);
  }

  /* ---------- router ---------- */
  /* split headings into characters (CJK) / words (Latin) for a staggered rise */
  function splitHeading(el) {
    if (el.getAttribute("data-split") || el.children.length) return;
    var text = el.textContent; el.setAttribute("data-split", "1"); el.setAttribute("aria-label", text); el.classList.add("split");
    var tokens = text.match(/[A-Za-z0-9&'’.\-°]+|\s+|[\s\S]/g) || [], i = 0;
    el.innerHTML = tokens.map(function (tk) { return /^\s+$/.test(tk) ? " " : '<span class="ch" aria-hidden="true" style="--c:' + (i++) + '">' + esc(tk) + "</span>"; }).join("");
  }

  /* chapter wipe transition */
  var firstRoute = true, wiping = false;
  function chapterLabel(id) {
    var n = 0, hit = null;
    ROUTES.forEach(function (r) { if (r.sep || (r.hidden && r.hidden())) return; if (!r.team) n++; if (r.id === id) hit = { n: r.team ? "★" : String(n).padStart(2, "0"), label: r.label }; });
    return hit || { n: "", label: "" };
  }
  function wipe(id, swap) {
    var w = $("#wipe");
    if (firstRoute || REDUCE || !w || !w.animate) { swap(); return; }
    var lab = chapterLabel(id);
    w.innerHTML = '<span class="wipe-n">' + lab.n + '</span><span class="wipe-t">' + esc(lab.label) + "</span>";
    w.hidden = false; wiping = true;
    var ease = "cubic-bezier(.7,0,.2,1)";
    w.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 340, easing: ease, fill: "forwards" }).onfinish = function () {
      swap();
      setTimeout(function () {
        w.animate([{ clipPath: "inset(0 0 0 0%)" }, { clipPath: "inset(0 0 0 100%)" }], { duration: 420, easing: ease, fill: "forwards" }).onfinish = function () { w.hidden = true; wiping = false; };
      }, 120);
    };
  }

  function route() {
    var id = (location.hash || "#home").slice(1);
    if (!V[id]) id = "home";
    renderNav(id);
    var main = $("#view");
    wipe(id, function () {
      main.innerHTML = '<div class="view">' + trHTML(V[id]()) + "</div>";
      window.scrollTo(0, 0);
      $$(".section > h1, .luxe h2, .radar-grid h2, .mm2h-hero h1", main).forEach(splitHeading);
      initMotion(main);
      initRing(main);
      initHud(main);
      initLrt(main);
      initGlobe(main);
      initJump(main);
      startClock();
      if (id === "starbuy" && unlocked) startSync(); else stopSync();
      main.focus({ preventScroll: true });
    });
    firstRoute = false;
  }

  function refreshUnits() { var el = $("#units"); if (el) { el.innerHTML = unitCards(); $$(".unit", el).forEach(function (u) { u.classList.add("in"); }); } }

  document.addEventListener("click", function (e) {
    var t = e.target;
    var z = t.closest("[data-zoom]"); if (z && !t.closest(".sheet.full")) { e.preventDefault(); zoom(z.getAttribute("data-zoom")); return; }
    var ty = t.closest("[data-type]");
    if (ty) { currentType = ty.getAttribute("data-type"); $$("#typeChips .chip").forEach(function (b) { b.setAttribute("aria-pressed", b === ty); }); $("#planView").innerHTML = planHTML(currentType); return; }
    var f = t.closest("[data-f]");
    if (f) { var g = f.getAttribute("data-f"); filt[g] = f.getAttribute("data-v"); $$('[data-f="' + g + '"]').forEach(function (b) { b.setAttribute("aria-pressed", b === f); }); refreshUnits(); return; }
    var vr = t.closest("[data-vr]"); if (vr) { openTour(+vr.getAttribute("data-vr")); return; }
    var vd = t.closest("[data-video]"); if (vd) { openVideo(+vd.getAttribute("data-video")); return; }
    var un = t.closest("[data-unit]"); if (un) { unitSheet(un.getAttribute("data-unit")); return; }
    var ss = t.closest("[data-setstatus]");
    if (ss) {
      var id = ss.getAttribute("data-for"), v = ss.getAttribute("data-setstatus");
      if (v === "open") delete statuses[id]; else statuses[id] = v;
      save("aviera_status", statuses);
      refreshStatusUI();
      syncPush(id, v); return;
    }
    if (t.closest("#sheetClose")) { closeSheet(); return; }
    if (t.id === "overlay" || t.closest(".sheet.full:not(.vr)")) { closeSheet(); return; }
    if (t.closest("#openDisclaimer")) { openSheet('<div class="eyebrow" id="sheetTitle">Disclaimer</div><h2>免責聲明</h2>' + disclaimerHTML()); return; }
    if (t.closest("#resetStatus")) {
      if (!confirm("清除全團隊所有保留／已售標記？所有 iPad 都會恢復為可售。")) return;
      statuses = {}; SYNC.pending = {}; save("aviera_status", statuses); refreshStatusUI();
      if (SYNC.enabled) fetch(SYNC.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reset: true, pin: teamPin() }) }).then(syncPull, syncPull);
      return;
    }
    if (t.closest("#lockBtn")) { unlocked = false; stopSync(); try { sessionStorage.removeItem("aviera_unlocked"); sessionStorage.removeItem("aviera_pin"); } catch (er) {} location.hash = "#home"; return; }
    if (t.closest("#themeBtn")) {
      var root = document.documentElement, cur = root.getAttribute("data-theme");
      var dark = cur ? cur === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.setAttribute("data-theme", dark ? "light" : "dark");
      settings.theme = root.getAttribute("data-theme"); save("aviera_settings", settings); return;
    }
  });
  document.addEventListener("submit", function (e) {
    if (e.target.id !== "pinForm") return;
    e.preventDefault();
    if ($("#pinInput").value === String(CFG.teamPin)) {
      unlocked = true; try { sessionStorage.setItem("aviera_unlocked", "1"); sessionStorage.setItem("aviera_pin", $("#pinInput").value); } catch (er) {}
      route();
    } else { $("#pinMsg").textContent = "密碼不正確"; $("#pinInput").value = ""; }
  });
  document.addEventListener("input", function (e) { if (e.target.id === "rsSlider") updateRentSim(); });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "fxInput") return;
    var v = parseFloat(e.target.value);
    if (v > 0) { fx = v; settings.fx = v; save("aviera_settings", settings); route(); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("#overlay").hidden) closeSheet(); });

  if (settings.theme === "light" || settings.theme === "dark") document.documentElement.setAttribute("data-theme", settings.theme);
  var langBtn = $("#langToggle");
  if (langBtn) langBtn.addEventListener("click", function () {
    LANG = LANG === "en" ? "zh" : "en"; save("aviera_lang", LANG);
    var ov = $("#overlay"); if (ov && !ov.hidden && typeof closeSheet === "function") closeSheet();
    applyStaticLang();
    var keep = scrollY; firstRoute = true; route(); window.scrollTo(0, keep);
  });
  applyStaticLang();
  window.addEventListener("hashchange", route);
  route();
})();
