/* =========================================================
   AVIERA 台灣說明會 iPad 網頁 — 資料檔
   要改價格、匯率、折扣、聯絡方式，只需要改這個檔案。
   來源：AVIERA TAIWAN STARBUY LIST（04/12 分頁）、Sales Kit、
        FAQ 20102026、e-Brochure (Skye)、Estimated Progressive Schedule
   ========================================================= */

window.AVIERA_CONFIG = {
  // 參考匯率：RM1 = NTD ?（與繁體建議書一致）
  fxRate: 8,
  // 暫時收起 Star Buy：true＝選單和頁面都不顯示（誰都看不到，也打不開 #starbuy）；改回 false 即恢復
  hideStarBuy: true,
  // Star Buy 折扣（簽約時全額抵扣）
  discount: 0.06,
  // 訂金（RM）
  bookingFee: 10000,
  // 外國買家產權轉讓印花稅（MOT），依建議書以買賣合約價 8% 估算
  motRate: 0.08,
  // 買賣合約代墊費用（RM）
  spaDisbursement: 600,
  // 外國買家購屋核准相關費用（RM，約）
  foreignConsentFee: 2744.2,
  // 管理費＋維修基金（RM / 平方呎 / 月）
  serviceChargePsf: 0.48,
  // 開發商 Tan & Tan（IGB）logo 是否顯示
  // ⚠ 開發商《Advertising & Marketing Guideline》(2026/11/14)：
  //   "Developer logos are strictly prohibited in all advertisements and marketing materials."
  //   本頁僅供內部業務於 iPad 使用（2026/11/25 決定開啟）。若連結對外公開，請先取得開發商同意。
  showDeveloperLogo: true,
  // 預估月租（來源：Aviera 銷售素材_台灣.pdf 第 24 頁「樓中樓租賃市場」）
  rent: {
    D: { min: 5000, max: 5500, ping: 26.8 },
    E: { min: 6500, max: 7500, ping: 37.6 }
  },
  rentComps: [
    { name: "Novum", ping: 27.7, rent: 5000, kind: "刊登開價" },
    { name: "Laurel Residence", ping: 25.4, rent: 5500, kind: "刊登開價" },
    { name: "Bangsar Hill Park", ping: 37.8, rent: 6500, kind: "刊登開價" },
    { name: "Bangsar Hill Park", ping: 37.8, rent: 7500, kind: "企業租賃成交報導" }
  ],
  rentSource: "引用 iProperty 2026 年 9–11 月刊登資料、EdgeProp 2026 年 7 月企業租賃報導。依原研究整理，非即時行情。",
  // 業務專區密碼（只是防止客戶誤觸，不是安全保護）
  teamPin: "2026",
  // 台灣團隊聯絡方式 —— 請自行填入
  contacts: [
    { name: "（業務姓名）", role: "Starlight 台灣團隊", line: "（LINE ID）", phone: "（電話）" }
  ],
  // 360° VR 看房 —— 兩種方式擇一或並用：
  //   kind: "link"  → 開發商／3D 廠商提供的 VR 導覽網址（Kuula、Matterport、3DVista…），需要網路
  //   kind: "pano"  → 360° 全景照片（2:1 等距長方投影 JPG），放進 assets/vr/，內建檢視器，可離線
  //   thumb（選填）：封面圖路徑
  // 例：
  //   { title: "Skye E 戶型樣品屋", type: "E1", kind: "link", url: "https://…" },
  //   { title: "6 樓泳池", kind: "pano", src: "assets/vr/pool.jpg" },
  // 沒有填任何項目時，客戶看不到這個章節（只有業務專區解鎖後會看到設定提示）。
  // 影片導覽 —— 兩種來源擇一：
  //   src:     MP4 檔，放在網站資料夾的 videos/ 裡（例：videos/aviera-ad.mp4）。上傳 Netlify 時一起拖上去。
  //   youtube: YouTube 網址（建議設「不公開」），需要網路。
  //   poster（選填）：影片封面圖；vertical: true 代表直式影片（9:16）
  // 例：
  //   { title: "Aviera 台灣廣告", src: "videos/aviera-ad.mp4", poster: "assets/img/living-e.jpg", vertical: true },
  //   { title: "樣板房導覽", youtube: "https://youtu.be/xxxxxxxxxxx" },
  // 沒有填任何項目時，客戶看不到這個章節。
  videos: [
    { title: "Aviera 影片導覽", youtube: "https://youtu.be/HBRpcPN8b-Y", poster: "assets/img/facade.jpg" }
  ],
  vrTours: [
    { title: "Aviera 360° VR 導覽", kind: "link", url: "https://360vr.my/aviera/", thumb: "assets/img/living-e.jpg" }
  ],
  // 說明會場次
  events: [
    { date: "2026/12/5（六）", city: "台中" },
    { date: "2026/12/6（日）", city: "台北" }
  ]
};

