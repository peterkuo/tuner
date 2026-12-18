# webTuner 交接

2026-12-18。由相鄰 webapp-kit 的 new.mjs 建立獨立 Git。首版 v001，核心實作 efb90bf。公開儲存庫 [peterkuo/webTuner](https://github.com/peterkuo/webTuner)，origin 指向此庫。Pages 來源為 main 根目錄，正式網址 [webTuner](https://peterkuo.github.io/webTuner/)。webTimer 和共用庫未改動。這次的實體調音器設計是本專案選擇，無新增跨專案規則。共用快照已核對。

## 產品和檔案

- 使用者要給手機、平板使用的極簡實體感調音器，重視安心和穩定。這一版選用單音十二平均律自動辨音，免選樂器。初始 A4 只是基準音，按橘鍵才要求麥克風。確認音名與八度後，再看指針。左低右高，音分四捨五入在 ±3 以內亮綠並顯示文字。沒有和弦、指定弦或移調模式。
- index.html、style.css 負責機身、按鍵、安全區和直橫向。app.js 畫表頭、切換語言和管理 Web Audio。直向長螢幕改用較高的表弧。調整時需一起檢查刻度、軸心、針尖、換向和錯誤狀態。
- pitch.js 對時域樣本移除直流偏移，以正規化平方差找週期，再做拋物線內插。目標約 30–1400 Hz。每 40 ms 更新，取最近三筆中位數，小變化平滑，失去訊號約 420 ms 清空。環境噪音、強泛音、低音收音限制和多音可能誤判。
- A4 預設 440 Hz，415–466 Hz 每次 1 Hz。喇叭試聽 3 秒，與收音互斥。停止、隱藏頁面或遲來授權均須釋放音軌。聲音不保存、不上傳。localStorage 僅存 webTuner.language 與 webTuner.a4。locales.js 有 18 語系，網址、手動、瀏覽器首選、英文依序處理。
- version.js 決定頁面和 sw.js 快取版號。下載與主畫面快取分開。offline.html 由 tools/offline.mjs 原始碼內嵌產生，下載名 webTuner.html，不含當下偏好或收音。保留 MIT、署名、臺灣寄語。素材見 [RIGHTS](RIGHTS.md)。

## 開發與發布

在專案根目錄執行。每次改動重建單檔並一起提交。開發若讀到舊檔，換預覽埠。

```sh
node tools/offline.mjs
node --test tools/verify.mjs tools/pitch.test.mjs
node tools/preview.mjs 4187
```

[本機預覽](http://127.0.0.1:4187/?lang=zh-TW) 限同一台電腦。首次發布已設定英文 About、Website、README 與 19 個語言入口（含自動）。index.html、site.js 與 sitemap.xml 維持同步。GoatCounter 和 Search Console 尚未設定，網站地圖未提交，索引狀態未知。不要沿用其他 App 的站台或驗證資訊。依 AGENTS.md 在乾淨 main 執行 `node tools/publish.mjs`。核對 `git rev-parse HEAD`、`git ls-remote origin refs/heads/main`，等 Pages 部署後核對版號、操作、更新及下載。

## 實測和待測

- Node 24.20.0 的 10 項測試（含網站地圖與語言網址比對）通過。44.1、48、96 kHz 合成單音和帶泛音樣本在所測頻率 30.87–1318.51 Hz 的誤差小於 1 音分，涵蓋雜訊、靜音、固定偏移、八度瞬變和校準。這是合成音結果，無法保證真機精度。
- Windows Edge 159 無頭模式觸控模擬，含 320×568、360×800、390×844、768×1024、800×1280、820×1180 及其橫向。18 語系切換檢查版面、狀態、錯誤及按鍵位置。另驗證短視窗、模擬安全區、繁中首選、日文手選與重載、阿拉伯文網址及切回自動。極小分割視窗可能需捲動。翻譯待母語者校對。
- Edge 虛擬麥克風輸入 440 Hz，一般網頁、斷網快取重載及獨立 file:// 均顯示 A4、0 音分，基準調至 441 Hz 後顯示 −4。另以合成串流驗證升記號、靜音後清空、停止釋放、拒絕及取消後才授權。試聽狀態可如期返回，未驗證實際喇叭音量。
- Windows Edge 模擬 Ctrl+S、Meta+S 和點擊問號下載，位元組均與產物相同。移至空資料夾，在全新離線瀏覽器環境重載、切換語言、收音和查看授權。測過 Service Worker 斷網重開、恢復連線、模擬舊版快取清除並保留其他 App 的快取。
- 待真機驗證 iPhone、iPad Safari 和 Android 手機、平板 Chrome。分別測瀏覽器與主畫面直橫向、手勢區、權限、鎖屏與切換 App、實際弦樂器與人聲、嘈雜環境、試聽、離線冷啟動和跨版更新。另待 macOS 實際 ⌘S 及行動檔案開啟限制。
