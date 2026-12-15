'use strict';
// 重複出的題目標「🔁 複習」（家長 12/15 決定）：讓孩子知道這題是照複習排程故意再練。
// 單字：同一個字（含過去分詞）在今天以前作答過；閱讀：同一篇在今天以前讀過。
let rtCache = {key:'', seen:null};
function rtSeenWords() {
  const d = date(), key = d + ':' + (S.active?.id || '');
  if (rtCache.key !== key) rtCache = {key, seen:new Set(vocabularyEvidence().filter(e => e.day < d).map(e => String(e.word).toLowerCase()))};
  return rtCache.seen;
}
const RT_TAG = '<span class="rt-tag" style="display:inline-block;font-size:13px;line-height:1.4;padding:1px 8px;margin-right:6px;border-radius:10px;background:#e8d9a8;color:#5a4a1e;vertical-align:middle">🔁 複習</span>';
const rtQuestBase = quest;
quest = function () {
  rtQuestBase();
  try {
    const a = S.active;
    if (!a || a.zone !== 1) return;
    const q = questions(a)[a.pos];
    if (!q?.[4] || !rtSeenWords().has(String(q[4]).toLowerCase())) return;
    const el = document.querySelector('#app .question');
    if (el && !el.querySelector('.rt-tag')) el.insertAdjacentHTML('afterbegin', RT_TAG);
  } catch (error) { console.warn('複習標示失敗', error); }
};
const rtReadKey = r => r?.data ? (r.data.editionOf || String(r.data.id || '').replace(/^exam-daily:/, '')) : '';
function rtReadBefore(r) {
  if (!r?.data) return false;
  const key = rtReadKey(r), title = r.data.title;
  return initCampaign().readings.some(x => x.id !== r.id && (x.date || '') < (r.date || '') && (rtReadKey(x) === key || (title && x.data?.title === title)));
}
const rtReadingBase = readingScreen;
readingScreen = function () {
  rtReadingBase();
  try {
    const r = initCampaign().reading;
    if (!r || !rtReadBefore(r)) return;
    const el = document.querySelector('#app h1');
    if (el && !el.querySelector('.rt-tag')) el.insertAdjacentHTML('afterbegin', RT_TAG);
  } catch (error) { console.warn('複習標示失敗', error); }
};
