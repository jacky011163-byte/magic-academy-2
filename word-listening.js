'use strict';
// 2026-12-01 家長要求的單字練習調整：
// 1. 查字（點文章、例句裡的英文或在查字框輸入後送出）自動收進「我的生字本」，之後的單字練習會排到。
// 2. 「聽發音選答案」題型：只在既有題位內替換，不改每回題數。
// 3. 例句填空不顯示「（詞義：…）」中文提示（進行中的舊題組也只在畫面上隱藏，紀錄不改）。

// ---------- 1. 查字自動加入生字本 ----------
function lookupLemmaCandidates(word) {
  const w = wordKey(word), out = [w];
  const add = x => { if (x && x.length > 1 && !out.includes(x)) out.push(x); };
  if (/ies$/.test(w)) add(w.slice(0, -3) + 'y');
  if (/ied$/.test(w)) add(w.slice(0, -3) + 'y');
  if (/(?:ches|shes|sses|xes|zes|oes)$/.test(w)) add(w.slice(0, -2));
  if (/s$/.test(w) && !/ss$/.test(w)) add(w.slice(0, -1));
  if (/ed$/.test(w)) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3)); }
  if (/ing$/.test(w)) { add(w.slice(0, -3)); add(w.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(w)) add(w.slice(0, -4)); }
  if (/er$/.test(w)) { add(w.slice(0, -2)); add(w.slice(0, -1)); }
  if (/est$/.test(w)) { add(w.slice(0, -3)); add(w.slice(0, -2)); }
  if (/ly$/.test(w)) { add(w.slice(0, -2)); if (/ily$/.test(w)) add(w.slice(0, -3) + 'y'); }
  return out;
}
function lookupDictionaryEntry(word) {
  for (const candidate of lookupLemmaCandidates(word)) {
    const known = wordCardMeaning(candidate);
    if (known?.[1]) return {word: wordKey(known[0] || candidate), meaning: String(known[1]).trim(), asked: wordKey(word)};
  }
  return null;
}
// 只在「打開查字卡時已帶著單字」時自動收藏；輸入框逐字打字的中間結果不收。
function autoCollectLookup(word) {
  const key = wordKey(word);
  if (!/^[a-z][a-z' -]{0,59}$/.test(key) || key.length < 2) return null;
  const found = lookupDictionaryEntry(key), ctx = wordCardContext || currentWordContext();
  const n = notebook();
  if (!found) {
    // 字庫查不到：仍收進生字本但標「待確認釋義」，家長確認前不出評分題（與原本規則一致）。
    const exists = n.entries.find(e => e.word === key && !e.archived);
    const entry = exists || saveNotebookWord(key, '', ctx.text, ctx.source, false);
    if (entry) entry.autoLookup = entry.autoLookup || new Date().toISOString();
    save();
    return entry ? {entry, verified: false} : null;
  }
  const already = n.entries.find(e => e.word === found.word && e.verified && !e.archived);
  const entry = already || saveNotebookWord(found.word, found.meaning, ctx.text, ctx.source, true);
  if (!entry) return null;
  if (already && ctx.text && !already.contexts.some(c => c.text === ctx.text && c.source === ctx.source)) {
    already.contexts.push({text: ctx.text, source: ctx.source, time: new Date().toISOString()});
  }
  if (entry.reduced) entry.reduced = false; // 又查了一次，代表還不熟，恢復一般頻率
  entry.autoLookup = entry.autoLookup || new Date().toISOString();
  if (found.asked !== found.word) entry.lookupForms = [...new Set([...(entry.lookupForms || []), found.asked])];
  save();
  return {entry, verified: true};
}
const listeningOpenWordCardBase = openWordCard;
openWordCard = function (word = '', context = null) {
  const picked = wordKey(word || window.getSelection?.()?.toString() || '');
  listeningOpenWordCardBase(word, context);
  if (!picked) return;
  const result = autoCollectLookup(picked), status = document.getElementById('wordCardResult');
  if (!result || !status) return;
  status.textContent = result.verified
    ? '已自動加入「我的生字本」：' + result.entry.word + '。之後的單字練習會安排到它。'
    : '已自動收進生字本，字庫查不到釋義；請家長補充並確認後才會出題。';
  const heading = document.querySelector('#wordCard h2');
  if (heading) heading.textContent = '⭐ 查字（已自動收進生字本）';
};
const listeningNotebookValid = valid;
valid = function (s) {
  if (!listeningNotebookValid(s)) return false;
  const entries = s.wordNotebook?.entries || [];
  return entries.every(e => (e.autoLookup === undefined || typeof e.autoLookup === 'string') &&
    (e.lookupForms === undefined || Array.isArray(e.lookupForms) && e.lookupForms.length <= 20 && e.lookupForms.every(f => typeof f === 'string' && f.length <= 60)));
};

// ---------- 2. 聽發音選答案 ----------
const LISTEN_MAX_PER_ROUND = 5; // 每回最多 5 題，約 40 題中的八分之一；只替換題位，不加題。
function listeningAvailable() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}
function listeningWordOk(word) { return /^[a-z][a-z' -]{1,40}$/i.test(String(word || '')); }
function toListeningQuestion(q, pool) {
  const word = q[4], from = q[5], example = from === 'cloze' ? wordClozeExamples().get(wordKey(word)) : null;
  const meaning = String(q[3] || '').split('＝').slice(1).join('＝') || q[2];
  let stem, choices, answer, audio, explain;
  if (example) {
    // 聽例句，選出句子裡的那個單字（題目上不顯示句子）。
    answer = word;
    audio = example.sentence;
    // 干擾選項不能剛好也出現在句子裡，否則會有兩個正確答案。
    const inSentence = new Set((audio.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) || []).map(wordKey));
    const w = pool.find(x => wordKey(x[0]) === wordKey(word)) || [word, example.gloss];
    const others = [...(q[1] || []), ...wordChoiceOptions(w, pool, 'zh'), ...wordChoiceOptions(w, pool, 'zh')]
      .filter(o => wordKey(o) !== wordKey(word) && !wordKey(o).split(/[ -]/).some(part => inSentence.has(part)));
    choices = shuffled([answer, ...[...new Set(others)].slice(0, 3)]);
    stem = '聽例句選單字：按「🔊 播放」聽整句英文，選出句子裡出現的單字。';
    explain = '你聽到的句子：' + example.sentence + ' · ' + word + '＝' + example.gloss;
  } else {
    // 聽單字，選出中文意思。
    const w = pool.find(x => wordKey(x[0]) === wordKey(word)) || [word, meaning];
    answer = w[1];
    choices = shuffled([answer, ...wordChoiceOptions(w, pool, 'en')]);
    audio = word;
    stem = '聽發音選意思：按「🔊 播放」聽單字，選出正確的中文意思。';
    explain = '你聽到的是 ' + word + '＝' + w[1];
  }
  if (!choices || new Set(choices).size < 3) return null;
  const out = [stem, choices, answer, explain, word, 'listen'];
  for (let i = 6; i < q.length; i++) if (q[i] !== undefined) out[i] = q[i];
  out[8] = {...(q[8] || {}), listen: {audio, from, kind: example ? 'sentence' : 'word'}};
  return out;
}
function addListeningQuestions(qs) {
  if (!Array.isArray(qs) || !qs.length || !listeningAvailable()) return qs;
  const limit = Math.min(LISTEN_MAX_PER_ROUND, Math.floor(qs.length / 8));
  if (limit < 1) return qs;
  const pool = libraryWords();
  // 錯題優先的題目保留原題型，讓原本要補的證據不延後。
  const slots = shuffled(qs.map((q, i) => i).filter(i => ['en', 'zh', 'cloze'].includes(qs[i]?.[5]) &&
    listeningWordOk(qs[i][4]) && qs[i][8]?.reason !== '錯題優先' && qs[i][8]?.selection !== '跨日獨立回測'));
  let done = 0;
  for (const i of slots) {
    if (done === limit) break;
    const q = toListeningQuestion(qs[i], pool);
    if (q) { qs[i] = q; done++; }
  }
  return qs;
}
const listeningRoundSnapshotBase = vocabularyRoundSnapshot;
vocabularyRoundSnapshot = function (qs) { return addListeningQuestions(listeningRoundSnapshotBase(qs)); };

function playListening(rate = 0.85) {
  const a = S.active, q = a && questions(a)[a.pos], text = q?.[8]?.listen?.audio;
  if (!text) return;
  if (!listeningAvailable()) { note('此裝置沒有語音朗讀功能，請按「我不熟悉」或請家長協助。'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; u.rate = rate * listenSpeed();
  u.onerror = () => note('播放沒有成功，請檢查音量後再按一次。');
  speechSynthesis.speak(u);
  a.listenPlays = a.listenPlays || {};
  a.listenPlays[a.pos] = (a.listenPlays[a.pos] || 0) + 1;
}
let listeningAutoPlayed = '';
const listeningQuestBase = quest;
quest = function () {
  listeningQuestBase();
  const a = S.active;
  if (!a) return;
  const q = questions(a)[a.pos], box = document.querySelector('#app .quest .question');
  if (!q || !box) return;
  if (q[5] === 'cloze') box.textContent = box.textContent.replace(/（詞義：[^（）]*）\s*$/, '');
  if (q[5] !== 'listen' || !q[8]?.listen) return;
  box.insertAdjacentHTML('afterend', '<div class="actions listen-actions">' +
    btn('🔊 播放', 'playListening(0.85)', 'primary') + listenSpeedBar() + '</div>');
  const key = a.id + ':' + a.pos;
  if (!a.waiting && listeningAutoPlayed !== key) { listeningAutoPlayed = key; setTimeout(() => playListening(0.85), 300); }
};
