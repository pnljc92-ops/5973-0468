// Client screenshots of Star Buy unit sheets: no status buttons, no internal notes (works while hideStarBuy is on).
// Usage (after python3 build.py):  node tools/client_shot.js zh B-10-9 [B-12-5 ...]   (zh = 繁體, sc = 简体)
// Writes screenshots/<unit>_<繁體|简体>.png (not committed: they carry prices; send one-to-one only).
const { chromium } = require("playwright");
const [lang, ...ids] = process.argv.slice(2);
const path = require("path"), fs = require("fs");
const ROOT = path.resolve(__dirname, ".."), OUT = path.join(ROOT, "screenshots"), PAGE = "file://" + path.join(ROOT, "dist/aviera-ipad.html");
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await ctx.addInitScript((l) => { try { localStorage.setItem("aviera_lang", JSON.stringify(l)); } catch (e) {} }, lang);
  await ctx.addInitScript(() => { let v; Object.defineProperty(window, "AVIERA_CONFIG", { configurable: true, get() { return v; }, set(x) { x.hideStarBuy = false; v = x; } }); });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(PAGE + "#starbuy"); await p.waitForTimeout(1500);
  await p.fill("#pinInput", "2026"); await p.press("#pinInput", "Enter"); await p.waitForTimeout(1500);
  for (const id of ids) {
    await p.click(`[data-unit="${id}"]`); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: `.overlay{position:static!important;background:none!important;display:block!important}
      .sheet{max-height:none!important;height:auto!important;overflow:visible!important;animation:none!important;margin:0 auto!important;border-radius:0!important;box-shadow:none!important}
      .sheet-close,.status-row,#sheetBody .flag{display:none!important} body>*:not(#overlay){display:none!important}` });
    await p.evaluate(() => document.querySelectorAll("#sheetBody p.note").forEach((n) => { if (/內部備註|BUMI/.test(n.textContent)) n.remove(); }));
    await p.waitForTimeout(600);
    const sheet = await p.$(".sheet"); const f = `${OUT}/${id}_${lang === "sc" ? "简体" : "繁體"}.png`;
    await sheet.screenshot({ path: f });
    const txt = await p.$eval("#sheetBody", (e) => e.innerText);
    console.log(f, "| internal note left:", /內部備註|BUMI|保留|已售/.test(txt));
    await p.goto(PAGE + "#starbuy"); await p.waitForTimeout(1500);
  }
  console.log("errors", errs); await b.close();
})();
