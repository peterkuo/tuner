# tuner 交接

> 本專案原名 `webTuner`，於 `v011` 更名為 `tuner`（正式網址 `https://peterkuo.github.io/tuner/`）。較早紀錄與儲存鍵保留原名。

## v016 評審團 Top 3 與關鍵 Bug 修繕（已提交並推送）

- **現況**：依 `docs/REVIEW.md`（原評分 79）完成全部關鍵 Bug 與 Top 3 高槓桿升級，編版 `v016` 並重建 `offline.html`。
- **本輪修繕摘要**：
  - **撥弦「餘韻保持」2 秒（`HOLD_MS = 2000`）**：保留 `pitch.js` 核心阻尼與換音瞬移不動，於 `app.js` 在靜音超過 420 ms 後進入 `data-state="hold"`，以 `opacity: .42` 保留最後讀數（音名、頻率、音分與指針）2 秒並於狀態燈顯示 18 語系 `hold`（「等待下一個音…」），有新音進來瞬間覆蓋。
  - **錯誤狀態清場與 `#hint` 換行防溢位**：`.screen[data-state=error]` 隱藏 `#dial`（`visibility: hidden`）並將錯誤文字置中，不再壓在紅針與刻度上；`[data-state=listen/pending/playing]` 改由正常文流呈現 `#hint` 並隱藏 `#frequency/#cents`，消除多語系折行溢位風險。
  - **桌機快捷鍵、長按連發與雙擊歸零**：補上全域 `Space` 鍵開關 `#mic` 與 `+`/`-` 鍵微調 A4；`#minus`/`#plus` 加入 `pointerdown` 400 ms 後每 75 ms 自動連發（附防重觸與完整釋放清除）；雙擊 `A4 440 Hz` 讀數一鍵歸回 440 Hz（18 語系 `resetA4` 提示）；頂部地球 `#language` 補齊目前語系 `title` 提示。
  - **13 吋筆電斷點與試聽音強化**：`style.css` 滿版雙欄高度斷點由 `762px` 下修至 `560px`（`pointer: coarse` 行動裝置橫向維持不變），並為 `801px+` 且 `561–762px` 桌機加上圓角機身緊湊內距；`#tone` 改為 `triangle` 波形、增益 `0.24`（柔和包絡）並延長至 5 秒（同步更新 18 語系 `sound` 與 `README.md`）。
  - **分享連結支援 `?a4=`**：初始化時解析網址 `?a4=`（415–466 整數，不覆寫既有偏好）；非 440 Hz 時分享網址自動帶上 `?a4=<hz>`。
- **測試與驗收結果**：
  - `node tools/offline.mjs` → 成功同步 `offline.html`
  - `node --test tools/verify.mjs tools/pitch.test.mjs` → **30/30 PASS**
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs tuner` → **0 error(s), 0 warn(s)**
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs tuner` → **5/5 gates PASS**

## v015 R2 規範升級、UI 打磨、CI 與封存（已提交並發布）

