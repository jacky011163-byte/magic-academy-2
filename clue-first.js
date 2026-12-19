'use strict';
// 英文答錯先給線索（家長 12/18「英文也先給線索」）：同一題第一次答錯，只給線索、不公布答案；
// 第二次答錯才顯示完整解說和正確答案。數學研究院本來就是逐步提示，不在這裡處理。
// 放在所有 quest 包裝之後載入，只改畫面，不改作答紀錄。定位測驗不套用；打字拼字題維持 12/16「拼錯先聽發音」（spell-listen.js），也不套用。
function clueFirstText(q) {
  const parts = typeof threeStepParts === 'function' ? threeStepParts(q?.[3]) : null;
  if (parts) return '① 找線索：' + parts.clue;
  return '再讀一次題目，找出關鍵字（主詞是誰、什麼時間、空格前後的字），先刪掉說不通的選項，再選一次。';
}
function clueFirstActive(a) {
  if (!a?.waiting || a.zone === 3) return false;
  if (/placement/i.test(String(a.activityKey || ''))) return false;
  const q = questions(a)[a.pos];
  if (!q?.[1]) return false;
  const last = a.rows.at(-1);
  if (!last || last.correct !== false || last.q !== a.pos) return false;
  return a.rows.filter(r => r.q === a.pos && r.correct === false).length === 1;
}
// 重試中、而且這一題只錯過一次（也就是只看過線索）
function clueFirstRetryAfterClue(a) {
  if (!a || a.waiting || !a.revealed || a.zone === 3) return false;
  if (/placement/i.test(String(a.activityKey || ''))) return false;
  const q = questions(a)[a.pos];
  if (!q?.[1]) return false;
  return a.rows.filter(r => r.q === a.pos && r.correct === false).length === 1;
}
const clueFirstBaseQuest = quest;
quest = function (...args) {
  const out = clueFirstBaseQuest.apply(this, args);
  try {
    const a = S.active;
    // 第一次答錯只看了線索，按「再試一次」後畫面原本寫「這次重試已看過解說」，改成符合實際看到的內容。
    if (clueFirstRetryAfterClue(a)) {
      const m = [...document.querySelectorAll('#app .quest p.muted')].find(p => /已看過解說/.test(p.textContent));
      if (m) m.textContent = '這次重試看過線索，另外記錄。';
      return out;
    }
    if (!clueFirstActive(a)) return out;
    const q = questions(a)[a.pos], app = document.querySelector('#app');
    if (!app || !q) return out;
    app.querySelectorAll('.grammar-helper').forEach(el => el.remove());
    const fb = app.querySelector('.quest .feedback[role="status"]') || app.querySelector('.quest .feedback');
    if (fb) fb.innerHTML = '<b>還不對，先別看答案，想一想：</b><br>' + E(clueFirstText(q)) + '<br><small>再錯一次，就會看到完整解說。</small>';
    app.querySelectorAll('button').forEach(b => {
      const on = b.getAttribute('onclick') || '';
      if (on.includes('retry()')) b.textContent = '想好了，再試一次';
      if (on.includes('speakAnswer')) b.remove();
    });
  } catch (e) { /* 畫面處理失敗時維持原本的完整解說 */ }
  return out;
};
