# 日本語学習 — 個人日文互動學習平台

純 HTML5 / CSS3 / 原生 JavaScript 的靜態網站，無後端、無建置流程，可直接部署到 GitHub Pages。
目前有三個學習模組：**時間學習**、**日期學習**（年月日、星期、年號；範圍 1900～2100 年）、**數量詞學習**。

## 目錄結構

```text
japanese-learning/
├── index.html              首頁（模組卡片、深淺色切換）
├── assets/
│   ├── css/common.css      共用樣式與 CSS 變數
│   ├── css/learn.css       學習模組共用版面（底部分頁、讀法卡片、速查表）
│   └── js/
│       ├── app.js          主題切換、首頁模組清單（MODULES）
│       ├── speech.js       語音播放（Web Speech API, ja-JP）
│       ├── learn-ui.js     學習模組共用 UI：讀法卡片、逐段高亮、顯示設定、成績
│       └── storage.js      localStorage 封裝（鍵值前綴 jp-learning:）
├── modules/time/           時間學習模組
│   ├── index.html / time.css / time.js
│   └── time-data.js        純函式：讀音、指針角度、答案判定（可在 Node 測試）
├── modules/date/           日期學習模組（結構同 time，date-data.js 為純函式）
├── modules/counter/        數量詞學習模組（～つ、人、枚、台、個、冊、匹、本）
└── tests/                  time.test.js、date.test.js、romaji.js（測試用假名轉羅馬拼音）
```

## 使用方式

- 本機：直接用瀏覽器開啟 `index.html`，或在專案目錄執行 `python -m http.server` 後開 `http://localhost:8000/`。
- 時間學習：
  - **自由學習**：調整小時／分鐘，時鐘與讀法即時更新，可播放語音；有「目前時間」「隨機時間」。
  - **隨機測驗**：看時鐘自己口說 → 查看答案 → 自評答對／答錯。
  - **聽力練習**：聽日文（隨機 24 或 12 小時制說法），輸入 24 小時制的時與分，自動判定。
  - 可獨立隱藏平假名／羅馬拼音／中文，並切換「漢字＋讀音／只顯示假名／隱藏日文」；播放時會逐段（時／分）高亮正在念的部分；頁面下方有速查表、時段單字、助詞「に」說明；成績可重置。
- 所有設定與成績只存在本機瀏覽器（localStorage），不同步。
- 數量詞學習：八種常見量詞各有 1～10 與「幾」的讀法，可自由選擇、點速查卡播放、隨機測驗與聽力練習。書本用「冊（さつ）」，細長物用「本（ほん）」。

## 部署到 GitHub Pages

1. 把整個專案推到 GitHub repository。
2. Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main`、資料夾 `/ (root)`。
3. 網址為 `https://<帳號>.github.io/<repo>/`。全站只用相對路徑，子路徑下可正常運作。

## 新增學習模組

1. 建立 `modules/<名稱>/`，放入自己的 `index.html`、CSS、JS（頁面載入 `../../assets/` 的共用檔案，並放一個返回 `../../index.html` 的連結與 `#theme-toggle` 按鈕）。
2. 儲存資料請用 `AppStorage.get/set("<名稱>:xxx", …)`，key 以模組名開頭避免互相覆蓋。
3. 在 `assets/js/app.js` 的 `MODULES` 加一筆 `{ icon, name, desc, path }`，首頁就會出現卡片。既有模組不需修改。

## 測試

```bash
node tests/time.test.js
node tests/date.test.js
node tests/speech.test.js
node tests/counter.test.js
```

結果：通過。內容包含
- 1,440 種時間組合的 24／12 小時制日文、平假名、羅馬拼音，以預期字串表與獨立的假名→羅馬拼音轉換器比對（非僅檢查「有執行成功」）；
- 規格列出的特殊讀音、午夜、正午、12:01～12:59、半點、整點；
- 1,440 種時間的時針／分針角度可反推回原時間；
- 答案判定、答對／答錯／正確率計算；
- 日期：1900-01-01～2100-12-31 共 73,414 個日期的西曆／和曆讀音、星期（獨立演算法）、年號邊界、閏年；
- 語音服務：以假的 speechSynthesis 驗證語音清單為空／無日文語音的狀態、cancel／resume 呼叫時機、錯誤回報、舊播放回呼失效、no-start 偵測（不驗證真實聲音）；
- 數量詞：八種量詞共 88 筆讀法（含疑問詞）、特殊音變與輸入邊界；
- 所有 HTML 的 `href`／`src` 皆為存在的相對路徑（GitHub Pages 子路徑安全）。

## 功能限制與未自動測試的部分

- 語音依賴瀏覽器與裝置內建的日文語音；沒有日文語音時會顯示提示，且發音品質由裝置決定。聽不到聲音時，到各模組頁面最下方「語音診斷」查看語音清單、選定語音與最近事件。iOS 請確認靜音撥桿、已安裝日文語音，並用 Safari 直接開啟（App 內建瀏覽器常不能用）。
- 畫面互動（模式切換、測驗流程、手機版面）僅做過 Edge headless 的載入與截圖檢查，沒有自動化 UI 測試；請實際在手機上操作確認。
- 12:00 一律顯示「正午」，12:01～12:59 顯示「午後0時○分」。
- 羅馬拼音採修正式赫本（長音用 ā ī ū ē ō，ん 一律寫 n）。
- 品牌色 #059669 搭配白字的對比約 3.8:1，未達 WCAG AA 一般文字標準（大字、粗體按鈕可接受）。
