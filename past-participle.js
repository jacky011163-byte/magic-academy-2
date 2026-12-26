'use strict';
// 過去分詞記憶練習（家長 12/14 決定）：
// - 放在英文「單字」項目裡，選擇題，不出拼字（只有補習班新單字用拼字）。
// - 依使用頻率由高到低一個一個加入（past-participle-data.js），每天最多 5 個新動詞。
// - 每回單字最多 5 題過去分詞：答錯待回測、到期複習最多 3 題，其餘 2 題給新動詞（家長 12/15 決定，避免連兩天同 5 題）；
//   新動詞不夠時，空位再由複習題補滿；
//   這 5 題換掉該回最後面的單字到期複習題（不夠時換英檢中級字），單字仍是 30 題。
// - 複習間隔沿用單字的 1／3／7／14 天（vocabularyStatus，模式 'pp'）；作答證據的字是「pp:原形」，不和單字本身混在一起。
const PP_START = '2026-12-14', PP_PER_ROUND = 5, PP_DUE_PER_ROUND = 3, PP_NEW_PER_DAY = 5, PP_MODE = 'pp';
const PP_SOURCE = '過去分詞（常用不規則動詞，依使用頻率排序；例句自編）';
const ppKey = row => 'pp:' + row.base;
const ppRowOf = key => PAST_PARTICIPLE_ROWS.find(row => ppKey(row) === String(key || ''));

function ppQuestion(row) {
  const [first, ...rest] = row.wrong;
  const options = shuffled([row.pp, first, ...shuffled(rest).slice(0, 2)]);
  return ['過去分詞：' + row.base + '（' + row.zh + '）', options, row.pp,
    row.base + ' – ' + row.past + ' – ' + row.pp + ' · ' + row.example,
    ppKey(row), PP_MODE, 'existing', undefined, {source:PP_SOURCE, pastParticiple:true}];
}

// 這一回要出的過去分詞：錯題與到期複習先排、最多 3 題，再加新動詞（照頻率順序、每天最多 5 個），空位由複習補滿。
function ppPick(day, retest, takenToday) {
  if (day < PP_START || typeof PAST_PARTICIPLE_ROWS === 'undefined') return [];
  const evidence = vocabularyEvidence().filter(e => e.mode === PP_MODE);
  const firstDay = new Map();
  for (const e of evidence) if (!firstDay.has(e.word)) firstDay.set(e.word, e.day);
  const startedToday = [...firstDay.values()].filter(d => d === day).length;
  const rows = PAST_PARTICIPLE_ROWS.map((row, i) => ({row, i, status:vocabularyStatus(ppKey(row), PP_MODE, evidence)}))
    .filter(x => !takenToday.has(ppKey(x.row)));
  const due = rows.filter(x => x.status.priority < 0).sort((a, b) => a.status.priority - b.status.priority || a.i - b.i);
  const fresh = retest ? [] : rows.filter(x => !firstDay.has(ppKey(x.row)) && x.status.priority === 0)
    .slice(0, Math.max(0, PP_NEW_PER_DAY - startedToday - [...takenToday].filter(k => !firstDay.has(k)).length));
  const first = due.slice(0, PP_DUE_PER_ROUND), news = fresh.slice(0, PP_PER_ROUND - first.length);
  return [...first, ...news, ...due.slice(first.length)].slice(0, PP_PER_ROUND).map(x => x.row);
}

const ppBeforeSnapshot = poolMakeSnapshot;
poolMakeSnapshot = function (key, day, ...rest) {
  const round = ppBeforeSnapshot(key, day, ...rest);
  try {
    if (!round || !Array.isArray(round.words)) return round;
    // 同一天前幾回已經排過、還沒作答的過去分詞，這一回不重複出。
    const takenToday = new Set();
    for (const [k, r] of Object.entries(typeof poolRounds === 'function' ? poolRounds() : {})) {
      if (k !== key && r?.day === round.day) for (const q of r.words || []) if (q?.[5] === PP_MODE) takenToday.add(q[4]);
    }
    const answered = new Set(vocabularyEvidence().filter(e => e.mode === PP_MODE && e.day === round.day).map(e => e.word));
    for (const k of [...takenToday]) if (answered.has(k)) takenToday.delete(k);
    const picks = ppPick(round.day, !!round.retestDay, takenToday);
    if (!picks.length) return round;
    // 換掉的順序：舊單元複習題（錯題優先的排後面）→ 英檢中級字；補習班新單字一律保留。都不夠才加在最後。
    // 舊單元字先讓位，是為了保住每天固定留給英檢中級字的複習位置（家長 12/23）。
    const open = i => round.words[i]?.[5] !== PP_MODE && !round.words[i]?.[8]?.use; // 單字短文三題一組，不拆開
    const wrong = i => round.words[i]?.[8]?.reason === '錯題優先';
    const old = i => open(i) && round.words[i]?.[6] === 'existing' && !round.words[i]?.[8]?.gept;
    const idx = round.words.map((q, i) => i).reverse();
    const slots = [...idx.filter(i => old(i) && !wrong(i)), ...idx.filter(i => old(i) && wrong(i)),
      ...idx.filter(i => open(i) && round.words[i]?.[8]?.gept)];
    picks.forEach((row, n) => {
      const q = ppQuestion(row);
      if (n < slots.length) round.words[slots[n]] = q; else round.words.push(q);
    });
  } catch (error) { console.warn('過去分詞題排入失敗', error); }
  return round;
};

// 答錯時的老師提醒：三態一起記，再看例句。
const ppBeforeTeachWord = teachWordFeedback;
teachWordFeedback = function (a) {
  const q = questions(a)[a.pos], last = a.rows.at(-1);
  if (q?.[5] !== PP_MODE) return ppBeforeTeachWord(a);
  const row = ppRowOf(q[4]);
  if (!row || !last || last.correct) return '';
  const picked = String(last.answer || '');
  const pastForms = row.past.split('／');
  const why = pastForms.includes(picked) && !pastForms.includes(row.pp) ? picked + ' 是過去式，不是過去分詞。'
    : picked === row.base && row.base !== row.pp ? picked + ' 是原形。'
    : /ing$/.test(picked) ? picked + ' 是 -ing 形，不是過去分詞。'
    : picked + ' 沒有這種寫法；' + row.base + ' 是不規則動詞，不加 -ed。';
  return '<section class="teach-word"><h3>👩‍🏫 老師提醒</h3><p>' + E(why) + '</p>' +
    '<p class="teach-chant">📌 三態一起唸三遍：' + E(row.base + ' – ' + row.past + ' – ' + row.pp) + '。過去分詞用在 be＋過去分詞（被動）和 have＋過去分詞（完成式）。</p>' +
    '<p class="teach-example">✓ 例句　' + E(row.example) + '</p></section>';
};