/* Star Buy 單位（45 間：04/12 名單 40 間＋Sheet2 頂樓層 B-53A-1、B-56-1、B-56-7、B-53A-5、B-56-5）
   u: 單位  sqft: 平方呎  ping: 坪  type: 戶型  price: 售價（RM）
   facing: 朝向  bumi: 名單 Sheet2 標示為 BUMI（土著保留），需確認是否開放外國人購買 */
window.AVIERA_UNITS = [
  { u: "B-6-1",   sqft: 1168, ping: 32.83, type: "D7", price: 1363000, facing: "北・公設景觀" },
  { u: "B-6-2",   sqft: 1168, ping: 32.83, type: "D6", price: 1363000, facing: "北・公設景觀", bumi: true },
  { u: "B-6-7",   sqft: 1107, ping: 31.11, type: "D5", price: 1244000, facing: "南・孟沙南區" },
  { u: "B-6-8",   sqft: 1107, ping: 31.11, type: "D4", price: 1256000, facing: "南・孟沙南區" },
  { u: "B-8-2",   sqft: 954,  ping: 26.81, type: "D1", price: 1059000, facing: "北・公設景觀" },
  { u: "B-8-3",   sqft: 954,  ping: 26.81, type: "D2", price: 1059000, facing: "北・公設景觀" },
  { u: "B-10-3",  sqft: 954,  ping: 26.81, type: "D2", price: 1043000, facing: "北・公設景觀" },
  { u: "B-10-16", sqft: 954,  ping: 26.81, type: "D2", price: 1043000, facing: "北・公設景觀" },
  { u: "B-10-17", sqft: 954,  ping: 26.81, type: "D1", price: 1043000, facing: "北・公設景觀" },
  { u: "B-12-2",  sqft: 954,  ping: 26.81, type: "D1", price: 1046000, facing: "北・公設景觀" },
  { u: "B-12-16", sqft: 954,  ping: 26.81, type: "D2", price: 1046000, facing: "北・公設景觀" },
  { u: "B-16-2",  sqft: 954,  ping: 26.81, type: "D1", price: 1050000, facing: "北・公設景觀" },
  { u: "B-16-17", sqft: 954,  ping: 26.81, type: "D1", price: 1050000, facing: "北・公設景觀" },
  { u: "B-18-2",  sqft: 954,  ping: 26.81, type: "D1", price: 1065000, facing: "北・公設景觀" },
  { u: "B-18-3",  sqft: 954,  ping: 26.81, type: "D2", price: 1065000, facing: "北・公設景觀" },
  { u: "B-18-16", sqft: 954,  ping: 26.81, type: "D2", price: 1065000, facing: "北・公設景觀" },
  { u: "B-18-17", sqft: 954,  ping: 26.81, type: "D1", price: 1065000, facing: "北・公設景觀" },
  { u: "B-40-1",  sqft: 954,  ping: 26.81, type: "D3", price: 1114000, facing: "北・城市景觀" },
  { u: "B-40-2",  sqft: 954,  ping: 26.81, type: "D1", price: 1114000, facing: "北・城市景觀", bumi: true },
  { u: "B-46-2",  sqft: 954,  ping: 26.81, type: "D1", price: 1121000, facing: "北・城市景觀", bumi: true },
  { u: "B-46-3",  sqft: 954,  ping: 26.81, type: "D2", price: 1121000, facing: "北・城市景觀" },
  { u: "B-50-2",  sqft: 954,  ping: 26.81, type: "D1", price: 1126000, facing: "北・城市景觀" },
  { u: "B-50-3",  sqft: 954,  ping: 26.81, type: "D2", price: 1126000, facing: "北・城市景觀" },
  { u: "B-50-16", sqft: 954,  ping: 26.81, type: "D2", price: 1126000, facing: "北・城市景觀" },
  { u: "B-50-17", sqft: 954,  ping: 26.81, type: "D1", price: 1126000, facing: "北・城市景觀" },
  { u: "B-52-16", sqft: 954,  ping: 26.81, type: "D2", price: 1128000, facing: "北・城市景觀" },
  { u: "B-52-17", sqft: 954,  ping: 26.81, type: "D1", price: 1128000, facing: "北・城市景觀" },
  { u: "B-6-5",   sqft: 1625, ping: 45.67, type: "E4", price: 1846000, facing: "北・公設景觀" },
  { u: "B-10-9",  sqft: 1338, ping: 37.61, type: "E1", price: 1384000, facing: "南・孟沙南區" },
  { u: "B-10-15", sqft: 1338, ping: 37.61, type: "E1", price: 1431000, facing: "北・公設景觀" },
  { u: "B-12-5",  sqft: 1338, ping: 37.61, type: "E2", price: 1434000, facing: "北・城市景觀" },
  { u: "B-12-15", sqft: 1338, ping: 37.61, type: "E1", price: 1434000, facing: "北・公設景觀" },
  { u: "B-40-5",  sqft: 1338, ping: 37.61, type: "E2", price: 1526000, facing: "北・城市景觀" },
  { u: "B-42-15", sqft: 1338, ping: 37.61, type: "E1", price: 1528000, facing: "北・城市景觀" },
  { u: "B-42-5",  sqft: 1338, ping: 37.61, type: "E2", price: 1528000, facing: "北・城市景觀" },
  { u: "B-46-9",  sqft: 1338, ping: 37.61, type: "E1", price: 1533000, facing: "南・孟沙南區", bumi: true },
  { u: "B-52-5",  sqft: 1338, ping: 37.61, type: "E2", price: 1540000, facing: "北・城市景觀" },
  { u: "B-50-6",  sqft: 1338, ping: 37.61, type: "E1", price: 1537000, facing: "南・孟沙南區" },
  { u: "B-50-9",  sqft: 1338, ping: 37.61, type: "E1", price: 1537000, facing: "南・孟沙南區" },
  { u: "B-52-9",  sqft: 1338, ping: 37.61, type: "E1", price: 1540000, facing: "南・孟沙南區" },
  { u: "B-53A-1", sqft: 1338, ping: 37.61, type: "E1", price: 1637000, facing: "南・孟沙南區" },
  { u: "B-56-1",  sqft: 1338, ping: 37.61, type: "E1", price: 1639000, facing: "南・孟沙南區" },
  { u: "B-56-7",  sqft: 1338, ping: 37.61, type: "E1", price: 1639000, facing: "北・城市景觀" },
  { u: "B-53A-5", sqft: 954,  ping: 26.81, type: "D1", price: 1190000, facing: "南・孟沙南區" },
  { u: "B-56-5",  sqft: 954,  ping: 26.81, type: "D1", price: 1192000, facing: "南・孟沙南區" }
];

