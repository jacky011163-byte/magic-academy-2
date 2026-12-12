'use strict';
// 三步解說的答錯畫面（2026-12-12）：題目池的新題解說寫成「① 找線索 ② 想規則 ③ 刪選項」。
// 原本的答錯畫面會把整段解說顯示兩次，還多一行「這題先依原解析核對…」的通用句，孩子看不懂。
// 這裡只針對三步解說的題目，改成：一句記法 → 三步各一行 → 放回題目讀一遍 → 你剛才選的和答案。
// 家長的原則：學習是為了知道哪邊有問題、怎麼改善觀念，所以畫面只留幫孩子弄懂觀念的內容。
function threeStepParts(explain) {
  const m = String(explain || '').match(/①\s*找線索：([\s\S]*?)\s*②\s*想規則：([\s\S]*?)\s*③\s*刪選項：([\s\S]*)$/);
  return m ? {clue: m[1].trim(), rule: m[2].trim(), eliminate: m[3].trim()} : null;
}
const threeStepBaseHelper = examHelper;
examHelper = function (explain, expected, q = null, row = null) {
  const parts = q && (!q[5] || q[5] === 'grammar') ? threeStepParts(explain) : null;
  if (!parts) return threeStepBaseHelper(explain, expected, q, row);
  const d = helperLesson(q), memoryCard = helperMemoryCard(q, d), wrong = row?.answer;
  const topic = String(q?.[8]?.topic || d.topic).replace(/^(定位測驗|文法偵探)：/, '');
  let fill = q[0];
  const blanks = fill.match(/_+/g) || [];
  fill = blanks.length === 1 && !/Choose|Which sentence/i.test(fill) ? fill.replace(/_+/, expected) : '正確答案：' + expected;
  return '<aside class="panel grammar-helper" aria-label="文法小幫手教學"><div class="grammar-helper-heading">' + helperSprite() +
    '<div><span class="grammar-helper-eyebrow">森林小幫手 · 一次弄懂一個考點</span><h2>一起找出關鍵</h2><p>' + E(topic) + '</p></div></div>' +
    memoryCard + '<ol class="grammar-helper-steps">' +
    '<li><h3>① 找線索</h3><p>' + E(parts.clue) + '</p></li>' +
    '<li><h3>② 想規則</h3><p>' + E(parts.rule) + '</p></li>' +
    '<li><h3>③ 刪選項</h3><p>' + E(parts.eliminate) + '</p></li>' +
    '<li><h3>放回題目讀一遍</h3><p class="grammar-helper-sentence">' + E(fill) + '</p></li></ol>' +
    '<p>你剛才選：<b>' + E(wrong ?? '本回選項未提供') + '</b>　本題答案：<b>' + E(expected) + '</b></p>' +
    '<p class="grammar-helper-footer">看懂後再試一次。原來的錯誤會保留；訂正不增加題數，也不補高首次作答成績。</p></aside>';
};

// 題目下方的回饋（同一份三步解說）：
// - 看看提示：只給「① 找線索」，不直接透露答案。
// - 答對：精簡版（① 找線索、② 想規則），依 CLAUDE.md「答對給精簡版」。
// - 答錯：上面的小幫手已有完整三步，這裡只留「正確答案是…」，不再重複整段。
const threeStepBaseQuest = quest;
quest = function (...args) {
  const out = threeStepBaseQuest.apply(this, args);
  const a = S.active, q = a && questions(a)[a.pos], parts = threeStepParts(q?.[3]);
  const fb = parts && document.querySelector('#app .quest .feedback');
  if (!fb) return out;
  const last = a.rows.at(-1);
  if (!a.waiting) fb.innerHTML = '<b>提示</b><br>① 找線索：' + E(parts.clue);
  else if (last?.correct) fb.innerHTML = '<b>✓ 這次答對了！</b><br>① 找線索：' + E(parts.clue) + '<br>② 想規則：' + E(parts.rule);
  else fb.innerHTML = '<b>一起修復：正確答案是 ' + E(q[2]) + '</b>';
  return out;
};
