# tuner 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔只記錄 `tuner`（原名 `webTuner`）專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （目前無衝突；下方收件區列出待與使用者討論之設計取捨項目。）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 維持實體指針調音器的極簡單音自動辨識操作（十二平均律、無樂器選單、無移調／和弦模式），預設 A4 440 Hz（415–466 Hz，±3 音分亮綠）。
- 音訊僅在裝置本機短時分析，不錄存、不上傳；停止、隱藏頁面、離開或遲來授權完成時均必須立即釋放麥克風音軌。
- 行動裝置優先順序為 iPhone → iPad → Android 手機 → Android 平板；合成音／無頭模擬測試與真機樂器驗收必須分開記錄。
- `v011` 更名為 `/tuner/` 後，保留 `localStorage` 既有儲存鍵（`webTuner.language`、`webTuner.a4`）與既有歷史封存相容性，不得擅自遷移或破壞舊版偏好。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜偵測與顯示阻尼（`v002`–`v003`）｜`pitch.js` 用正規化平方差＋拋物線內插（目標 30–1400 Hz），每 40 ms 更新、三筆中位數平滑、起音穩定確認、分界 160 ms 遲滯與 ±3 音分邊界 120 ms 防抖｜捨棄高靈敏度瞬跳與外加靈敏度選單，兼顧長音穩定與微調跟手（詳見 `docs/MEASUREMENTS.md`）。
- `2026-12-18`｜機身與按鍵｜初始 A4 為基準音，按橘鍵才請求麥克風；喇叭試聽 3 秒與收音互斥；換音時關閉指針過渡直接定位，避免掃過中央綠區。
- `2026-12-20`｜雙快取隔離（`v006`）｜`sw.js` 分離 `browser`（開啟／重載自動查版）與 `manual`（主畫面／獨立安裝版僅手動「檢查更新並安裝」）；`v009` 補 `completeHistoryMenu` 只補缺漏的 `versions.js` 而不升版。
- `2026-12-20`｜歷史版本與統計（`v007`–`v010`）｜`history/` 按需載入、偏好以版本隔離；GoatCounter 僅於正式站 `https://peterkuo.github.io/tuner/`（含 `index.html`）計固定路徑一次，排除查詢參數、預覽與離線版。
- `2026-12-20`｜多語系安裝名稱（`v005`）｜18 語系名稱由 `tools/directory-names.json` 單一來源經 `node tools/offline.mjs` 同步產生 `home-names.js`、18 份 `manifest*.webmanifest` 與 `offline.html`。
- `2026-12-21`｜改名與目錄連結（`v011`–`v012`）｜路徑遷至 `https://peterkuo.github.io/tuner/`，README 與公開清單連結指向 `/webApps/`。
- `2026-12-25`｜R042 署名與白名單（`v013`）｜頁首版號後以純文字顯示 `by TaiOne`（`dir="ltr"`），「？」底部加入 18 語系 `#moreApps` 連結至 `/webApps/`（含 `aria-label` 說明另開分頁）；`tools/verify.mjs` 與 `tools/history.mjs` 僅精準放行該單一連結，其餘外部 `href`/`src` 維持封鎖。

### 踩坑與解法（防重踩）
- `2026-12-18`｜指針於音名分界來回跳動與頻率欄抖動｜改用 160 ms 跨界確認、暫留原音並顯示 ±50 音分；`#cents` 固定 `min-width` 並限制穩定時 Hz 數字每 160 ms 最多更新一次。
- `2026-12-18`｜強泛音導致低八度誤判與起音雜訊｜先平滑高頻再比對約 48 ms 樣本並檢查較長週期；中斷 > 100 ms 後清空重新累積。
- `2026-12-20`｜舊版 SW 已換頁但未快取新腳本 `versions.js`｜`activate` 與 `refresh` 呼叫 `completeHistoryMenu` 單獨補抓，不推升安裝版版號。
- `2026-12-25`｜R042 離線連結會撞到 `verify.mjs` / `history.mjs` 禁用 `href=` 規則｜僅以非全域 `.replace()` 移除單一精確 `<a id="moreApps" href="https://peterkuo.github.io/webApps/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*</a>` 後再驗禁用規則（對應提案 #2717 / R045 精神）。
- `2026-12-25`｜`320×568` 窄螢幕加入 `by TaiOne` 後頂列撐寬至 `326px`｜於 `@media (max-width: 370px), (max-height: 650px)` 調整 `header gap: 6px`、`.fork` 寬度與 `.version-line` 字級 `12.5px`，恢復 `scrollW=innerW=320` 且單列無溢位。

## 📥 第三層：近期討論收件區（待壓縮）

- `2026-12-25`｜R053 分享按鈕歸類（待討論，未改）｜`tuner` 為個人即時工具（A4 可視為單一輕量設定），需確認分享鍵放「？」說明頁頂端或主頁。
- `2026-12-25`｜R037 清單入口模式（待討論，未改）｜`site.js` / `sw.js` 尚未接入 `from=webApps` 判斷，牽涉快取協定與 `webApps` 同步，待確認後實作。
- `2026-12-25`｜R034 說明重點加粗（待討論，未改）｜`usage` / `privacy` / `sound` 18 語系目前為純文字未標粗重點，避免擅改非母語斷句，待確認範圍與校對。
- `2026-12-25`｜寬視窗斷點對齊（參考 #431，待討論，未改）｜無頭實測 `1280×741`（雙欄橫式 `max-height: 762px`）與 `1280×768`（單欄置中）布局差異明顯，需確認實體機身比例與斷點取捨。
- `2026-12-25`｜舊名殘留與細節（待討論，未改）｜`tools/history.mjs` 新封存檔名仍為 `webTuner-`（`archive:webTuner:` 鍵為相容舊封存不可任意改）、`docs/RIGHTS.md`/`HISTORY.md`/`MEASUREMENTS.md` 仍以 `webTuner` 為標題；頂列 `#language` 為圓形地球圖示按鈕（與文字選單 `min-width` 規則設計不同），待確認是否保留原擬真造型。