- **現況**：依最新 `webapp-kit` 規範（`d6540e5`）完成 `v015` 升級、UI/無障礙打磨、封存 `v014`（`history/v014.html`）、補齊 GitHub Actions CI 與 `tools/smoke.mjs`，並準備推送 `origin/main` 發布 GitHub Pages。**未修改 `webApps` 公開清單**（由協調者統一同步）。
- **本輪升級與打磨摘要**：
  - **四層 `docs/KNOWLEDGE.md`**：對齊 `webapp-kit/template/docs/KNOWLEDGE.md`（🎯 願景／憲法／真人原話 → 💡 給人看的技術真相與決策依據 → ⭐ 核心決策與踩坑 → 📥 近期收件區），保留全部既有憲法與決策，壓縮為精簡檔案（≤ 150 行）。
  - **穩健性底線（防禦性前端）**：`app.js` 新增 `webTuner.prefs`（`schemaVersion: 1`）與 `readPrefs()` / `writePrefs()` / `resetPrefs()` 安全包裝（全 `try/catch`，遇損毀 JSON 安全降級，同時保留並雙寫舊鍵 `webTuner.language`、`webTuner.a4` 相容舊版及歷史封存隔離）；新增全域 `error` / `unhandledrejection` 逃生條 `#crashBanner`（18 語系，「重新載入」／「重設設定」／關閉按鈕，≥ 44×44px）；零外部執行期 CDN 依賴。
  - **系列一致性、WCAG AA 與微互動**：`style.css` 補齊共用 CSS Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`）、`@media (prefers-reduced-motion: reduce)`、`:focus-visible`（含 `summary`）與 `@media (hover: hover)`；調深 `.credit`／`#version`／`.calibration span` 至 `#555952`（對比 ≥ 5.7:1）並將 `#mic` 漸層調整為 `#d65020 → #b83b14`（白字對比 4.18–5.72:1）；`#share` 加入內嵌圖示並升級為固定浮動不擠版 1.8 秒自動淡出 `#toast`（置於 `<dialog>` 內確保位於 top layer 之上，複製失敗仍保留可選取網址 `#shareStatus`）；補齊 `?` 快捷鍵開說明（搭配既有 `Esc` 與 `Ctrl/⌘+S`）；補齊 `og:type`、`og:title`、`og:description`（另於 `web:head` 補 `og:url`、`og:image`）。
  - **Bug 修復**：修復 `<select id="language">` 因 `.round` 1px 邊框內縮造成實際觸控區僅 `42×42px` 的細節（改 `inset: -1px; width/height: calc(100% + 2px)`，恢復完整 `44×44px`）；修正 `docs/RIGHTS.md` 標題殘留舊名。
  - **工具與 CI**：`tools/preview.mjs` 匯出 `isAllowedPreviewFile` 並支援埠號 `0`；新增 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`（跑 `tools/verify.mjs`、`tools/pitch.test.mjs`、Playwright 煙霧測試與部署後 Pages 快檢）。
  - **封存與單檔**：封存 `v014`（`7dd9423`）至 `history/v014.html` 與 `history/index.json`，編版 `v015` 並重建 `offline.html`。
- **測試與驗收指令**：`node tools/offline.mjs`、`node --test tools/verify.mjs tools/pitch.test.mjs`（30/30 PASS）、`node tools/preview.mjs 0`、`node tools/smoke.mjs`（CI Playwright）、`node tools/smoke.mjs --url https://peterkuo.github.io/tuner/`。
- **已知限制與待實機項目**：18 語系新增 `crashText`/`crashReload`/`crashReset` 與既有翻譯尚未經母語者校對；實機 iPhone、iPad（Safari／主畫面）與 Android 手機、平板（Chrome）之實際麥克風收音、樂器手感、喇叭音量、靜音鍵與跨版 SW 更新仍待真機確認。

## v014 專家自主收斂（R053 分享鍵、R037 清單入口、R034 重點加粗與穩定性修補，已發布 `7dd9423`）

- **現況**：依使用者指示以專家角度自行拍板不影響既有操作流程的項目並完成 `v014` 實作與驗證（尚未提交 Git／推送 Pages）。
- **本輪修改摘要**：
  - **R053 分享按鈕**：`tuner` 歸類為個人即時工具，於「？」說明頁頂端新增 `#share`（18 語系、≥ 44px），優先呼叫原生 `navigator.share`、不支援時自動改複製官方網址 `https://peterkuo.github.io/tuner/` 並顯示狀態（或可選取網址備援），不增加主畫面按鍵。
  - **R037 清單入口模式**：`sw.js` 辨識 `?from=webApps` 一律走 `browser` 快取；`site.js` 據此強制停用 `installedMode`（隱藏手動更新鍵、維持瀏覽器自動查版說明）並以 `history.replaceState` 清除網址中的 `from` 參數（不寫入偏好）。
  - **R034 說明重點加粗**：18 語系 `usage` / `privacy` / `sound` 標記關鍵動作與條件，由 `app.js` 安全 DOM 解析為 `<strong>`（無 `innerHTML`），並將 `style.css` 原全域 `strong` 限定為 `header strong` 避免影響說明內文。
  - **穩定性與舊名清理**：`app.js` 補齊空音軌與缺 `AudioContext` 保護；`tools/history.mjs` 新封存下載檔名改為 `tuner-`（保留 `archive:webTuner:` 隔離鍵相容舊版）；`docs/RIGHTS.md`、`HISTORY.md`、`MEASUREMENTS.md` 標題統一改為 `tuner`。
  - **不變更之設計判斷**：參考 #431 的 `max-height: 762px` 雙欄斷點保留現況（避免矮螢幕／13 吋筆電橫向出現捲動）；頂列 `44×44` 圓形地球 `#language` 按鈕維持擬真機身配置（已立案 `R071`）。
  - **單檔與測試**：編版 `version.js`（`v013` → `v014`）、重建 `offline.html`，於 `tools/verify.mjs` 新增 R037 / R053 / R034 自動化測試。
