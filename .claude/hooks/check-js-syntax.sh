#!/usr/bin/env bash
# PostToolUse hook：Claude 編輯或寫入 .js 檔後，立刻做語法檢查。
# 原因：本專案沒有建置步驟，任何一支 JS 有語法錯誤，開網站才會發現，
#       而且 index.html 依序載入約 97 支程式，一支壞掉會拖垮整個網站。
# 行為：語法錯誤 → 結束碼 2，把錯誤訊息交還給 Claude 修正。
#       沒有安裝 node、不是 .js 檔、檔案不存在 → 靜默略過，不影響編輯。

command -v node >/dev/null 2>&1 || exit 0

input=$(cat)
file=$(printf '%s' "$input" | node -e '
let s = "";
process.stdin.on("data", d => s += d).on("end", () => {
  try { console.log((JSON.parse(s).tool_input || {}).file_path || ""); } catch (e) {}
});')

case "$file" in
  *.js) ;;
  *) exit 0 ;;
esac

[ -f "$file" ] || exit 0

if ! result=$(node --check "$file" 2>&1); then
  {
    echo "語法錯誤：$file"
    echo "$result"
    echo "請先修正這個語法錯誤，再繼續其他修改。"
  } >&2
  exit 2
fi
exit 0
