'use strict';
// 拼錯先聽發音（家長 12/16 決定，取代拼字小幫手）：拼字題答錯時，要先按 🔊 聽一次發音，才能再拼一次。
function slIsSpell(a, q) {
  return !!(a && q && a.zone === 1 && q[1] === null && (q[5] === 'spell' || (!q[5] && a.mode === 'spell')));
}
function slNeedsListen(a) {
  const q = a && questions(a)[a.pos], last = a?.rows.at(-1);
  return !!(a?.waiting && slIsSpell(a, q) && last && last.q === a.pos && !last.correct && a.slHeard !== a.rows.length);
}
const slSpeakBase = speakAnswer;
speakAnswer = function () {
  const a = S.active, need = slNeedsListen(a);
  slSpeakBase();
  if (need) {
    a.slHeard = a.rows.length; save();
    const r = document.querySelector('#app .quest [onclick="retry()"]');
    if (r) { r.disabled = false; r.textContent = '聽過了，再拼一次'; }
    document.querySelector('#app .quest .sl-note')?.remove();
  }
};
const slRetryBase = retry;
retry = function () { if (slNeedsListen(S.active)) return; slRetryBase(); };
const slQuestBase = quest;
quest = function () {
  slQuestBase();
  try {
    const a = S.active;
    if (!slNeedsListen(a)) return;
    const r = document.querySelector('#app .quest [onclick="retry()"]'), s = document.querySelector('#app .quest [onclick="speakAnswer()"]');
    if (r) r.disabled = true;
    if (s) { s.className = 'primary'; s.textContent = '🔊 先聽一次發音'; }
    const box = r?.closest('.actions');
    if (box && !box.querySelector('.sl-note')) box.insertAdjacentHTML('beforebegin', '<p class="sl-note">先聽一次發音，再拼一次。</p>');
  } catch (error) { console.warn('拼錯聽發音失敗', error); }
};
