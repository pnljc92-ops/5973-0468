# AVIERA 台灣說明會 iPad 網頁

給台灣團隊在說明會、一對一洽談時用 iPad 向客戶介紹 Aviera Skye（孟沙南區）。

## 檔案

| 檔案 | 用途 |
|---|---|
| `dist/aviera-ipad.html` | **直接用這個**。單一檔案，圖片都已內嵌（約 3.3 MB） |
| `assets/data.js` | 要改價格、匯率、折扣、密碼、聯絡人、說明會場次，**只改這個檔** |
| `index.html`、`assets/` | 原始檔 |
| `build.py` | 改完資料後執行 `python3 build.py`，重新產生 `dist/aviera-ipad.html` |

## 章節

首頁｜開發商｜地段生活圈｜樓中樓戶型（D1–E4 戶型圖）｜360° VR 看房｜公設｜租賃市場｜購屋流程（含付款進度表、費用）｜常見問題｜說明會・聯絡｜**Star Buy 40（業務專區，需密碼）**

## 360° VR 看房

在 `assets/data.js` 的 `vrTours` 加入項目，改完執行 `python3 build.py`：

```js
vrTours: [
  // 開發商／3D 廠商的 VR 導覽網址（Kuula、Matterport、3DVista…），需要網路
  { title: "Skye E 戶型樣品屋", type: "E1", kind: "link", url: "https://…" },
  // 360° 全景照片：2:1 等距長方投影 JPG（建議 6000×3000 以內），放進 assets/vr/，內建檢視器、可離線
  { title: "6 樓泳池", kind: "pano", src: "assets/vr/pool.jpg", thumb: "assets/img/gym.jpg" }
]
```

- 全景照片可以用 360 相機（Insta360、Ricoh Theta 等）在樣品屋拍，匯出 2:1 的 JPG 即可。
- 操作：單指拖曳環顧、雙指縮放；開啟後會自動緩慢旋轉，手指一碰就停。
- VR 網址若被對方網站禁止內嵌（畫面空白），按「新分頁開啟」即可。
- `vrTours` 是空的時候，客戶看不到這個章節；業務專區解鎖後會看到設定提示。

## 影片導覽

影片不會內嵌進 HTML（檔案太大），而是放在網站資料夾裡一起上傳：

1. 把 MP4 放進專案的 `videos/` 資料夾（例：`videos/aviera-ad.mp4`）。
2. 在 `assets/data.js` 的 `videos` 填入：
   ```js
   videos: [
     { title: "Aviera 台灣廣告", src: "videos/aviera-ad.mp4", poster: "assets/img/living-e.jpg", vertical: true },
     { title: "樣板房導覽", youtube: "https://youtu.be/xxxxxxxxxxx" }
   ]
   ```
3. 執行 `python3 build.py`，影片會自動複製到 `dist/aviera-site/videos/`，再把整個 `aviera-site` 拖到 Netlify。

**影片匯出建議（iPad 上看不出差別）**：MP4（H.264 或 HEVC）、1080p、30fps、位元率 8–10 Mbps。1 分鐘約 60–75 MB。
- Mac：用 QuickTime 開啟 → 檔案 → 輸出為 → 1080p。
- HandBrake（免費）：預設選 “Fast 1080p30”，品質 RF 20。
- 直式影片（9:16）加上 `vertical: true`。

說明會現場網路不穩時，影片可能會緩衝，建議同時把影片存一份在 iPad「照片」裡備用。

## 業務專區

- 預設密碼 `2026`，請在 `assets/data.js` 的 `teamPin` 修改。這只是防止客戶誤觸，不是真正的資安保護，價格資料仍在檔案裡。
- 40 間單位可依系列、景觀、樓層篩選；點單位會顯示戶型圖與現金購屋試算（格式與繁體建議書一致）。
- 每間可標記「保留／已售」，標記只存在該台 iPad 的瀏覽器，不會同步。
- 匯率可在頁面底部臨時調整。

## 使用前請確認

1. **開發商廣告規範（2026/11/14）**：使用 AVIERA 名稱／標誌製作的新素材需事先取得開發商核准；淨價與項目資訊不可出現在同一則「廣告」中。這個網頁是業務一對一使用的工具，**請勿公開張貼連結或檔案**。
2. 名單中 B-6-2、B-40-2、B-46-2、B-46-9 在原始表單 Sheet2 標示 BUMI，需向開發商確認是否開放外國人購買（頁面上以橘點標示，僅業務專區可見）。
3. `contacts` 欄位目前是佔位文字，請填入台灣團隊的姓名、LINE、電話。
4. 試算假設：6% 折扣於簽約時全額抵扣、RM1＝NTD8、外國人 MOT 印花稅以合約價 8% 估算、外國人購屋核准費約 RM2,744.20（依繁體建議書）。

## 上線版（aviera-net.netlify.app）與離線

- `python3 build.py` 會產生兩種版本：
  - `dist/aviera-ipad.html`：單一檔案，所有圖片與字型內嵌（約 18 MB），可直接當檔案開啟。
  - `dist/aviera-site/`：上線用。首頁本身約 160 KB，圖片分開按需載入；含 `sw.js` 離線快取——iPad 有網路時完整打開一次（左下角出現「✓ 已可離線使用」），之後斷網也能瀏覽全部章節與圖片。VR、YouTube 與全團隊同步需要網路。
- 字型自架於 `assets/fonts/`（不再依賴 Google Fonts）。新增中文內容後如 build 出現「new Chinese characters」警告，執行 `python3 tools/fetch_fonts.py` 再 build。
- 全團隊單位狀態同步：`netlify/functions/status.js`（Netlify Functions + Blobs），寫入需業務專區密碼。

## 語言切換（繁 / 简 / EN）

- 左側選單底部（手機在頂部選單最右）有「繁 / 简 / EN」切換鈕，iPad 會記住上次的語言。
- 英文內容在 `assets/i18n.js`：鍵是中文原文（數字以 `{n}` 代替，`{0}`、`{1}` 可調順序），值是英文。英文模式下金額寫 RM，「萬」自動換成 k / M。
- 新增或修改中文文字後，英文版會顯示原中文；在英文模式打開頁面，於瀏覽器主控台查看 `window.__I18N_MISS` 即可列出尚未翻譯的句子，補進 `assets/i18n.js` 後執行 `python3 build.py`。
- **简（簡體，給馬來西亞本地華人）**：`assets/i18n-sc.js` 由 `python3 tools/make_sc.py` 產生（需 `pip install opencc-python-reimplemented`）：先把台灣用語換成馬來西亞用語（開發商→发展商、樓中樓→复式、平方呎→平方尺、公設→设施…，清單在 `tools/make_sc.py` 的 `MY_TERMS`），再繁轉簡。新增中文後重跑 `make_sc.py`、`tools/fetch_fonts.py`（會一併抓 Noto Serif SC 字型）、`build.py`。
- 简 模式只顯示馬幣與平方尺；不顯示台灣說明會、新台幣、坪、MM2H 章節；購屋流程與試算改為本地買家（無外國人購屋核准，印花稅依本地分級稅率估算）。這些在 `assets/app.js` 以 `SC()` 分支，文字直接寫簡體。

## 暫時收起 Star Buy

- `assets/data.js` 的 `hideStarBuy: true`：選單與頁面都不顯示，`#starbuy` 會回到首頁。改回 `false` 再 build、上線即恢復。
