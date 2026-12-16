---
name: preflight-check
description: 開 PR 前的自我檢查：index.html 登記、題目池驗證欄位、JS 語法與疑似個資。家長輸入 /preflight-check 時使用。
disable-model-invocation: true
---

# preflight-check（開 PR 前自我檢查）

對應 `CLAUDE.md`：第 2 節「開 PR 前自我檢查」、第 3 節「題目要有 `verify.check`」、第 9 節「不確定會不會影響網站時先檢查」。
**只讀**：不修改任何檔案、不開 PR。

## 步驟

1. **執行檢查腳本**（需要 Node.js；沒有 Node 的環境，請改在雲端工作階段執行）：

   ```
   node .claude/skills/preflight-check/check.mjs
   ```

   預設與 `origin/main` 比較；要換基準時加參數，例如 `... check.mjs origin/某分支`。

2. **補上孩子的真實姓名、學校等字詞（不寫進任何檔案）**
   公開倉庫不能存這些字詞，腳本無法自己知道。若已連接私人紀錄倉庫，從中取得這些字詞，
   以環境變數傳入（用 `|` 分隔）：

   ```
   PREFLIGHT_EXTRA_PATTERNS='字詞1|字詞2' node .claude/skills/preflight-check/check.mjs
   ```

   也可以在本機建立 `.claude/skills/preflight-check/local-patterns.txt`（一行一個字詞，已列入 `.gitignore`）。
   **不要**在回覆、PR 或任何檔案裡重複這些字詞。沒有連接私人紀錄倉庫時，說明「真實姓名類字詞未檢查」，不要猜。

3. **人工補查腳本管不到的項目**
   - PR 標題與說明：沒有成績、模擬考差距、弱點、作答紀錄、真實姓名、學校、班級、照片。
   - 新增內容沒有新增或擴散舊版名稱（儲存鍵、同步格式、事件名稱；見 `CLAUDE.md` 第 2、9 節）。
   - 影響作答紀錄格式的修改，PR 說明有標示，並確認退回舊版時資料仍可使用。
   - 新增程式檔已登記在 `index.html` 的正確位置（順序即相依順序）；改了檔案卻沒生效，檢查 `?v=` 版本參數。

## 腳本檢查的項目

| 項目 | 判定 |
|---|---|
| `index.html` 登記的 script／css 檔案不存在 | ✗ 錯誤 |
| `index.html` 重複登記同一支程式 | ✗ 錯誤 |
| 題目缺少 `verify.check`（舊格式 `verify.gpt` 仍相容；`retired` 清單不算題目） | ✗ 錯誤 |
| 題目編號重複、答案不在選項內、選項重複 | ✗ 錯誤 |
| 國文文章沒有著作權紀錄、可公開日期算錯，或沒確認可公開的文章附了全文（`.claude/scripts/check-article-rights.mjs`） | ✗ 錯誤 |
| 變更的 `.js` 語法錯誤 | ✗ 錯誤 |
| 變更中出現不該進公開倉庫的路徑（`coach/`、`sync/`、`inbox/`、`raw/`、`Hongdou_*`、存檔 json） | ✗ 錯誤 |
| 疑似金鑰（GitHub、API、AWS、私鑰） | ✗ 錯誤 |
| 符合你提供的真實姓名等字詞 | ✗ 錯誤 |
| 新增內容含「成績、弱點、模擬考…」等字詞（程式用語可能正常） | ⚠ 警告，人工確認 |
| 根目錄 `.js` 沒登記在 `index.html` | ・提示（`daily-followup.js` 是已知待盤點的舊檔） |

## 回報方式

家長多半用手機：**先給結論**（通過／未通過），再列 ✗ 錯誤與 ⚠ 警告，每項一行。
有 ✗ 時先修正並重跑，不要開 PR。⚠ 逐項說明為何可接受或已處理。
