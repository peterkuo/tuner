# tuner 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `tuner`（原名 `webTuner`）專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 提供手機、平板與桌機可用的極簡實體指針調音器，打開即可自動辨識單音、免選樂器，重視安心感、穩定度與完全離線可用。

### 🏛️ 不可動憲法原則
- 維持實體指針調音器的極簡單音自動辨識操作（十二平均律、無樂器選單、無移調／和弦模式），預設 A4 440 Hz（415–466 Hz，±3 音分亮綠）。
- 音訊僅在裝置本機短時分析，不錄存、不上傳；停止、隱藏頁面、離開或遲來授權完成時均必須立即釋放麥克風音軌。
- 行動裝置優先順序為 iPhone → iPad → Android 手機 → Android 平板；合成音／無頭模擬測試與真機樂器驗收必須分開記錄。
- `v011` 更名為 `/tuner/` 後，保留 `localStorage` 既有儲存鍵（`webTuner.language`、`webTuner.a4`）與既有歷史封存相容性，不得擅自遷移或破壞舊版偏好。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-18`（定位與署名，載於 `README.md` / `locales.js`）：「TaiOne，諧音『臺灣』。希望你喜歡這些小工具，也因此多喜歡臺灣一點。」
- `2026-12-18`（`v002`–`v003` 試用意見摘要，原話未逐字留檔）：實測首版後反映指針過於敏感，希望穩定且反應快，並兼顧讀數與實際調音體感。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-20`｜雙快取與 Safari 主畫面限制｜一般分頁開啟時自動查版，主畫面安裝版維持手動更新且下次啟動生效；但 iOS Safari 仍可能清除長期未開的快取，若要永久留住特定版號須下載 `offline.html`。
- `2026-12-18`｜單音時域偵測的物理極限｜`pitch.js` 用正規化平方差＋拋物線內插，無法拆解和弦／雙音；手機麥克風的低頻高通濾波、環境噪音或強泛音可能造成漏音或低八度誤判。160 ms 跨界遲滯與 120 ms 邊界防抖是「穩定不閃爍」與「起音反應速度」的取捨。
- `2026-12-25`｜儲存鍵保留與歷史封存正則限制｜`v015` 新增 `webTuner.prefs`（含 `schemaVersion: 1`）並雙寫舊鍵 `webTuner.language`、`webTuner.a4` 以兼容舊版；且 `tools/history.mjs` 會以正則替換 `localStorage.(getItem|setItem|removeItem)(` 來隔離歷史版本偏好，因此 `app.js` 嚴禁使用 `localStorage` 別名、`window.localStorage` 或 `clear()`（甚至註解內也不可出現裸字）。
- `2026-12-25`｜合成音／無頭測試 ≠ 真機手感｜Node 與無頭瀏覽器能驗證演算法、版面與狀態轉換，但不能代替實際弦樂器泛音、人聲、喇叭音量、iOS 靜音鍵與手勢區實測。
- `2026-12-25`｜隱私與零外部 CDN 代價｜完全不載入外部字型、JS/CSS CDN（離線與長期可用），但 GitHub Pages 仍會依安全原則記錄訪客 IP；GoatCounter 僅於正式站 `/tuner/` 送出一次無參數 `fetch`。
- `2026-12-25`｜CI 驗證與 Pages 後驗收｜`.github/workflows/verify.yml` 在雲端跑 `tools/verify.mjs`、`tools/pitch.test.mjs` 與 Playwright Chromium `tools/smoke.mjs`（無頭桌面／手機／`file://`）；推送 `main` 後 20 秒做 `continue-on-error` 正式站快檢。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜偵測與顯示阻尼（`v002`–`v003`）｜`pitch.js` 目標 30–1400 Hz，每 40 ms 更新、三筆中位數平滑、起音穩定確認、分界 160 ms 遲滯與 ±3 音分邊界 120 ms 防抖｜捨棄高靈敏度瞬跳與外加靈敏度選單，兼顧長音穩定與微調跟手（詳見 `docs/MEASUREMENTS.md`）。
- `2026-12-18`｜機身與按鍵｜初始 A4 為基準音，按橘鍵才請求麥克風；喇叭試聽 3 秒與收音互斥；換音時關閉指針過渡直接定位，避免掃過中央綠區。
- `2026-12-20`｜雙快取隔離（`v006`）｜`sw.js` 分離 `browser`（自動查版）與 `manual`（主畫面僅手動更新）；`v009` 補 `completeHistoryMenu` 只補缺漏 `versions.js` 而不升版。
- `2026-12-20`｜歷史版本、統計與多語安裝名（`v005`–`v010`）｜`history/` 按需載入並以版本隔離偏好；18 語系安裝名由 `tools/directory-names.json` 經 `node tools/offline.mjs` 單一來源同步產生 `home-names.js`、18 份 `manifest*.webmanifest` 與 `offline.html`。
- `2026-12-21`｜改名與目錄連結（`v011`–`v012`）｜路徑遷至 `https://peterkuo.github.io/tuner/`，README 與目錄連結指向 `/webApps/`。
- `2026-12-25`｜R042 署名與 R053/R037/R034（`v013`–`v014`）｜頁首純文字 `by TaiOne`、「？」底部 `#moreApps` 精準白名單放行；`tuner` 歸類個人即時工具，分享鍵放「？」頂端；`?from=webApps` 強制走 `browser` 快取並清除參數；說明以安全 DOM 解析 `**...**`；保留 `max-height: 762px` 斷點與 `44×44` 圓形地球 `#language` 按鈕。
- `2026-12-25`｜R2 規範升級、防禦前端與 CI（`v015`）｜升級共用 Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min`）、OG 標籤、`prefers-reduced-motion: reduce`、WCAG AA 對比微調（`.credit`、`#mic` 漸層）、`?` 快捷鍵開說明、1.8 秒浮動不擠版 `#toast`、`webTuner.prefs`（`schemaVersion: 1`＋雙寫舊鍵）、全域錯誤逃生條 `#crashBanner`、`tools/preview.mjs` 匯出 `isAllowedPreviewFile` 並支援埠號 `0`、新增 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`，封存 `v014`。