- **測試指令**：`node tools/offline.mjs`、`node --test tools/verify.mjs tools/pitch.test.mjs`、`node tools/preview.mjs 4189`。
- **下一步**：待使用者確認是否 `git & gh` 發布 `v014`（連同公開目錄 `webApps` 與 Local 清單一次同步）；真機實測清單維持於下方既有項目。

## v013 規範檢查、R042 補齊與發布收尾

- **現況**：已於 `v013` 補齊 R042 頂列純文字署名與「？」底部 `/webApps/` 18 語系連結、修復 `320×568` 窄螢幕頂列撐寬、建立 [KNOWLEDGE.md](KNOWLEDGE.md)，並獲授權執行本機 Git 提交、GitHub Pages 發布與兩份清單同步。
- **本輪修改摘要**：
  - **R042**：頁首 `#version` 後同列加入純文字 `by TaiOne`（`dir="ltr"`、可選取不可點）；「？」底部最末新增 18 語系 `#moreApps` 連結指向 `https://peterkuo.github.io/webApps/`（另開分頁、`rel="noopener noreferrer"`、≥ 44px 觸控區、`aria-label` 註明另開分頁）。
  - **窄螢幕修復**：`@media (max-width: 370px), (max-height: 650px)` 收緊 `header gap`（`6px`）、`.fork` 與 `.version-line`（`12.5px`），消除 `320×568` 頂列撐寬至 `326px` 的溢位。
  - **離線與封存白名單**：`tools/verify.mjs` 與 `tools/history.mjs` 精準白名單單一 `#moreApps` 連結，其餘外部 `href`/`src` 維持封鎖。
  - **文件與單檔**：新增 `docs/KNOWLEDGE.md`，編版 `version.js`（`v012` → `v013`）並以 `node tools/offline.mjs` 重建 `offline.html`。
  - **已向共通規範提案**：`R071`（id `2743`，圖示化語言按鈕免適用 `#language` 文字選單最小寬度規則）、`R072`（id `2744`，`tools/preview.mjs` 支援埠號 `0` 防多對話並測撞埠）。
- **測試方式與結果**：
  - 單元測試：`node --test tools/verify.mjs tools/pitch.test.mjs` → **28/28 通過**（含 `history.test.mjs` 與 R042 驗證）；額外驗證 `fixedHTML` 阻擋非白名單外連通過。
  - 無頭 Edge 159（CDP + 虛擬麥克風）：線上 `1280×800`、`390×844`（`en`/`zh-TW`/`de`/`ar`）、`320×568`、`1280×741`/`768` 與 `file:// offline.html` 皆 0 `console.error` / 0 `pageerror` / 0 失敗請求、無水平溢位、`#mic` 可見；A4 校準 415–466、語系/RTL、`localStorage` 重整還原、麥克風/試聽互斥、歷史展開 3 筆及 R042 屬性全數通過。
- **已知限制與實機待測**：
  - 18 語系新增 `moreApps` / `moreAppsLabel` 與既有翻譯尚未經母語者校對。
  - 仍待真機驗證 iPhone、iPad（Safari／主畫面）與 Android 手機、平板（Chrome）之實際麥克風收音、樂器手感、喇叭音量、頂端安全區清晰度、macOS ⌘S、跨版 SW 更新與正式站 GoatCounter 入帳。
- **下一步（待下次對話討論，未動程式）**：
  - R053 分享按鈕位置歸類（建議放「？」頂端以守住 80/20 與實體機身簡潔）。
  - R037 `from=webApps` 清單入口快取切換。
  - R034 18 語系說明段落重點加粗。
  - 參考 #431：`1280×741`（雙欄）與 `1280×768`（單欄）於 `762px` 斷點的配置取捨。
  - 舊名殘留細節：`tools/history.mjs` 新封存檔名仍為 `webTuner-`（`archive:webTuner:` 相容舊封存 `v001`–`v011` 保留），以及 `docs/RIGHTS.md`、`docs/HISTORY.md`、`docs/MEASUREMENTS.md` 舊名標題清理。
  - 頂列 `#language` 圓形地球圖示按鈕保留與否（已登記提案 `R071`）。

## v012 目錄連結與更名現況

