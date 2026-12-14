# AVIERA 簡報網頁：原始碼交接說明

這份給接手的同事與她的 AI agent。目的：在這份原始碼的基礎上，做出一個**給客戶看的版本**，可以在本機開啟，也適合 Zoom 分享螢幕做簡報。

---

## 1. 這是什麼

一個純前端的單頁網站（HTML + CSS + 原生 JavaScript，沒有框架、沒有 npm 依賴），介紹 Aviera @ Bangsar South（吉隆坡孟沙南區，開發商 Tan & Tan／IGB 集團）。

- 語言：繁體中文為主，右下／左下有「中 / EN」切換，英文版完整翻譯，英文版不顯示新台幣、面積用 sq ft。
- 動態：章節轉場、數字跑動、3D 環形業務卡、3D 生活雷達、捷運路線動畫、可選出發城市的地球飛行圖等。
- 目前線上內部版：https://aviera-net.netlify.app （台灣團隊內部使用）。

## 2. 檔案結構

| 路徑 | 內容 |
|---|---|
| `index.html` | 頁面骨架（左側選單、主內容區、彈出視窗） |
| `assets/app.js` | 所有章節畫面與互動。路由表 `ROUTES`，每個章節是一個 `V.xxx` 函式回傳 HTML |
| `assets/data.js` | **可調整的資料**：`AVIERA_CONFIG`（匯率、折扣、費用、租金、影片、VR、說明會場次、密碼）、`AVIERA_UNITS`（Star Buy 40 間單位與價格）、`AVIERA_TYPES`（戶型）、`AVIERA_SCHEDULE`（工程進度付款表，依 HDA 附表 H） |
| `assets/i18n.js` | 英文翻譯字典（鍵是中文原文，數字以 `{n}` 代替） |
| `assets/style.css` | 全部樣式；品牌色在 `:root`（酒紅 `--aura: #7A2721`、金 `--gold`） |
| `assets/fonts/`、`assets/fonts.css` | 自架字型（Gilda Display、Outfit、Noto Serif TC 子集），可離線 |
| `assets/img/`、`plans/`、`logo/`、`projects/`、`igb/` | 效果圖、戶型圖、官方 Logo、開發商項目照片、IGB 業務照片 |
| `build.py` | 打包。`python3 build.py` 產生 `dist/aviera-ipad.html`（單一檔案、圖片與字型全內嵌，雙擊即可開）和 `dist/aviera-site/`（網站版） |
| `tools/fetch_fonts.py` | 新增中文字後重新抓字型子集（build 時若出現 “new Chinese characters” 警告就執行） |
| `netlify/functions/status.js` | 內部版「全團隊同步單位保留／已售」用的雲端函式；**客戶版不需要** |
| `README.md` | 更多細節（VR、影片、中英切換維護方式等） |

## 3. 怎麼跑

- 最快：`python3 build.py`，然後用 Chrome／Safari 直接開 `dist/aviera-ipad.html`。不需要網路（YouTube 影片與 360° VR 除外）。
- 開發時：在專案根目錄 `python3 -m http.server 8000`，開 http://localhost:8000 。
- 只需要 Python 3；`build.py` 只用標準函式庫。`tools/fetch_fonts.py` 需要網路連到 Google Fonts。

## 4. 做「客戶版」要改的地方（請 AI agent 依序處理）

這份是**內部銷售版**，含有不該給客戶看的內容。客戶版請：

1. **移除業務專區 Star Buy 40**
   - `assets/app.js` 的 `ROUTES` 刪掉 `{ id: "starbuy", ... }`，以及 `V.starbuy`、`unitSheet`、`rentSim`、同步相關函式（`syncPull`、`syncPush`、`startSync`、`stopSync`、`syncBadge`）。
   - `assets/data.js` 刪掉 `AVIERA_UNITS` 的單位價格清單和 `teamPin`（密碼），以及 `bumi` 內部備註。
   - 不要部署 `netlify/functions/`。
2. **淨價與折扣**：開發商廣告規範規定，淨價（扣折扣後價格）不可和項目資訊出現在同一則廣告。客戶版建議不顯示任何折扣後價格或單位價格；租賃市場頁的投報率是用折扣後淨價算的，請改為不含價格的寫法，或整段拿掉。
3. **開發商 Logo**：`data.js` 的 `showDeveloperLogo: true` 是因為內部使用才開。對外使用前請先向開發商確認；未獲准前設為 `false`。
4. **不可保證收益**：所有租金、投報率文字都要保留「預估、不代表保證收益」的說明。
5. **免責聲明**：保留首頁底部與「免責聲明」彈窗裡開發商的中英文免責聲明（含開發商執照、廣告許可編號），這是官方規定文字，不要改寫。
6. **說明會場次**：`data.js` 的 `events`（12/5 台中、12/6 台北）是台灣說明會用，客戶版依對象修改或移除首頁那行標籤。
7. **台幣換算**：中文版會顯示新台幣（`fxRate: 8`）。若客戶不是台灣人，可直接用英文版，或在中文版把 NT$ 拿掉（英文版的做法可參考 `INTL()` 判斷）。

## 5. Zoom 簡報的建議

- 用 `dist/aviera-ipad.html` 單一檔案開在電腦瀏覽器，全螢幕（F11 或 ⌃⌘F）後再分享畫面，最穩定，不靠網路。
- 適合簡報的章節順序：首頁 → 開發商 → 地段生活圈（捷運圖、生活雷達）→ 樓中樓戶型 → 公設 → 租賃市場 → 購屋流程 → 第二家園 MM2H → 常見問題。
- 動畫都會在捲到該區塊時才播放；Zoom 分享時建議放慢捲動。
- 若在 Zoom 上覺得字太小，可在 `style.css` 調大根字級，或用瀏覽器縮放 110–125%。

## 6. 資料來源與需注意的內容

- 項目資料來自開發商 Sales Kit、Taiwan 銷售簡報、開發商 FAQ（2026/11/14 版）、官方 HDA 附表 H 付款比例。
- MM2H 條件來自 Starlight MM2H〈MM2H Summary〉2024/11/27 與〈Document Checklist〉2025/03/01，對外使用前請以官方最新公告確認。
- 各州外國人購屋門檻（吉隆坡、雪蘭莪、檳城、柔佛）部分整理自公開資料，對外使用前請律師確認。
- 尚待開發商確認的事項：常見問題「交屋期限」目前寫 54 個月（Office Suite 合約），HDA 合約為簽約起 36 個月。
- 地圖資料：Natural Earth（公有領域，經 world-atlas 套件）。字型：Google Fonts（SIL Open Font License）。