/* 戶型資料（Sales Kit / Units Plan / FAQ） */
window.AVIERA_TYPES = {
  D1: { name: "D1", kind: "標準戶", sqft: 954,  sqm: 89,  rooms: "3 房（含書房）・2 衛", parking: "1 個縱列車位 或 2–3 個獨立車位", balcony: "陽台深約 0.75 m", lower: "下層約 52 ㎡", upper: "上層約 37 ㎡" },
  D2: { name: "D2", kind: "標準戶", sqft: 954,  sqm: 89,  rooms: "3 房（含書房）・2 衛", parking: "1 個縱列車位 或 2–3 個獨立車位", balcony: "陽台深約 0.75 m", lower: "下層約 52 ㎡", upper: "上層約 37 ㎡" },
  D3: { name: "D3", kind: "邊間",   sqft: 954,  sqm: 89,  rooms: "3 房（含書房）・2 衛", parking: "1 個縱列車位 或 2–3 個獨立車位", balcony: "陽台深約 0.75 m", lower: "下層約 52 ㎡", upper: "上層約 37 ㎡" },
  D4: { name: "D4", kind: "私人露台", sqft: 1107, sqm: 103, rooms: "3 房（含書房）・2 衛", parking: "依車位配置表", balcony: "私人露台深約 2.15–3.05 m", lower: "", upper: "" },
  D5: { name: "D5", kind: "私人露台", sqft: 1107, sqm: 103, rooms: "3 房（含書房）・2 衛", parking: "依車位配置表", balcony: "私人露台深約 2.15–3.05 m", lower: "", upper: "" },
  D6: { name: "D6", kind: "私人露台", sqft: 1168, sqm: 109, rooms: "3 房（含書房）・2 衛", parking: "依車位配置表", balcony: "私人露台深約 2.4–3.3 m", lower: "", upper: "" },
  D7: { name: "D7", kind: "私人露台", sqft: 1168, sqm: 109, rooms: "3 房（含書房）・2 衛", parking: "依車位配置表", balcony: "私人露台深約 2.4–3.3 m", lower: "", upper: "" },
  E1: { name: "E1", kind: "邊間",   sqft: 1338, sqm: 124, rooms: "3 房・3 衛＋工作間", parking: "2–4 個獨立車位", balcony: "陽台深約 1.1 m", lower: "下層約 71 ㎡", upper: "上層約 53 ㎡" },
  E2: { name: "E2", kind: "邊間",   sqft: 1338, sqm: 124, rooms: "3 房・3 衛＋工作間", parking: "2–4 個獨立車位", balcony: "陽台深約 1.1 m", lower: "下層約 71 ㎡", upper: "上層約 53 ㎡" },
  E3: { name: "E3", kind: "私人露台", sqft: 1559, sqm: 145, rooms: "3 房・3 衛＋工作間", parking: "依車位配置表", balcony: "私人露台深約 2.15–3.05 m", lower: "", upper: "" },
  E4: { name: "E4", kind: "私人露台", sqft: 1625, sqm: 151, rooms: "3 房・3 衛＋工作間", parking: "依車位配置表", balcony: "私人露台深約 2.4–3.3 m", lower: "", upper: "" }
};

