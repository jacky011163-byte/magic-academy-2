'use strict';
// 英文句型翻譯（家長 2026-12-22）：原本的「造句」先收起來，改成句型翻譯。
// - 週一、三、五各 1 句（和原本造句一樣），不算進每日完成、不給獎勵。
// - 網站出一句中文（只用學過的句型和單字），小紅豆打英文；不會的單字可以打中文。
// - 寫不出來按「看答案」：顯示正確句子和句型重點（算這句還要再練）。
// - 有作答就先檢查句型的關鍵部分（例如 has been、was built），再把她的句子和正確句子並排。
// - 答錯或看答案的句型，下一次換「同句型」的新句子；之後才換最近文法答錯的觀念，再輪流。
// - 試做模式（?trial=）每天都顯示，方便家長和 GPT 測試；正式網站只在一三五出現。
// - 存在 S.sentenceTranslate（舊的 S.englishSentence 造句紀錄保留不動）。

// 家長 12/30：考試（2027-03-13）前先收起來，跟著 vocabulary-modes.js 的 EN_TYPING_ON 恢復；紀錄與家長分析保留。
const TR_DAYS = [1, 3, 5];
// card 對應文法卡（teacherKeyFor 的 key），pat 是同句型分組。keys 是要檢查的關鍵部分。
const TR_POINT = {
  since: 'since 接「開始的時間」：have/has＋過去分詞＋since＋起點。',
  for: 'for 接「一段時間」：have/has＋過去分詞＋for＋多久。',
  ever: '有沒有過、已經、從來沒有：have/has＋過去分詞（去過用 been to）。',
  'passive-now': '東西「被」做：am/is/are＋過去分詞。',
  'passive-past': '過去「被」做：was/were＋過去分詞；誰做的用 by。',
  past: '昨天、上星期發生的事：動詞用過去式。',
  causative: 'make/let＋人＋原形動詞（不加 to、不加 ing）。',
  spend: 'spend＋時間／錢＋V-ing（買東西也可以用 on）。',
  'take-time': 'It takes／took＋人＋時間＋to＋原形動詞。',
  comparison: '比較兩個：短的字加 -er＋than；長的字用 more＋形容詞＋than。',
  infinitive: 'want／decide＋to＋原形動詞。',
  gerund: 'enjoy＋V-ing。',
  help: 'help＋人＋原形動詞（to 可以省略）。'
};
const TR_BANK = [
  {id: 't01', pat: 'since', card: 'perfect-duration', zh: '我從 2020 年就住在台中了。', en: 'I have lived in Taichung since 2020.',
    keys: [['have lived', /\bhave (lived|been living)\b/], ['since 2020', /\bsince 2020\b/]], words: {住: 'live', 台中: 'Taichung'}},
  {id: 't02', pat: 'since', card: 'perfect-duration', zh: '她從上星期一就生病了。', en: 'She has been sick since last Monday.',
    keys: [['has been', /(\bhas|'s) been\b/], ['since last Monday', /\bsince last monday\b/]], words: {生病: 'sick', 星期一: 'Monday', 上星期: 'last'}},
  {id: 't03', pat: 'since', card: 'perfect-duration', zh: '我們從今天早上就在這裡了。', en: 'We have been here since this morning.',
    keys: [['have been', /\bhave been\b/], ['since this morning', /\bsince this morning\b/]], words: {這裡: 'here', 早上: 'morning'}},
  {id: 't04', pat: 'for', card: 'perfect-duration', zh: '他有這台鋼琴三年了。', en: 'He has had this piano for three years.',
    keys: [['has had', /(\bhas|'s) had\b/], ['for three years', /\bfor (three|3) years\b/]], words: {這台: 'this', 鋼琴: 'piano', 有: 'have'}},
  {id: 't05', pat: 'for', card: 'perfect-duration', zh: '我們認識彼此五年了。', en: 'We have known each other for five years.',
    keys: [['have known', /\bhave known\b/], ['for five years', /\bfor (five|5) years\b/]], words: {認識: 'know', 彼此: 'each other'}},
  {id: 't06', pat: 'for', card: 'perfect-duration', zh: '我已經等你半小時了。', en: 'I have waited for you for half an hour.',
    keys: [['have waited', /\bhave (already )?(waited|been waiting)\b/], ['for half an hour', /\bfor (half an hour|thirty minutes|30 minutes)\b/]], words: {等: 'wait', 半小時: 'half an hour'}},
  {id: 't07', pat: 'ever', card: 'present-perfect', zh: '你去過日本嗎？', en: 'Have you ever been to Japan?',
    keys: [['Have you', /^ ?have you\b/], ['been to Japan', /\bbeen to japan\b/]], words: {日本: 'Japan'}},
  {id: 't08', pat: 'ever', card: 'present-perfect', zh: '我從來沒有吃過壽司。', en: 'I have never eaten sushi.',
    keys: [['have never', /\bhave never\b/], ['eaten', /\b(eaten|had|tried)\b/]], words: {吃: 'eat', 壽司: 'sushi'}},
  {id: 't09', pat: 'ever', card: 'present-perfect', zh: '我已經寫完功課了。', en: 'I have already finished my homework.',
    keys: [['have already', /\bhave already\b|\bhave (finished|done)\b.*\balready\b/], ['finished', /\b(finished|done)\b/]], words: {寫完: 'finish', 功課: 'homework'}},
  {id: 't10', pat: 'passive-now', card: 'passive', zh: '這間教室每天都會被打掃。', en: 'This classroom is cleaned every day.',
    keys: [['is cleaned', /(\bis|'s) cleaned\b/], ['every day', /\bevery ?day\b/]], words: {教室: 'classroom', 打掃: 'clean'}},
  {id: 't11', pat: 'passive-now', card: 'passive', zh: '英文在很多國家被使用。', en: 'English is used in many countries.',
    keys: [['is used', /\bis (used|spoken)\b/], ['in many countries', /\bin many countries\b/]], words: {英文: 'English', 國家: 'country', 使用: 'use'}},
  {id: 't12', pat: 'passive-past', card: 'passive', zh: '這座橋是在 1990 年蓋的。', en: 'This bridge was built in 1990.',
    keys: [['was built', /\bwas built\b/], ['in 1990', /\bin 1990\b/]], words: {橋: 'bridge', 蓋: 'build'}},
  {id: 't13', pat: 'passive-past', card: 'passive', zh: '這幅畫是我妹妹畫的。', en: 'This picture was drawn by my sister.',
    keys: [['was drawn', /\bwas (drawn|painted)\b/], ['by my sister', /\bby my (little |younger )?sister\b/]], words: {畫: 'draw', 妹妹: 'sister'}},
  {id: 't14', pat: 'passive-past', card: 'passive', zh: '窗戶被風吹破了。', en: 'The window was broken by the wind.',
    keys: [['was broken', /\bwas broken\b/], ['by the wind', /\bby (the )?wind\b/]], words: {窗戶: 'window', 風: 'wind', 破: 'break'}},
  {id: 't15', pat: 'past', card: 'past', zh: '我昨天去了圖書館。', en: 'I went to the library yesterday.',
    keys: [['went', /\bwent\b/], ['yesterday', /\byesterday\b/]], words: {去: 'go', 圖書館: 'library', 昨天: 'yesterday'}},
  {id: 't16', pat: 'past', card: 'past', zh: '她上星期買了一本新書。', en: 'She bought a new book last week.',
    keys: [['bought', /\bbought\b/], ['last week', /\blast week\b/]], words: {買: 'buy', 新: 'new', 上星期: 'last week'}},
  {id: 't17', pat: 'causative', card: 'causative', zh: '媽媽讓我看電視一個小時。', en: 'Mom let me watch TV for an hour.',
    keys: [['let me watch', /\blets? me watch\b/], ['for an hour', /\bfor (an|one|1) hour\b/]], words: {媽媽: 'Mom', 看: 'watch', 電視: 'TV'}},
  {id: 't18', pat: 'causative', card: 'causative', zh: '這部電影讓我哭了。', en: 'The movie made me cry.',
    keys: [['made me cry', /\bmade me cry\b/]], words: {電影: 'movie', 哭: 'cry'}},
  {id: 't19', pat: 'causative', card: 'causative', zh: '老師讓我們早一點回家。', en: 'The teacher let us go home early.',
    keys: [['let us go', /\blet us go\b/], ['early', /\bearl(y|ier)\b/]], words: {老師: 'teacher', 回家: 'go home', 早: 'early'}},
  {id: 't20', pat: 'spend', card: 'spend', zh: '我每天花一個小時練習英文。', en: 'I spend an hour practicing English every day.',
    keys: [['spend an hour', /\bspend (an|one|1) hour\b/], ['practicing', /\bpractic(ing|sing)\b/]], words: {花: 'spend', 練習: 'practice'}},
  {id: 't21', pat: 'spend', card: 'spend', zh: '他昨天花了兩個小時打電動。', en: 'He spent two hours playing video games yesterday.',
    keys: [['spent two hours', /\bspent (two|2) hours\b/], ['playing', /\bplaying\b/]], words: {花: 'spend', 打電動: 'play video games'}},
  {id: 't22', pat: 'take-time', card: 'u32-1129-take-time', zh: '我走路到學校要花十分鐘。', en: 'It takes me ten minutes to walk to school.',
    keys: [['It takes me', /\bit takes me\b/], ['to walk', /\bten minutes to walk\b|\b10 minutes to walk\b/]], words: {走路: 'walk', 學校: 'school', 分鐘: 'minute'}},
  {id: 't23', pat: 'take-time', card: 'u32-1129-take-time', zh: '我花了兩個小時才做完這份作業。', en: 'It took me two hours to finish this homework.',
    keys: [['It took me', /\bit took me\b/], ['to finish', /\bto (finish|do)\b/]], words: {做完: 'finish', 作業: 'homework'}},
  {id: 't24', pat: 'comparison', card: 'comparison', zh: '我哥哥比我高。', en: 'My brother is taller than me.',
    keys: [['is taller', /(\bis|'s) taller\b/], ['than me', /\bthan (me|i)\b/]], words: {哥哥: 'brother', 高: 'tall'}},
  {id: 't25', pat: 'comparison', card: 'comparison', zh: '這本書比那本有趣。', en: 'This book is more interesting than that one.',
    keys: [['more interesting', /\bis more interesting\b/], ['than that', /\bthan that\b/]], words: {書: 'book', 有趣: 'interesting'}},
  {id: 't26', pat: 'infinitive', card: 'learned-infinitive', zh: '我想要當一位醫生。', en: 'I want to be a doctor.',
    keys: [['want to be', /\bwant to be\b/], ['a doctor', /\ba doctor\b/]], words: {當: 'be', 醫生: 'doctor'}},
  {id: 't27', pat: 'infinitive', card: 'learned-infinitive', zh: '我們決定明天去爬山。', en: 'We decided to go hiking tomorrow.',
    keys: [['decided to', /\bdecided to (go|climb)\b/], ['tomorrow', /\btomorrow\b/]], words: {決定: 'decide', 爬山: 'go hiking', 明天: 'tomorrow'}},
  {id: 't28', pat: 'gerund', card: 'learned-gerund', zh: '我很喜歡在週末畫畫。', en: 'I enjoy drawing on weekends.',
    keys: [['enjoy drawing', /\benjoy (drawing|painting)\b/], ['on weekends', /\bon (the )?weekends?\b/]], words: {喜歡: 'enjoy', 畫畫: 'draw', 週末: 'weekend'}},
  {id: 't29', pat: 'gerund', card: 'learned-gerund', zh: '我們很喜歡和朋友一起打籃球。', en: 'We enjoy playing basketball with our friends.',
    keys: [['enjoy playing', /\benjoy playing\b/], ['with our friends', /\bwith (our|my) friends\b/]], words: {籃球: 'basketball', 朋友: 'friend'}},
  {id: 't30', pat: 'help', card: 'help', zh: '我常常幫媽媽煮晚餐。', en: 'I often help my mom cook dinner.',
    keys: [['help my mom cook', /\bhelp my (mom|mother) (to )?cook\b/], ['often', /\boften\b/]], words: {常常: 'often', 煮: 'cook', 晚餐: 'dinner'}},
  {id: 't31', pat: 'help', card: 'help', zh: '你可以幫我搬這個箱子嗎？', en: 'Can you help me carry this box?',
    keys: [['Can you', /^ ?(can|could) you\b/], ['help me carry', /\bhelp me (to )?(carry|move)\b/]], words: {搬: 'carry', 箱子: 'box'}}
];

let trFeedback = null;
function trStore() { return S.sentenceTranslate || (S.sentenceTranslate = {version: 1, runs: []}); }
function trDay() { return poolDay(missionDate()); }
function trTrial() { return !!(typeof window !== 'undefined' && window.TZ_TRIAL); }
function trToday(day = trDay()) {
  return EN_TYPING_ON && !!poolDate(day) && (trTrial() || TR_DAYS.includes(new Date(day + 'T00:00:00Z').getUTCDay()));
}
function trRun(day = trDay()) { return trStore().runs.find(r => r.day === day) || null; }
function trItem(id) { return TR_BANK.find(x => x.id === id) || null; }
function trChinese(text) { return [...new Set(String(text || '').match(/[\u3400-\u9fff\uf900-\ufaff]+/g) || [])]; }

// ---- 對答案：只看句型關鍵部分（大小寫、標點、多的空白不管）。
function trNorm(text) {
  return ' ' + String(text || '').toLowerCase().replace(/[’`‘]/g, "'")
    .replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, ' zh ')
    .replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function trCheck(item, text) {
  const t = trNorm(text), english = /[a-z]{2,}/.test(t.replace(/\bzh\b/g, ''));
  const keys = item.keys.map(([label, re]) => ({label, ok: english && re.test(t)}));
  return {english, keys, correct: english && keys.every(k => k.ok)};
}
// 打了中文的字：從題目的字表找英文。
function trWordHelp(item, chinese) {
  const out = [];
  for (const [zh, en] of Object.entries(item.words || {})) {
    if (chinese.some(c => c.includes(zh) || zh.includes(c) && c.length >= 2)) out.push([zh, en]);
  }
  return out;
}

// ---- 選題：還沒練對的句型先出同句型的新句子 → 最近文法答錯的觀念 → 最久沒出的句型。
function trPick(day) {
  const runs = trStore().runs.filter(r => r.day < day && r.done).sort((a, b) => a.day.localeCompare(b.day));
  const recent = new Set(runs.slice(-12).map(r => r.item));
  const used = new Map(runs.map(r => [r.item, r.day]));
  const byUse = list => list.slice().sort((a, b) => String(used.get(a.id) || '').localeCompare(String(used.get(b.id) || '')));
  const latest = new Map();
  for (const r of runs) { const it = trItem(r.item); if (it) latest.set(it.pat, r); }
  const pending = [...latest.entries()].filter(([, r]) => !r.correct).sort((a, b) => a[1].day.localeCompare(b[1].day));
  for (const [pat, r] of pending) {
    const hit = byUse(TR_BANK.filter(x => x.pat === pat && x.id !== r.item))[0];
    if (hit) return {item: hit, why: 'retry:' + pat};
  }
  const fresh = TR_BANK.filter(x => !recent.has(x.id));
  const pool = fresh.length ? fresh : byUse(TR_BANK);
  try {
    if (typeof sentRecentWrongCards === 'function') {
      for (const card of sentRecentWrongCards(day)) {
        const hit = byUse(pool.filter(x => x.card === card))[0];
        if (hit) return {item: hit, why: 'recent-wrong:' + card};
      }
    }
  } catch (error) { console.warn('句型翻譯挑觀念失敗', error); }
  const patUse = new Map();
  for (const r of runs) { const it = trItem(r.item); if (it) patUse.set(it.pat, r.day); }
  const lastPat = trItem(runs.at(-1)?.item)?.pat;
  const sorted = byUse(pool).sort((a, b) => String(patUse.get(a.pat) || '').localeCompare(String(patUse.get(b.pat) || '')));
  return {item: sorted.find(x => x.pat !== lastPat) || sorted[0], why: 'rotation'};
}

function trStart() {
  const day = trDay();
  if (!trToday(day)) { note('句型翻譯是週一、三、五。'); return; }
  let run = trRun(day);
  if (!run) {
    const {item, why} = trPick(day);
    run = {id: crypto.randomUUID(), day, item: item.id, why, text: '', peek: false, keys: [], correct: false, chinese: [],
      retype: null, done: false, started: new Date().toISOString(), ended: null};
    trStore().runs.push(run);
    save();
  }
  trFeedback = null;
  page('translate');
}
function trSubmit(peek) {
  const run = trRun(); if (!run || run.done) return;
  const text = String(document.getElementById('trInput')?.value || '').trim().slice(0, 300);
  if (!peek && !text) { trFeedback = {empty: true}; render(); return; }
  const item = trItem(run.item), res = trCheck(item, text);
  run.text = text;
  run.peek = !!peek;
  run.keys = res.keys.map(k => k.label + (k.ok ? ':ok' : ':x'));
  run.correct = !peek && res.correct;
  run.chinese = trChinese(text);
  run.done = true;
  run.ended = new Date().toISOString();
  trFeedback = null;
  save();
  render();
}
function trRetype() {
  const run = trRun(); if (!run?.done) return;
  const text = String(document.getElementById('trRetype')?.value || '').trim().slice(0, 300);
  if (!text) return;
  const item = trItem(run.item), plain = s => trNorm(s).replace(/\bzh\b/g, '');
  run.retype = {text, same: plain(text) === plain(item.en), tries: (run.retype?.tries || 0) + 1, time: new Date().toISOString()};
  save();
  render();
}
// 照打還不一樣：標出和正確句子不同的字，給一句提示（不直接改給她）。
function trRetypeDiff(item, text) {
  const words = s => (String(s).match(/[A-Za-z]+(?:'[A-Za-z]+)?|[\u3400-\u9fff\uf900-\ufaff]+/g) || []);
  const answer = words(item.en).map(w => w.toLowerCase()), left = answer.slice();
  const mine = words(text), marks = [];
  for (const w of mine) {
    const i = left.indexOf(w.toLowerCase());
    if (i >= 0) { left.splice(i, 1); marks.push([w, false]); } else marks.push([w, true]);
  }
  const hints = [];
  for (const [w, bad] of marks) {
    if (!bad) continue;
    const lw = w.toLowerCase();
    const near = left.find(a => /^[a-z]/.test(lw) && lw.length >= 2 && (a.startsWith(lw) || lw.startsWith(a) || a.slice(0, 3) === lw.slice(0, 3)));
    if (near) hints.push('看 ' + w + ' 的字尾或拼法');
    else if (/[\u3400-\u9fff]/.test(w)) hints.push('「' + w + '」要換成英文');
  }
  const missing = left.filter(a => !marks.some(([w, bad]) => bad && w.toLowerCase().slice(0, 3) === a.slice(0, 3)));
  if (missing.length && !hints.length) hints.push('還少了 ' + missing.length + ' 個字，對照上面的正確句子');
  return {html: marks.map(([w, bad]) => bad ? '<mark>' + E(w) + '</mark>' : E(w)).join(' '), hints: [...new Set(hints)].slice(0, 3)};
}
function trLeave() { trFeedback = null; page('daily'); }

// ---- 畫面
function trScreen() {
  const run = trRun();
  if (!run) { view = 'daily'; return trRenderBase(); }
  const item = trItem(run.item), fb = trFeedback || {};
  const head = '<section class="quest panel translate"><div class="tag">句型翻譯</div><p>把這句翻成英文：</p><h1>' + E(item.zh) + '</h1>';
  if (!run.done) {
    $('#app').innerHTML = head + '<p class="tr-tip">不會的單字可以打中文。</p>' +
      '<textarea id="trInput" rows="3" maxlength="300" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
      (fb.empty ? '<p class="tr-note" role="status">先打一句，或按「看答案」。</p>' : '') +
      '<p class="tr-actions">' + btn('對答案', 'trSubmit(false)', 'primary') + btn('看答案', 'trSubmit(true)') + btn('先離開', 'trLeave()') + '</p></section>';
    return;
  }
  const res = trCheck(item, run.text), help = trWordHelp(item, run.chinese);
  const mine = run.text ? '<p class="tr-mine">你的句子：' + E(run.text) + '</p>' : '';
  const verdict = run.peek ? '<p>這句先看答案，下次換一句同句型的再練。</p>'
    : run.correct ? '<p>✓ 句型對了！再和正確句子比一比其他的字。</p>'
    : '<p>句型還差一點，下次換一句同句型的再練。</p>';
  const keyList = run.text ? '<ul class="tr-keys">' + res.keys.map(k => '<li>' + (k.ok ? '✓ ' : '✗ ') + E(k.label) + '</li>').join('') + '</ul>' : '';
  const words = help.length ? '<p>中文的字：' + help.map(([zh, en]) => E(zh) + ' → ' + E(en)).join('、') + '</p>' : '';
  const re = run.retype;
  let retype = '';
  if (!run.correct) {
    if (re?.same) retype = '<p class="tr-note">✓ 打對了，記住這個句型！</p>';
    else {
      const diff = re ? trRetypeDiff(item, re.text) : null;
      retype = (diff ? '<div class="tr-note" role="status"><p>還有地方不一樣：' + diff.html + '</p>' +
          (diff.hints.length ? '<ul class="tr-keys">' + diff.hints.map(h => '<li>' + E(h) + '</li>').join('') + '</ul>' : '') + '</div>'
        : '<p class="tr-tip">看著正確句子打一次，幫自己記住：</p>') +
        '<textarea id="trRetype" rows="2" maxlength="300" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false">' + E(re?.text || '') + '</textarea>' +
        '<p class="tr-actions">' + btn(re ? '改好了' : '打好了', 'trRetype()') + '</p>';
    }
  }
  $('#app').innerHTML = head + mine +
    '<aside class="panel tr-answer" role="status"><p>正確句子：' + E(item.en) + '</p><p>句型重點：' + E(TR_POINT[item.pat] || '') + '</p></aside>' +
    '<div class="tr-note" role="status">' + verdict + keyList + words + '</div>' + retype +
    '<p class="tr-actions">' + btn('回首頁', 'trLeave()', 'primary') + '</p></section>';
  try { if (typeof decorateNotebook === 'function') decorateNotebook(); } catch (error) { console.warn('句型翻譯點字失敗', error); }
}
const trRenderBase = render;
render = function () {
  if (view !== 'translate') return trRenderBase();
  trScreen();
};
(function trStyle() {
  if (document.getElementById('trStyle')) return;
  const s = document.createElement('style');
  s.id = 'trStyle';
  s.textContent = '.translate textarea{width:100%;box-sizing:border-box;font-size:1.15em;padding:.5em;border-radius:10px;margin:.4em 0}' +
    '.tr-mine{padding:.5em .7em;border-radius:10px;background:rgba(128,128,128,.08);line-height:1.6}' +
    '.tr-answer{line-height:1.7;margin:.5em 0}.tr-note{padding:.4em .8em;border-left:4px solid #e0a030;background:rgba(224,160,48,.08);border-radius:6px}' +
    '.tr-keys{margin:.3em 0;padding-left:1.2em}.tr-actions{display:flex;flex-wrap:wrap;gap:.5em;margin-top:.8em}.tr-tip{opacity:.8}.tr-note mark{background:rgba(224,80,48,.25);border-radius:4px;padding:0 .15em}';
  document.head.appendChild(s);
})();

// ---- 首頁：週一三五在「今天的英文冒險」加一格「句型翻譯」（不算進每日完成）
function trCardHTML() {
  const run = trRun(), done = !!run?.done;
  return itemCard({title: '句型翻譯', desc: '1句', n: done ? 1 : 0, max: 1, done, state: done ? 'complete' : 'waiting', lap: 0, action: 'trStart()', note: ''});
}
const trBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = trBeforeEnglishHub(...args);
  if (!trToday()) return html;
  let card;
  try { card = trCardHTML(); } catch (error) { console.warn('句型翻譯卡片失敗', error); return html; }
  const start = html.indexOf('aria-label="今天的英文冒險"');
  const mark = '</div><p class="focus-quiet">每完成一項';
  const at = start < 0 ? -1 : html.indexOf(mark, start);
  if (at >= 0) return html.slice(0, at) + card + html.slice(at);
  return html + '<section class="panel focus-daily" aria-label="句型翻譯"><div class="focus-task-grid">' + card + '</div></section>';
};

// ---- 家長每日分析
const trParentReport = parentReport;
parentReport = function (d = date()) {
  const r = trParentReport(d);
  const runs = trStore().runs.filter(x => x.done && x.day === (r.date || d));
  if (!runs.length) return r;
  const lines = ['\n【句型翻譯】'];
  for (const run of runs) {
    const item = trItem(run.item);
    if (!item) continue;
    const why = run.why?.startsWith('retry') ? '，上次這個句型還沒對' : run.why?.startsWith('recent-wrong') ? '，最近答錯的觀念' : '';
    lines.push('題目 ' + run.item + '（' + item.pat + why + '）：' + item.zh);
    lines.push('她寫：' + (run.text || '（沒有寫）') + (run.peek ? '｜按了看答案' : run.correct ? '｜句型對' : '｜句型還不對'));
    if (run.keys.length && run.text) lines.push('關鍵部分：' + run.keys.map(k => k.replace(/:ok$/, ' ✓').replace(/:x$/, ' ✗')).join('、'));
    lines.push('正確句子：' + item.en);
    if (run.chinese.length) lines.push('寫中文的字：' + run.chinese.join('、'));
    if (run.retype) lines.push('照正確句子再打一次（' + (run.retype.tries || 1) + ' 次）：' + (run.retype.same ? '打對' : run.retype.text));
  }
  lines.push('網站只檢查句型關鍵部分，其他用字由家長或 Claude 再看；不算進每日完成，錯的句型下次換同句型新句子。');
  r.text += lines.join('\n');
  return r;
};
