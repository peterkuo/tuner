# webTuner 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改辨音、表頭、麥克風或試聽時，同步驗證單檔、快取及窄視窗。合成訊號測試和真機樂器驗收分開記錄。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

維持實體指針調音器的簡單操作。行動裝置依 iPhone → iPad → Android 手機 → Android 平板的順序設計與驗收，預設自動辨識單音。聲音只在裝置分析，不保存、不上傳。停止、離開畫面與取消授權等待均須釋放收音。產品測試使用 node --test tools/pitch.test.mjs。