/* 付款進度（SOHO & Serviced Apartment，預估時程） */
window.AVIERA_SCHEDULE = [
  // 依 HDA 附表 H（Schedule H）付款比例；預估時間沿用原工程時程
  ["1",   "簽署買賣合約（SPA）",            10,  "簽約時"],
  ["2a",  "地下工程及建築地基",             10,  "2027 年 6 月"],
  ["2b",  "結構體",                        15,  "2027/6 – 2029/11"],
  ["2c",  "牆面、門窗框",                   10,  "2028/5 – 2030/1"],
  ["2d",  "屋頂／天花、配線、水管、通訊管線", 10,  "2028/6 – 2030/2"],
  ["2e",  "室內外粉刷",                     10,  "2028/7 – 2030/4"],
  ["2f",  "污水工程",                       5,   "2028 年 1 月"],
  ["2g",  "排水工程",                       2.5, "2028 年 1 月"],
  ["2h",  "道路工程",                       2.5, "2030 年 11 月"],
  ["3",   "交屋（VP，水電可接通）",          17.5,"2031 年 5 月"],
  ["4",   "交屋時交付產權轉讓文件及分層地契", 2.5, "交屋時"],
  ["5a",  "保留款釋放（律師託管）",          2.5, "交屋後 8 個月"],
  ["5b",  "保留款釋放（律師託管）",          2.5, "交屋後 24 個月"]
];
