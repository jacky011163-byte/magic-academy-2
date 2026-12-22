'use strict';
// 英文造句。家長 12/21：「先2天寫一句短造句…讓她不會就寫中文也沒關係，透過修正錯誤讓大腦更能記住」；
// 「2個都做，先使用網站修改一次，再連結到DUET教學」。
// 做法：週一三五各一題（每兩天一題、週日休息），生活情境＋最近學過的文法（優先挑最近答錯的觀念）。
// 1. 她寫一句，不會的字可以直接寫中文。
// 2. 網站當下先檢查一次（規則式，不呼叫任何 AI、不送出去）：目標文法、句首大寫、句尾標點、英文字拼字。
//    有問題只給引導問題，不給答案，讓她自己改一次。
// 3. 改完出現「複製給 Claude」：複製題目、目標文法、第一次、修改後、中文字（不含姓名），家長貼到 Duet 由 Claude 當下教。
// 4. 第一次與修改後分開記錄、不覆蓋；中文字記下來給家長看，之後教了英文再進單字複習。
// 先不算進每日完成，也不給金幣寶石（家長 12/21 未定，先維持原本的完成規則）。
const SENT_DAYS = [1, 3, 5];
// 家長 12/22：造句先收起來，改成句型翻譯（english-translate.js）。紀錄與家長分析保留。
const SENT_HUB_ON = false;
const SENT_BANK = [
  {id: 's01', card: 'perfect-duration', grammar: '主詞＋have/has＋過去分詞…＋since＋開始的時間', need: /\bsince\b/i, needWord: 'since', check: 'perfect',
    ask: '選一樣你現在還在學的才藝或運動，用 since 寫你從什麼時候開始學。'},
  {id: 's02', card: 'perfect-duration', grammar: '主詞＋have/has＋過去分詞…＋for＋一段時間', need: /\bfor\b/i, needWord: 'for', check: 'perfect',
    ask: '你住在現在的家多久了？用 for 寫。'},
  {id: 's03', card: 'present-perfect', grammar: 'Have you ever＋過去分詞？', need: /\bhave\s+you\s+ever\b/i, needWord: 'Have you ever', check: 'perfect', question: true,
    ask: '問朋友有沒有去過一個地方或做過一件事。用 Have you ever 寫一個問句。'},
  {id: 's04', card: 'passive', grammar: '被動：be＋過去分詞', check: 'passive',
    ask: '你家附近有一座橋、廟或公園，是什麼時候蓋好的？用被動寫。'},
  {id: 's05', card: 'passive', grammar: '被動：be＋過去分詞', check: 'passive',
    ask: '你們班的教室每天被誰打掃？用被動寫。'},
  {id: 's06', card: 'passive', grammar: '被動：be＋過去分詞', check: 'passive',
    ask: '你喜歡的一種水果或點心，是在哪裡種的或做的？用被動寫。'},
  {id: 's07', card: 'past', grammar: '過去式（yesterday）', need: /\byesterday\b/i, needWord: 'yesterday', check: 'past',
    ask: '昨天放學後你做了什麼？用 yesterday 寫。'},
  {id: 's08', card: 'past', grammar: '過去式（last weekend）', need: /\blast\s+weekend\b/i, needWord: 'last weekend', check: 'past',
    ask: '上週末你去了哪裡、做了什麼？用 last weekend 寫。'},
  {id: 's09', card: 'causative', grammar: 'make＋人＋原形動詞／形容詞', need: /\b(make|makes|made)\b/i, needWord: 'make', check: 'causative',
    ask: '有什麼事會讓你笑或讓你生氣？用 make＋人 寫。'},
  {id: 's10', card: 'causative', grammar: 'let＋人＋原形動詞', need: /\blets?\b/i, needWord: 'let', check: 'causative',
    ask: '週末爸媽會讓你做什麼？用 let＋人 寫。'},
  {id: 's11', card: 'spend', grammar: 'spend＋時間＋V-ing', need: /\b(spend|spends|spent)\b/i, needWord: 'spend', check: 'spend',
    ask: '你每天花多少時間寫功課或練習？用 spend 寫。'},
  {id: 's12', card: 'u32-1129-take-time', grammar: 'It takes＋人＋時間＋to＋原形動詞', need: /\bit\s+(takes|took|take)\b/i, needWord: 'It takes', check: 'take',
    ask: '你從家裡到學校要花多久？用 It takes 寫。'},
  {id: 's13', card: 'comparison', grammar: '比較級＋than', need: /\bthan\b/i, needWord: 'than', check: 'compare',
    ask: '比較兩種你喜歡的動物或食物。用比較級和 than 寫。'},
  {id: 's14', card: 'learned-infinitive', grammar: 'want／plan＋to＋原形動詞', need: /\b(want|wants|wanted|plan|plans|planned)\b/i, needWord: 'want', check: 'infinitive',
    ask: '這個寒假你想做一件什麼事？用 want 寫。'},
  {id: 's15', card: 'learned-gerund', grammar: 'enjoy＋V-ing', need: /\b(enjoy|enjoys|enjoyed)\b/i, needWord: 'enjoy', check: 'gerund',
    ask: '放假的時候你喜歡做什麼？用 enjoy 寫。'},
  {id: 's16', card: 'help', grammar: 'help＋人＋原形動詞', need: /\b(help|helps|helped)\b/i, needWord: 'help', check: 'help',
    ask: '你常幫家人做什麼家事？用 help＋人 寫。'},
];
const SENT_GUIDE = {
  need: w => '這題要用「' + w + '」，你的句子有用到嗎？',
  // 時態引導分三步依序問（GPT 017）：時間線索 → 主詞配 have／has → 動詞的形；只問不給答案。
  perfect: (item, raw) => [
    item?.question ? '① 這句是在問對方「有沒有做過」嗎？' : '① ' + (item?.needWord || 'since／for') + ' 說的是從以前開始的事，到現在還是這樣嗎？',
    item?.question ? '② 問的是 you，句子開頭要用 Have 還是 Has？' : '② 主詞是' + sentSubject(raw) + '，要用 have 還是 has？',
    '③ have／has 後面的動詞，要用原形還是過去分詞？想想 learn、live、be 會變成什麼。'].join('\n'),
  passive: '主角是自己做，還是「被」做？被做的時候，be 後面接動詞的哪一種形？',
  past: '這件事已經發生了嗎？發生過的事，動詞要變成什麼樣子？',
  causative: 'make／let 後面先放人，再接什麼？要不要加 to？',
  spend: 'spend＋時間 後面接要做的事，那個動詞要加什麼？',
  take: 'It takes＋（人）＋時間，後面要怎麼接要做的事？',
  compare: '兩樣東西比較，形容詞要怎麼變？',
  infinitive: 'want／plan 後面接動詞，中間要放哪個小字？',
  gerund: 'enjoy 後面的動詞要加什麼？',
  help: 'help＋人 後面，動詞要用哪一種樣子？',
  capital: '英文句子的第一個字母要大寫還是小寫？',
  end: '句子寫完了，最後要放什麼符號？',
  question: '這是一個問句，最後要放什麼符號？',
  spell: list => '這幾個字再看一次，拼對了嗎？' + list.join('、'),
  short: '再多寫幾個字，把情境說完整。',
  english: '先寫出你會的英文字（例如 I、have、since），不會的再用中文。',
};
// 找句子的主詞給引導用（I、my mom、Mary and I…），找不到就問「誰」。
function sentSubject(raw) {
  const t = String(raw || '').replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, ' ').match(/[A-Za-z][A-Za-z'’]*/g) || [];
  if (!t.length) return '誰';
  const low = t.map(x => x.toLowerCase());
  let n = 1;
  if (low[1] === 'and') n = 3;
  else if (/^(?:my|your|his|her|our|their|the|this|that)$/.test(low[0])) n = 2;
  const s = t.slice(0, n).map((x, i) => x.toLowerCase() === 'i' ? 'I' : i === 0 && /^(?:my|your|his|her|our|their|the|this|that|he|she|we|they|you|it)$/.test(low[0]) ? low[0] : x).join(' ');
  return ' ' + s;
}
let sentFeedback = null;

function sentStore() { return S.englishSentence || (S.englishSentence = {version: 1, runs: []}); }
function sentDay() { return poolDay(missionDate()); }
function sentToday(day = sentDay()) {
  return !!poolDate(day) && SENT_DAYS.includes(new Date(day + 'T00:00:00Z').getUTCDay());
}
function sentRun(day = sentDay()) { return sentStore().runs.find(r => r.day === day) || null; }
function sentItem(id) { return SENT_BANK.find(x => x.id === id) || null; }

// ---- 字形判斷
let sentFormsCache = null;
function sentForms() {
  if (sentFormsCache) return sentFormsCache;
  const pp = new Set(), past = new Set(), base = new Set();
  for (const line of typeof PAST_PARTICIPLE_ROWS === 'undefined' ? [] : PAST_PARTICIPLE_ROWS) {
    const cols = typeof line === 'string' ? line.split('|') : [line?.base, line?.past, line?.pp].map(x => String(x || ''));
    if (cols.length < 3 || !cols[0]) continue;
    base.add(cols[0].trim().toLowerCase());
    cols[1].split(/[／\/]/).forEach(w => past.add(w.trim().toLowerCase()));
    cols[2].split(/[／\/]/).forEach(w => pp.add(w.trim().toLowerCase()));
  }
  ['been', 'done', 'gone', 'seen', 'taken', 'eaten', 'given', 'known', 'written', 'spoken', 'built', 'made', 'had', 'taught', 'bought', 'found', 'grown', 'learnt', 'learned', 'lived', 'played', 'studied', 'cleaned', 'visited']
    .forEach(w => pp.add(w));
  if (typeof TAP_IRREGULAR === 'object') for (const [form, b] of Object.entries(TAP_IRREGULAR)) { base.add(b); if (!pp.has(form)) past.add(form); }
  ['was', 'were', 'went', 'did', 'had', 'saw', 'ate', 'made', 'took', 'came', 'got', 'played'].forEach(w => past.add(w));
  return (sentFormsCache = {pp, past, base});
}
function sentWords(text) { return (String(text).match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || []).map(w => w.toLowerCase()); }
// 句中寫中文的地方用 SENT_ZH 代替：網站看不懂中文，那一格先當作對，交給 Claude 教。
const SENT_ZH = 'zhword';
function sentIsPP(w) { const f = sentForms(); return w === SENT_ZH || f.pp.has(w) || /[a-z]{2,}ed$/.test(w); }
function sentIsPast(w) { const f = sentForms(); return w === SENT_ZH || f.past.has(w) || /[a-z]{2,}ed$/.test(w); }
function sentNotIng(w) { return w === SENT_ZH || !sentIsIng(w); }
function sentIsIng(w) { return w === SENT_ZH || /[a-z]{2,}ing$/.test(w) && !['thing', 'something', 'anything', 'nothing', 'everything', 'morning', 'evening', 'spring', 'king', 'ring', 'sing', 'bring', 'swing', 'ceiling', 'building', 'during'].includes(w); }
const SENT_BE = ['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', "it's", "that's", "they're", "we're", "i'm", "he's", "she's"];
const SENT_FUNCTION = new Set(('i me my mine you your he him his she her it its we us our they them their a an the and or but so because if when than then to of in on at for from with by about into over under after before since ' +
  'am is are was were be been being have has had do does did done can could will would should may might must not no yes this that these those there here what who where why how which ' +
  "very too also just more most less every some any all each many much one two three four five six seven eight nine ten last next ago yesterday today tomorrow weekend ever never " +
  "i'm it's don't doesn't didn't can't won't isn't aren't wasn't i've you've we've they've let's").split(/\s+/));

// 回傳要問的引導問題（每項一個 key），不給答案。
function sentCheck(item, text) {
  const raw = String(text || '').trim(), issues = [];
  const en = raw.replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, ' ').trim();
  const words = sentWords(raw.replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, ' ' + SENT_ZH + ' ')), hasZh = /[\u3400-\u9fff]/.test(raw);
  if (!words.some(x => x !== SENT_ZH) && hasZh) return [{key: 'english', text: SENT_GUIDE.english}];
  if (words.filter(x => x !== SENT_ZH).length + (hasZh ? 1 : 0) < 3) return [{key: 'short', text: SENT_GUIDE.short}];
  const firstLetter = raw.match(/[A-Za-z\u3400-\u9fff]/)?.[0];
  if (firstLetter && /[a-z]/.test(firstLetter)) issues.push({key: 'capital', text: SENT_GUIDE.capital});
  const last = raw.replace(/[\s"」』）)]+$/, '').slice(-1);
  if (item.question ? !/[?？]/.test(last) : !/[.!?。！？]/.test(last)) issues.push({key: item.question ? 'question' : 'end', text: item.question ? SENT_GUIDE.question : SENT_GUIDE.end});
  if (item.need && !item.need.test(en)) issues.push({key: 'need', text: SENT_GUIDE.need(item.needWord)});
  else if (!sentGrammarOK(item.check, words)) { const g = SENT_GUIDE[item.check]; issues.push({key: item.check, text: typeof g === 'function' ? g(item, raw) : g}); }
  const bad = sentSpell(en);
  if (bad.length) issues.push({key: 'spell', text: SENT_GUIDE.spell(bad), words: bad});
  return issues;
}
function sentAfter(words, i, n = 3) { return words.slice(i + 1, i + 1 + n); }
function sentGrammarOK(check, w) {
  const at = re => w.map((x, i) => re.test(x) ? i : -1).filter(i => i >= 0);
  const isObj = x => !!x && !['to', 'a', 'an', 'the'].includes(x);
  const POSS = ['my', 'your', 'his', 'her', 'our', 'their', 'the', 'a', 'an', 'its'];
  // 受詞可能是兩個字（my mom）：回傳受詞後面那個字
  const afterObj = i => { let j = i + 1; if (POSS.includes(w[j])) j++; return {obj: w[j], next: w[j + 1], after: w[j + 2]}; };
  switch (check) {
    case 'perfect': return at(/^(have|has|haven't|hasn't|[a-z]+'ve)$/).some(i => sentAfter(w, i).some(x => !['you', 'ever', 'never', 'not', 'already', 'just'].includes(x) && sentIsPP(x)));
    case 'passive': return w.some((x, i) => SENT_BE.includes(x) && sentAfter(w, i, 2).some(y => sentIsPP(y)));
    case 'past': return w.some(x => sentIsPast(x) || x === "didn't") &&
      !w.some((x, i) => (x === 'did' || x === "didn't") && sentAfter(w, i, 2).some(y => y !== SENT_ZH && y !== 'did' && sentIsPast(y)));
    case 'causative': return at(/^(make|makes|made|let|lets)$/).some(i => {
      const {obj, next} = afterObj(i);
      return isObj(obj) && !!next && next !== 'to' && sentNotIng(next);
    });
    case 'spend': return at(/^(spend|spends|spent)$/).some(i => sentAfter(w, i, 6).some(sentIsIng));
    case 'take': return at(/^(takes|took|take)$/).some(i => {
      const rest = sentAfter(w, i, 7), k = rest.indexOf('to');
      return k > 0 && !rest.slice(0, k).some(x => x !== SENT_ZH && sentIsIng(x)) && !!rest[k + 1] && sentNotIng(rest[k + 1]) && !/[a-z]ed$/.test(rest[k + 1]);
    });
    case 'compare': return at(/^than$/).some(i => w.slice(Math.max(0, i - 4), i).some(x => /[a-z]{2,}er$/.test(x) || ['more', 'less', 'better', 'worse'].includes(x)));
    case 'infinitive': return at(/^(want|wants|wanted|plan|plans|planned)$/).some(i => {
      const r = sentAfter(w, i, 2);
      return r[0] === 'to' && !!r[1] && sentNotIng(r[1]);
    });
    case 'gerund': return at(/^(enjoy|enjoys|enjoyed)$/).some(i => sentAfter(w, i, 2).some(sentIsIng));
    case 'help': return at(/^(help|helps|helped)$/).some(i => {
      const {obj, next, after} = afterObj(i);
      if (!isObj(obj) || !next) return false;
      return next === 'to' ? !!after && sentNotIng(after) : sentNotIng(next) && !/[a-z]{2,}ed$/.test(next);
    });
  }
  return true;
}
// 拼字：查不到的英文字才問（人名、地名大寫字不問）。
function sentSpell(en) {
  const out = [], tokens = String(en).match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
  tokens.forEach((t, i) => {
    const w = t.toLowerCase();
    if (w.length < 3 || SENT_FUNCTION.has(w) || i > 0 && /^[A-Z]/.test(t)) return;
    if (sentForms().pp.has(w) || sentForms().past.has(w) || sentForms().base.has(w)) return;
    let hit = '';
    try { hit = typeof tapWordGloss === 'function' ? tapWordGloss(w).meaning : ''; } catch {}
    if (!hit && !out.includes(t)) out.push(t);
  });
  return out.slice(0, 4);
}
function sentChinese(text) { return [...new Set(String(text || '').match(/[\u3400-\u9fff\uf900-\ufaff]+/g) || [])]; }

// ---- 選題：最近 7 天文法首答錯的觀念優先，再輪流；最近 8 次出過的題目先不出。
function sentRecentWrongCards(day) {
  const cards = new Map();
  try {
    const from = poolOffset(day, -7);
    for (const a of allReportSessions()) {
      if (!a || a.zone === 1 || /placement/i.test(String(a.activityKey || ''))) continue;
      const qs = questions(a), seen = new Set();
      for (const row of a.rows || []) {
        if (seen.has(row.q)) continue;
        seen.add(row.q);
        const q = qs[row.q], d = poolActualDay(row, a.date);
        if (!q || row.correct !== false || q[5] && q[5] !== 'grammar' || d < from || d >= day) continue;
        const k = typeof teacherKeyFor === 'function' ? teacherKeyFor(q, null) : null;
        if (k) cards.set(k, (cards.get(k) || 0) + 1);
      }
    }
  } catch (error) { console.warn('造句挑觀念失敗', error); }
  return [...cards.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function sentPick(day) {
  const runs = sentStore().runs.slice().sort((a, b) => a.day.localeCompare(b.day));
  const recent = new Set(runs.slice(-8).map(r => r.item));
  const lastUse = new Map(runs.map(r => [r.item, r.day]));
  const fresh = SENT_BANK.filter(x => !recent.has(x.id));
  const pool = fresh.length ? fresh : SENT_BANK.slice().sort((a, b) => String(lastUse.get(a.id) || '').localeCompare(String(lastUse.get(b.id) || '')));
  for (const card of sentRecentWrongCards(day)) {
    const hit = pool.find(x => x.card === card);
    if (hit) return {item: hit, why: 'recent-wrong:' + card};
  }
  const lastCard = sentItem(runs.at(-1)?.item)?.card;
  return {item: pool.find(x => x.card !== lastCard) || pool[0], why: 'rotation'};
}
function sentStart() {
  const day = sentDay();
  if (!sentToday(day)) { note('造句是週一、三、五。'); return; }
  let run = sentRun(day);
  if (!run) {
    const {item, why} = sentPick(day);
    run = {id: crypto.randomUUID(), day, item: item.id, why, first: null, revised: null, chinese: [], complete: false, copied: 0,
      started: new Date().toISOString(), ended: null};
    sentStore().runs.push(run);
    save();
  }
  sentFeedback = null;
  page('sentence');
}
function sentSubmit() {
  const run = sentRun(); if (!run) return;
  const box = document.getElementById('sentInput'), text = String(box?.value || '').trim().slice(0, 300);
  if (!text) { sentFeedback = {empty: true}; render(); return; }
  const item = sentItem(run.item), issues = sentCheck(item, text), stamp = new Date().toISOString();
  const entry = {text, time: stamp, issues: issues.map(x => x.key), spell: issues.find(x => x.key === 'spell')?.words || []};
  if (!run.first) run.first = entry;
  else if (!run.revised) run.revised = entry;
  run.chinese = [...new Set([...run.chinese, ...sentChinese(text)])];
  if (!issues.length || run.revised) { run.complete = true; run.ended = stamp; }
  sentFeedback = null;
  save();
  render();
}
function sentCopyText(run) {
  const item = sentItem(run.item), last = run.revised || run.first;
  const left = (last?.issues || []).map(k => ({need: '還沒用到目標字', capital: '句首大寫', end: '句尾標點', question: '問號', spell: '拼字：' + (last.spell || []).join('、'), short: '句子太短', english: '還沒有英文字'}[k] || '目標文法'));
  return ['【英文造句】' + run.day.slice(5).replace('-', '/'),
    '題目：' + item.ask,
    '目標文法：' + item.grammar,
    '第一次：' + (run.first?.text || ''),
    '修改後：' + (run.revised?.text || '（第一次就通過網站檢查）'),
    '網站檢查：' + (left.length ? '還要看 ' + left.join('、') : '都通過'),
    '句子裡的中文：' + (run.chinese.length ? run.chinese.join('、') : '沒有'),
    '請用問問題的方式帶我改這個句子，並教我句子裡中文的英文說法。'].join('\n');
}
function sentCopy() {
  const run = sentRun(); if (!run) return;
  const text = sentCopyText(run);
  run.copied = (run.copied || 0) + 1;
  save();
  const done = () => { sentFeedback = {copied: true}; render(); };
  try {
    if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(text).then(done, () => { sentFeedback = {copyBox: true}; render(); }); return; }
  } catch {}
  sentFeedback = {copyBox: true};
  render();
}
function sentLeave() { sentFeedback = null; page('daily'); }

// ---- 畫面
function sentScreen() {
  const run = sentRun();
  if (!run) { view = 'daily'; return sentRenderBase(); }
  const item = sentItem(run.item), fb = sentFeedback || {};
  const head = '<section class="quest panel sentence"><div class="tag">英文造句</div><h1>' + E(item.ask) + '</h1>' +
    '<p class="sent-grammar">目標：' + E(item.grammar) + '</p>';
  if (!run.complete) {
    const issues = run.first ? sentCheck(item, run.first.text) : [];
    const ask = run.first ? '<div class="sent-guide" role="status"><p>先想一想，再改一次：</p><ul>' + issues.map(x => '<li>' + E(x.text).split('\n').join('<br>') + '</li>').join('') + '</ul></div>' : '';
    $('#app').innerHTML = head + (run.first ? '<p class="sent-mine">第一次：' + E(run.first.text) + '</p>' : '<p class="sent-tip">不會的字可以先寫中文。</p>') + ask +
      '<textarea id="sentInput" rows="3" maxlength="300" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false">' + E(run.first?.text || '') + '</textarea>' +
      (fb.empty ? '<p class="sent-guide" role="status">先寫一句再檢查。</p>' : '') +
      '<p class="sent-actions">' + btn(run.first ? '改好了' : '檢查', 'sentSubmit()', 'primary') + btn('先離開', 'sentLeave()') + '</p></section>';
    return;
  }
  const last = run.revised || run.first, left = sentCheck(item, last.text);
  const box = fb.copyBox ? '<textarea class="sent-copybox" rows="8" readonly onclick="this.select()">' + E(sentCopyText(run)) + '</textarea><p>長按或全選，複製後貼給 Claude。</p>' : '';
  $('#app').innerHTML = head +
    '<p class="sent-mine">' + (run.revised ? '第一次：' + E(run.first.text) + '<br>修改後：' : '你的句子：') + E(last.text) + '</p>' +
    '<div class="sent-guide" role="status">' + (left.length ? '<p>改好了！還不確定的地方，交給 Claude 一起看：</p><ul>' + left.map(x => '<li>' + E(x.text).split('\n').join('<br>') + '</li>').join('') + '</ul>'
      : '<p>✓ 網站檢查都過了！</p>') + (run.chinese.length ? '<p>中文的字：' + E(run.chinese.join('、')) + '，Claude 教你英文怎麼說。</p>' : '') + '</div>' +
    '<p class="sent-actions">' + btn(fb.copied ? '✓ 已複製' : '📋 複製給 Claude', 'sentCopy()', 'primary') + btn('回首頁', 'sentLeave()') + '</p>' +
    (fb.copied ? '<p class="sent-tip">請家長貼給 Claude，改完再回來重寫一次。</p>' : '') + box + '</section>';
}
const sentRenderBase = render;
render = function () {
  if (view !== 'sentence') return sentRenderBase();
  sentScreen();
};
(function sentStyle() {
  if (document.getElementById('sentStyle')) return;
  const s = document.createElement('style');
  s.id = 'sentStyle';
  s.textContent = '.sentence textarea{width:100%;box-sizing:border-box;font-size:1.15em;padding:.5em;border-radius:10px;margin:.4em 0}' +
    '.sent-grammar{font-weight:600}.sent-mine{padding:.5em .7em;border-radius:10px;background:rgba(128,128,128,.08);line-height:1.6}' +
    '.sent-guide{padding:.4em .8em;border-left:4px solid #e0a030;background:rgba(224,160,48,.08);border-radius:6px}.sent-guide ul{margin:.3em 0;padding-left:1.2em}' +
    '.sent-actions{display:flex;flex-wrap:wrap;gap:.5em;margin-top:.8em}.sent-tip{opacity:.8}';
  document.head.appendChild(s);
})();

// ---- 首頁：週一三五在「今天的英文冒險」加一格「造句」（不算進每日完成）
function sentCardHTML() {
  const run = sentRun(), done = !!run?.complete, n = done ? 1 : 0;
  const state = done ? 'complete' : run?.first ? 'current' : 'waiting';
  return itemCard({title: '造句', desc: '1句', n, max: 1, done, state, lap: 0, action: 'sentStart()', note: done ? '可以按進去複製給 Claude' : ''});
}
const sentBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = sentBeforeEnglishHub(...args);
  if (!SENT_HUB_ON || !sentToday()) return html;
  let card;
  try { card = sentCardHTML(); } catch (error) { console.warn('造句卡片失敗', error); return html; }
  const start = html.indexOf('aria-label="今天的英文冒險"');
  const mark = '</div><p class="focus-quiet">每完成一項';
  const at = start < 0 ? -1 : html.indexOf(mark, start);
  if (at >= 0) return html.slice(0, at) + card + html.slice(at);
  return html + '<section class="panel focus-daily" aria-label="造句"><div class="focus-task-grid">' + card + '</div></section>';
};

// ---- 家長每日分析：題目、兩次句子、網站檢查結果、中文字
const sentParentReport = parentReport;
parentReport = function (d = date()) {
  const r = sentParentReport(d);
  const runs = sentStore().runs.filter(x => x.first && x.day === (r.date || d));
  if (!runs.length) return r;
  const label = k => ({need: '沒用目標字', capital: '句首大寫', end: '句尾標點', question: '問號', spell: '拼字', short: '太短', english: '全是中文'}[k] || '目標文法');
  const lines = ['\n【英文造句】'];
  for (const run of runs) {
    const item = sentItem(run.item);
    lines.push('題目 ' + run.item + '（' + item.grammar + (run.why?.startsWith('recent-wrong') ? '，最近答錯的觀念' : '') + '）：' + item.ask);
    lines.push('第一次：' + run.first.text + '｜網站檢查：' + (run.first.issues.length ? run.first.issues.map(label).join('、') : '通過'));
    if (run.revised) lines.push('修改後：' + run.revised.text + '｜網站檢查：' + (run.revised.issues.length ? run.revised.issues.map(label).join('、') : '通過'));
    if (run.chinese.length) lines.push('寫中文的字（教了英文再進單字複習）：' + run.chinese.join('、'));
    lines.push(run.copied ? '已按「複製給 Claude」' + run.copied + ' 次。' : '還沒複製給 Claude。');
  }
  lines.push('網站檢查只看規則（目標文法、大寫、標點、拼字），句意與用字由 Claude 教學時再看；不算進每日完成。');
  r.text += lines.join('\n');
  return r;
};
