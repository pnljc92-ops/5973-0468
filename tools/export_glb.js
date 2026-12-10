// Export the 3D massing model to dist/aviera-3d.glb (and a preview PNG) from the built viewer.
// Run after `python3 build.py`:   node tools/export_glb.js
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium, if not already set up).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const HTML = path.join(ROOT, "dist/aviera-3d.html");
const GLB = path.join(ROOT, "dist/aviera-3d.glb");
const PNG = path.join(ROOT, "dist/aviera-3d.png");

(async () => {
  if (!fs.existsSync(HTML)) { console.error("dist/aviera-3d.html missing — run python3 build.py first"); process.exit(1); }
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1.5 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("file://" + HTML);
  await page.waitForFunction(() => window.AVI_VIEWER && window.aviExportGLB, null, { timeout: 30000 });

  const bytes = await page.evaluate(() => new Promise((res) => window.aviExportGLB((blob, buf) => res(Array.from(new Uint8Array(buf))))));
  fs.writeFileSync(GLB, Buffer.from(bytes));

  await page.evaluate(() => window.AVI_VIEWER.setAutoRotate(false));
  await page.waitForTimeout(1500);
  const dataUrl = await page.evaluate(() => window.AVI_VIEWER.snapshot());
  fs.writeFileSync(PNG, Buffer.from(dataUrl.split(",")[1], "base64"));

  await browser.close();
  if (errors.length) { console.error("page errors:", errors); process.exit(1); }
  console.log(`wrote dist/aviera-3d.glb (${(fs.statSync(GLB).size / 1e6).toFixed(2)} MB) and dist/aviera-3d.png`);
})();
