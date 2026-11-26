#!/usr/bin/env python3
"""把 index.html + assets/ 打包成單一檔案 dist/aviera-ipad.html（圖片內嵌，可離線開啟）。
用法：python3 build.py
"""
import base64, datetime, json, mimetypes, pathlib, re, zipfile
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "dist" / "aviera-ipad.html"


def data_uri(path: pathlib.Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or ("image/webp" if path.suffix == ".webp" else "application/octet-stream")
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def main() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "assets/style.css").read_text(encoding="utf-8")
    data_js = (ROOT / "assets/data.js").read_text(encoding="utf-8")
    app_js = (ROOT / "assets/app.js").read_text(encoding="utf-8")

    images = {}
    for folder in ("assets/img", "assets/plans", "assets/vr", "assets/logo", "assets/projects"):
        if not (ROOT / folder).is_dir():
            continue
        for p in sorted((ROOT / folder).iterdir()):
            if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".svg") and p.name != "apple-touch-icon.png":
                images[f"{folder}/{p.name}"] = data_uri(p)

    for path, uri in images.items():
        html = html.replace(f'src="{path}"', f'src="{uri}"')
    html = html.replace('<link rel="stylesheet" href="assets/style.css">', f"<style>\n{css}\n</style>")
    now = datetime.datetime.now(ZoneInfo("Asia/Taipei"))
    build = now.strftime("%Y-%m-%d %H:%M")
    bundle = (
        f"<script>window.AVIERA_BUILD = {json.dumps(build)};</script>\n"
        f"<script>\n{data_js}\n</script>\n"
        f"<script>window.AVIERA_IMAGES = {json.dumps(images)};</script>\n"
        f"<script>\n{app_js}\n</script>"
    )
    html = re.sub(r'<script src="assets/data.js"></script>\s*<script src="assets/app.js"></script>', lambda m: bundle, html)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    # ready-to-upload copy: a folder whose page is named index.html (Netlify Drop, GitHub Pages, any web host)
    site = ROOT / "dist" / "aviera-site"
    site.mkdir(exist_ok=True)
    vids = ROOT / "videos"
    if vids.is_dir():
        import shutil
        (site / "videos").mkdir(exist_ok=True)
        for v in vids.iterdir():
            if v.suffix.lower() in (".mp4", ".m4v", ".mov", ".webm"):
                shutil.copy2(v, site / "videos" / v.name)
    (site / "index.html").write_text(html, encoding="utf-8")
    icon = ROOT / "assets/logo/apple-touch-icon.png"
    if icon.exists():
        (site / "apple-touch-icon.png").write_bytes(icon.read_bytes())
    # versioned upload package: dist/aviera-site_YYYY-MM-DD_HHMM.zip (older packages are removed)
    for old_zip in (ROOT / "dist").glob("aviera-site*.zip"):
        old_zip.unlink()
    zpath = ROOT / "dist" / f"aviera-site_{now.strftime('%Y-%m-%d_%H%M')}.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(site.rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(site.parent))
    print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1024 / 1024:.1f} MB, {len(images)} images)")
    print(f"version {build} → {zpath.relative_to(ROOT)} ({zpath.stat().st_size / 1024 / 1024:.1f} MB)")


if __name__ == "__main__":
    main()
