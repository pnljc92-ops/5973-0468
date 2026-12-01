# Motion graphics (MG) for property videos — with HyperFrames

MG = 会动的图文包装: price cards, maps, selling-point lists, end cards. They are
what make a talking-head property video read as professional, and they let a
viewer get the price / location / offer without sound (most people scroll muted).

Build them with the official **HyperFrames skill** (`/hyperframes`; load it and follow
its contract, work loop and `references/overlays.md`). This file only adds what is
specific to property videos and to dropping the result into 剪映.

## Output contract (so the card works as an overlay)

- One HyperFrames project per card, under the job's `mg/` folder
  (`mg/price/`, `mg/map/`, ...). Small projects render fast and are easy to redo.
- Root size = the video's canvas (1080×1920 竖屏 / 1920×1080 横屏), `fps` 30.
- **Transparent background**: `html, body { background: transparent; }`, nothing
  full-screen opaque unless it is a full-screen card on purpose.
- Render: `npx hyperframes render --format mov -o ../price.mov` → ProRes 4444
  with alpha. 剪映 and `render_preview.py` both keep the transparency.
  Use `--quality draft` while iterating, default (`looks`) for the real one.
- Length 3–5 s: enter (0.3–0.6 s), hold long enough to read (≥ 1.5 s for a
  price; ~0.25 s per Chinese character for longer text), exit (0.3–0.4 s).
- Fonts: `Noto Sans SC` (简体) / `Noto Sans TC` (繁体, 台湾) resolve automatically.
- Put the card in the plan's `overlays` with its `at` time.

## Placement (竖屏 1080×1920)

Safe zone for cards: x 90–990, y 350–1200 px. The subtitle band (≈1350–1600 px)
and the platform UI (top ~230 px, bottom ~380 px) stay clear. If a card must go
low, set `"subtitles": false` on the main clip underneath for those seconds.
横屏: keep cards in the left or right third so the speaker's face stays visible.

## The property card set

Make only the cards the video needs; a 30 s video usually has 2–3.

| Card | Content | When |
|---|---|---|
| 钩子标题 Hook | 1 line, ≤ 12 字, big | first 0–2 s |
| 价格/优惠 Price | label (售价/月供), big number (RM 588K 起 / NT$ 1,288 万), one sub-line (首期 0%、送家私) | when the speaker says the price |
| 地段地图 Map | project pin + 2–4 places with walking/driving minutes (MRT 5 分钟、Mid Valley 10 分钟); a line draws from the pin to each | when location is talked about |
| 卖点列表 USPs | 3–5 short items that pop in one by one | middle |
| 户型/面积 Layout | size (1,050 sq ft / 32 坪), rooms (3房2卫), arrow callouts on a floor plan image | over a floor-plan photo |
| 片尾 CTA | brand logo, phone, WhatsApp, "私讯了解更多" | last 2–3 s, may be full-screen opaque |

Sources for the content: the person's brief, the transcript (what the speaker
actually says, so the card appears in sync), and when available the output of the
`property-location-analysis` skill for the map. Never invent prices, distances or
offers: ask if they are not given.

## Brand

Read `brand` from config (`config.py show`): primary/secondary colours, logo path,
phone, WhatsApp. Use them as CSS variables so a later brand change is one edit.
No brand set yet → neutral navy `#1E2A38` + gold `#C8A45C`, and ask once whether
they want to save their own.

## Market wording

- 马来西亚: RM, sq ft, 首期 / 月供, MRT/LRT, "freehold / leasehold", 华语夹英文 is natural.
- 台湾: NT$, 坪, 总价 / 单价, 捷运, 繁体字 (`subtitle_script: t`, `Noto Sans TC`).
