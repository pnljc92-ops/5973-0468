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
  var LANG = (function (v) { return v === "en" || v === "sc" ? v : "zh"; })(load("aviera_lang", "zh"));
  /* 简 mode (Simplified Chinese for Malaysian buyers): window.AVIERA_SC (assets/i18n-sc.js, made by tools/make_sc.py)
     maps Taiwan wording to Malaysian wording, then Traditional to Simplified. Content that differs for Malaysian buyers
     (no NT$ / 坪, no Taiwan or foreign-buyer text) is branched with SC() and written directly in Simplified. */
  var SCD = window.AVIERA_SC || { terms: [], phrases: [], map: "" }, SCMAP = {};
  for (var si = 0; si + 1 < SCD.map.length; si += 2) SCMAP[SCD.map.charAt(si)] = SCD.map.charAt(si + 1);
  function scText(s) {
    if (!s || !/[\u3400-\u9fff\uf900-\ufaff]/.test(s)) return s;
    SCD.terms.forEach(function (t) { if (s.indexOf(t[0]) >= 0) s = s.split(t[0]).join(t[1]); });
    SCD.phrases.forEach(function (t) { if (s.indexOf(t[0]) >= 0) s = s.split(t[0]).join(t[1]); });
    return s.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, function (c) { return SCMAP[c] || c; });
  }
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
    if (LANG === "sc") return scText(s);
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
    if (LANG === "zh") return h;
    return h.replace(/>([^<]+)</g, function (m, txt) { return CJK.test(txt) ? ">" + encT(trText(dec(txt))) + "<" : m; })
      .replace(/\s(aria-label|title|alt|placeholder)="([^"]*)"/g, function (m, a, v) { return CJK.test(v) ? " " + a + '="' + encA(trText(dec(v))) + '"' : m; });
  }
  var STATIC_ORIG = [];
  function trNode(root, remember) {
    if (LANG === "zh" || !root) return;
    if (root.nodeType === 3) { if (root.parentNode && (/^(SCRIPT|STYLE)$/.test(root.parentNode.nodeName) || (root.parentNode.closest && root.parentNode.closest("[data-notr]")))) return; var tv = trText(root.nodeValue); if (tv !== root.nodeValue) { if (remember) STATIC_ORIG.push([root, null, root.nodeValue]); root.nodeValue = tv; } return; }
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
      if (LANG === "zh") return;
      muts.forEach(function (m) {
        if (m.type === "characterData") trNode(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function (n) { trNode(n); });
      });
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  var BASE_TITLE = document.title;
  function applyStaticLang() {
    document.documentElement.lang = LANG === "en" ? "en" : LANG === "sc" ? "zh-Hans-MY" : "zh-Hant-TW";
    STATIC_ORIG.forEach(function (o) { if (o[1]) o[0].setAttribute(o[1], o[2]); else o[0].nodeValue = o[2]; });
    STATIC_ORIG = [];
    document.title = BASE_TITLE;
    if (LANG !== "zh") { trNode($(".rail"), true); trNode($("#overlay"), true); }
    if (LANG === "en") trNode($("title"), true);
    if (LANG === "sc") document.title = "AVIERA @ Bangsar South";
    $$("#langToggle [data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-lang") === LANG ? "true" : "false"); });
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
  function floorOf(u) { var f = u.split("-")[1] || ""; return parseInt(f, 10) + (/A$/.test(f) ? 0.5 : 0); }  // 53A sorts between 53 and 55
  function floorLabel(u) { return u.split("-")[1] || ""; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function rentOf(type) { return (CFG.rent || {})[type.charAt(0)] || null; }
  function INTL() { return LANG === "en"; }          // English text branches
  function SC() { return LANG === "sc"; }             // 简: Malaysian buyers
  function NOTW() { return LANG !== "zh"; }           // no Taiwan units / NT$ (English and 简)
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
  // MOT stamp duty for Malaysian citizens (Stamp Act 1949, rates since 2019): 1% / 2% / 3% / 4% by tier
  function motLocal(P) {
    var t = [[100000, 0.01], [500000, 0.02], [1000000, 0.03], [Infinity, 0.04]], d = 0, lo = 0;
    t.forEach(function (x) { if (P > lo) d += (Math.min(P, x[0]) - lo) * x[1]; lo = x[0]; });
    return Math.round(d);
  }
  function calc(unit) {
    var P = unit.price, D = Math.round(P * CFG.discount), N = P - D;
    var sign = P * 0.10 - D - CFG.bookingFee;
    var mot = SC() ? motLocal(P) : P * CFG.motRate;
    var fees = CFG.spaDisbursement + (SC() ? 0 : CFG.foreignConsentFee) + mot;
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
    { id: "mm2h", label: "第二家園 MM2H", hidden: function () { return SC(); } },
    { id: "faq", label: "常見問題" },
    { sep: true, hidden: function () { return !!CFG.hideStarBuy; } },
    { id: "starbuy", label: "Star Buy " + UNITS.length, team: true, hidden: function () { return !!CFG.hideStarBuy; } }
  ];

  var BUILD = window.AVIERA_BUILD || "開發版";
  function renderNav(active) {
    var bv = $("#buildVer"); if (bv) bv.textContent = "版本 " + BUILD;
    var bl = $(".brand-logo"); if (bl && IMG["assets/logo/aviera-bangsar-south-cream.svg"]) bl.src = IMG["assets/logo/aviera-bangsar-south-cream.svg"];
    var n = 0;
    $("#nav").innerHTML = trHTML(ROUTES.map(function (r) {
      if (r.hidden && r.hidden()) return "";
      if (r.sep) return '<li class="sep" aria-hidden="true"></li>';
      n++;
      return '<li><a href="#' + r.id + '"' + (r.id === active ? ' aria-current="page"' : "") + '>' +
        '<span class="num">' + (r.team ? "" : String(n).padStart(2, "0")) + "</span>" + r.label +
        (r.team ? '<span class="lock">' + (unlocked ? "業務" : "🔒") + "</span>" : "") + "</a></li>";
    }).join(""));
  }

  function disclaimerHTML() {
    return '<div class="disclaimer">' +
      "<p>本頁所有圖片、效果圖與示意圖均為藝術家構想，僅供參考。開發商保留依主管機關核准修改、調整本案任何部分之權利；所有資訊、規格、格局與公設以最終核准為準，不構成任何陳述或契約義務。實際規格以買賣合約（SPA）為準。" + (SC() ? "所有價格以馬幣計價。" : "台幣金額以 馬幣 1 元＝NT$" + fx + " 參考換算，實際以馬幣計價及匯款時匯率為準。") + "</p>" +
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
      '<div class="hero-scan" aria-hidden="true"><div class="hs-dim"><div class="hs-line"><span class="hs-count"><b>1</b>F</span></div></div></div>' +
      '<div class="hero-shade" aria-hidden="true"></div><div class="hero-lines" aria-hidden="true"></div>' +
      '<div class="hero-content">' +
        (ev && !SC() ? '<div class="hero-kicker"><span class="pulse"></span>台灣首發說明會・' + ev + "</div>" : "") +
        '<h1 class="hero-logo"><img src="' + src("assets/logo/aviera-skye-cream.svg") + '" alt="AVIERA Skye" width="436" height="139"></h1>' +
        '<p class="hero-title">吉隆坡・孟沙南區<br>永久地契三房樓中樓</p>' +
        '<p class="hero-lead">把兩層透天的生活格局搬上高空。上層靜、下層動，6.2 米挑高客廳迎進整片天光。</p>' +
        '<div class="cta-row"><a class="btn cream" href="#residence">看戶型</a>' + ((CFG.vrTours || []).length ? vrButton("btn ghost-cream", "360° VR") : "") + '<a class="btn ghost-cream" href="#location">看地段</a></div>' +
      "</div>" +
      '<div class="hero-kpis">' +
        (NOTW() ? '<div class="kpi"><b>954–1,625</b><span>平方呎</span></div>' : '<div class="kpi"><b>26.8–45.7</b><span>坪・954–1,625 平方呎</span></div>') +
        '<div class="kpi"><b>57</b><span>層・Aviera Skye</span></div>' +
        '<div class="kpi"><b>2031</b><span>年・預計交屋</span></div>' +
        (SC() ? '<div class="kpi"><b>3</b><span>站・直达吉隆坡中央车站</span></div>' : INTL() ? '<div class="kpi"><b>UTC+8</b><span>Kuala Lumpur time zone</span></div>' : '<div class="kpi"><b>0</b><span>小時・與台灣時差</span></div>') +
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
        '<a class="tower" href="#residence"><img loading="lazy" src="' + src("assets/img/living-e.jpg") + '" alt=""><span class="tower-body"><span class="eyebrow light">Tower B</span><b>Aviera Skye</b><span>57 層・439 戶・954–1,625 平方呎雙層樓中樓，D、E 系列 3 房，最多 4 個車位。<em>' + (SC() ? "本次推出" : "本次台灣推出") + '</em></span></span></a>' +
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
        "<li><span>建築面積</span><span>" + t.sqft.toLocaleString("en-US") + (SC() ? " 平方呎</span></li>" : " 平方呎（約 " + (t.sqft / 35.58).toFixed(2) + " 坪）</span></li>") +
        "<li><span>格局</span><span>" + t.rooms + "</span></li>" +
        (t.lower ? "<li><span>上下層面積</span><span>" + t.lower + "・" + t.upper + "</span></li>" : "") +
        "<li><span>陽台／露台</span><span>" + t.balcony + "</span></li>" +
        "<li><span>車位</span><span>" + t.parking + "</span></li>" +
        "<li><span>管理費（估）</span><span>約 " + rm2(Math.round(t.sqft * CFG.serviceChargePsf * 100) / 100) + " / 月</span></li>" +
      "</ul>" +
      '<p class="note mt-s">點圖可放大。' + (SC() ? "" : "坪數以 1 坪 ≈ 35.58 平方呎換算；") + '合約面積以平方公尺為準。</p></div>';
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
    var pics = [["pool.jpg", "40 公尺泳池（6 樓裙樓）", "full"], ["rooftop.jpg", "頂樓花園（Flex 35 樓／Skye 53A 樓）", "wide"], ["gym.jpg", "健身房（6 樓）"], ["yoga.jpg", "瑜珈室（6 樓）"], ["lobby-b.jpg", "Aviera Skye 大廳", "wide"], ["lobby-flex.jpg", "Aviera Flex 大廳", "wide"], ["coworking.jpg", "共享辦公室（6 樓）"], ["games.jpg", "遊戲室（3A 樓）"], ["playground.jpg", "兒童遊戲場・攀岩牆", "wide"]];
    return '<section class="section view">' +
      '<div class="eyebrow">Facilities</div>' +
      "<h1>27 項裙樓公設＋兩座頂樓花園</h1>" +
      '<p class="lead">6 樓裙樓整層規劃 27 項公設、六大主題；3A 樓設遊戲室；Aviera Flex 35 樓與 Aviera Skye 53A 樓各有一座頂樓花園。</p>' +
      towerBlock() +
      mood("assets/img/mood-active.jpg", "An Urban Retreat", "下樓就是健身房、瑜珈室與 40 公尺泳池") +
      '<div class="gallery mt">' + pics.map(function (p) { var s = "assets/img/" + p[0]; return '<figure class="' + (p[2] || "") + '" data-zoom="' + s + '"><img loading="lazy" src="' + src(s) + '" alt="' + p[1] + ' 效果圖"><figcaption>' + p[1] + "</figcaption></figure>"; }).join("") + "</div>" +
      '<div class="grid g3 mt-l">' + groups.map(function (g) { return '<div class="card"><div class="eyebrow">' + g[1] + "</div><h3 class=\"mt-s\">" + g[0] + "</h3><p>" + g[2] + "</p></div>"; }).join("") + "</div>" +
      '<div class="grid g2 mt">' +
        '<div class="band"><h3>35 樓・53A 樓 頂樓花園</h3><p style="margin:8px 0 0">Aviera Flex 35 樓、Aviera Skye 53A 樓：都市社區農園、空中草坪、豪華露營區、空中 BBQ 休憩區、坡道通道。</p></div>' +
        '<div class="band"><h3>3A 樓・遊戲室</h3><p style="margin:8px 0 0">約 1,583 平方呎，桌球、撞球、棋藝桌與遊戲機。</p></div>' +
      "</div>" +
      shortNote() + "</section>";
  };

  function rentBlock() {
    var R = CFG.rent || {}, yd = yieldRange("D", 954), ye = yieldRange("E", 1338);
    function card(k, y) {
      var r = R[k]; if (!r) return "";
      return '<div class="card stat rent-card"><div class="eyebrow">' + k + ' 戶型・' + (NOTW() ? sqftOf(r.ping).toLocaleString("en-US") + " 平方呎" : r.ping + " 坪") + "</div>" +
        '<span class="rc-lbl">預估月租</span><b>馬幣 ' + r.min.toLocaleString("en-US") + "–" + r.max.toLocaleString("en-US") + "</b>" +
        (NOTW() ? "" : '<span class="rc-ntd">約 NT$ ' + ntdN(r.min) + "–" + ntdN(r.max) + " / 月・年租金約 NT$ " + ntdN(r.min * 12) + "–" + ntdN(r.max * 12) + "</span>") +
        (y ? '<span class="rc-lbl">預估年毛租金投報率</span><b class="rc-yield">' + (y.lo * 100).toFixed(2) + "–" + (y.hi * 100).toFixed(2) + "%</b>" : "") + "</div>";
    }
    return '<h3 class="mt-l">Aviera Skye 樓中樓租金預估</h3>' +
      '<div class="grid g2 mt-s">' + card("D", yd) + card("E", ye) + "</div>" +
      '<p class="note">投報率＝預估年租金（出租 12 個月）÷ 優惠後淨價 × 100%；淨價以 Star Buy 標準戶（D 954 平方呎、E 1,338 平方呎）售價扣除 ' + Math.round(CFG.discount * 100) + '% 折扣計算。' + (SC() ? "" : '台幣以 馬幣 1 元＝NT$' + fx + ' 參考換算。') + (CFG.hideStarBuy ? "" : "個別單位試算請見業務專區。") + '</p>' +
      '<h3 class="mt">周邊全配家具租金參考</h3>' +
      '<div class="table-wrap"><table class="table mt-s"><thead><tr><th>社區</th><th class="num">面積</th><th class="num">月租（馬幣）</th>' + (NOTW() ? "" : '<th class="num">約合新台幣</th>') + '<th>資料性質</th></tr></thead><tbody>' +
        (CFG.rentComps || []).map(function (c) { return "<tr><td>" + esc(c.name) + '</td><td class="num">' + (NOTW() ? sqftOf(c.ping).toLocaleString("en-US") + " 平方呎" : c.ping + " 坪") + '</td><td class="num">' + c.rent.toLocaleString("en-US") + "</td>" + (NOTW() ? "" : '<td class="num">NT$ ' + ntdN(c.rent) + "</td>") + "<td>" + esc(c.kind) + "</td></tr>"; }).join("") +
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
    var total = 0, sc = SC();
    return '<section class="section view">' +
      (sc ? '<div class="eyebrow">Buying Process</div><h1>购屋流程</h1>' +
        '<p class="lead">从下订到拿到分层地契的每一步。买卖合约可以通过电子签约完成。</p>' :
      '<div class="eyebrow">For Overseas Buyers</div>' +
      "<h1>台灣買家購屋流程</h1>" +
      '<p class="lead">外國人可在吉隆坡購買本案。買賣合約可透過電子簽約遠端完成，不必專程飛到馬來西亞簽約。</p>') +
      '<ol class="steps mt">' +
        "<li><div><h3>選房・下訂</h3><p>選定單位後支付訂金 " + rm(CFG.bookingFee) + (sc ? "，并提供身份证（IC）等购屋人资料。" : "，並提供護照等購屋人資料。") + "訂金退款依訂購文件所列條件辦理。</p></div></li>" +
        "<li><div><h3>簽署買賣合約（SPA）</h3><p>透過 iDsaya 電子簽約平台遠端簽署，請先以訂購時登記的 Email 註冊 iDsaya，並記住 6 位數 PIN。簽約時支付合約價 10%（扣除訂金與折扣）。</p></div></li>" +
        (sc ? "" : "<li><div><h3>外國人購屋核准</h3><p>由律師代為向主管機關申請外國人購屋核准。吉隆坡外國人購屋門檻為合約價 馬幣 100 萬以上（以最新法規及律師確認為準）。</p></div></li>") +
        (sc ? "<li><div><h3>工程期分期付款</h3><p>其余 90% 依工程进度分期支付；也可以向银行申请房屋贷款，贷款成数依银行审核。</p></div></li>" :
        "<li><div><h3>工程期分期付款</h3><p>其餘 90% 依工程進度分期支付；也可洽配合銀行申請貸款，外國買家貸款成數依銀行審核。</p></div></li>") +
        "<li><div><h3>交屋（VP）</h3><p>預計 2031 年 5 月交屋，交屋後享 24 個月瑕疵保固（DLP）。</p></div></li>" +
        "<li><div><h3>產權轉讓（MOT）</h3><p>交屋後辦理產權轉讓並繳納印花稅，取得永久地契分層地契。</p></div></li>" +
      "</ol>" +
      '<h3 class="mt-l">工程進度付款表（預估）</h3>' +
      '<div class="paybar mt" role="img" aria-label="付款比例：簽約 10%，工程期 65%，交屋時 20%，交屋後 5%">' +
        SCHED.map(function (s, i) { var phase = i === 0 ? "a" : /^[34]$/.test(s[0]) ? "c" : /^5/.test(s[0]) ? "d" : "b"; return '<i class="ph-' + phase + '" style="flex:' + s[2] + ";--i:" + i + '"></i>'; }).join("") +
      "</div>" +
      '<ul class="paylegend"><li><i class="ph-a"></i>簽約 10%</li><li><i class="ph-b"></i>工程期 65%</li><li><i class="ph-c"></i>交屋時 20%</li><li><i class="ph-d"></i>交屋後 5%</li></ul>' +
      buildPayBlock() +
      '<div class="table-wrap"><table class="table mt-s paytable"><thead><tr><th>階段</th><th>項目</th><th class="num">比例</th><th class="num">累計</th><th>預估時間</th></tr></thead><tbody>' +
        SCHED.map(function (s, i) { total += s[2]; return '<tr data-stage="' + i + '"><td>' + s[0] + "</td><td>" + s[1] + '</td><td class="num">' + s[2] + '%</td><td class="num">' + total + "%</td><td>" + s[3] + "</td></tr>"; }).join("") +
      "</tbody></table></div>" +
      '<p class="note">付款比例依 HDA 附表 H（Schedule H）；預估時間僅供參考，實際依工程進度而定。保留款 5% 由開發商律師託管，於交屋後 8 個月及 24 個月各釋放 2.5%。</p>' +
      '<h3 class="mt-l">購屋相關費用（現金購屋，估算）</h3>' +
      '<div class="table-wrap"><table class="table mt-s"><tbody>' +
        '<tr><td>買賣合約代墊費用</td><td class="num">' + rm(CFG.spaDisbursement) + "</td></tr>" +
        (sc ? '<tr><td>产权转让印花税（MOT）</td><td class="num">依政府分级税率，以律师计算为准</td></tr>' :
        '<tr><td>外國買家購屋核准相關費用</td><td class="num">約 ' + rm2(CFG.foreignConsentFee) + "</td></tr>" +
        '<tr><td>產權轉讓印花稅（外國買家）</td><td class="num">約合約價 ' + Math.round(CFG.motRate * 100) + "%</td></tr>") +
        '<tr><td>管理費＋維修基金</td><td class="num">馬幣 ' + CFG.serviceChargePsf + " / 平方呎 / 月</td></tr>" +
      "</tbody></table></div>" +
      '<p class="note">費用以開發商與律師最終確認為準；貸款購屋另有貸款相關費用。</p>' +
      (sc ? "" : '<a class="band mm2h-link mt-l" href="#mm2h"><span><span class="eyebrow">Malaysia My Second Home</span><h3>第二家園（MM2H）申請條件</h3><p style="margin:8px 0 0">四種類別的定存、購屋門檻、居住天數與所需文件，一頁看完。</p></span><b aria-hidden="true">→</b></a>') +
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
  /* Natural Earth 1:110m land polygons and country borders (world-atlas), coordinates × 10 */
  var GEO = {"land":[[-596,-800,-599,-805,-602,-810,-623,-809,-645,-809,-657,-806,-657,-805,-663,-803,-640,-803,-619,-804,-611,-800,-606,-796,-596,-800],[-1592,-795,-1611,-796,-1624,-793,-1630,-789,-1631,-789,-1637,-786,-1631,-782,-1612,-784,-1602,-787,-1595,-790,-1592,-795],[-452,-780,-439,-785,-435,-791,-434,-795,-433,-800,-449,-803,-465,-806,-484,-808,-505,-810,-529,-810,-542,-806,-540,-802,-519,-799,-510,-796,-504,-792,-499,-788,-493,-785,-487,-780,-482,-780,-467,-778,-452,-780],[-1212,-735,-1199,-737,-1187,-735,-1193,-738,-1202,-741,-1216,-740,-1226,-737,-1224,-733,-1212,-735],[-1256,-735,-1240,-739,-1246,-738,-1259,-737,-1273,-735,-1266,-732,-1256,-735],[-990,-719,-979,-721,-968,-720,-962,-725,-970,-724,-982,-725,-994,-724,-1008,-725,-1018,-723,-1023,-719,-1017,-717,-1004,-719,-990,-719],[-685,-710,-683,-714,-685,-718,-688,-722,-700,-723,-711,-725,-724,-725,-719,-721,-731,-722,-742,-724,-750,-721,-750,-717,-739,-713,-732,-712,-721,-712,-718,-707,-717,-703,-717,-695,-712,-690,-703,-689,-697,-693,-695,-696,-691,-701,-687,-705,-685,-710],[-1800,-847,-1799,-847,-1791,-841,-1773,-845,-1771,-844,-1769,-843,-1765,-842,-1762,-841,-1761,-841,-1759,-841,-1758,-841,-1744,-845,-1731,-841,-1729,-841,-1700,-839,-1690,-841,-1685,-842,-1670,-846,-1642,-848,-1619,-851,-1581,-854,-1552,-851,-1509,-853,-1485,-856,-1459,-853,-1431,-850,-1429,-846,-1468,-845,-1501,-843,-1509,-839,-1536,-837,-1534,-832,-1530,-828,-1527,-825,-1529,-820,-1545,-818,-1553,-814,-1568,-811,-1544,-812,-1521,-810,-1506,-813,-1489,-810,-1472,-807,-1464,-803,-1468,-799,-1481,-797,-1495,-794,-1516,-793,-1534,-792,-1553,-791,-1560,-787,-1573,-784,-1581,-780,-1584,-769,-1579,-770,-1570,-773,-1553,-772,-1537,-771,-1529,-775,-1513,-774,-1500,-772,-1487,-769,-1476,-766,-1461,-765,-1461,-761,-1465,-757,-1462,-754,-1449,-752,-1443,-755,-1428,-753,-1416,-751,-1402,-751,-1389,-750,-1375,-747,-1364,-745,-1352,-743,-1344,-744,-1337,-744,-1323,-743,-1309,-745,-1296,-745,-1282,-743,-1269,-744,-1254,-745,-1240,-745,-1226,-745,-1211,-745,-1197,-745,-1187,-742,-1175,-740,-1162,-742,-1150,-741,-1139,-737,-1133,-740,-1129,-744,-1123,-747,-1113,-744,-1101,-748,-1087,-749,-1076,-752,-1061,-751,-1049,-749,-1034,-750,-1020,-751,-1006,-753,-1001,-749,-1008,-745,-1013,-742,-1025,-741,-1031,-737,-1033,-734,-1037,-726,-1029,-728,-1016,-728,-1003,-728,-991,-729,-981,-732,-977,-736,-963,-736,-950,-735,-937,-733,-924,-732,-914,-734,-901,-733,-892,-726,-884,-730,-873,-732,-860,-731,-852,-735,-839,-735,-827,-736,-815,-739,-807,-735,-803,-731,-793,-735,-779,-734,-769,-736,-762,-740,-749,-739,-739,-737,-728,-734,-716,-733,-702,-731,-689,-730,-680,-728,-674,-725,-671,-720,-673,-716,-676,-712,-679,-709,-682,-705,-685,-701,-685,-697,-684,-693,-680,-690,-676,-685,-674,-682,-676,-677,-677,-673,-673,-669,-667,-666,-661,-662,-654,-659,-646,-656,-642,-652,-636,-649,-630,-646,-620,-646,-614,-643,-607,-641,-599,-640,-592,-637,-586,-634,-578,-633,-572,-635,-576,-639,-586,-642,-590,-644,-598,-642,-606,-643,-613,-645,-620,-648,-625,-651,-626,-655,-626,-659,-621,-662,-628,-664,-637,-665,-643,-668,-649,-671,-655,-676,-657,-680,-653,-684,-648,-687,-640,-689,-632,-692,-628,-696,-626,-700,-623,-704,-618,-707,-615,-711,-614,-720,-611,-724,-610,-728,-607,-732,-608,-737,-614,-741,-620,-744,-633,-746,-637,-749,-644,-753,-659,-756,-672,-758,-684,-760,-698,-762,-706,-766,-722,-767,-740,-766,-756,-767,-772,-767,-769,-771,-754,-773,-743,-776,-737,-779,-748,-782,-765,-781,-779,-784,-780,-788,-780,-792,-768,-795,-766,-799,-754,-803,-732,-804,-714,-807,-700,-810,-682,-813,-657,-815,-633,-817,-616,-820,-597,-824,-587,-828,-582,-832,-570,-829,-554,-826,-536,-823,-515,-820,-498,-817,-473,-817,-448,-818,-428,-821,-422,-817,-408,-814,-382,-813,-363,-811,-344,-809,-323,-808,-301,-806,-286,-803,-293,-800,-297,-796,-297,-793,-316,-793,-337,-795,-356,-795,-359,-791,-358,-783,-353,-781,-339,-779,-322,-777,-310,-774,-298,-771,-289,-767,-275,-765,-262,-764,-255,-763,-239,-762,-225,-761,-212,-759,-200,-757,-189,-754,-175,-751,-166,-748,-157,-745,-154,-741,-165,-739,-161,-735,-154,-731,-144,-730,-133,-727,-123,-724,-115,-720,-110,-715,-103,-713,-91,-713,-86,-717,-74,-717,-74,-713,-69,-709,-58,-710,-55,-714,-43,-715,-30,-713,-18,-712,-7,-712,-2,-716,9,-713,19,-711,30,-710,41,-709,52,-706,63,-705,71,-702,77,-699,85,-701,95,-700,103,-705,108,-708,120,-706,124,-702,134,-700,147,-700,151,-704,159,-700,170,-699,182,-699,193,-699,204,-700,215,-701,219,-704,226,-707,237,-705,248,-705,260,-705,271,-705,281,-703,292,-702,300,-699,310,-698,320,-697,328,-694,333,-688,339,-685,349,-687,353,-690,362,-692,372,-692,379,-695,386,-698,397,-695,400,-691,409,-689,420,-686,429,-685,441,-683,449,-681,457,-678,465,-676,474,-677,483,-674,490,-671,499,-671,508,-669,509,-665,518,-662,526,-661,536,-659,545,-658,554,-659,564,-660,572,-662,573,-667,581,-670,587,-673,599,-674,606,-677,614,-680,624,-680,632,-678,641,-674,650,-676,660,-677,669,-679,679,-679,689,-679,697,-690,697,-692,696,-697,686,-699,678,-703,679,-707,691,-707,689,-711,684,-714,679,-719,687,-722,699,-723,710,-721,716,-717,719,-713,725,-710,731,-707,733,-704,739,-699,745,-698,756,-697,766,-696,776,-695,781,-691,784,-687,791,-683,801,-681,809,-679,815,-675,821,-674,828,-672,838,-673,847,-672,857,-671,868,-671,875,-669,880,-662,884,-665,888,-670,897,-671,906,-672,916,-671,926,-672,935,-672,942,-671,950,-672,958,-674,967,-672,978,-672,987,-671,997,-672,1004,-669,1009,-666,1016,-663,1028,-656,1035,-657,1042,-660,1049,-663,1062,-669,1072,-670,1081,-670,1092,-668,1102,-667,1111,-664,1117,-661,1129,-661,1136,-659,1144,-661,1149,-664,1156,-667,1167,-667,1174,-669,1186,-672,1198,-673,1209,-672,1217,-669,1223,-666,1232,-665,1241,-666,1252,-667,1261,-666,1270,-666,1279,-667,1288,-668,1297,-666,1308,-664,1318,-664,1329,-664,1339,-663,1348,-662,1350,-657,1351,-653,1357,-656,1359,-660,1362,-664,1366,-668,1375,-670,1386,-669,1399,-669,1408,-668,1421,-668,1431,-668,1444,-668,1455,-669,1462,-672,1460,-676,1466,-679,1477,-681,1488,-684,1501,-686,1515,-687,1525,-689,1536,-689,1543,-686,1552,-688,1559,-691,1568,-694,1580,-695,1592,-696,1597,-700,1608,-702,1616,-706,1627,-707,1638,-707,1649,-708,1661,-708,1673,-708,1684,-710,1695,-712,1705,-714,1712,-717,1711,-721,1706,-724,1701,-729,1698,-732,1693,-737,1680,-738,1674,-742,1661,-744,1656,-748,1650,-751,1642,-755,1638,-759,1636,-762,1635,-767,1635,-771,1641,-775,1643,-778,1647,-782,1666,-783,1670,-788,1652,-789,1637,-791,1618,-792,1609,-797,1607,-802,1603,-806,1598,-809,1611,-813,1616,-817,1625,-821,1637,-824,1651,-827,1666,-830,1689,-833,1694,-838,1723,-840,1725,-841,1732,-844,1760,-842,1783,-845,-1800,-847],[-678,-538,-665,-545,-651,-547,-655,-552,-665,-552,-670,-549,-673,-553,-681,-556,-692,-555,-700,-552,-710,-551,-723,-545,-733,-540,-747,-528,-738,-530,-724,-537,-711,-541,-706,-536,-703,-529,-693,-525,-686,-526,-683,-531,-678,-538],[-585,-511,-577,-515,-580,-519,-594,-522,-598,-518,-607,-523,-612,-518,-600,-513,-592,-515,-585,-511],[703,-497,687,-498,687,-492,689,-488,689,-486,696,-489,705,-491,706,-493,703,-497],[1454,-408,1464,-411,1469,-410,1477,-408,1483,-409,1484,-421,1480,-424,1479,-432,1476,-429,1469,-436,1467,-436,1460,-435,1454,-427,1453,-420,1447,-412,1447,-407,1454,-408],[1730,-409,1732,-413,1740,-409,1742,-413,1742,-418,1739,-422,1732,-430,1727,-434,1731,-439,1723,-439,1715,-442,1712,-449,1706,-459,1698,-464,1693,-466,1684,-466,1678,-463,1667,-462,1665,-459,1670,-451,1683,-441,1689,-439,1697,-436,1705,-430,1711,-425,1716,-418,1720,-415,1721,-410,1728,-405,1730,-409],[1746,-362,1753,-372,1754,-365,1758,-368,1760,-376,1768,-379,1774,-380,1780,-376,1785,-377,1783,-386,1780,-392,1772,-391,1769,-394,1770,-399,1769,-401,1765,-406,1760,-413,1752,-417,1751,-414,1747,-413,1752,-405,1749,-399,1738,-395,1739,-391,1746,-388,1747,-380,1747,-374,1743,-367,1743,-365,1738,-361,1731,-352,1726,-345,1730,-345,1736,-350,1743,-353,1746,-362],[1671,-222,1667,-224,1662,-221,1655,-217,1648,-211,1642,-204,1640,-201,1645,-201,1650,-205,1655,-208,1658,-211,1666,-217,1671,-222],[1784,-173,1787,-176,1786,-182,1779,-183,1774,-182,1773,-177,1777,-174,1781,-175,1784,-173],[-1800,-166,1794,-168,1787,-170,1786,-166,1791,-164,1794,-164,-1800,-161,-1798,-160,-1799,-165,-1800,-166],[1678,-165,1675,-166,1672,-162,1672,-159,1678,-165],[1671,-149,1673,-157,1670,-156,1668,-157,1667,-154,1666,-146,1671,-149],[501,-136,502,-148,505,-152,504,-157,502,-160,499,-154,497,-157,499,-165,498,-169,495,-171,494,-180,490,-191,485,-205,479,-224,475,-238,471,-249,463,-252,454,-256,448,-253,440,-250,438,-245,437,-236,433,-228,433,-221,434,-213,439,-212,439,-208,444,-201,445,-194,442,-190,440,-183,440,-174,443,-169,444,-162,449,-162,455,-160,459,-158,463,-158,469,-152,477,-146,480,-141,479,-137,483,-138,488,-131,489,-125,492,-120,495,-125,498,-129,501,-136],[1436,-138,1439,-145,1446,-142,1449,-146,1454,-150,1453,-154,1455,-163,1456,-168,1459,-169,1462,-178,1461,-183,1464,-190,1475,-195,1482,-200,1488,-204,1487,-206,1493,-213,1497,-223,1501,-221,1505,-226,1507,-224,1509,-235,1516,-241,1521,-245,1529,-253,1531,-261,1532,-266,1531,-273,1536,-281,1535,-290,1533,-295,1531,-304,1531,-309,1529,-316,1524,-326,1517,-330,1513,-338,1510,-343,1507,-352,1503,-357,1501,-364,1499,-371,1500,-374,1494,-378,1483,-378,1474,-382,1469,-386,1463,-390,1455,-386,1449,-384,1450,-379,1445,-381,1436,-388,1427,-385,1422,-384,1416,-383,1406,-380,1400,-374,1398,-366,1396,-361,1391,-357,1381,-356,1384,-351,1382,-344,1377,-351,1368,-353,1374,-347,1375,-341,1379,-336,1378,-329,1370,-338,1364,-341,1360,-349,1352,-345,1352,-339,1346,-332,1341,-328,1343,-326,1330,-320,1323,-320,1313,-315,1295,-316,1282,-319,1271,-323,1261,-322,1251,-327,1242,-330,1240,-335,1237,-339,1228,-339,1222,-340,1213,-338,1206,-339,1199,-340,1193,-345,1190,-345,1185,-347,1180,-351,1173,-350,1166,-350,1156,-344,1150,-342,1150,-336,1155,-335,1157,-333,1157,-329,1158,-322,1157,-316,1152,-306,1150,-300,1150,-295,1146,-288,1146,-285,1142,-281,1140,-273,1135,-265,1133,-261,1138,-265,1134,-256,1139,-259,1142,-263,1142,-258,1137,-250,1136,-247,1134,-244,1135,-238,1137,-236,1138,-231,1137,-225,1141,-218,1142,-225,1146,-218,1155,-215,1159,-211,1167,-207,1172,-206,1174,-207,1182,-204,1188,-203,1190,-200,1193,-200,1198,-200,1209,-197,1214,-192,1217,-187,1222,-182,1223,-178,1223,-173,1230,-164,1234,-173,1239,-171,1235,-166,1238,-161,1243,-163,1244,-156,1249,-151,1252,-147,1257,-145,1257,-142,1261,-143,1261,-141,1266,-140,1271,-138,1278,-143,1284,-149,1290,-149,1296,-150,1294,-144,1299,-136,1303,-134,1302,-131,1306,-125,1312,-122,1317,-123,1326,-121,1326,-116,1318,-113,1324,-111,1330,-114,1336,-118,1344,-120,1347,-119,1353,-122,1359,-120,1363,-120,1365,-119,1370,-124,1367,-129,1363,-133,1360,-133,1361,-137,1358,-142,1354,-147,1355,-150,1363,-156,1371,-159,1376,-162,1383,-168,1386,-168,1391,-171,1393,-174,1402,-177,1409,-174,1411,-168,1413,-164,1414,-158,1417,-150,1416,-146,1416,-143,1415,-137,1417,-129,1418,-127,1417,-124,1419,-119,1421,-113,1421,-110,1425,-107,1428,-112,1429,-118,1431,-119,1432,-123,1435,-128,1436,-134,1436,-138],[1621,-105,1624,-108,1617,-108,1613,-102,1619,-104,1621,-105],[1207,-102,1203,-103,1190,-96,1199,-94,1204,-97,1208,-100,1207,-102],[1609,-99,1605,-99,1599,-98,1596,-96,1597,-92,1604,-94,1607,-96,1609,-99],[1617,-96,1615,-98,1608,-89,1606,-83,1609,-83,1613,-91,1617,-96],[1244,-101,1236,-104,1235,-102,1236,-99,1240,-93,1250,-89,1251,-87,1259,-84,1266,-84,1270,-83,1273,-84,1270,-87,1259,-91,1251,-94,1244,-101],[1179,-81,1183,-84,1189,-83,1191,-87,1180,-89,1173,-90,1167,-90,1171,-85,1176,-84,1179,-81],[1229,-81,1228,-87,1213,-89,1199,-88,1199,-84,1207,-82,1213,-85,1220,-85,1229,-81],[1599,-83,1599,-85,1591,-81,1586,-78,1582,-74,1584,-73,1588,-76,1596,-80,1599,-83],[1575,-73,1573,-74,1569,-72,1565,-68,1565,-66,1571,-70,1575,-73],[1086,-68,1105,-69,1108,-65,1126,-69,1130,-76,1145,-78,1157,-84,1146,-88,1135,-83,1126,-84,1115,-83,1106,-81,1094,-77,1087,-76,1083,-78,1065,-74,1063,-69,1054,-69,1061,-59,1073,-60,1081,-63,1085,-64,1086,-68],[1347,-62,1342,-69,1341,-61,1343,-58,1345,-54,1347,-57,1347,-62],[1559,-68,1556,-69,1552,-65,1547,-59,1545,-51,1547,-50,1548,-53,1551,-56,1555,-62,1560,-65,1559,-68],[1520,-55,1515,-56,1513,-58,1508,-61,1502,-63,1497,-63,1489,-60,1483,-57,1484,-54,1493,-56,1498,-55,1500,-50,1501,-50,1502,-55,1508,-55,1511,-51,1516,-48,1515,-42,1521,-41,1523,-43,1523,-49,1520,-55],[1272,-35,1269,-38,1262,-36,1260,-32,1270,-31,1272,-35],[1305,-31,1308,-39,1300,-34,1292,-34,1286,-34,1279,-34,1281,-28,1294,-28,1305,-31],[1531,-45,1528,-48,1526,-42,1524,-38,1520,-35,1514,-30,1507,-27,1509,-25,1515,-28,1518,-30,1522,-32,1526,-37,1530,-40,1531,-45],[1341,-12,1344,-28,1355,-34,1363,-23,1374,-17,1383,-17,1392,-21,1399,-24,1410,-26,1427,-33,1446,-39,1453,-44,1458,-49,1460,-55,1476,-61,1479,-66,1470,-67,1472,-74,1481,-80,1487,-91,1493,-91,1493,-95,1500,-97,1497,-99,1508,-103,1507,-106,1500,-107,1498,-104,1489,-103,1479,-101,1471,-95,1466,-89,1460,-81,1447,-76,1439,-79,1433,-82,1434,-90,1426,-93,1421,-92,1410,-91,1401,-83,1391,-81,1389,-84,1376,-84,1380,-76,1387,-73,1384,-62,1379,-54,1360,-45,1352,-45,1337,-35,1334,-40,1330,-41,1328,-37,1328,-33,1320,-28,1331,-25,1338,-25,1337,-22,1322,-22,1318,-16,1309,-14,1305,-9,1319,-7,1324,-4,1340,-8,1341,-12],[1252,14,1244,4,1237,2,1227,4,1211,4,1202,2,1200,-5,1209,-14,1215,-10,1233,-6,1233,-11,1228,-9,1224,-15,1215,-19,1225,-32,1223,-35,1232,-47,1232,-53,1226,-56,1222,-53,1227,-45,1217,-49,1215,-46,1216,-42,1209,-36,1210,-26,1203,-29,1204,-41,1204,-55,1198,-57,1194,-54,1197,-45,1195,-35,1191,-35,1188,-28,1192,-21,1193,-14,1198,2,1200,6,1209,13,1217,10,1229,9,1241,9,1251,16,1252,14],[1287,11,1286,3,1281,4,1280,-3,1284,-8,1281,-9,1277,-3,1274,10,1276,18,1279,22,1280,16,1286,15,1287,11],[1058,-59,1047,-59,1039,-50,1026,-42,1022,-36,1014,-28,1009,-21,1001,-7,993,2,990,10,986,18,977,25,972,33,964,39,954,50,953,55,959,54,975,52,984,43,991,36,997,32,1006,21,1017,21,1025,14,1031,6,1038,1,1034,-7,1040,-11,1044,-11,1045,-18,1049,-23,1056,-24,1061,-31,1059,-43,1058,-59],[1179,18,1190,9,1178,8,1175,1,1175,-8,1166,-15,1165,-25,1161,-40,1160,-37,1149,-41,1145,-35,1138,-34,1133,-31,1121,-35,1117,-30,1110,-30,1102,-29,1101,-16,1096,-13,1091,-5,1090,4,1091,13,1097,20,1104,17,1112,19,1114,27,1118,29,1130,31,1137,39,1142,45,1146,49,1155,54,1162,61,1167,69,1171,69,1176,64,1177,60,1183,57,1192,54,1191,50,1184,50,1186,45,1179,41,1173,32,1180,23,1179,18],[1264,84,1265,78,1265,72,1262,63,1258,73,1254,68,1257,60,1254,56,1242,62,1239,69,1242,74,1236,78,1233,74,1228,75,1221,69,1219,72,1223,80,1229,83,1235,87,1238,82,1246,85,1248,90,1255,90,1254,98,1262,93,1263,88,1264,84],[812,62,803,60,799,68,797,82,801,98,808,93,813,86,818,75,816,65,812,62],[-609,101,-618,100,-620,101,-617,104,-617,108,-611,109,-609,109,-609,101],[1240,103,1236,99,1233,93,1230,90,1224,97,1226,100,1228,103,1229,109,1235,109,1233,103,1241,112,1240,103],[1185,93,1172,84,1177,91,1184,97,1190,104,1195,114,1197,106,1190,100,1185,93],[1219,119,1225,116,1231,116,1231,112,1226,107,1220,104,1220,109,1220,114,1219,119],[1255,122,1258,110,1250,113,1250,110,1253,104,1248,101,1248,108,1245,109,1243,115,1249,114,1249,118,1243,126,1252,125,1255,122],[1215,131,1213,122,1208,127,1203,135,1212,134,1215,131],[1213,185,1219,182,1222,185,1223,182,1222,178,1225,171,1223,163,1217,159,1215,151,1217,143,1223,142,1227,143,1240,138,1239,132,1242,130,1241,125,1233,130,1229,136,1227,132,1220,138,1211,136,1206,139,1207,143,1210,145,1207,148,1206,144,1201,150,1199,154,1199,164,1203,160,1204,176,1207,185,1213,185],[-656,182,-658,180,-666,180,-672,179,-672,184,-671,185,-663,185,-658,184,-656,182],[-769,179,-772,177,-778,179,-783,182,-782,185,-778,185,-776,185,-769,184,-764,182,-762,179,-769,179],[-726,199,-717,197,-716,199,-708,199,-702,196,-700,196,-698,193,-692,193,-693,190,-688,190,-683,186,-687,182,-692,184,-696,184,-700,184,-701,182,-705,182,-707,184,-710,183,-714,176,-717,178,-717,180,-724,182,-728,181,-735,182,-739,180,-745,183,-744,187,-734,185,-727,184,-723,187,-728,191,-728,195,-734,196,-732,199,-726,199],[1103,187,1095,182,1087,185,1086,194,1091,198,1102,201,1108,201,1110,197,1106,193,1103,187],[-1555,191,-1557,189,-1559,191,-1559,193,-1561,197,-1560,198,-1559,200,-1559,202,-1559,203,-1558,202,-1554,201,-1552,200,-1551,199,-1548,195,-1548,195,-1552,192,-1555,191],[-1561,206,-1564,206,-1566,208,-1567,209,-1567,209,-1566,210,-1563,209,-1560,208,-1561,206],[-1568,212,-1568,211,-1573,211,-1573,212,-1568,212],[-1577,213,-1577,213,-1578,213,-1581,213,-1583,215,-1583,216,-1580,217,-1579,217,-1577,213],[-1593,220,-1595,219,-1598,221,-1597,221,-1596,222,-1594,222,-1593,220],[-797,228,-793,224,-783,225,-780,223,-771,217,-765,212,-762,212,-756,210,-757,207,-749,207,-742,203,-743,201,-750,199,-756,199,-763,200,-778,199,-771,204,-775,207,-781,207,-785,210,-787,216,-793,216,-802,218,-805,220,-818,222,-822,224,-818,226,-828,227,-835,222,-839,222,-841,219,-845,218,-850,219,-844,222,-842,226,-838,228,-833,230,-825,231,-823,232,-814,231,-806,231,-797,228],[-775,238,-778,237,-780,243,-784,246,-782,252,-779,252,-775,243,-775,238],[1212,228,1207,220,1202,228,1201,236,1207,245,1215,253,1220,250,1218,244,1212,228],[-778,266,-789,264,-790,268,-785,269,-778,268,-778,266],[-770,266,-772,259,-774,260,-773,265,-778,269,-778,270,-770,266],[1346,341,1348,338,1342,332,1338,335,1333,333,1330,327,1324,330,1324,335,1329,341,1335,339,1339,344,1346,341],[346,357,339,352,340,351,340,350,330,346,325,347,323,351,327,351,328,351,329,354,337,354,346,357],[237,357,242,354,250,354,258,354,257,352,263,353,262,350,247,349,247,351,235,353,237,357],[155,382,152,374,153,371,151,366,143,370,138,371,124,376,126,381,137,380,148,381,155,382],[92,412,98,405,97,392,92,392,88,389,84,392,84,404,82,410,87,409,92,412],[1410,371,1406,363,1408,358,1403,351,1390,347,1372,346,1358,335,1351,338,1351,346,1333,344,1322,339,1310,339,1320,331,1313,315,1307,310,1302,314,1304,323,1298,326,1294,333,1304,336,1309,342,1319,348,1326,354,1346,357,1357,355,1367,373,1374,368,1389,378,1394,382,1401,394,1399,406,1403,412,1414,414,1419,400,1419,392,1410,382,1410,371],[96,422,92,414,88,416,85,423,87,426,94,430,96,422],[1439,442,1446,440,1453,444,1455,433,1441,430,1432,420,1416,427,1411,416,1400,416,1398,426,1403,433,1414,434,1417,448,1420,456,1431,445,1439,442],[-637,465,-629,464,-620,464,-625,460,-629,460,-641,464,-644,467,-640,470,-637,465],[-618,491,-623,491,-636,494,-645,499,-642,500,-629,497,-618,493,-618,491],[-1235,485,-1240,484,-1257,488,-1260,492,-1268,495,-1270,498,-1281,500,-1284,505,-1284,508,-1273,506,-1267,504,-1258,503,-1254,499,-1249,495,-1239,491,-1235,485],[-561,507,-568,498,-561,501,-555,499,-558,496,-549,493,-545,496,-535,492,-538,485,-531,487,-530,482,-526,475,-531,467,-535,466,-542,468,-540,476,-542,478,-554,469,-560,469,-553,474,-563,476,-573,476,-593,476,-594,479,-588,483,-592,485,-584,491,-574,507,-567,513,-559,516,-554,516,-556,513,-561,507],[-1327,540,-1317,541,-1321,530,-1312,522,-1316,522,-1322,526,-1326,531,-1331,534,-1332,539,-1332,542,-1327,540],[1436,507,1447,490,1432,493,1426,479,1435,468,1435,461,1427,467,1421,460,1419,468,1420,478,1419,489,1421,496,1422,510,1416,519,1417,533,1426,538,1422,542,1427,544,1429,537,1433,527,1432,518,1436,507],[-68,523,-86,517,-100,518,-92,529,-97,539,-83,547,-76,551,-67,552,-57,546,-62,539,-60,532,-68,523],[127,556,121,548,110,554,109,558,124,561,127,556],[-1530,571,-1540,567,-1545,570,-1547,575,-1538,578,-1532,580,-1526,579,-1521,576,-1530,571],[-30,586,-41,576,-31,577,-20,577,-22,569,-31,560,-21,559,-11,546,-4,545,2,533,5,529,17,527,16,521,10,518,14,513,5,508,-8,508,-25,505,-30,507,-36,502,-45,503,-52,500,-58,502,-43,512,-34,514,-50,516,-53,520,-42,523,-48,528,-46,535,-31,534,-29,540,-36,546,-48,548,-51,551,-47,555,-50,558,-56,553,-56,563,-62,568,-58,578,-50,586,-42,586,-30,586],[-1656,599,-1662,598,-1668,599,-1675,602,-1665,604,-1657,603,-1656,599],[-793,622,-797,616,-801,617,-804,620,-803,621,-799,624,-795,624,-793,622],[-819,627,-831,622,-838,622,-840,625,-832,629,-819,629,-819,627],[-1717,638,-1711,636,-1705,637,-1697,634,-1687,633,-1688,632,-1695,630,-1703,632,-1707,634,-1716,633,-1718,634,-1717,638],[-852,657,-850,652,-845,654,-839,651,-828,648,-816,645,-816,640,-808,641,-801,637,-810,634,-825,637,-831,641,-841,636,-855,631,-859,636,-872,635,-864,640,-862,648,-859,657,-852,657],[-145,665,-147,658,-136,651,-149,644,-178,637,-187,635,-200,636,-228,640,-218,644,-240,649,-222,651,-222,654,-243,656,-237,663,-221,664,-206,657,-191,663,-178,660,-162,665,-145,665],[-759,671,-770,671,-772,676,-768,681,-759,683,-751,680,-751,676,-752,674,-759,671],[-1800,690,-1775,682,-1749,672,-1750,666,-1743,663,-1746,671,-1719,669,-1699,660,-1709,655,-1725,654,-1726,645,-1730,643,-1739,643,-1747,646,-1760,649,-1762,654,-1772,655,-1784,654,-1789,657,-1787,661,-1799,659,-1794,654,-1800,650,1800,650,1787,645,1774,646,1783,641,1789,633,1794,630,1795,626,1792,623,1774,625,1746,618,1737,617,1721,609,1707,603,1703,599,1689,606,1663,598,1658,602,1649,597,1635,599,1632,592,1620,582,1621,578,1632,576,1631,562,1621,561,1617,553,1621,549,1604,543,1600,532,1585,530,1582,519,1568,510,1564,517,1560,532,1554,554,1559,568,1568,574,1568,578,1584,581,1601,593,1619,603,1637,611,1645,626,1633,625,1627,616,1601,605,1593,618,1567,614,1542,598,1550,591,1528,589,1513,588,1513,595,1498,597,1485,592,1455,593,1422,590,1390,571,1351,547,1367,546,1372,540,1382,538,1388,543,1399,542,1413,531,1414,522,1406,512,1405,500,1401,484,1386,470,1382,463,1369,451,1355,440,1349,434,1335,428,1329,428,1323,433,1309,426,1308,422,1304,423,1300,419,1297,416,1297,409,1292,407,1290,405,1286,402,1280,400,1275,398,1275,393,1274,392,1278,391,1284,386,1292,374,1295,368,1295,356,1291,351,1282,349,1274,345,1265,344,1264,349,1266,357,1261,367,1269,369,1262,377,1257,379,1256,378,1253,377,1252,379,1250,379,1247,381,1250,385,1252,387,1251,388,1254,394,1253,396,1247,397,1243,399,1229,396,1221,392,1211,389,1216,394,1214,398,1222,404,1216,409,1208,406,1196,399,1190,393,1180,392,1175,387,1181,381,1189,379,1189,374,1197,372,1208,379,1217,375,1224,375,1225,369,1211,367,1206,361,1197,356,1192,349,1202,344,1206,334,1212,325,1219,317,1219,309,1213,307,1215,301,1221,298,1219,290,1217,282,1211,281,1204,271,1196,257,1187,245,1173,236,1159,228,1148,227,1142,222,1138,225,1132,221,1118,216,1108,214,1104,203,1099,203,1096,210,1099,214,1085,217,1080,216,1067,207,1059,198,1057,191,1064,180,1074,167,1083,161,1089,153,1093,134,1092,117,1084,110,1072,104,1064,95,1052,86,1048,92,1051,99,1043,105,1035,106,1031,112,1026,122,1017,126,1008,126,1010,134,1001,134,1000,123,995,108,992,100,992,92,999,92,1003,83,1005,74,1010,69,1016,67,1021,62,1024,61,1030,55,1034,49,1034,42,1033,37,1034,34,1035,28,1039,25,1042,16,1042,13,1035,12,1026,20,1014,28,1013,33,1007,39,1006,48,1002,53,1003,60,1001,65,997,68,995,73,990,79,985,84,983,78,981,83,983,90,986,99,985,107,988,114,984,120,985,131,981,136,978,148,976,161,972,169,965,164,954,157,948,158,942,160,945,173,943,182,935,194,937,197,931,199,924,207,921,212,920,217,918,222,914,228,905,228,906,224,903,218,898,220,897,219,894,220,890,221,889,217,882,217,870,215,870,207,865,202,851,195,839,183,832,177,822,170,822,166,817,163,808,160,803,159,800,151,802,138,803,130,799,121,799,104,793,103,789,95,792,92,783,89,779,83,775,80,766,89,761,103,757,113,754,118,749,127,746,140,744,146,735,160,731,179,728,192,728,204,726,214,712,208,705,209,692,221,696,225,693,228,682,237,674,239,671,247,664,254,645,252,629,252,615,251,596,254,585,256,574,257,570,270,565,271,557,270,547,265,535,268,525,276,515,279,509,288,501,301,496,300,489,303,486,299,480,300,482,295,481,293,484,286,488,277,493,275,495,271,502,267,502,263,501,259,502,256,505,253,507,250,508,248,507,255,510,260,513,261,516,258,516,252,514,246,516,242,518,243,518,240,526,242,534,242,540,241,547,248,554,254,561,261,564,264,565,263,564,259,563,257,564,249,568,242,574,239,581,237,587,236,592,230,594,227,598,225,598,223,594,217,593,214,589,211,585,204,580,205,578,202,577,197,578,191,577,189,572,189,566,186,565,181,563,179,557,179,553,176,553,172,548,169,542,170,536,167,531,167,524,164,522,159,522,156,512,152,496,147,487,140,482,139,479,140,474,136,467,134,459,133,456,133,454,130,451,130,450,127,445,127,442,126,435,126,432,132,433,138,431,141,429,148,426,152,428,153,427,157,428,159,428,163,427,168,423,171,423,175,418,178,412,187,409,195,402,202,398,203,391,213,390,220,391,226,385,237,380,241,375,243,372,249,372,251,369,256,366,258,363,266,356,274,351,281,346,281,348,286,348,290,350,294,349,295,346,291,344,283,342,278,339,276,336,280,331,284,324,299,323,298,327,287,333,277,341,261,345,256,348,250,357,239,355,238,355,231,367,222,369,220,372,210,370,208,371,198,375,186,379,184,384,180,390,168,393,159,398,154,412,145,417,139,423,133,426,130,431,127,433,124,433,120,427,117,431,115,435,113,437,109,441,104,446,104,456,107,466,108,475,111,480,112,484,114,489,114,493,114,497,116,503,117,507,120,511,120,511,117,510,112,510,106,508,103,506,92,501,81,495,68,486,53,477,42,466,29,456,20,441,11,431,3,420,-9,418,-14,416,-17,409,-21,406,-25,403,-26,401,-33,398,-37,396,-43,392,-47,387,-59,388,-65,394,-68,395,-71,392,-77,393,-80,392,-85,395,-91,400,-101,403,-103,405,-108,404,-118,406,-126,406,-142,408,-147,405,-154,401,-161,395,-167,385,-171,374,-176,363,-187,359,-188,352,-196,348,-198,347,-205,352,-213,354,-218,354,-221,356,-221,355,-231,354,-235,356,-237,355,-241,350,-245,342,-248,330,-254,326,-257,327,-261,329,-262,328,-267,326,-275,325,-283,322,-288,315,-293,313,-294,309,-299,306,-304,301,-311,289,-322,282,-328,275,-332,264,-336,259,-337,258,-339,252,-338,247,-340,236,-338,230,-339,226,-339,215,-343,207,-344,201,-348,196,-348,192,-345,189,-344,184,-340,184,-341,182,-339,183,-333,179,-326,182,-324,182,-317,176,-307,171,-299,171,-299,163,-286,156,-278,152,-271,150,-261,147,-254,144,-239,144,-227,143,-221,139,-217,134,-209,128,-197,126,-190,118,-181,117,-173,116,-167,118,-158,121,-149,122,-144,125,-135,127,-131,133,-125,136,-120,137,-113,137,-107,134,-104,131,-98,129,-92,129,-90,132,-86,129,-76,127,-69,122,-63,123,-61,122,-58,119,-50,111,-40,101,-30,94,-21,88,-11,88,-8,90,-5,93,3,95,10,93,12,96,23,98,31,94,37,89,39,87,44,85,45,85,48,75,44,71,45,67,42,59,43,54,49,50,56,43,63,36,63,27,63,19,61,11,59,-5,53,-11,50,-20,47,-29,50,-33,50,-40,52,-46,52,-58,50,-65,47,-75,43,-77,44,-80,44,-90,48,-99,56,-108,61,-114,68,-117,69,-124,73,-129,78,-131,82,-132,89,-137,95,-141,99,-143,100,-146,102,-147,107,-148,109,-151,110,-157,115,-161,115,-163,118,-163,120,-166,122,-167,124,-168,132,-167,136,-171,144,-176,147,-172,149,-167,156,-165,161,-166,167,-163,172,-161,181,-163,191,-164,196,-163,201,-165,206,-171,210,-170,214,-170,219,-166,222,-163,227,-163,230,-160,237,-154,244,-151,245,-148,251,-148,256,-144,263,-138,266,-131,276,-126,280,-117,281,-109,288,-104,291,-96,299,-98,312,-94,320,-93,326,-87,332,-77,337,-69,341,-62,351,-59,358,-52,358,-46,353,-36,354,-26,352,-22,352,-12,357,-1,359,5,363,15,366,32,368,48,369,53,367,63,371,73,371,77,369,84,369,95,374,102,372,102,367,110,371,111,369,106,364,106,359,109,357,108,348,102,343,103,338,109,338,111,333,115,331,127,328,131,329,139,327,152,323,157,314,166,312,180,308,191,303,196,305,201,310,198,318,201,322,209,327,215,328,229,326,232,322,236,322,239,320,249,319,252,316,265,316,275,313,284,310,289,309,297,312,301,315,310,316,317,314,320,309,322,313,330,310,338,310,343,312,346,315,345,316,348,321,350,328,351,331,351,331,355,339,360,346,360,346,359,354,361,358,358,363,362,367,356,366,347,368,340,362,325,361,317,366,306,367,304,363,297,361,287,367,276,367,270,377,263,382,268,390,262,395,273,404,288,405,292,412,311,411,323,417,335,420,352,420,369,413,383,409,395,411,404,410,416,415,417,420,415,426,409,430,403,431,400,434,387,443,375,447,367,452,374,454,382,462,377,466,391,470,391,473,382,471,374,470,368,467,358,466,350,463,350,457,355,454,365,455,363,451,352,449,339,444,333,446,335,450,325,453,326,455,336,459,333,461,317,463,317,467,307,466,304,460,296,453,296,450,291,448,288,449,286,437,280,433,277,426,280,420,281,416,290,413,288,411,276,410,272,407,264,402,260,406,261,408,254,409,249,409,237,407,244,401,239,400,233,400,228,405,226,403,229,397,234,392,230,390,235,385,240,382,240,377,231,379,234,374,228,373,232,364,225,364,217,368,213,376,211,383,207,388,202,393,202,396,200,397,200,399,194,403,193,407,194,414,195,417,194,419,192,420,189,423,184,425,175,428,169,432,160,435,152,442,154,443,149,447,149,451,143,452,140,448,137,451,137,455,137,455,139,456,131,457,123,454,124,449,123,446,126,441,135,436,140,428,151,420,159,420,162,417,159,415,168,412,175,409,184,404,185,402,183,398,177,403,169,404,165,398,172,394,171,389,166,388,161,380,157,379,157,382,159,388,161,390,157,395,154,400,150,402,147,406,141,408,136,412,129,413,121,417,112,424,105,429,102,439,97,440,89,444,84,442,78,438,74,437,65,431,46,434,31,431,30,425,30,419,21,412,8,410,7,407,1,401,-3,393,1,387,-5,383,-7,376,-14,374,-21,367,-34,367,-44,367,-50,363,-54,359,-59,360,-62,364,-65,369,-75,371,-79,368,-84,370,-89,369,-87,377,-88,383,-93,384,-95,387,-94,394,-90,398,-90,402,-88,408,-88,412,-90,415,-90,419,-90,426,-94,430,-80,437,-68,436,-54,436,-43,434,-35,435,-19,434,-14,440,-12,460,-22,471,-30,476,-45,480,-46,487,-33,489,-16,486,-19,498,-10,493,13,501,16,509,25,511,33,513,38,516,47,531,61,535,69,535,71,537,79,537,81,535,88,540,86,544,85,550,81,555,81,565,83,568,85,571,94,572,98,574,106,577,105,572,103,569,104,566,109,565,107,561,104,562,96,555,99,550,99,546,109,544,109,540,120,542,125,545,136,541,141,538,148,541,164,545,176,549,186,547,187,544,197,544,199,549,213,552,211,560,211,568,216,574,225,578,233,570,241,570,243,578,244,584,241,583,234,586,233,592,246,595,259,596,269,594,280,595,291,600,281,605,263,604,245,601,229,598,223,604,213,607,215,617,211,626,215,632,224,638,247,649,254,651,253,655,239,660,222,657,212,650,214,644,198,636,178,627,171,613,178,606,188,601,179,590,168,587,164,570,159,561,147,562,141,554,129,554,126,563,118,574,110,589,104,595,84,583,71,581,57,586,53,597,50,620,59,626,86,635,105,645,124,659,148,678,164,686,192,698,214,703,230,702,245,710,264,710,282,712,313,705,300,702,311,696,321,699,338,693,365,691,403,679,411,675,411,668,400,663,384,660,339,668,332,666,348,659,349,644,362,641,370,639,371,643,365,648,372,651,396,645,404,648,398,655,421,665,430,664,440,661,445,668,437,674,442,680,435,686,463,682,468,677,456,676,456,670,463,667,479,669,481,675,502,680,537,689,545,688,535,682,547,681,554,684,573,685,588,689,599,683,611,689,600,695,606,699,635,695,649,692,685,681,692,686,682,691,681,694,669,695,673,699,667,707,667,710,685,719,692,728,699,730,726,728,728,722,718,714,725,711,728,704,726,690,737,684,732,677,713,663,724,662,728,665,739,668,742,673,751,678,745,683,749,690,738,691,736,696,744,706,731,714,749,721,747,728,752,729,757,723,753,713,764,712,759,719,776,723,797,723,815,717,806,726,805,736,823,739,847,738,868,739,860,745,872,751,883,751,903,756,929,758,932,760,959,761,967,759,989,764,1008,764,1010,769,1020,773,1044,777,1061,774,1047,771,1070,770,1072,765,1082,767,1111,767,1133,762,1141,758,1139,753,1128,750,1102,745,1094,742,1106,740,1121,738,1130,740,1135,733,1140,736,1156,738,1188,736,1190,731,1232,730,1233,737,1254,736,1270,736,1286,730,1291,724,1285,720,1297,712,1313,708,1323,718,1339,714,1356,717,1375,713,1382,716,1399,715,1391,724,1405,728,1495,722,1504,716,1530,708,1570,710,1590,709,1598,705,1597,697,1609,694,1623,696,1641,697,1659,695,1678,696,1696,687,1708,690,1700,697,1705,701,1736,698,1757,699,1786,694,-1800,690],[-956,691,-963,688,-976,691,-984,690,-998,694,-989,697,-982,701,-972,699,-966,697,-963,695,-956,691],[-1800,715,1800,708,1789,708,1787,711,-1800,715],[-1800,715,-1799,716,-1790,716,-1776,713,-1777,711,-1787,709,-1800,708,-1800,715],[-905,695,-905,685,-892,693,-880,686,-883,679,-873,672,-863,679,-856,688,-855,699,-841,698,-826,697,-813,692,-812,687,-820,681,-813,676,-814,671,-833,664,-847,663,-858,666,-861,661,-870,652,-873,648,-885,641,-899,640,-907,636,-908,630,-919,628,-932,620,-942,609,-946,601,-947,589,-932,588,-928,578,-923,571,-909,573,-890,569,-880,565,-873,560,-861,557,-850,553,-834,552,-823,551,-824,543,-821,533,-814,522,-799,512,-791,515,-786,526,-791,541,-798,547,-782,551,-771,558,-765,565,-766,572,-773,581,-785,588,-773,599,-778,608,-781,623,-774,626,-757,623,-747,622,-738,624,-729,621,-717,615,-714,611,-696,611,-696,602,-693,590,-684,588,-677,582,-662,588,-652,599,-646,603,-638,594,-625,582,-614,570,-618,563,-605,558,-596,552,-580,549,-573,546,-569,538,-562,536,-558,533,-557,521,-564,518,-571,514,-588,511,-600,502,-617,501,-639,503,-654,503,-664,502,-672,495,-685,491,-700,477,-711,468,-703,470,-687,483,-666,491,-651,492,-642,487,-651,481,-648,470,-645,462,-632,457,-615,459,-605,470,-605,463,-598,459,-610,453,-633,447,-642,443,-654,435,-661,436,-662,445,-644,453,-660,453,-671,451,-670,448,-680,443,-691,440,-701,437,-707,430,-708,429,-708,423,-705,418,-701,418,-702,421,-699,419,-700,416,-706,415,-711,415,-719,413,-723,413,-729,412,-737,409,-722,411,-719,409,-733,406,-740,406,-740,408,-743,405,-740,404,-742,397,-749,389,-750,392,-752,392,-755,395,-753,390,-751,388,-751,384,-754,380,-759,372,-760,373,-757,379,-762,383,-764,391,-765,387,-763,381,-770,382,-763,379,-763,370,-760,369,-759,366,-757,356,-764,348,-774,345,-781,339,-786,339,-791,335,-792,332,-803,325,-809,320,-813,314,-815,307,-813,300,-810,292,-805,285,-805,280,-801,269,-801,262,-801,258,-804,252,-807,251,-812,252,-813,256,-817,259,-822,267,-827,275,-829,279,-827,286,-829,291,-837,299,-841,301,-851,296,-853,297,-858,302,-864,304,-875,303,-884,304,-892,303,-896,302,-894,299,-894,295,-892,293,-894,292,-898,293,-902,291,-909,291,-916,297,-925,296,-932,298,-938,297,-947,295,-956,287,-966,283,-971,278,-974,274,-974,267,-973,262,-971,259,-971,259,-971,259,-975,250,-977,243,-978,229,-979,224,-977,219,-974,214,-972,206,-965,199,-963,193,-959,188,-948,186,-944,181,-935,184,-928,185,-920,187,-914,189,-908,193,-905,199,-905,207,-903,210,-896,213,-885,215,-877,215,-871,215,-868,213,-868,208,-874,203,-876,196,-874,195,-876,190,-878,183,-881,185,-883,185,-883,184,-881,183,-881,181,-883,176,-882,175,-883,171,-882,170,-884,165,-886,163,-887,162,-889,159,-886,157,-885,159,-882,157,-881,157,-879,159,-876,159,-875,158,-874,158,-869,158,-864,158,-861,159,-860,160,-857,160,-854,159,-852,159,-850,160,-845,159,-844,158,-841,156,-838,154,-834,153,-831,150,-832,149,-833,147,-832,143,-834,140,-835,136,-836,131,-835,129,-835,124,-836,123,-837,119,-837,116,-839,114,-838,111,-837,109,-834,104,-830,100,-825,96,-822,92,-822,90,-818,90,-817,90,-814,88,-809,89,-805,91,-799,93,-796,96,-790,96,-791,95,-785,94,-781,92,-777,89,-774,87,-768,86,-761,93,-757,94,-757,98,-755,106,-749,111,-743,111,-742,113,-734,112,-726,117,-722,120,-718,124,-714,124,-711,121,-713,118,-714,115,-719,114,-716,110,-716,104,-721,99,-717,91,-713,91,-710,99,-714,102,-714,110,-702,114,-703,118,-699,122,-696,115,-689,114,-682,109,-682,106,-673,105,-662,106,-657,102,-649,101,-643,104,-643,106,-631,107,-619,107,-627,104,-624,99,-616,99,-608,94,-607,86,-602,86,-598,84,-591,80,-585,73,-585,68,-581,68,-575,63,-571,60,-559,58,-558,60,-550,60,-540,58,-536,56,-529,54,-518,46,-517,42,-513,42,-511,36,-505,19,-500,17,-499,10,-507,2,-504,-1,-486,-2,-486,-12,-478,-6,-466,-9,-449,-16,-444,-21,-446,-27,-434,-24,-415,-29,-400,-29,-385,-37,-372,-48,-365,-51,-356,-51,-352,-55,-349,-67,-347,-73,-351,-90,-356,-96,-370,-110,-377,-122,-384,-130,-387,-131,-390,-138,-389,-157,-392,-172,-393,-179,-396,-183,-398,-196,-408,-209,-409,-219,-418,-224,-420,-230,-431,-230,-446,-234,-454,-238,-465,-241,-476,-249,-485,-259,-486,-266,-485,-272,-487,-282,-489,-287,-496,-292,-507,-310,-516,-318,-523,-322,-527,-332,-534,-338,-538,-344,-549,-350,-557,-348,-562,-349,-571,-344,-578,-345,-584,-339,-585,-344,-572,-353,-574,-360,-567,-364,-568,-369,-577,-382,-592,-387,-612,-389,-623,-388,-621,-394,-623,-402,-621,-407,-627,-410,-638,-412,-647,-408,-651,-411,-650,-421,-643,-424,-638,-420,-635,-426,-644,-429,-652,-435,-653,-445,-656,-450,-665,-450,-673,-456,-676,-463,-666,-470,-656,-472,-660,-481,-672,-487,-678,-499,-687,-503,-691,-507,-688,-518,-682,-524,-686,-523,-695,-523,-699,-525,-708,-529,-710,-538,-714,-539,-726,-535,-737,-528,-749,-523,-753,-516,-750,-510,-755,-504,-756,-487,-752,-477,-741,-469,-756,-466,-747,-458,-744,-441,-732,-445,-727,-424,-734,-421,-737,-434,-743,-432,-740,-418,-737,-399,-732,-393,-735,-383,-736,-372,-732,-371,-726,-355,-719,-339,-714,-324,-717,-309,-714,-301,-715,-289,-709,-276,-707,-257,-704,-236,-701,-214,-702,-198,-704,-183,-714,-178,-715,-174,-734,-164,-752,-153,-760,-146,-764,-138,-763,-135,-771,-122,-781,-104,-790,-84,-794,-79,-798,-72,-805,-65,-813,-61,-809,-57,-814,-47,-811,-40,-803,-34,-798,-27,-800,-22,-804,-27,-810,-22,-808,-20,-809,-11,-806,-9,-804,-3,-800,4,-801,8,-795,10,-789,14,-790,17,-786,18,-787,23,-784,26,-779,27,-775,33,-771,38,-775,41,-773,47,-775,56,-773,58,-775,67,-779,72,-782,75,-784,81,-782,83,-784,84,-786,87,-791,90,-796,89,-798,86,-802,83,-804,83,-805,81,-800,75,-803,74,-804,73,-809,72,-811,78,-812,76,-815,77,-817,81,-821,82,-824,83,-828,83,-828,81,-830,82,-835,84,-837,87,-836,88,-836,91,-839,93,-843,95,-846,96,-847,99,-850,101,-849,98,-851,96,-853,98,-857,99,-858,101,-858,104,-857,108,-859,109,-857,111,-861,114,-865,118,-867,121,-872,125,-877,129,-876,131,-874,129,-873,130,-875,133,-878,134,-879,131,-885,132,-888,133,-893,135,-898,135,-901,137,-906,139,-912,139,-917,141,-922,145,-934,156,-939,159,-947,162,-953,161,-961,158,-966,157,-973,159,-980,161,-989,166,-997,167,-1008,172,-1017,176,-1019,179,-1025,180,-1035,183,-1039,187,-1050,193,-1055,199,-1057,204,-1054,205,-1055,208,-1053,211,-1053,214,-1056,219,-1057,223,-1060,228,-1069,238,-1079,245,-1084,252,-1093,256,-1094,258,-1093,264,-1098,267,-1104,272,-1106,279,-1112,279,-1118,285,-1122,290,-1123,293,-1128,300,-1132,308,-1131,312,-1139,316,-1142,315,-1148,318,-1149,314,-1148,309,-1147,302,-1143,298,-1136,291,-1134,288,-1133,288,-1131,284,-1130,284,-1128,278,-1125,275,-1122,272,-1116,267,-1113,257,-1110,253,-1107,248,-1107,243,-1102,243,-1098,238,-1094,234,-1094,232,-1099,228,-1100,228,-1103,234,-1110,240,-1117,245,-1122,247,-1122,255,-1123,260,-1128,263,-1135,268,-1136,266,-1138,269,-1145,271,-1151,277,-1150,278,-1146,277,-1142,281,-1142,286,-1149,293,-1155,296,-1159,302,-1163,308,-1167,316,-1171,325,-1173,330,-1179,336,-1184,337,-1185,340,-1191,341,-1194,343,-1204,344,-1206,346,-1207,352,-1217,362,-1225,376,-1225,378,-1230,381,-1237,390,-1239,398,-1244,403,-1242,411,-1242,420,-1245,428,-1241,437,-1239,455,-1241,469,-1244,477,-1247,482,-1246,484,-1231,480,-1226,471,-1223,474,-1225,482,-1228,490,-1230,490,-1249,500,-1256,504,-1274,508,-1280,517,-1278,523,-1291,528,-1293,536,-1305,543,-1305,548,-1311,552,-1320,555,-1322,564,-1335,572,-1341,581,-1350,582,-1366,582,-1378,585,-1399,595,-1408,597,-1426,601,-1440,600,-1459,605,-1471,609,-1482,607,-1480,600,-1486,599,-1497,597,-1506,594,-1517,592,-1519,597,-1514,607,-1503,610,-1506,613,-1519,607,-1526,601,-1540,594,-1533,589,-1542,581,-1553,577,-1563,574,-1566,570,-1581,565,-1584,560,-1596,556,-1603,556,-1612,554,-1622,550,-1631,547,-1648,544,-1649,546,-1638,550,-1629,553,-1618,559,-1606,560,-1601,564,-1587,570,-1585,572,-1577,576,-1576,583,-1570,589,-1582,586,-1585,588,-1591,584,-1597,589,-1600,586,-1604,591,-1614,587,-1620,587,-1621,593,-1619,596,-1625,600,-1638,598,-1647,603,-1653,605,-1654,611,-1661,615,-1657,621,-1649,626,-1646,631,-1638,632,-1631,631,-1623,635,-1615,635,-1608,638,-1610,642,-1615,644,-1608,648,-1614,648,-1625,646,-1628,643,-1635,646,-1650,644,-1664,647,-1668,651,-1681,657,-1667,661,-1645,666,-1637,666,-1638,661,-1617,661,-1625,667,-1637,671,-1644,676,-1654,680,-1668,684,-1662,689,-1644,689,-1632,694,-1629,699,-1619,703,-1609,704,-1590,709,-1581,708,-1566,714,-1551,711,-1543,707,-1539,709,-1522,708,-1523,706,-1507,704,-1497,705,-1476,702,-1457,701,-1449,700,-1436,702,-1421,699,-1410,697,-1391,695,-1375,690,-1365,689,-1356,693,-1344,696,-1329,695,-1314,699,-1298,702,-1291,698,-1284,700,-1281,705,-1274,704,-1258,695,-1244,702,-1243,694,-1231,696,-1227,699,-1215,698,-1199,694,-1176,690,-1162,688,-1152,689,-1139,684,-1153,679,-1135,677,-1108,678,-1099,680,-1089,674,-1078,679,-1088,683,-1082,687,-1070,687,-1061,688,-1053,686,-1043,680,-1032,681,-1015,676,-999,678,-984,678,-986,684,-977,686,-961,682,-961,673,-955,681,-947,681,-942,691,-953,697,-965,701,-964,712,-952,719,-939,718,-929,713,-915,702,-924,697,-905,695],[-1142,731,-1147,727,-1124,730,-1111,725,-1099,730,-1090,726,-1082,717,-1077,721,-1084,731,-1075,732,-1065,731,-1054,727,-1048,717,-1045,710,-1028,705,-1010,700,-1011,696,-1027,695,-1021,691,-1024,688,-1042,689,-1060,692,-1071,691,-1090,688,-1120,686,-1133,685,-1139,690,-1152,693,-1161,692,-1173,700,-1167,701,-1151,702,-1137,702,-1124,704,-1143,706,-1165,705,-1179,705,-1184,709,-1161,713,-1177,713,-1194,716,-1186,723,-1179,727,-1152,733,-1142,731],[-1045,734,-1054,728,-1069,735,-1066,736,-1053,736,-1045,734],[-763,731,-763,728,-773,729,-784,729,-795,727,-798,728,-809,733,-808,737,-804,738,-781,737,-763,731],[-866,732,-858,725,-849,733,-823,738,-806,727,-808,721,-788,724,-778,728,-756,722,-742,718,-741,713,-722,716,-712,709,-688,705,-679,701,-670,692,-688,687,-665,681,-649,678,-634,669,-619,669,-622,662,-639,650,-651,654,-667,664,-680,663,-681,657,-671,651,-657,646,-653,644,-647,634,-650,627,-663,629,-688,637,-674,629,-663,623,-662,619,-689,623,-710,629,-722,634,-719,637,-734,642,-748,647,-748,644,-777,642,-786,646,-779,653,-760,653,-740,655,-743,658,-739,663,-727,673,-729,677,-733,681,-748,686,-769,689,-762,691,-773,698,-782,698,-790,702,-795,699,-813,697,-849,700,-871,703,-887,704,-895,708,-885,712,-899,712,-902,722,-894,731,-884,735,-858,738,-866,732],[-1004,738,-992,736,-974,738,-971,735,-981,730,-965,726,-967,717,-984,713,-993,714,-1000,717,-1025,725,-1025,728,-1004,727,-1015,734,-1004,738],[1436,732,1421,732,1400,733,1399,734,1408,738,1421,739,1435,735,1436,732],[-932,728,-943,720,-954,721,-960,729,-960,734,-955,739,-945,741,-924,741,-905,739,-920,730,-932,728],[-1205,714,-1231,709,-1236,713,-1259,719,-1256,722,-1248,730,-1239,737,-1249,743,-1215,744,-1201,742,-1176,742,-1166,739,-1155,735,-1168,732,-1192,725,-1205,718,-1205,714],[1507,751,1496,747,1480,748,1461,752,1464,755,1482,753,1507,751],[-936,750,-942,746,-956,747,-968,749,-963,754,-949,756,-940,753,-936,750],[1451,756,1443,748,1406,748,1390,746,1370,753,1375,759,1388,761,1415,761,1451,756],[-985,767,-977,763,-977,757,-982,750,-998,749,-1009,751,-1009,756,-1025,756,-1026,763,-1015,763,-1000,766,-986,766,-985,767],[-1082,762,-1078,758,-1069,760,-1059,760,-1057,755,-1063,750,-1097,749,-1122,744,-1137,744,-1139,747,-1118,752,-1163,750,-1177,752,-1163,762,-1154,765,-1126,761,-1108,755,-1091,755,-1105,764,-1096,768,-1086,767,-1082,762],[575,707,569,706,537,708,534,712,516,715,515,720,525,722,524,728,544,736,535,738,559,746,556,751,579,756,612,763,645,764,662,768,682,769,689,765,682,762,646,757,616,753,585,743,570,733,554,724,556,715,575,707],[-947,771,-936,768,-916,768,-907,765,-910,761,-898,758,-892,756,-878,756,-864,755,-848,757,-828,758,-811,757,-801,753,-798,749,-805,747,-819,744,-832,746,-861,744,-881,744,-898,745,-924,748,-928,754,-929,759,-939,763,-960,764,-971,768,-967,772,-947,771],[-1162,776,-1163,769,-1171,765,-1180,765,-1199,761,-1215,759,-1229,761,-1212,769,-1191,775,-1176,775,-1162,776],[-938,775,-943,775,-962,776,-964,778,-944,778,-937,776,-938,775],[-1102,777,-1121,774,-1135,777,-1127,781,-1113,782,-1099,780,-1102,777],[247,779,225,774,207,777,214,779,208,783,229,785,233,781,247,779],[-1097,786,-1109,784,-1125,784,-1125,786,-1115,789,-1110,788,-1097,786],[-958,781,-973,778,-981,781,-986,785,-986,789,-973,788,-968,788,-956,784,-958,781],[-1001,783,-997,779,-1013,780,-1029,783,-1052,784,-1042,787,-1054,789,-1055,793,-1035,792,-1008,788,-1001,783],[1051,783,994,779,1013,792,1021,793,1028,793,1054,787,1051,783],[183,797,215,790,190,786,185,778,176,776,171,768,159,768,138,774,147,777,132,780,112,789,104,797,132,800,137,797,151,797,155,800,170,801,183,797],[254,804,274,801,259,795,230,794,201,796,199,798,185,799,174,803,205,806,219,804,229,807,254,804],[511,805,498,804,489,803,488,802,476,800,465,802,471,806,448,806,468,808,483,808,485,805,491,808,500,809,515,807,511,805],[999,789,978,788,950,790,933,794,925,801,912,803,938,810,959,813,979,807,1002,798,999,789],[-870,797,-858,793,-872,790,-890,783,-908,782,-929,783,-940,788,-939,791,-931,794,-950,794,-961,797,-967,802,-960,806,-953,809,-943,810,-947,812,-924,813,-911,807,-894,805,-878,803,-870,797],[-685,831,-658,830,-637,829,-619,826,-619,824,-643,819,-668,817,-677,815,-655,815,-678,809,-695,806,-712,798,-732,796,-739,794,-769,793,-755,792,-762,790,-754,785,-763,782,-779,779,-784,775,-798,772,-796,770,-779,770,-779,768,-806,762,-832,765,-861,763,-876,764,-895,765,-896,770,-878,772,-883,779,-876,780,-850,775,-863,782,-880,784,-872,788,-854,790,-851,793,-865,797,-869,803,-842,802,-834,801,-818,805,-841,806,-876,805,-894,809,-902,813,-914,816,-916,819,-901,821,-889,821,-870,823,-855,827,-843,826,-832,823,-824,829,-811,830,-793,831,-763,832,-757,831,-728,832,-707,832,-685,831],[-271,835,-208,827,-227,823,-265,823,-319,822,-314,820,-279,821,-248,818,-229,821,-221,817,-232,812,-206,815,-158,819,-128,817,-122,813,-163,806,-168,803,-200,802,-177,801,-189,794,-197,788,-197,776,-185,770,-200,769,-217,766,-198,761,-196,752,-207,752,-194,743,-216,742,-204,738,-208,735,-222,733,-236,733,-223,726,-223,722,-243,726,-248,723,-234,721,-221,715,-218,707,-235,705,-243,709,-255,714,-252,708,-264,702,-237,702,-223,701,-250,693,-277,685,-307,681,-318,681,-328,677,-342,667,-364,660,-370,659,-384,657,-398,655,-407,648,-407,641,-412,635,-428,627,-424,619,-429,611,-434,601,-448,600,-463,609,-483,609,-492,614,-499,624,-516,636,-521,643,-523,652,-537,661,-533,668,-540,672,-530,684,-515,687,-511,691,-509,699,-520,696,-526,694,-535,693,-547,696,-548,703,-544,708,-534,708,-514,706,-531,712,-540,715,-550,714,-558,717,-547,726,-553,730,-561,737,-573,747,-586,751,-586,755,-613,761,-634,762,-661,761,-685,761,-697,764,-714,770,-688,773,-668,774,-710,776,-733,780,-732,784,-694,789,-657,794,-653,798,-680,801,-671,805,-637,812,-622,813,-626,818,-603,820,-572,822,-541,822,-530,819,-504,824,-480,821,-466,820,-445,817,-469,822,-468,826,-434,832,-399,832,-386,835,-351,836,-271,835]],"borders":[[403,-103,395,-109,384,-113,378,-113,375,-116,368,-116,365,-117,353,-114,346,-115,343,-102,339,-97,337,-94,328,-92,322,-89,316,-88,312,-86,307,-83,302,-71,296,-65,294,-59,295,-54,293,-45,298,-45,301,-41,305,-36,308,-34,307,-30,305,-28,305,-24,308,-23,308,-17,304,-11,308,-10,319,-10,339,-10,341,-11,377,-31,378,-37,392,-47],[-170,214,-170,214,-148,215,-146,219,-142,223,-139,237,-125,248,-120,260,-117,261,-114,269,-105,270,-102,269,-97,269,-94,271,-88,271,-88,277,-87,277,-87,276,-87,274,-87,259,-120,259,-119,234,-129,233,-131,228,-129,213,-168,213,-171,210],[-1305,548,-1300,553,-1300,559,-1317,566,-1327,577,-1334,584,-1343,589,-1349,593,-1355,598,-1365,595,-1375,589,-1383,596,-1390,600,-1400,603,-1410,603,-1410,660,-1410,697],[-671,451,-678,457,-678,471,-682,474,-689,472,-692,474,-700,467,-703,459,-707,455,-711,453,-714,453,-715,450,-733,450,-749,450,-753,448,-764,441,-765,440,-768,436,-777,436,-787,436,-792,435,-790,433,-789,430,-789,429,-802,424,-813,422,-824,417,-827,417,-830,418,-831,420,-831,421,-829,424,-824,430,-821,436,-823,444,-826,453,-836,458,-835,460,-836,461,-839,461,-841,463,-841,465,-843,464,-846,464,-845,465,-848,466,-849,469,-857,472,-865,476,-874,479,-884,483,-893,480,-896,480,-908,483,-916,481,-926,485,-936,486,-943,487,-946,488,-948,494,-952,494,-952,490,-972,490,-1007,490,-1041,490,-1070,490,-1101,490,-1130,490,-1160,490,-1170,490,-1200,490,-1228,490],[-971,259,-975,258,-982,261,-990,264,-993,268,-995,275,-1001,281,-1005,287,-1010,294,-1017,298,-1025,298,-1031,290,-1039,293,-1045,296,-1047,301,-1050,306,-1056,311,-1061,314,-1065,318,-1082,318,-1082,313,-1090,313,-1110,313,-1133,320,-1148,325,-1147,327,-1160,326,-1171,325],[491,464,486,466,487,471,481,477,473,477,465,484,470,492,468,494,476,505,486,499,487,506,508,517,523,517,545,510,557,506,568,510,584,511,596,505,599,508,613,508,616,513,600,520,609,524,607,527,617,530,610,537,614,540,652,544,657,546,682,550,691,554,709,552,712,541,722,544,735,540,734,535,744,535,769,545,765,542,778,534,800,509,806,514,819,508,834,511,839,509,844,503,851,501,855,497,868,498,874,492,866,485,858,485,857,475,852,470,832,473,825,455,819,453,800,449,809,432,802,429,803,424,796,425,791,429,777,430,760,430,756,429,742,433,736,431,735,425,718,428,712,427,710,423,704,421,691,414,686,407,683,407,680,411,667,412,665,420,660,420,661,430,649,437,632,436,620,435,611,444,602,448,587,455,585,456,559,450,560,413,555,413,548,420,541,423,529,421,525,418],[710,423,713,422,704,415,712,411,719,414,731,409,718,401,710,402,706,402,705,405,707,410,693,407,690,401,685,395,677,396,674,391,682,389,684,382,678,371,671,374,665,374,665,380,652,384,642,389,635,394,624,401,619,411,615,413,605,412,601,414,600,422,586,428,578,422,569,418,571,413,560,413],[1410,-91,1410,-59,1410,-26],[1250,-89,1251,-91,1251,-94],[1097,20,1098,13,1105,8,1112,10,1118,9,1124,14,1129,15,1138,12,1146,14,1151,28,1155,32,1159,43,1170,43,1179,41],[-670,-549,-676,-549,-686,-549,-686,-526],[-686,-523,-695,-521,-719,-520,-723,-514,-723,-507,-730,-507,-733,-504,-734,-493,-726,-489,-723,-482,-724,-477,-719,-469,-716,-456,-717,-450,-712,-448,-713,-444,-718,-442,-715,-438,-719,-434,-722,-423,-717,-421,-719,-408,-717,-398,-714,-389,-708,-386,-711,-376,-711,-367,-704,-360,-704,-352,-698,-342,-698,-333,-701,-331,-705,-314,-699,-303,-700,-294,-697,-285,-690,-275,-683,-269,-686,-265,-684,-262,-684,-245,-673,-240,-670,-230,-671,-227,-663,-218,-650,-221,-644,-228,-640,-220,-628,-220,-627,-222,-608,-239,-600,-240,-588,-248,-578,-252,-576,-256,-586,-271,-576,-274,-565,-275,-557,-274,-548,-266,-546,-257,-541,-255,-536,-261,-536,-269,-545,-275,-552,-279,-563,-289,-576,-302,-579,-310,-581,-320,-581,-330,-584,-333,-584,-339],[-704,-183,-699,-181,-696,-176,-691,-183,-690,-190,-684,-194,-688,-204,-682,-215,-678,-229,-671,-227],[307,-83,303,-82,290,-84,287,-85,284,-92,287,-96,285,-108,284,-118,286,-120,293,-124,296,-122,297,-133,289,-132,285,-127,282,-123,274,-121,272,-116,266,-119,258,-118,254,-113,248,-112,243,-113,243,-110,239,-109,235,-109,228,-110,224,-110,222,-111,222,-99,219,-95,218,-89,219,-83,217,-79,217,-73,205,-73,206,-69,201,-69,200,-71,194,-72,192,-77,190,-80,185,-78,181,-80,175,-81,171,-75,169,-72,166,-66,163,-59,134,-59,130,-60,127,-60,123,-61],[122,-58,124,-57,125,-52,126,-50,130,-48,133,-49,136,-45,141,-45,142,-48,146,-50,152,-43,158,-39,160,-35,160,-27,164,-17,169,-12,175,-7,176,-4,177,-1,178,3,178,9,179,17,181,24,184,29,185,35,185,42,189,47,195,50,203,47,209,43,217,42,224,40,227,46,228,47,233,46,244,51,248,49,251,49,253,52,257,53,264,52,270,51,274,52,280,44,284,43,287,45,292,44,297,46,300,42,308,35,308,23,312,22,309,18,305,16,301,11,299,6,298,-2,296,-6,296,-13,293,-16,293,-22,291,-23,290,-28,293,-33,293,-45],[416,-17,410,-9,410,28,419,39,421,42,428,43,437,50,450,50,478,80,485,88,489,95,489,100,489,110,489,114,489,114],[339,-10,339,1,342,5,347,12,350,19,346,31,345,36,340,43,346,48,353,55,358,53,358,48,362,44,369,44,381,36,384,36,387,36,389,35,396,34,399,38,408,43,412,39,419,39],[384,180,379,174,372,173,369,170,368,163,363,148,364,144,363,136,359,126,353,121,348,113,347,109,343,106,340,96,340,87,340,95,338,95,338,100,337,103,332,107,331,114,332,122,327,122,327,120,321,120,323,117,324,111,319,105,314,98,308,97,300,103,296,101,295,98,290,96,290,94,280,94,278,96,271,96,268,95,265,96,260,101,258,104,251,103,248,98,245,89,242,87,239,86,246,82,238,87,235,90,234,93,236,97,236,101,230,107,229,111,229,114,225,117,225,123,223,126,219,126,220,130,223,134,222,138,225,141,223,143,226,149,230,157,239,156,238,196,238,200,250,200,250,220,290,220,329,220,369,220],[229,111,222,110,217,106,210,95,201,90,191,91,188,90,189,86,184,83,180,79,167,75,165,77,163,78,161,75,153,74,154,77,151,84,150,88,145,90,140,95,142,100,146,99,149,100,155,100,149,109,150,116,149,122,145,129,146,133,140,134,140,140,135,144,140,157,152,166,153,179,157,200,159,204,155,207,155,210,151,213,149,229,159,234,198,215,238,196],[-717,197,-716,192,-717,188,-719,186,-717,183,-717,180],[213,552,223,550,228,549,226,546,227,543,209,543,197,544],[1308,422,1306,424,1306,429,1311,429,1313,441,1310,450,1319,453,1331,451,1338,461,1341,472,1345,476,1350,485,1334,482,1325,478,1310,478,1306,487,1294,494,1277,498,1273,507,1269,514,1266,518,1259,528,1251,532,1236,535,1222,534,1210,533,1202,528,1207,525,1207,520,1202,516,1193,506,1193,501,1179,495,1167,499,1155,498,1150,501,1144,502,1129,495,1116,494,1107,491,1094,493,1085,493,1079,498,1069,503,1059,504,1046,503,1037,501,1023,505,1021,513,1009,515,1000,516,989,520,978,510,982,504,973,497,958,500,948,500,941,505,931,505,922,508,907,503,888,495,878,493,874,492],[486,418,480,414,478,412,474,412,467,418,464,419,458,421,455,425,445,427,439,426,438,427,424,432,409,434,401,436,400,434],[382,471,383,475,388,478,397,479,399,482,397,488,401,493,401,496,386,499,380,499,374,504,366,502,354,506,354,508,350,512,342,513,341,516,344,518,338,523,327,522,324,523,322,521,318,521,315,527,313,531,315,532,323,531,327,534,324,536,317,538,318,540,314,542,308,548,310,551,309,556,299,558,294,557,292,559,282,562,279,568,278,572,273,575,277,578,274,587,281,593,280,595],[281,605,302,618,311,624,315,629,300,636,304,642,295,649,302,658,291,669,300,677,284,684,286,691,294,692,311,696],[334,460,337,462,344,460,347,460,349,458,350,457],[286,691,290,698,277,702,262,698,257,691,247,686,237,689,224,688,212,694,206,691,200,691,199,684,180,686,177,680,168,680,161,673,151,662,136,648,139,644,136,640,126,641,119,631,120,618,126,613,123,601,115,594,110,589],[163,-286,168,-281,172,-284,174,-288,178,-289,185,-290,190,-290,199,-285,199,-248,202,-249,208,-259,207,-265,209,-268,216,-267,221,-263,226,-260,228,-255,233,-253,237,-254,242,-257,250,-257,257,-255,258,-252,259,-247,265,-246,268,-242,271,-236,280,-228,294,-221,298,-221,303,-223,307,-222,312,-223,317,-237,319,-244,318,-255,318,-258,313,-257,310,-257,310,-260,307,-264,307,-267,313,-273,319,-272,321,-267,328,-267],[290,-290,285,-286,281,-289,275,-292,270,-299,278,-306,281,-305,283,-302,288,-301,290,-297,293,-293,290,-290],[-883,185,-885,185,-888,179,-890,180,-891,180,-891,178,-901,178,-910,178,-910,173,-915,173,-911,169,-907,167,-906,165,-904,164,-905,161,-917,161,-922,153,-921,151,-922,148,-922,145],[-576,-302,-570,-301,-560,-309,-556,-309,-546,-315,-538,-320,-532,-327,-536,-332,-534,-338],[-546,-257,-544,-252,-543,-246,-543,-240,-547,-238,-550,-240,-554,-240,-555,-236,-556,-227,-558,-224,-565,-221,-569,-223,-579,-221,-579,-207,-582,-202,-579,-200,-580,-194,-577,-190,-575,-182,-577,-176,-583,-173,-584,-169,-582,-163,-602,-163,-605,-151,-603,-151,-603,-146,-605,-144,-605,-138,-611,-135,-617,-135,-621,-132,-628,-130,-632,-126,-643,-125,-654,-116,-653,-109,-654,-105,-653,-98,-666,-99,-672,-103,-680,-107,-683,-110,-688,-110,-695,-110,-701,-111,-705,-110,-705,-95,-713,-101,-722,-101,-726,-95,-732,-95,-730,-90,-736,-84,-740,-75,-737,-73,-737,-69,-731,-66,-732,-61,-730,-57,-729,-53,-717,-46,-709,-44,-708,-43,-699,-43,-694,-16,-694,-11,-696,-5,-700,-2,-700,5,-695,7,-693,6,-692,10,-698,11,-698,17,-679,17,-675,20,-673,17,-671,11,-669,13,-663,7,-655,8,-654,11,-646,13,-642,15,-641,19,-634,22,-634,24,-643,25,-644,31,-644,38,-648,41,-646,41,-639,40,-631,38,-628,40,-621,42,-610,45,-606,49,-607,52,-602,52,-600,50,-601,46,-598,44,-595,40,-598,36,-600,28,-597,22,-596,18,-590,13,-585,13,-584,15,-581,15,-577,17,-573,19,-568,19,-565,19,-560,18,-559,20,-561,22,-560,25,-556,24,-551,25,-545,23,-541,21,-538,24,-536,23,-534,21,-529,21,-526,25,-522,32,-517,42],[-582,-202,-582,-199,-591,-194,-600,-193,-618,-196,-623,-205,-623,-211,-627,-222],[-696,-176,-690,-165,-694,-157,-692,-153,-693,-150,-689,-145,-689,-136,-689,-129,-687,-126,-695,-110],[-803,-34,-802,-38,-805,-41,-804,-44,-800,-43,-796,-45,-792,-50,-786,-45,-785,-39,-778,-30,-766,-26,-755,-16,-752,-9,-754,-2,-751,-1,-744,-5,-741,-10,-737,-13,-731,-23,-723,-24,-718,-22,-714,-23,-708,-23,-700,-27,-707,-37,-704,-38,-699,-43],[-754,-2,-758,1,-763,4,-766,3,-774,4,-777,8,-779,8,-789,14],[-779,72,-778,77,-774,76,-772,79,-775,85,-774,87],[-713,118,-720,116,-722,111,-726,108,-729,105,-730,97,-733,92,-728,91,-727,86,-724,84,-724,80,-725,76,-724,74,-722,73,-720,70,-707,71,-701,70,-694,61,-690,62,-683,62,-677,63,-673,61,-675,56,-677,52,-678,45,-676,38,-673,35,-673,33,-678,28,-674,26,-672,22,-669,13],[-830,82,-829,84,-828,86,-829,88,-827,89,-829,91,-829,95,-825,96],[-857,111,-856,112,-849,110,-847,111,-844,110,-842,108,-839,107,-837,109],[-873,130,-870,130,-869,133,-867,133,-868,138,-865,138,-863,138,-861,140,-858,138,-857,140,-855,141,-852,144,-851,146,-851,146,-849,148,-848,148,-846,147,-844,146,-842,147,-840,147,-836,149,-835,150,-831,150],[-878,134,-877,138,-879,139,-881,140,-885,138,-885,140,-888,141,-891,143,-894,144,-891,147,-892,149,-892,151,-887,153,-882,157],[-901,137,-901,139,-897,141,-895,142,-896,144,-894,144],[-891,178,-891,170,-892,159,-889,159],[-598,84,-606,78,-606,74,-603,70,-605,69,-612,67,-611,62,-614,60,-607,52],[-571,60,-573,51,-579,48,-579,46,-580,41,-576,33,-573,33,-571,28,-565,19],[-540,58,-545,49,-544,42,-540,36,-542,32,-543,27,-545,23],[25,511,27,508,31,508,36,504,43,499,48,500,57,495,59,494,62,495,67,492,81,490,76,483,75,476,72,474,67,475,68,473,60,467,60,463,65,464,68,460,68,457,71,453,67,450,70,443,76,441,74,437],[30,425,18,423,7,428,3,426,-15,430,-19,434],[294,-221,288,-216,280,-215,277,-209,277,-205,273,-204,262,-193,259,-187,256,-185,253,-177,264,-178,267,-180,270,-179,276,-173,285,-165,288,-164,289,-160,295,-156,303,-155,303,-159,312,-159,316,-161,319,-163,323,-164,328,-167,328,-180,327,-187,326,-194,328,-197,327,-203,325,-204,322,-211,312,-223],[199,-248,199,-218,209,-218,209,-183,217,-182,232,-179,236,-183,242,-179,245,-179,251,-177,253,-177],[117,-173,122,-171,128,-169,135,-170,141,-174,142,-174,183,-173,190,-178,214,-179,232,-175,240,-173,247,-174,251,-176,251,-177],[-165,161,-161,165,-156,164,-151,166,-146,166,-141,163,-134,160,-128,153,-122,146,-121,140,-119,134,-116,131,-115,128,-115,124,-117,124,-122,125,-123,124,-125,123,-132,126,-137,126,-155,126,-158,125,-161,125,-167,124],[-168,132,-159,131,-157,133,-155,133,-151,135,-147,133,-143,133,-138,135,-140,138,-144,136,-147,136,-151,139,-154,139,-156,136,-167,136],[-122,146,-118,148,-117,154,-113,154,-107,151,-101,153,-97,153,-95,155,-55,155,-53,162,-55,163,-60,206,-65,250,-49,250,-15,228,18,206,21,201,27,199,31,197,32,191,43,192,43,169,37,162,36,156,27,154,14,153,10,150,4,149,-3,149,-5,151,-11,150,-20,146,-22,142,-30,138,-31,135,-35,133,-40,135,-43,132,-44,125,-52,117,-52,114,-55,110,-54,104,-58,102,-60,101,-62,105,-65,104,-67,104,-68,101,-76,101,-79,103,-80,102,-83,105,-83,108,-84,109,-86,108,-86,111,-84,114,-88,118,-89,121,-91,123,-93,123,-96,122,-99,121,-102,118,-106,119,-109,122,-110,122,-113,121,-115,121,-115,124],[-87,274,-49,250],[19,61,16,68,17,91,15,93,14,98,11,102,8,105,9,110,12,111,14,115,19,116,22,119,25,122,28,122,36,117,36,113,38,107,36,103,37,101,32,94,29,91,27,85,27,79,27,63],[145,129,142,128,142,125,140,125,133,136,131,136,123,130,115,133,110,134,107,132,101,133,95,129,90,128,78,133,73,131,68,131,64,135,54,139,44,137,41,135,40,130,37,126,36,117],[22,119,22,126,10,129,10,133,4,140,3,144,4,149],[43,192,57,196,86,216,120,235,136,230,141,225,149,229],[142,125,146,121,145,119,144,116,136,108,133,102,132,96,130,94,128,87,122,83,121,78,118,74,117,70,111,66,105,71,101,70,95,65,92,64,88,55,85,48],[153,74,148,64,145,62,145,55,146,50,145,47,150,42,150,39,154,33,159,30,159,26,160,23,159,17,151,20,143,22,131,23,130,23,124,22,118,23,113,23,96,23],[11,59,8,63,6,69,5,74,7,83,5,87,4,95,4,102,0,107,0,110,9,110],[-29,50,-28,54,-32,63,-30,74,-26,82,-28,96,-30,104,-29,110,-12,110,-8,109,-4,111,0,110],[-54,104,-50,102,-48,98,-43,96,-40,99,-35,99,-28,96],[-77,44,-76,52,-75,53,-76,57,-80,61,-83,62,-86,65,-84,69,-85,74,-84,77,-83,77,-82,81,-83,83,-82,85,-78,86,-81,94,-83,98,-82,101,-80,102],[-84,77,-87,77,-89,73,-92,73,-94,75,-93,79,-98,85,-100,84,-102,84,-105,83,-105,87,-107,90,-106,93,-108,97,-111,100,-119,100,-122,99,-124,98,-126,96,-127,93,-132,89],[-151,110,-147,115,-144,115,-141,117,-139,117,-137,118,-138,121,-137,122,-137,126],[-114,68,-112,71,-111,74,-107,79,-102,84],[185,35,178,36,171,37,165,32,160,23],[246,82,251,78,251,75,258,70,262,65,265,59,272,56,274,52],[130,-48,126,-44,123,-46,119,-50],[111,-40,119,-34,115,-28,118,-25,125,-24,126,-19,131,-24,140,-25,143,-20,144,-13,143,-6,138,0,143,12,140,14,133,13,130,18,131,23],[95,10,98,11,113,11,113,23],[328,-92,332,-97,335,-105,333,-108,331,-116,333,-124,330,-128,327,-137,332,-140,302,-148,303,-155],[232,-175,226,-169,219,-161,219,-129,240,-129,239,-126,241,-122,239,-117,240,-112,239,-109],[346,-115,343,-123,346,-136,349,-136,353,-139,357,-146,358,-159,353,-161,350,-168,344,-162,343,-155,345,-150,345,-146,341,-144,338,-145,332,-140],[321,-267,320,-263,318,-258],[290,-28,296,-29,299,-23,305,-24],[351,331,355,331,356,333,358,333,358,329,357,327,357,327,355,324,352,325,350,319,352,318,350,316,349,314,354,315,354,311,349,295,348,298,343,312],[360,346,364,346,366,342,361,338,358,333],[355,324,355,318,354,315],[115,331,114,324,109,321,106,318,99,314,101,310,100,305,95,303,91,321,84,325,84,327,76,333,75,341,81,347,84,355,82,364,84,369],[-87,277,-87,288,-71,296,-61,297,-52,300,-49,305,-37,309,-36,316,-31,317,-26,321,-13,323,-11,327,-14,329,-17,339,-18,345,-22,352],[95,303,98,294,99,290,97,281,98,277,96,271,97,265,93,261,99,254,99,249,103,244,108,246,116,241,120,235],[357,327,368,323,388,334,392,322,390,320,370,315,380,305,377,303,375,300,367,299,365,295,361,292,350,294],[561,261,563,257],[564,249,559,249,558,243,560,241,555,239,555,235,552,231,552,227,550,225,520,230,516,240,516,242],[514,246,511,246,508,248],[484,286,477,285,475,290,466,291,473,301,480,300],[388,334,410,344,414,356,413,364,418,366,423,372,428,374,439,373,443,370,448,372,454,360,461,357,462,351,457,347,454,340,461,330,473,325,478,317,477,310,480,310,480,305,486,299],[466,291,447,292,419,312,404,319,392,322],[531,167,528,173,520,190,550,200,557,220,552,227],[1026,122,1023,134,1030,142,1043,144,1052,143,1060,139,1065,146,1074,142,1076,135,1075,123,1058,116,1062,110,1052,109,1043,105],[1021,62,1018,58,1012,57,1011,62,1003,66,1001,65],[986,99,990,110,996,119,992,128,992,133,991,138,984,146,982,151,985,153,989,162,985,168,979,176,974,184,978,186,983,197,990,198,995,202,1001,204,1005,201,1006,195,1013,195,1010,184,1011,175,1021,181,1024,179,1030,180,1032,183,1040,182,1047,174,1048,164,1056,156,1055,147,1052,143],[1001,204,1003,208,1012,214,1013,212,1018,212,1017,223,1022,225,1028,217,1032,208,1044,208,1048,199,1042,196,1039,193,1051,187,1059,175,1066,166,1073,159,1076,152,1074,142],[924,207,923,215,927,213,927,220,932,223,931,227,933,230,933,241,941,239,946,247,946,252,952,260,951,266,964,273,971,271,971,277,974,279,973,283,979,283,982,277,987,275,987,267,987,259,977,251,976,239,987,241,989,231,995,229,992,221,1000,217,1004,216,1011,218,1012,214],[1022,225,1027,227,1035,227,1045,228,1053,234,1058,230,1067,228,1066,222,1070,218,1080,216],[1284,386,1282,384,1278,383,1271,383,1267,378,1262,378,1262,377],[1243,399,1251,406,1262,411,1269,418,1273,415,1282,415,1281,420,1296,424,1300,430,1306,424],[1167,499,1162,491,1155,481,1157,477,1163,479,1173,477,1181,481,1189,477,1198,470,1197,467,1189,468,1174,467,1167,464,1160,457,1145,453,1135,448,1124,450,1119,451,1113,445,1117,441,1118,437,1111,434,1104,429,1092,425,1077,425,1061,421,1050,416,1045,419,1033,419,1018,425,1008,427,995,425,975,427,963,427,958,433,953,442,947,444,935,450,921,451,909,453,906,457,910,469,903,477,889,481,880,486,878,493],[927,220,921,236,919,236,917,230,912,235,915,241,919,241,924,250,918,251,909,251,899,253,898,260,894,260,886,264,882,258,889,252,883,249,881,245,887,242,885,236,889,229,890,221],[682,237,688,244,710,244,708,252,703,257,702,265,695,269,706,280,718,279,728,290,734,300,744,310,744,317,753,323,745,328,741,334,737,343,742,347,758,345,769,347,778,355,789,343,788,335,792,330,792,325,785,326,787,315,797,309,811,302,805,297,801,288,811,284,820,279,833,274,847,272,853,267,860,266,872,264,881,264,882,268,880,274,881,279,887,281,888,273,888,271,897,267,904,269,912,268,920,268,921,275,917,278,925,279,934,286,946,293,954,290,961,295,966,288,962,284,973,283],[888,273,895,280,900,283,907,281,913,280,917,278],[811,302,815,304,823,301,833,295,839,293,842,288,850,286,858,282,870,280,881,279],[615,251,619,262,633,268,632,272,628,274,627,283,618,287,614,293,609,298,625,293,635,295,641,293,643,296,650,295,663,299,664,307,669,313,677,313,678,316,686,317,689,316,693,319,693,325,697,331,703,334,699,340,709,340,712,343,711,347,716,352,715,357,713,361,718,365,729,367,741,368,746,370,752,371,759,367,762,359,778,355],[678,371,681,370,689,373,692,372,695,376,701,376,703,377,704,381,708,385,713,383,712,380,715,379,714,371,718,367,722,369,726,370,733,375,740,374,750,374,752,371],[609,298,618,307,617,314,609,315,609,322,605,330,610,335,605,337,608,344,612,356,622,353,630,354,632,359,640,360,645,363,647,371,656,373,657,377,662,374,665,374],[710,402,706,399,696,401,695,395,705,396,718,393,737,394,739,385,743,386,749,384,748,380,750,374],[803,424,801,421,785,416,782,412,769,411,765,404,755,406,748,404,738,399,740,397,737,394],[612,356,611,365,604,365,592,374,584,375,573,380,566,381,562,379,555,380,548,374,539,372],[448,372,442,380,444,383,441,394,448,397,450,393,455,389,461,387,465,388,477,395,481,396,484,393,480,388,486,383,489,383],[361,358,364,360,367,363,367,368,371,366,382,369,387,367,395,367,407,371,412,371,423,372],[461,387,457,393,457,395,453,395,450,397,448,397,444,400,437,403,438,407,436,411,450,412,452,410,456,408,454,406,459,402,456,399,460,396,465,395,465,388],[206,691,220,686,235,679,236,664,239,660],[318,521,309,520,306,518,306,513,302,514,293,514,290,516,286,514,282,516,275,516,263,518,253,519,246,519,240,516,235,516,235,520,232,525,238,527,238,531,235,535,235,539,244,539,255,543,258,548,266,552,265,556,271,558,282,562],[296,453,292,455,287,453,282,455,285,456,287,459,289,463,289,464,291,465,292,464,298,463,300,464,298,465,299,467,296,469,294,473,291,475,291,478,287,481,283,482,275,485,269,484,266,482,262,482,259,480,252,479,249,477,244,480,238,480,231,481,227,479,226,482,221,484,223,488,226,491,228,490,225,495,234,503,239,504,240,507,235,516],[226,491,216,495,209,493,204,494,198,492,193,496,189,494,189,495,184,500,176,500,176,504,169,505,167,502,162,504,162,507,155,508,150,511,146,517,147,521,144,526,141,530,144,532,141,538],[227,543,232,542,235,539],[227,479,221,477,216,470,210,463,202,461,196,462,188,459,185,458,176,460,169,464,166,465,164,468,162,469],[170,481,169,477,163,477,165,475,162,469,160,467,151,467,146,464,138,465,124,468,122,471,112,469,111,468,104,469,99,469,95,471,96,473,96,475,99,476,104,473,105,476,114,475,121,477,126,477,129,475,130,476,129,483,132,484,136,489,143,486,149,490,153,490,160,487,165,488,170,486,169,485,170,481,175,479,179,478,187,479,188,481,192,481,197,483,198,482,202,483,205,486,208,486,219,483,221,484],[282,455,281,459,282,464,281,468,276,474,272,478,269,481,266,482],[286,437,280,438,272,442,261,439,256,437,241,437,233,439,229,438,227,442,225,444,227,446,225,447,221,445,216,448,215,452,209,454,208,457,202,461],[211,560,222,563,239,563,249,564,250,562,255,561,265,556],[243,578,252,580,256,578,265,575,273,575],[150,511,146,510,143,511,141,509,133,507,130,505,122,503,124,500,125,495,130,493,136,489],[96,475,85,478,83,476,75,476],[62,495,62,499,60,501,62,508,60,519,66,519,68,522,71,531,69,535],[85,550,93,548,99,550],[280,420,271,421,261,418,261,413,252,412,245,416,237,413,230,413,229,420,224,423,225,425,224,426,226,429,230,432,225,436,224,440,227,442],[261,418,266,416,263,409,261,408],[202,396,206,401,207,404,210,406,210,408,217,409,221,412,226,411,228,413,230,413],[416,415,426,416,436,411],[194,419,193,422,197,427,198,425,201,426,203,423,205,422,206,419,205,415,206,411,210,408],[188,459,191,455,194,452,190,449,186,451,179,451,170,452,165,452,163,450,160,452,157,448,162,444,165,440,169,437,173,434,177,430,186,426,184,425],[137,455,144,455,146,456,149,455,153,455,153,457,157,458,158,462,166,465],[104,469,104,465,99,463,92,464,90,460,85,460,83,462,78,458,73,458,68,460],[57,495,58,501,60,501],[33,513,40,513,50,515,56,510,62,508],[-90,419,-87,421,-83,423,-80,418,-74,418,-73,419,-67,419,-64,414,-69,411,-69,403,-70,402,-71,397,-75,396,-71,390,-74,384,-70,381,-72,378,-75,374,-75,371],[-76,551,-74,546,-76,541,-70,541,-62,539],[138,465,137,460,139,456],[450,412,452,414,460,411,465,411,466,412,461,417,464,419],[1142,45,1147,40,1149,43,1153,43,1154,50,1155,54],[170,486,171,488,175,488,179,489,179,490,181,490,182,493,184,493,186,495,189,495],[431,127,428,125,424,125,420,129,416,135,412,138,409,141,400,145,393,145,391,147,385,145,379,150,376,142,364,144],[428,163,432,167,431,171,434,176,438,173,441,174,452,174,454,173,464,172,467,173,470,169,475,171,482,182,491,186,520,190],[340,351,339,351,337,350,335,350,335,350,335,351,334,352,332,352,329,351,327,351],[250,220,250,257,250,292,247,300,250,307,248,311,252,316],[353,55,347,66,342,68,341,72,336,77,330,78,333,84,338,84,340,87],[424,125,420,121,417,116,417,114,418,111,423,110,426,111,428,109,426,106,429,100,433,95,437,92,469,80,478,80],[431,115,428,109],[304,-11,298,-14,296,-13],[308,35,312,38,319,36,327,38,334,38,340,43],[190,449,194,449,191,444,196,440,195,436,192,435,190,434,187,432,186,426],[206,419,207,418,208,421,214,422,216,422,219,423,224,423],[216,422,215,423,217,424,218,427,216,427,214,429,213,429,211,431,210,431,208,433,206,432,205,429,203,428,203,429,200,431,196,432,195,434,192,435],[203,428,201,426]]};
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
    var D2R = Math.PI / 180;
    function rings(list) { return list.map(function (a) { var o = []; for (var i = 0; i < a.length; i += 2) o.push(vec(a[i + 1] / 10, a[i] / 10)); return o; }); }
    var LANDV = rings(GEO.land), BORDV = rings(GEO.borders), GRAT = [];
    var MW = 1440, MH = 720, MASK = null;
    (function () {
      var mc = document.createElement("canvas"); mc.width = MW; mc.height = MH;
      var mx = mc.getContext("2d"); if (!mx) return;
      mx.fillStyle = "#fff";
      GEO.land.forEach(function (a) {
        // unwrap longitudes across the antimeridian; rings that circle a pole are closed through the pole
        var pts = [], off = 0, latSum = 0;
        for (var i = 0; i < a.length; i += 2) {
          var lo = a[i] / 10, la = a[i + 1] / 10;
          if (i) { var prev = pts[pts.length - 1][0] - off; if (lo - prev > 180) off -= 360; else if (prev - lo > 180) off += 360; }
          pts.push([lo + off, la]); latSum += la;
        }
        if (Math.abs(off) > 180) { var pole = latSum < 0 ? -90 : 90; pts.push([pts[pts.length - 1][0], pole], [pts[0][0], pole]); }
        [-360, 0, 360].forEach(function (shift) {
          mx.beginPath();
          pts.forEach(function (p, k) { var X = (p[0] + shift + 180) * 4, Y = (90 - p[1]) * 4; if (k) mx.lineTo(X, Y); else mx.moveTo(X, Y); });
          mx.closePath(); mx.fill();
        });
      });
      var d = mx.getImageData(0, 0, MW, MH).data; MASK = new Uint8Array(MW * MH);
      for (var k = 0; k < MASK.length; k++) MASK[k] = d[k * 4 + 3];
    })();
    var landCv = document.createElement("canvas"), landKey = "";
    function renderLand() {
      var S = Math.max(2, Math.round(2 * R * Math.min(dpr, 1.5))), key = S + ":" + basis.c.map(function (x) { return x.toFixed(4); }).join(",");
      if (key === landKey || !MASK) return; landKey = key;
      landCv.width = S; landCv.height = S;
      var lx = landCv.getContext("2d"), img = lx.createImageData(S, S), px = img.data, h = S / 2, e = basis.e, n = basis.n, c = basis.c;
      for (var py = 0; py < S; py++) {
        var y = (h - py - 0.5) / h;
        for (var qx = 0; qx < S; qx++) {
          var x = (qx + 0.5 - h) / h, r2 = x * x + y * y; if (r2 >= 1) continue;
          var z = Math.sqrt(1 - r2), vx = x * e[0] + y * n[0] + z * c[0], vy = x * e[1] + y * n[1] + z * c[1], vz = x * e[2] + y * n[2] + z * c[2];
          var lat = Math.asin(vz) / D2R, lon = Math.atan2(vy, vx) / D2R;
          var mi = Math.min(MH - 1, Math.max(0, Math.floor((90 - lat) * 4))) * MW + Math.min(MW - 1, Math.max(0, Math.floor((lon + 180) * 4)));
          var m = MASK[mi]; if (!m) continue;
          var o = (py * S + qx) * 4, sh = 0.55 + 0.45 * z;
          px[o] = 255 * sh; px[o + 1] = 232 * sh; px[o + 2] = 196 * sh; px[o + 3] = m * (0.55 + 0.25 * z);
        }
      }
      lx.putImageData(img, 0, 0);
    }
    for (var gl = -60; gl <= 60; gl += 30) { var ring = []; for (var go = -180; go <= 180; go += 4) ring.push(vec(gl, go)); GRAT.push(ring); }
    for (var go2 = -180; go2 < 180; go2 += 30) { var mer = []; for (var gl2 = -84; gl2 <= 84; gl2 += 4) mer.push(vec(gl2, go2)); GRAT.push(mer); }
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
    var basis = { c: [1, 0, 0], e: [0, 1, 0], n: [0, 0, 1] };
    function setBasis(c) {
      var e = norm([-c[1], c[0], 0]); if (!isFinite(e[0])) e = [0, 1, 0];
      basis = { c: c, e: e, n: [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]] };
    }
    function pv(v) {
      var x = v[0] * basis.e[0] + v[1] * basis.e[1] + v[2] * basis.e[2], y = v[0] * basis.n[0] + v[1] * basis.n[1] + v[2] * basis.n[2], z = v[0] * basis.c[0] + v[1] * basis.c[1] + v[2] * basis.c[2];
      if (z < 0) { var l = Math.hypot(x, y) || 1; x /= l; y /= l; }
      return [cx + R * x, cy - R * y, z];
    }
    function traceRing(ring, close) {
      var any = false, first = true;
      for (var i = 0; i < ring.length; i++) {
        var q = pv(ring[i]); if (q[2] > 0) any = true;
        if (first) { ctx.moveTo(q[0], q[1]); first = false; } else ctx.lineTo(q[0], q[1]);
      }
      if (close) ctx.closePath();
      return any;
    }
    function strokeVisible(ring) {
      var prev = null;
      for (var i = 0; i < ring.length; i++) {
        var q = pv(ring[i]);
        if (q[2] > 0 && prev && prev[2] > 0) { ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); }
        prev = q;
      }
    }
    function proj(v) {
      var x = v[0] * basis.e[0] + v[1] * basis.e[1] + v[2] * basis.e[2], y = v[0] * basis.n[0] + v[1] * basis.n[1] + v[2] * basis.n[2], z = v[0] * basis.c[0] + v[1] * basis.c[1] + v[2] * basis.c[2];
      return [cx + R * x, cy - R * y, z];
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
      setCenter(c0); setBasis(c0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      // atmosphere glow
      var atm = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.22);
      atm.addColorStop(0, "rgba(243,210,147,.32)"); atm.addColorStop(0.35, "rgba(243,210,147,.10)"); atm.addColorStop(1, "rgba(243,210,147,0)");
      ctx.fillStyle = atm; ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, 7); ctx.fill();
      // ocean
      var oc = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
      oc.addColorStop(0, "#9A3A30"); oc.addColorStop(0.55, "#6E211B"); oc.addColorStop(1, "#3E110E");
      ctx.fillStyle = oc; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
      // graticule
      ctx.strokeStyle = "rgba(255,239,207,.08)"; ctx.lineWidth = 0.8; ctx.beginPath();
      GRAT.forEach(strokeVisible); ctx.stroke();
      // land
      renderLand(); ctx.drawImage(landCv, cx - R, cy - R, 2 * R, 2 * R);
      // country borders + coastline
      ctx.strokeStyle = "rgba(110,33,27,.55)"; ctx.lineWidth = 0.7; ctx.beginPath(); BORDV.forEach(strokeVisible); ctx.stroke();
      ctx.strokeStyle = "rgba(255,244,220,.85)"; ctx.lineWidth = 0.9; ctx.beginPath(); LANDV.forEach(strokeVisible); ctx.stroke();
      // lighting: soft highlight + dark limb
      var hl = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, 0, cx - R * 0.4, cy - R * 0.45, R * 1.1);
      hl.addColorStop(0, "rgba(255,240,215,.18)"); hl.addColorStop(1, "rgba(255,240,215,0)");
      ctx.fillStyle = hl; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      var lb = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
      lb.addColorStop(0, "rgba(30,8,6,0)"); lb.addColorStop(1, "rgba(30,8,6,.55)");
      ctx.fillStyle = lb; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      ctx.restore();
      ctx.strokeStyle = "rgba(243,210,147,.55)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      // route
      var p2 = REDUCE ? 1 : ease((now - tRoute) / 1400), N = 90, prev = null, path = [];
      // bow the route away from the globe centre so it reads as a flight arc
      var qA = proj(org), qB = proj(kl), chx = qB[0] - qA[0], chy = qB[1] - qA[1], chL = Math.hypot(chx, chy) || 1;
      var nx = -chy / chL, ny = chx / chL, mxp = (qA[0] + qB[0]) / 2 - cx, myp = (qA[1] + qB[1]) / 2 - cy;
      if (nx * mxp + ny * myp < 0 || (Math.hypot(mxp, myp) < 4 && ny > 0)) { nx = -nx; ny = -ny; }
      var bulge = Math.min(chL * 0.17, R * 0.26);
      ctx.lineWidth = 2.6; ctx.strokeStyle = "#F3D293"; ctx.shadowColor = "rgba(243,210,147,.8)"; ctx.shadowBlur = 8;
      for (var k = 0; k <= N; k++) {
        var tt = k / N; if (tt > p2) break;
        var v = slerp(org, kl, tt), bw = Math.sin(Math.PI * tt) * bulge, q2 = proj(v);
        q2 = [q2[0] + nx * bw, q2[1] + ny * bw, q2[2]];
        path.push(q2);
        if (prev && q2[2] > -0.05 && prev[2] > -0.05) { ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke(); }
        prev = q2;
      }
      ctx.shadowBlur = 0;
      // plane
      if (!REDUCE && p2 >= 1 && path.length > 2) {
        var f = ((now - tRoute - 1400) / 4600) % 1, fi = f * (path.length - 1), idx = Math.min(path.length - 2, Math.floor(fi)), a1 = path[idx], a2 = path[idx + 1], fr = fi - idx;
        if (a1[2] > 0) {
          var px0 = a1[0] + (a2[0] - a1[0]) * fr, py0 = a1[1] + (a2[1] - a1[1]) * fr, sc = 1.05 * (1 + 0.12 * Math.sin(Math.PI * f));
          ctx.save(); ctx.translate(px0, py0); ctx.rotate(Math.atan2(a2[1] - a1[1], a2[0] - a1[0])); ctx.scale(sc, sc);
          drawAirliner(ctx); ctx.restore();
        }
      }
      var qk = proj(kl), qo = proj(org), close = Math.hypot(qk[0] - qo[0], qk[1] - qo[1]) < 70;
      pin(qk, INTL() ? KUL.en : KUL.zh, true, now, false);
      pin(qo, INTL() ? cur[1] : cur[0], false, now, close);
    }
    // airliner silhouette in brand wine with a gold edge (top view, nose pointing to +x)
    function drawAirliner(g) {
      g.beginPath();
      g.moveTo(13, 0); g.bezierCurveTo(13, -1.4, 10.5, -1.5, 9, -1.5); g.lineTo(2.5, -1.5); g.lineTo(-4.5, -11.5); g.lineTo(-7, -11.5); g.lineTo(-3.2, -1.5); g.lineTo(-9, -1.4); g.lineTo(-12, -5); g.lineTo(-13.6, -5); g.lineTo(-12.2, -0.9);
      g.lineTo(-12.2, 0.9); g.lineTo(-13.6, 5); g.lineTo(-12, 5); g.lineTo(-9, 1.4); g.lineTo(-3.2, 1.5); g.lineTo(-7, 11.5); g.lineTo(-4.5, 11.5); g.lineTo(2.5, 1.5); g.lineTo(9, 1.5); g.bezierCurveTo(10.5, 1.5, 13, 1.4, 13, 0); g.closePath();
      g.fillStyle = "#7A2721"; g.shadowColor = "rgba(255,226,160,.95)"; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0;
      g.strokeStyle = "#F3D293"; g.lineWidth = 0.9; g.lineJoin = "round"; g.stroke();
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
      ["有條件批准信（Conditional Approval Letter）", "收到後 90 天內須完成貼簽"],
      ["護照正本・馬來西亞數位入境卡（MDAC）", "貼簽當天須攜帶所有人護照正本"],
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
        '<div class="stat"><b>50%</b><span>定存本金貼簽後可提領，用於購屋、教育、醫療</span></div>' +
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
          '<h3>定存提領</h3><p>完成貼簽後，憑收據或支出證明，最多可提領定存本金 50%，用於在馬來西亞購屋、教育、醫療及國內旅遊。</p></div>' +
        '<div class="card viz"><div class="viz-fig yr-fig"><div class="years">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<i style="--k:' + n + '"><em>' + n + "</em></i>"; }).join("") + '</div><div class="yr-cap"><span>10 年內不可出售</span><span class="up">可換購更高價值房產 ↗</span></div></div>' +
          '<h3>購屋規定</h3><p>所購房產 10 年內不可出售，但可換購價值更高的房產；可由主申請人與 MM2H 家屬共同持有。</p></div>' +
      "</div>" +
      '<div class="band mt-l"><div class="eyebrow">Aviera × MM2H</div><p style="margin:10px 0 0">Aviera 位於吉隆坡。以 MM2H 身分購買 Aviera，白銀與黃金須合約價 馬幣 100 萬以上、鉑金須 馬幣 200 萬以上（取類別門檻與吉隆坡外國人門檻之較高者）。單位合約價是否達標，請與業務確認。</p></div>' +
      '<h2 class="mt-l" id="mm-steps">申請流程</h2>' +
      '<ol class="steps mt">' +
        "<li><div><h3>準備文件・送件</h3><p>由 MM2H 代辦機構協助備齊文件，向 MM2H 一站式中心提出申請。</p></div></li>" +
        "<li><div><h3>審查</h3><p>所有申請皆經馬來西亞皇家警察安全審查。</p></div></li>" +
        "<li><div><h3>有條件批准</h3><p>收到有條件批准信（Conditional Approval Letter）後，90 天內須完成貼簽。</p></div></li>" +
        "<li><div><h3>來馬貼簽</h3><p>開立定存、購買醫療保險、指定醫院體檢、繳交保證金，攜護照正本辦理貼簽。</p></div></li>" +
        "<li><div><h3>取得准證</h3><p>依類別取得 5–20 年准證，每 5 年續簽；符合條件後依規定購屋。</p></div></li>" +
      "</ol>" +
      '<h2 class="mt-l" id="mm-docs">所需文件</h2>' +
      '<div class="grid g2 docs mt">' +
        '<div class="card"><div class="eyebrow">Step 1</div><h3>申請送件</h3><ol class="doclist">' + apply.map(function (d) { return "<li><b>" + d[0] + "</b><span>" + d[1] + "</span></li>"; }).join("") + "</ol></div>" +
        '<div class="card"><div class="eyebrow">Step 2</div><h3>貼簽階段（收到批准信後）</h3><ol class="doclist">' + endorse.map(function (d) { return "<li><b>" + d[0] + "</b><span>" + d[1] + "</span></li>"; }).join("") + "</ol></div>" +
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
      '<p class="lead">用手指拖曳就能 360° 環顧，雙指縮放看細節；' + (SC() ? "不用到现场，也能先走一趟自己的家。" : "人在台灣，也能先走一趟吉隆坡的家。") + '</p>' +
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
      '<div class="eyebrow">Taiwan Star Buy</div><h1>' + UNITS.length + ' 間精選單位</h1>' +
      '<p class="lead" style="font-size:16px">售價扣除 ' + Math.round(CFG.discount * 100) + '% 折扣即為淨價；' + (SC() ? "" : '台幣以 馬幣 1 元＝NT$' + fx + ' 參考換算。') + '點單位看戶型與完整試算。</p>' +
      '<div class="summary">' +
        '<div class="card stat"><b><span id="availN">' + avail + '</span> / ' + UNITS.length + '</b><span>目前可售</span></div>' +
        (NOTW() ? (function () {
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
        '<div class="chips"><span class="label">樓層</span>' + chip("zone", "all", "全部") + chip("zone", "low", "6–18 樓") + chip("zone", "high", "40 樓以上") + "</div>" +
        '<div class="chips"><span class="label">排序</span>' + chip("sort", "price", "價格") + chip("sort", "floor", "樓層") + "</div>" +
      "</div>" +
      '<div class="units" id="units">' + unitCards() + "</div>" +
      '<div class="toolbar mt-l">' +
        (NOTW() ? "" : '<label class="field">匯率 馬幣 1 元＝NT$ <input id="fxInput" type="number" step="0.01" min="1" value="' + fx + '"></label>') +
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
        '<div class="meta">' + u.type + "・" + (NOTW() ? u.sqft.toLocaleString("en-US") + " 平方呎" : u.ping + " 坪") + "・" + u.facing + "</div>" +
        '<div class="price"><s>' + rm(u.price) + "</s><b>" + rm(c.N) + "</b>" + (NOTW() ? "" : '<span class="ntd">' + wan(c.N) + "</span>") + "</div>" +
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
      '<p class="note mt-s">預估月租依銷售素材 ' + u.type.charAt(0) + ' 戶型（' + (SC() ? sqftOf(r.ping).toLocaleString("en-US") + " 平方呎" : r.ping + " 坪") + '）馬幣 ' + r.min.toLocaleString("en-US") + "–" + r.max.toLocaleString("en-US") +
        (Math.abs(u.ping - r.ping) > 1 ? "；本單位為 " + (SC() ? u.sqft.toLocaleString("en-US") + " 平方呎" : u.ping + " 坪") + "，實際租金可能不同" : "") +
        "。投報率＝年租金 ÷ 優惠後淨價（" + rm(c.N) + "）× 100%。" + (SC() ? "" : "台幣以 馬幣 1 元＝NT$" + fx + " 參考換算。") + "預估值，不代表保證收益。</p>") +
    "</div>";
  }
  function updateRentSim() {
    var box = $(".rentsim"), s = $("#rsSlider"); if (!box || !s) return;
    var rent = +s.value, net = +box.getAttribute("data-net"), mgmt = +box.getAttribute("data-mgmt");
    var yr = rent * 12;
    $("#rsRent").textContent = "馬幣 " + rent.toLocaleString("en-US");
    $("#rsYield").textContent = pct(yr / net);
    $("#rsYear").textContent = rm(yr);
    $("#rsYearNtd").textContent = NOTW() ? "" : ntd(yr);
    $("#rsNet").textContent = pct((yr - mgmt * 12) / net);
    $("#rsRentNtd").textContent = NOTW() ? "" : "約 NT$ " + ntdN(rent) + " / 月";
    $("#rsNetNtd").textContent = NOTW() ? "" : "年淨收約 NT$ " + ntdN(yr - mgmt * 12);
  }

  /* ---------- Aviera Skye key plan: where the unit sits on its floor (Units Plan key plans) ---------- */
  // Level 8–52 typical floor (18 units) and Level 6 (private-terrace units, east wing only). Coordinates in a 2000×1300 frame, north up.
  var KEY_TYP = [
    ["01", "D3", 1007, 228, 158, 284], ["02", "D1", 1165, 228, 155, 284], ["03", "D2", 1320, 228, 160, 284], ["03A", "D1", 1480, 228, 160, 284], ["05", "E2", 1640, 228, 218, 284],
    ["15", "E1", 245, 500, 222, 288], ["16", "D2", 467, 500, 161, 288], ["17", "D1", 628, 500, 157, 288], ["18", "D2", 785, 500, 160, 288],
    ["08", "D1", 1323, 560, 157, 285], ["07", "D2", 1480, 560, 160, 285], ["06", "E1", 1640, 560, 218, 285],
    ["13A", "E2", 245, 833, 222, 300], ["13", "D1", 467, 833, 163, 300], ["12", "D2", 630, 833, 157, 300], ["11", "D1", 787, 833, 160, 300], ["10", "D2", 947, 833, 158, 300], ["09", "E1", 1105, 833, 215, 300]
  ];
  var KEY_L6 = [
    ["01", "D7", 1007, 228, 158, 284], ["02", "D6", 1165, 228, 155, 284], ["03", "D7", 1320, 228, 160, 284], ["03A", "D6", 1480, 228, 160, 284], ["05", "E4", 1640, 228, 218, 284],
    ["08", "D4", 1323, 560, 157, 285], ["07", "D5", 1480, 560, 160, 285], ["06", "E3", 1640, 560, 218, 285]
  ];
  // Level 53A & 56: west wing only, renumbered 1–10 (Units Plan "Level 53A Rooftop Garden"); east wing roof = rooftop garden on 53A.
  var KEY_TOP = [
    ["7", "E1", 245, 500, 222, 288], ["8", "D2", 467, 500, 161, 288], ["9", "D1", 628, 500, 157, 288], ["10", "D2", 785, 500, 160, 288],
    ["6", "E2", 245, 833, 222, 300], ["5", "D1", 467, 833, 163, 300], ["3A", "D2", 630, 833, 157, 300], ["3", "D1", 787, 833, 160, 300], ["2", "D2", 947, 833, 158, 300], ["1", "E1", 1105, 833, 215, 300]
  ];
  function unitNo(id) { var n = id.split("-")[2] || ""; return /^\d$/.test(n) ? "0" + n : n; }
  function keyPlan(u) {
    var fl = floorLabel(u.u), fn = floorOf(u.u), l6 = fn === 6, top = fn > 53, no = top ? u.u.split("-")[2] : unitNo(u.u), cells = l6 ? KEY_L6 : top ? KEY_TOP : KEY_TYP;
    var core = '<rect x="945" y="515" width="85" height="273" class="kp-core"/><rect x="1103" y="560" width="220" height="228" class="kp-core"/>' +
      '<rect x="193" y="785" width="125" height="63" class="kp-core"/>' + (top ? "" : '<rect x="1785" y="497" width="127" height="66" class="kp-core"/>');
    var corr = '<rect x="245" y="788" width="1078" height="45" class="kp-corr"/>' + (top ? "" : '<rect x="1165" y="512" width="693" height="48" class="kp-corr"/>') + '<rect x="1030" y="515" width="73" height="273" class="kp-corr"/>';
    var west = l6 ? '<rect x="245" y="500" width="1078" height="633" class="kp-void"/><text x="784" y="830" class="kp-void-t">PODIUM</text>' : "";
    if (fl === "53A") west += '<path d="M1007 228 H1858 V845 H1323 V560 H1103 V512 H1007 Z" class="kp-garden"/><text x="1560" y="560" class="kp-void-t">ROOFTOP GARDEN</text>';
    var units = cells.map(function (c) {
      var on = c[0] === no, cx = c[2] + c[4] / 2, cy = c[3] + c[5] / 2;
      return '<g class="kp-u' + (on ? " on" : "") + '"><rect x="' + c[2] + '" y="' + c[3] + '" width="' + c[4] + '" height="' + c[5] + '"/>' +
        '<text x="' + cx + '" y="' + (cy - 14) + '" class="kp-type">' + c[1] + '</text><text x="' + cx + '" y="' + (cy + 52) + '" class="kp-no">' + c[0] + "</text></g>";
    }).join("");
    var hit = cells.some(function (c) { return c[0] === no; });
    return '<div class="keyplan mt">' +
      '<div class="kp-head"><span>Level ' + (l6 || top ? fl : "8 – 52") + "</span></div>" +
      '<svg viewBox="150 120 1800 1130" role="img" aria-label="' + u.u + ' 單位位置圖">' +
        '<text x="1030" y="170" class="kp-dir">北・公設景觀／吉隆坡城市</text><text x="1030" y="1225" class="kp-dir">南・孟沙南辦公大樓</text>' +
        '<g transform="translate(1835 1080)"><path d="M0 -70 L28 0 L0 -14 L-28 0 Z" class="kp-n"/><text x="0" y="60" class="kp-dir">N</text></g>' +
        west + corr + core + units +
      "</svg>" +
      (hit ? '<p class="kp-cap"><i></i>' + fl + " 樓・" + no + " 號單位（" + u.type + "）</p>" : "") +
    "</div>";
  }

  function unitSheet(id) {
    var u = UNITS.filter(function (x) { return x.u === id; })[0]; if (!u) return;
    var c = calc(u), t = TYPES[u.type] || {}, st = statuses[u.u] || "open";
    var p = "assets/plans/" + u.type + ".webp";
    function row(label, val, cls) { return "<tr" + (cls ? ' class="' + cls + '"' : "") + "><td>" + label + '</td><td class="num">' + (val < 0 ? "– " + rm(-val) : rm(val)) + "</td>" + (NOTW() ? "" : '<td class="num">' + (val < 0 ? "– " + ntd(-val) : ntd(val)) + "</td>") + "</tr>"; }
    openSheet(
      '<div class="eyebrow" id="sheetTitle">Star Buy・' + u.type + "</div>" +
      '<h1 style="color:var(--aura)">' + u.u + "</h1>" +
      '<p class="muted" style="margin:4px 0 0">' + u.type + "（" + (t.kind || "") + "）・" + u.sqft.toLocaleString("en-US") + (SC() ? " 平方呎・" : " 平方呎（約 " + u.ping + " 坪）・") + u.facing + "・" + floorLabel(u.u) + " 樓</p>" +
      '<div class="status-row mt">' +
        ["open:可售", "hold:保留", "sold:已售"].map(function (s) { var k = s.split(":"); return '<button class="chip" type="button" data-setstatus="' + k[0] + '" data-for="' + u.u + '" aria-pressed="' + (st === k[0]) + '">' + k[1] + "</button>"; }).join("") +
      "</div>" +
      (u.bumi ? '<p class="note" style="color:var(--warn)">內部備註：原始名單標示 BUMI，請先向開發商確認此單位是否開放外國人購買。</p>' : "") +
      '<div class="planview mt">' +
        '<div><div class="planimg" data-zoom="' + p + '"><img src="' + src(p) + '" alt="' + u.type + ' 戶型平面圖"></div>' + keyPlan(u) + "</div>" +
        "<div>" +
          "<h3>現金購屋試算</h3>" +
          '<div class="table-wrap"><table class="table mt-s"><thead><tr><th>項目</th><th class="num">馬幣</th>' + (NOTW() ? "" : '<th class="num">台幣</th>') + '</tr></thead><tbody>' +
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
            (SC() ? row("产权转让印花税（分级税率估算）", c.mot) :
            row("外國買家購屋核准相關費用", CFG.foreignConsentFee) +
            row("產權轉讓印花稅（合約價 " + Math.round(CFG.motRate * 100) + "%）", c.mot)) +
            row("房價＋費用合計", c.total, "total") +
          "</tbody></table></div>" +
          '<ul class="spec mt"><li><span>管理費＋維修基金</span><span>約 ' + rm2(Math.round(c.mgmt * 100) / 100) + " / 月</span></li><li><span>車位</span><span>" + (t.parking || "依車位配置表") + "</span></li></ul>" +
          rentSim(u, c) +
          '<p class="note mt-s">試算假設訂金已付、' + Math.round(CFG.discount * 100) + "% 折扣於簽約時全額抵扣。" + (SC() ? "" : "台幣按 馬幣 1 元＝NT$" + fx + " 參考換算，實際以馬幣計價及匯款時匯率為準。") + "價格、折扣、付款安排及費用以開發商與律師最終確認為準。</p>" +
        "</div>" +
      "</div>"
    );
    updateRentSim();
  }


  /* ---------- FX: hero floor scan (home) ---------- */
  var scanRaf = 0;
  function initHeroScan(root) {
    cancelAnimationFrame(scanRaf);
    var box = $(".hero-scan", root); if (!box) return;
    if (REDUCE) { box.remove(); return; }
    var dim = $(".hs-dim", box), cnt = $(".hs-count b", box), floors = 57, t0 = 0, dur = 2600, delay = 450;
    function step(now) {
      if (!box.isConnected) return;
      if (!t0) t0 = now;
      var p = Math.max(0, Math.min(1, (now - t0 - delay) / dur)), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      dim.style.height = ((1 - e) * 100).toFixed(2) + "%";
      cnt.textContent = Math.max(1, Math.round(e * floors));
      if (p < 1) scanRaf = requestAnimationFrame(step);
      else { box.classList.add("done"); setTimeout(function () { if (box.isConnected) box.remove(); }, 1400); }
    }
    scanRaf = requestAnimationFrame(step);
  }

  /* ---------- FX: 3D floor section (facilities) ---------- */
  // Facility levels exactly as the developer's Sales Kit (Elevation Plan, Facilities Plan, Rooftop Garden plans, CGI captions):
  // L3A Games Room · Podium L6 (27 facilities in 6 zones) · Aviera Flex L35 Rooftop Garden · Aviera Skye L53A Rooftop Garden.
  var ROOF_ITEMS = "都市社區農園、空中草坪、豪華露營區、空中 BBQ 休憩區、坡道通道。";
  var TOWER_LV = [
    { id: "3a", m3: { zone: "3a" }, tag: "3A", chip: "遊戲室", zh: "3A 樓・遊戲室 Games Room", text: "約 1,583 平方呎，桌球、撞球、棋藝桌與遊戲機。", img: "assets/img/games.jpg" },
    { id: "6", m3: { zone: "6" }, tag: "6", chip: "裙樓公設層", zh: "6 樓・裙樓公設層 Podium Facilities", text: "27 項公設、六大主題：社區交誼、工作空間、運動、水岸休閒、親子、綠意。含 40 公尺泳池、健身房、瑜珈室、共享辦公室、Podcast 錄音室與攀岩牆。", img: "assets/img/pool.jpg" },
    { id: "35", m3: { zone: "35" }, tag: "35", chip: "Flex 頂樓花園", zh: "35 樓・Aviera Flex 頂樓花園 Rooftop Garden", text: ROOF_ITEMS, img: "assets/img/rooftop.jpg" },
    { id: "53a", m3: { zone: "53a" }, tag: "53A", chip: "Skye 頂樓花園", zh: "53A 樓・Aviera Skye 頂樓花園 Rooftop Garden", text: ROOF_ITEMS, img: "assets/img/rooftop.jpg" }
  ];
  // Level bands on the official facade render (assets/img/facade.jpg, 2318×2576 px), measured on the render:
  // L3A on Skye podium; L6 = podium roof; Flex rooftop garden (trees visible) at y≈1245, x 775–915; Skye 53A rooftop garden (east block) at y≈590, x 1470–1535.
  var T3 = { h: 44, lv: { "3a": { y: 2236, x0: 1019, x1: 1532 }, "6": { y: 2113, x0: 550, x1: 1532 }, "35": { y: 1245, x0: 770, x1: 920, left: true }, "53a": { y: 590, x0: 1465, x1: 1540 } } };
  function towerBlock() {
    var bands = TOWER_LV.map(function (L, i) {
      var P = T3.lv[L.id], y = P.y, x0 = P.x0, x1 = P.x1, w = x1 - x0, lw = L.tag.length * 40 + 54, lx = P.left ? 420 : 1600;
      return '<g class="t3-band" data-lv="' + i + '">' +
        '<rect class="glow" x="' + x0 + '" y="' + (y - T3.h / 2) + '" width="' + w + '" height="' + T3.h + '" rx="6"/>' +
        '<line class="edge" x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '"/>' +
        (P.left ? '<path class="lead" d="M' + (x0 - 8) + " " + y + " H" + (lx + lw + 8) + '"/>' : '<path class="lead" d="M' + (x1 + 8) + " " + y + " H" + (lx - 14) + '"/>') +
        '<g class="lab" transform="translate(' + lx + " " + y + ')"><rect x="-6" y="-46" width="' + (L.tag.length * 40 + 54) + '" height="92" rx="46"/><text x="' + (L.tag.length * 20 + 21) + '" y="22" text-anchor="middle">' + L.tag + "</text></g></g>";
    }).join("");
    var scan = REDUCE ? "" : '<rect class="t3-scan" x="1009" width="533" height="10" y="2361"><animate attributeName="y" values="2361;200;2361" keyTimes="0;0.85;1" dur="7s" repeatCount="indefinite"/></rect>';
    return '<div class="luxe tower3d mt-l" data-reveal><div class="t3-grid">' +
      '<div class="t3-stage-wrap"><div class="t3-mode" role="group" aria-label="切換檢視"><button type="button" data-mode="3d" aria-pressed="true">3D 模型</button><button type="button" data-mode="photo" aria-pressed="false">外觀效果圖</button></div>' +
      '<div class="t3-stage m3" data-view="3d"><div class="m3-host"></div><span class="m3-hint">拖曳旋轉・雙指縮放</span></div>' +
      '<div class="t3-stage photo" data-view="photo" hidden><svg class="t3-svg" viewBox="380 130 1450 2300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Aviera 外觀與公設樓層：3A 遊戲室、6 樓裙樓公設層、Flex 35 樓與 Skye 53A 樓頂樓花園的位置">' +
        '<defs><linearGradient id="t3tint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A0E0B" stop-opacity=".42"/><stop offset=".6" stop-color="#5A1A15" stop-opacity=".18"/><stop offset="1" stop-color="#2A0806" stop-opacity=".6"/></linearGradient></defs>' +
        '<g class="t3-photo"><image href="' + src("assets/img/facade.jpg") + '" x="0" y="0" width="2318" height="2576" preserveAspectRatio="none"/></g>' +
        '<rect class="t3-tint" x="0" y="0" width="2318" height="2576" fill="url(#t3tint)"/>' +
        scan + bands +
      "</svg></div></div>" +
      '<div class="t3-side"><div class="eyebrow light">Vertical Living</div><h2>兩棟樓，四個公設樓層</h2>' +
        '<p class="muted-light">依開發商 Sales Kit 標示。點選樓層，看公設在哪一層。</p>' +
        '<div class="t3-chips">' + TOWER_LV.map(function (l, i) { return '<button type="button" data-lv="' + i + '" aria-pressed="' + (i === 1) + '"><b>' + l.tag + "</b>" + l.chip + "</button>"; }).join("") + "</div>" +
        '<div class="t3-card"></div>' +
        '<p class="note light">3D 模型依開發商核准建築圖（剖面與立面）及單位平面圖建立之量體示意，非實際外觀；外觀效果圖為藝術家構想。樓層編號依開發商資料。</p>' +
      "</div></div></div>";
  }
  var towerTimer = 0, towerModel = null;
  function webglOK() { try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { return false; } }
  function initTower3d(root) {
    clearInterval(towerTimer);
    if (towerModel) { towerModel.destroy(); towerModel = null; }
    var wrap = $(".tower3d", root); if (!wrap) return;
    var card = $(".t3-card", wrap), sel = 1, lastTouch = -1e9;
    function setMode(m) {
      $$(".t3-mode button", wrap).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false"); });
      $$(".t3-stage", wrap).forEach(function (s) { s.hidden = s.getAttribute("data-view") !== m; });
    }
    var can3d = window.AviModel && webglOK();
    function mount3d() {
      if (towerModel || !wrap.isConnected) return;
      var wp = document.getElementById("wipe"); if (wp && !wp.hidden) { setTimeout(mount3d, 200); return; } // never compete with the chapter transition
      towerModel = window.AviModel.mount($(".m3-host", wrap), { reduce: REDUCE, levels: TOWER_LV.map(function (l) { return { tag: l.tag, zone: l.m3.zone }; }), onPick: function (i) { lastTouch = Date.now(); show(i); } });
      towerModel.select(sel);
    }
    if (can3d) {
      // build the WebGL scene only once the block is on screen, after the chapter transition has finished
      if ("IntersectionObserver" in window) {
        var mio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { mio.disconnect(); setTimeout(mount3d, 120); } }, { rootMargin: "200px" });
        mio.observe(wrap);
      } else setTimeout(mount3d, 600);
    } else { setMode("photo"); var mb = $(".t3-mode", wrap); if (mb) mb.hidden = true; }
    wrap.addEventListener("click", function (e) { var b = e.target.closest(".t3-mode button"); if (b) setMode(b.getAttribute("data-mode")); });
    function show(i) {
      sel = i; var l = TOWER_LV[sel];
      card.innerHTML = '<img src="' + src(l.img) + '" alt=""><div><span class="tag">' + l.tag + "</span><h3>" + l.zh + "</h3><p>" + l.text + "</p></div>";
      card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
      $$(".t3-chips button", wrap).forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-lv") === sel ? "true" : "false"); });
      $$(".t3-band", wrap).forEach(function (g) { g.classList.toggle("on", +g.getAttribute("data-lv") === sel); });
      if (towerModel) towerModel.select(sel);
    }
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest(".t3-chips button, .t3-band"); if (!b) return;
      lastTouch = Date.now(); show(+b.getAttribute("data-lv"));
    });
    show(sel);
    if (!REDUCE) towerTimer = setInterval(function () {
      if (!wrap.isConnected) { clearInterval(towerTimer); return; }
      if (Date.now() - lastTouch > 9000) show((sel + 1) % TOWER_LV.length);
    }, 4200);
  }

  /* ---------- FX: payment schedule builds the tower (process) ---------- */
  function buildPayBlock() {
    var floors = "", wins = "";
    for (var f = 0; f < 18; f++) floors += '<rect class="bp-floor" data-from="2" style="--k:' + f + '" x="150" y="' + (300 - 14 * (f + 1)) + '" width="120" height="13" rx="1"/>';
    for (var r = 0; r < 18; r++) for (var c = 0; c < 5; c++) wins += '<rect class="bp-win" data-from="3" x="' + (158 + c * 22.5) + '" y="' + (303 - 14 * (r + 1)) + '" width="13" height="7" style="--k:' + ((r * 5 + c) % 23) + '"/>';
    var svg = '<svg class="bp-svg" viewBox="0 0 420 340" role="img" aria-label="工程進度示意：依付款階段逐步蓋起大樓">' +
      '<line class="bp-ground" x1="20" y1="302" x2="400" y2="302"/>' +
      '<g class="bp-crane" data-from="0" data-to="8"><path d="M300 302 V40 M300 40 H390 M300 40 H250 M300 40 L330 20 L390 40 M300 60 L330 20 M372 40 V110"/><rect x="364" y="110" width="16" height="10"/></g>' +
      '<rect class="bp-found" data-from="1" x="140" y="296" width="140" height="10"/>' +
      floors +
      '<g class="bp-wins">' + wins + "</g>" +
      '<path class="bp-roof" data-from="4" d="M146 48 H274 M156 48 V34 H264 V48 M200 34 V18 H220 V34"/>' +
      '<rect class="bp-skin" data-from="5" x="150" y="48" width="120" height="252"/>' +
      '<path class="bp-sewer" data-from="6" d="M40 318 H380"/><path class="bp-drain" data-from="7" d="M40 326 H380"/><path class="bp-road" data-from="8" d="M20 334 H400"/>' +
      '<g class="bp-key" data-from="9"><circle cx="350" cy="250" r="14"/><path d="M362 256 L392 274 M380 267 L386 260 M387 271 L392 265"/></g>' +
      '<g class="bp-doc" data-from="10"><rect x="60" y="220" width="40" height="52" rx="3"/><path d="M68 236 H92 M68 246 H92 M68 256 H84"/></g>' +
      '<g class="bp-chk" data-from="11"><circle cx="76" cy="186" r="11"/><path d="M70 186 L75 191 L83 181"/></g>' +
      '<g class="bp-chk" data-from="12"><circle cx="104" cy="186" r="11"/><path d="M98 186 L103 191 L111 181"/></g>' +
      "</svg>";
    return '<div class="buildpay mt" data-reveal>' +
      '<div class="bp-art">' + svg + "</div>" +
      '<div class="bp-info"><div class="bp-cum"><span>累計付款</span><b class="bp-pct">0%</b></div>' +
        '<div class="bp-stage"><span class="bp-no"></span><h3 class="bp-name"></h3><p class="bp-meta"></p></div>' +
        '<div class="bp-ctrl"><button type="button" class="btn small ghost bp-play" aria-pressed="true">暫停</button><span class="note">點下方表格任一階段可直接跳到該階段</span></div>' +
      "</div></div>";
  }
  var bpTimer = 0;
  function initBuildPay(root) {
    clearTimeout(bpTimer);
    var w = $(".buildpay", root); if (!w) return;
    var stage = -1, playing = !REDUCE, cumAt = [], c = 0, visible = false, shownPct = 0, pctRaf = 0;
    SCHED.forEach(function (s) { c += s[2]; cumAt.push(c); });
    var rows = $$(".paytable tbody tr", root), pctEl = $(".bp-pct", w), btn = $(".bp-play", w);
    function setPct(target) {
      cancelAnimationFrame(pctRaf); var from = shownPct, t0 = performance.now();
      (function step(now) { var p = Math.min(1, (now - t0) / 600), v = from + (target - from) * (1 - Math.pow(1 - p, 3)); shownPct = v; pctEl.textContent = (Math.round(v * 10) / 10) + "%"; if (p < 1) pctRaf = requestAnimationFrame(step); })(t0);
    }
    function show(i) {
      stage = i;
      $$("[data-from]", w).forEach(function (el) {
        var from = +el.getAttribute("data-from"), to = el.hasAttribute("data-to") ? +el.getAttribute("data-to") : 99;
        el.classList.toggle("on", i >= from && i <= to);
      });
      w.classList.toggle("lit", i >= 9);
      rows.forEach(function (r) { r.classList.toggle("now", +r.getAttribute("data-stage") === i); r.classList.toggle("done", +r.getAttribute("data-stage") < i); });
      var s = SCHED[Math.max(0, i)];
      $(".bp-no", w).textContent = i < 0 ? "" : s[0];
      $(".bp-name", w).textContent = i < 0 ? "" : s[1];
      $(".bp-meta", w).textContent = i < 0 ? "" : s[2] + "%・" + s[3];
      setPct(i < 0 ? 0 : cumAt[i]);
    }
    function tick() {
      clearTimeout(bpTimer);
      if (!w.isConnected) return;
      if (playing && visible) { show(stage >= SCHED.length - 1 ? -1 : stage + 1); }
      bpTimer = setTimeout(tick, stage === SCHED.length - 1 ? 3600 : stage < 0 ? 900 : 1500);
    }
    function setPlay(p) { playing = p; btn.setAttribute("aria-pressed", p ? "true" : "false"); btn.textContent = p ? "暫停" : "播放"; }
    btn.addEventListener("click", function () { setPlay(!playing); if (playing) tick(); });
    rows.forEach(function (r) { r.addEventListener("click", function () { setPlay(false); show(+r.getAttribute("data-stage")); }); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(w); else visible = true;
    if (REDUCE) { show(SCHED.length - 1); setPlay(false); } else show(-1);
    tick();
  }

  /* ---------- FX: scroll parallax on photos ---------- */
  var PLX = [], plxTick = 0;
  function initParallax(root) {
    PLX = REDUCE ? [] : $$(".hero-bg, .mood img, .tower img, .gallery figure img, .proj img", root).map(function (el) { el.classList.add("plx"); return { el: el, amp: el.classList.contains("hero-bg") ? 46 : 26 }; });
    runParallax();
  }
  function runParallax() {
    plxTick = 0; var vh = innerHeight;
    PLX.forEach(function (o) {
      var r = o.el.parentNode.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
      var c = (r.top + r.height / 2 - vh / 2) / vh;
      o.el.style.translate = "0 " + (-c * o.amp).toFixed(1) + "px";
    });
  }
  window.addEventListener("scroll", function () { if (PLX.length && !plxTick) plxTick = requestAnimationFrame(runParallax); }, { passive: true });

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
    $$(".section > h1, .section > h2, .section > .lead, .section > h3, .mood, .footprint, .ring-wrap, .band, .dist, .paybar, .table-wrap, .planview, .radar-wrap, .luxe-inner > h2, .hud-top h2, .lrt-head h2, .t3-side h2, .dev-strip, .tower, .mm2h-hero h1, .mh-lead", root).forEach(function (el) { el.setAttribute("data-reveal", ""); });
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
    if (!V[id] || ROUTES.some(function (r) { return r.id === id && r.hidden && r.hidden() && (r.team || r.id === "mm2h"); })) { id = "home"; if (location.hash && location.hash !== "#home") history.replaceState(null, "", "#home"); }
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
      initHeroScan(main);
      initTower3d(main);
      initBuildPay(main);
      initParallax(main);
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
  if (langBtn) langBtn.addEventListener("click", function (e) {
    var b = e.target.closest("[data-lang]"); if (!b || b.getAttribute("data-lang") === LANG) return;
    LANG = b.getAttribute("data-lang"); save("aviera_lang", LANG);
    var ov = $("#overlay"); if (ov && !ov.hidden && typeof closeSheet === "function") closeSheet();
    applyStaticLang();
    var keep = scrollY; firstRoute = true; route(); window.scrollTo(0, keep);
  });
  applyStaticLang();
  window.addEventListener("hashchange", route);
  route();
})();
