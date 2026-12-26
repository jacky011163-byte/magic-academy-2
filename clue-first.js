'use strict';
// 英文答錯先給線索（家長 12/18「英文也先給線索」）：同一題第一次答錯，只給線索、不公布答案；
// 第二次答錯才顯示完整解說和正確答案。數學研究院本來就是逐步提示，不在這裡處理。
// 放在所有 quest 包裝之後載入，只改畫面，不改作答紀錄。定位測驗不套用；打字拼字題維持 12/16「拼錯先聽發音」（spell-listen.js），也不套用。
// 線索有兩種寫法：三步解說「① 找線索：…② 想規則：…」，和單元題「線索：…規則：…」。只取線索那段，規則常常就是答案，不給。
function clueFirstClue(q) {
  const parts = typeof threeStepParts === 'function' ? threeStepParts(q?.[3]) : null;
  let clue = parts?.clue || (String(q?.[3] || '').match(/線索：([\s\S]*?)(?=規則：|②|$)/) || [])[1] || '';
  // 「＝」後面常是算好的結果（a quarter to seven＝6:45），第一次答錯只給線索，不給換算結果（GPT 016）。
  clue = clue.replace(/\s*＝[^、，,；;。]*/g, '').replace(/[。；;，,、\s]+$/, '').trim();
  const ans = String(q?.[2] || '').replace(/[.。!?]+$/, '').trim().toLowerCase();
  // 線索裡如果直接寫出答案，就不用它，改給題型提示，避免第一次答錯就看到答案。
  if (!clue || ans.length >= 2 && ans.split(/\s*[;；]\s*/).some(x => x.length >= 2 && clue.toLowerCase().includes(x))) return '';
  return clue;
}
const CLUE_NUM = '(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|\\d{1,2})';
const CLUE_CLOCK = new RegExp('\\b(?:' + CLUE_NUM + '|(?:a )?quarter|half)\\s+(?:to|past)\\s+' + CLUE_NUM + '\\b', 'i');
// 沒有現成線索的題目（生活閱讀、單字、閱讀），依題型給「怎麼想」的提示，不說答案。
function clueFirstKindHint(q) {
  if (q?.[8]?.use) return ''; // 單字短文每題都有自己的線索，不再加題型提示
  const kind = String(q?.[5] || ''), stem = String(q?.[0] || ''), all = [stem, q?.[3], ...(Array.isArray(q?.[9]) ? q[9] : [])].join(' ');
  if (CLUE_CLOCK.test(all)) return '看到「幾分 to 幾點」：to 是「還差幾分到下一個整點」，past 是「已經過了幾分」。先自己算一次再選。';
  if (/\b(?:every|each)\s+\d+\s+minutes?\b|\bfirst\b.*\b\d{1,2}:\d{2}\b/i.test(all)) return '把題目給的時間一個一個加上去，寫下每一次的時間，再看題目問第幾次。';
  if (/^(?:read|reading)$/.test(kind) || /全文|文章|passage|story/i.test(stem)) return '回到文章，找和題目一樣（或意思一樣）的字，答案就在那句附近。先找到那一句，再選。';
  const prep = stem.match(/_{2,}\s+((?:from|of|in|at|on|for|with|about|into|to)\b(?:\s+[A-Za-z’']+){0,3})/i);
  if (prep && /^(?:vocab|words|cloze)$/.test(kind)) return '空格後面是「' + prep[1] + '」：先想這句在說什麼情況（從什麼狀況？對什麼？），再找常和 ' + prep[1].split(/\s+/)[0] + ' 一起用、意思說得通的字。';
  if (/^(?:vocab|words|cloze)$/.test(kind)) return '先看空格前後的字，想這句在說什麼情況；把每個選項放回句子讀一遍，刪掉意思不通的。';
  if (kind === 'listen') return '再聽一次，注意題目問的是誰、什麼時間、在哪裡。';
  // 文法題：用這題的老師卡第一步當提示（例如「誰做動作、誰接受動作？」），只說怎麼想，不說答案。
  try {
    const key = typeof teacherKeyFor === 'function' ? teacherKeyFor(q, null) : null;
    const card = key && ((typeof TEACH_EXTRA_TALK !== 'undefined' && TEACH_EXTRA_TALK[key]) || (typeof TEACHER_TALK !== 'undefined' && TEACHER_TALK[key]));
    if (card?.steps?.[0]) return '先想：' + card.steps[0];
  } catch (e) { /* 沒有老師卡就用通用提示 */ }
  return '';
}
function clueFirstText(q) {
  const clue = clueFirstClue(q), hint = clueFirstKindHint(q);
  if (clue) return '① 找線索：' + clue + (hint ? '\n' + hint : '');
  return hint || '再讀一次題目，找出關鍵字（主詞是誰、什麼時間、空格前後的字），先刪掉說不通的選項，再選一次。';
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
    // 文法畫面（zone 0）會先把解說框換成小幫手教學卡，這裡移掉教學卡後要補回線索框，否則第一次答錯只剩重試鈕（GPT 016）。
    app.querySelectorAll('.grammar-helper').forEach(el => el.remove());
    // 單字題（zone 1）的小幫手教學卡（exam-import.js）寫著正確答案，第一次答錯也先不出現。
    app.querySelectorAll('aside.panel[role="status"]').forEach(el => el.remove());
    let fb = app.querySelector('.quest .feedback[role="status"]') || app.querySelector('.quest .feedback');
    if (!fb) {
      const retryBox = [...app.querySelectorAll('.quest .actions')].find(d => (d.innerHTML || '').includes('retry()'));
      fb = document.createElement('div');
      fb.className = 'feedback'; fb.setAttribute('role', 'status');
      if (retryBox) retryBox.before(fb); else (app.querySelector('.quest .panel') || app.querySelector('.quest'))?.append(fb);
    }
    if (fb) fb.innerHTML = '<b>還不對，先別看答案，想一想：</b><br>' + clueFirstText(q).split('\n').map(E).join('<br>') + '<br><small>再錯一次，就會看到完整解說。</small>';
    app.querySelectorAll('button').forEach(b => {
      const on = b.getAttribute('onclick') || '';
      if (on.includes('retry()')) b.textContent = '想好了，再試一次';
      if (on.includes('speakAnswer')) b.remove();
    });
  } catch (e) { /* 畫面處理失敗時維持原本的完整解說 */ }
  return out;
};