### 踩坑與解法（防重踩）
- `2026-12-18`｜指針於分界來回跳動與頻率欄抖動｜改用 160 ms 跨界確認、暫留原音並顯示 ±50 音分；`#cents` 固定 `min-width` 並限制穩定時 Hz 每 160 ms 最多更新一次。
- `2026-12-18`｜強泛音導致低八度誤判與起音雜訊｜先平滑高頻再比對約 48 ms 樣本並檢查較長週期；中斷 > 100 ms 後清空重新累積。
- `2026-12-20`｜舊版 SW 已換頁但未快取 `versions.js`｜`activate` 與 `refresh` 呼叫 `completeHistoryMenu` 單獨補抓，不推升安裝版版號。
- `2026-12-25`｜R042 離線連結撞到禁用 `href=` 規則｜`verify.mjs` / `history.mjs` 僅以非全域 `.replace()` 移除單一精確 `#moreApps` 連結後再驗禁用規則。
- `2026-12-25`｜`320×568` 窄螢幕頂列撐寬至 `326px`｜於 `@media (max-width: 370px), (max-height: 650px)` 收緊 `header gap: 6px`、`.fork` 與 `.version-line`（`12.5px`）。
- `2026-12-25`｜裸 `strong` 影響 `<dialog>` 粗體｜改為 `header strong`，避免 R034 說明內文被放大至 `24px`。
- `2026-12-25`｜`<dialog>` 內 `#toast` 層級陷阱與對比度缺口｜以 `showModal()` 開啟的 `<dialog>` 位於 top layer，故 `#toast` 須置於 `<dialog>` 內並用 `position: fixed` 才不會被 `::backdrop` 遮蔽；另舊 `.credit`（`#6a6d67`）與 `#mic` 上緣（`#ed7242`）分別為 4.21:1／2.96:1，調深為 `#555952` 與 `#d65020→#b83b14` 後舒適通過 AA。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

（目前無）