- `v012`（`a0621a0`）：README 回程連結改指既有 `/webApps/` 目錄，封存 `v011`。
- `v011`（`4e5321b`）：專案自 `webTuner` 移至 [tuner](https://peterkuo.github.io/tuner/)，保留 Git 歷史、舊版封存與既有偏好儲存鍵（`webTuner.language`、`webTuner.a4`）。舊圖示可能需由新網址重新加入主畫面。

## v010 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v007 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webTuner/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v006 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 22 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v005，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「調音器」。Node 測試 21 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v005，沿用 https://peterkuo.github.io/webTuner/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。新版下次啟動生效。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-18。由相鄰 webapp-kit 的 new.mjs 建立獨立 Git。首版 v001，核心實作 efb90bf。公開儲存庫 [peterkuo/webTuner](https://github.com/peterkuo/webTuner)，origin 指向此庫。Pages 來源為 main 根目錄，正式網址 [webTuner](https://peterkuo.github.io/webTuner/)。webTimer 和共用庫未改動。這次的實體調音器設計是本專案選擇，無新增跨專案規則。共用快照已核對。

## 產品和檔案

- 使用者要給手機、平板使用的極簡實體感調音器，重視安心和穩定。這一版選用單音十二平均律自動辨音，免選樂器。初始 A4 只是基準音，按橘鍵才要求麥克風。確認音名與八度後，再看指針。左低右高，音分四捨五入在 ±3 以內亮綠並顯示文字。沒有和弦、指定弦或移調模式。
- index.html、style.css 負責機身、按鍵、安全區和直橫向。app.js 畫表頭、切換語言和管理 Web Audio。直向長螢幕改用較高的表弧。調整時需一起檢查刻度、軸心、針尖、換向和錯誤狀態。
- pitch.js 對時域樣本移除直流偏移，以正規化平方差找週期，再做拋物線內插。目標約 30–1400 Hz。每 40 ms 更新，取最近三筆中位數，小變化平滑，失去訊號約 420 ms 清空。環境噪音、強泛音、低音收音限制和多音可能誤判。
- A4 預設 440 Hz，415–466 Hz 每次 1 Hz。喇叭試聽 3 秒，與收音互斥。停止、隱藏頁面或遲來授權均須釋放音軌。聲音不保存、不上傳。localStorage 僅存 webTuner.language 與 webTuner.a4。locales.js 有 18 語系，網址、手動、瀏覽器首選、英文依序處理。
- version.js 提供自動與手動查版依據。下載與主畫面快取分開。offline.html 由 tools/offline.mjs 原始碼內嵌產生，下載名 webTuner.html，不含當下偏好或收音。保留 MIT、署名、臺灣寄語。素材見 [RIGHTS](RIGHTS.md)。

## 開發與發布

在專案根目錄執行。每次改動重建單檔並一起提交。開發若讀到舊檔，換預覽埠。

```sh
node tools/offline.mjs
node --test tools/verify.mjs tools/pitch.test.mjs
node tools/preview.mjs 4189
```

[本機預覽](http://127.0.0.1:4189/?lang=zh-TW) 限同一台電腦。首次發布已設定英文 About、Website、README 與 19 個語言入口（含自動）。index.html、site.js 與 sitemap.xml 維持同步。GoatCounter 和 Search Console 尚未設定，網站地圖未提交，索引狀態未知。不要沿用其他 App 的站台或驗證資訊。依 AGENTS.md 在乾淨 main 執行 `node tools/publish.mjs`。核對 `git rev-parse HEAD`、`git ls-remote origin refs/heads/main`，等 Pages 部署後核對版號、操作、更新及下載。

## 手機與平板試用後的指針調整

- 使用者實測首版後回報指針太敏感，希望穩定且反應快。這是 webTuner 專屬調整。沿用原有外觀、每 40 ms 一筆、±3 音分判準，不加靈敏度選單。v002 包含指針調整 [6c4b50f](https://github.com/peterkuo/webTuner/commit/6c4b50f)，對照版本為 [v001](https://github.com/peterkuo/webTuner/commit/b544b0d4f684fc063721ce4be24491db4f13993d)。實測前確認頂端版號。若仍顯示舊版，連網結束調音後再重開。單檔需重新下載。
- pitch.js 在音分尺度追蹤最近三筆中位數。起伏時每次跟進 15%，三筆都在中位數 ±0.75 音分內跟進 56%，差距達 10 音分跟進 70%，達 42 音分直接採用中位數。相鄰音在分界附近來回時，暫留原音並顯示該側 50 音分，持續跨界 160 ms 或跨過分界約 4 音分即切換。校準、靜音清空與重啟不沿用舊音名。
- 對照 v001，以 48 kHz 合成 A4 及二、三次泛音，每秒起伏 4 次、±5 音分。暖機 1 秒後量 5 秒，追蹤誤差均方根從 1.27 降至 0.47 音分，整數讀數由 ±2 縮至 ±1。在兩音正中加入相同起伏，音名切換由 40 次降至 0 次。另從穩定 A4 突變 ±25 音分，首次進入目標 1 音分內從 360 降至 280 ms。測量包含 4096 點分析窗與追蹤，不含硬體收音、瀏覽器排程或畫面動畫。
- 本次 Edge 159 虛擬麥克風重測 320×568、390×844、768×1024、800×1280 與橫向，調準、校準、停止、語言、試聽、三個下載入口、獨立離線檔和斷網快取通過。仍需用實機樂器確認新版手感。

## v003 體感穩定性調整

- 依使用者希望參考其他調音器、兼顧讀數與實際操作的方向，保留原有控制項和 ±3 音分判準。這是本專案調整，未更動共用規範。對照基準為 v002（9694275）。穩定性調整為 [1be807e](https://github.com/peterkuo/webTuner/commit/1be807e)，發布工具以 v002 為基準產生 v003。手機和平板實測前先確認頂端顯示 v003。若仍見 v002，連網開啟後關閉所有 webTuner 分頁與主畫面視窗，再重開。單檔需重新下載。
- pitch.js 先平滑高頻雜訊，再比較最近約 48 ms 的樣本和延遲副本。遇到強泛音會檢查較長週期，起音和大幅跳動須有相近的連續讀數。中斷超過 100 ms 後重新累積樣本。接近整數音分的四捨五入分界時，最多等 120 ms 再同步改指針、音分與調準狀態。相鄰音分界保留原有 160 ms 確認。
- app.js 和 style.css 讓換音直接重定位，固定音分欄寬度，指針穩定時限制 Hz 更新頻率，音量格淡出。沒有新增設定。離線單檔已同步。
- [量測與重現](MEASUREMENTS.md) 包含參考來源、107 段公開錄音、合成波形和量測限制。保留組 47 段原音快速變色 10 → 0 次，首次讀到中位數 160 → 120 ms，最慢 240 → 320 ms。豎琴有一次短暫低八度，三段微弱鋼琴聲兩版均未讀到。請勿把錄音基準當成真機手感或精度保證。
- 本次 Edge 159 虛擬麥克風複測 320×568、390×844、768×1024、800×1280 與橫向，校準、收音、停止、試聽、語系偏好、下載、獨立離線檔及斷網快取通過。另測跨音、音分位數改變、靜音及關閉音軌。後續真機重點為起音等候、尾音泛音、接近綠燈時微調與快速換弦。

## 實測和待測

- Node 24.20.0 的 18 項測試（含網站地圖與語言網址比對）通過。44.1、48、96 kHz 合成單音和帶泛音樣本在所測頻率 30.87–1318.51 Hz 的誤差小於 1 音分，涵蓋雜訊、靜音、固定偏移、八度瞬變和校準。這是合成音結果，無法保證真機精度。
- Windows Edge 159 無頭模式觸控模擬，含 320×568、360×800、390×844、768×1024、800×1280、820×1180 及其橫向。18 語系切換檢查版面、狀態、錯誤及按鍵位置。另驗證短視窗、模擬安全區、繁中首選、日文手選與重載、阿拉伯文網址及切回自動。極小分割視窗可能需捲動。翻譯待母語者校對。
- Edge 虛擬麥克風輸入 440 Hz，一般網頁、斷網快取重載及獨立 file:// 均顯示 A4、0 音分，基準調至 441 Hz 後顯示 −4。另以合成串流驗證升記號、靜音後清空、停止釋放、拒絕及取消後才授權。試聽狀態可如期返回，未驗證實際喇叭音量。
- Windows Edge 模擬 Ctrl+S、Meta+S 和點擊問號下載，位元組均與產物相同。移至空資料夾，在全新離線瀏覽器環境重載、切換語言、收音和查看授權。測過 Service Worker 斷網重開、恢復連線、模擬舊版快取清除並保留其他 App 的快取。
- 待真機驗證 iPhone、iPad Safari 和 Android 手機、平板 Chrome。分別測瀏覽器與主畫面直橫向、手勢區、權限、鎖屏與切換 App、實際弦樂器與人聲、嘈雜環境、試聽、離線冷啟動和跨版更新。另待 macOS 實際 ⌘S 及行動檔案開啟限制。

- 已知待討論項目已彙整於上方 `v013` 區與 [KNOWLEDGE.md](KNOWLEDGE.md)；`v011` 前的歷史紀錄保留當時 `/webTuner/` 路徑供追溯。
