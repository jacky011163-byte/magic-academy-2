'use strict';
// 💪 強化挑戰（家長 12/14 決定）：國文、英文首頁各一格，專練最需要加強的一類。
// 國文：從定位測驗「先教／還要練」的類別，加上最近 7 天答錯最多的類別，挑出今天最弱的一類，出 10 題（上次答錯的先出）。
// 英文：用文法考點證據（focus-drill.js），錯題待回測、待驗證的考點先出，10 題。
// 做之前給一句提示，做完（含訂正）給一句鼓勵和這回的首答成績；每回 10 寶石＋10 金幣，每科每天最多 2 回有獎勵。
// 國文另有「長篇挑戰」（家長 12/16）：國中程度的長文（〈荷塘月色〉〈敬業與樂業〉…）一篇 6 題，獎勵和次數跟一般強化挑戰共用。
// 不算進「完成每天的練習」；作答照常記成證據（國文記在國文 runs，cn40Scope = 'strengthen'；英文記在 S.sessions）。

const ST_GEMS = 10, ST_COINS = 10, ST_SIZE = 10, ST_DAILY_REWARDS = 2;
const ST_CN_LABELS = {sound: '字音', shape: '字形', meaning: '字義', classic: '文言字詞', idiom: '成語',
  修辭: '修辭', 標點: '標點', 六書: '六書', 題辭: '題辭', 書信: '書信', 人物典故: '人物典故'};
const ST_CN_TIPS = {
  sound: '先想這個字在句子裡的意思：意思不同，讀音常常就不同。',
  shape: '先看部首：和水有關用「氵」、和說話有關用「言」，再想整個詞的意思。',
  meaning: '把字放回句子裡讀一讀，換成白話說說看通不通。',
  classic: '古文常常一個字就是一個詞，先找它在句子裡當什麼用。',
  idiom: '先圈出句子的關鍵詞，再想成語是稱讚還是批評。',
  修辭: '先找關鍵字：有「像、好比」是譬喻，東西會做人的動作是轉化。',
  標點: '先看句子在做什麼：引別人的話、列舉，還是在問問題。',
  六書: '把字拆開看：兩個意思合起來是會意，一邊表意一邊表音是形聲。',
  題辭: '先看送給誰、什麼場合，再挑合適的題辭。',
  書信: '先分清楚寫給長輩、平輩還是晚輩，再挑用語。',
  人物典故: '先想故事的主角做了什麼事，再對到成語或稱呼。'};
const ST_CN_PLACE = {sound: 'sound', shape: 'shape', meaning: 'meaning', idiom: 'idiom', rhetoric: '修辭', punct: '標點', liushu: '六書'};

// ---- 獎勵紀錄
function stStore() { return S.strengthen || (S.strengthen = {version: 1, claims: []}); }
function stRewardedToday(subject, day = date()) { return stStore().claims.filter(c => c.subject === subject && c.day === day).length; }
function stRewardLeft(subject) { return Math.max(0, ST_DAILY_REWARDS - stRewardedToday(subject)); }
function stGrant(subject, id, cat) {
  const store = stStore(), day = date();
  if (store.claims.some(c => c.id === id) || stRewardedToday(subject, day) >= ST_DAILY_REWARDS) return false;
  journalAction('完成強化挑戰（' + (subject === 'chinese' ? '國文' : '英文') + '）：' + ST_GEMS + '寶石＋' + ST_COINS + '金幣', () => {
    S.gems += ST_GEMS;
    initCampaign().coins += ST_COINS;
    store.claims.push({id, subject, day, cat: String(cat || ''), time: new Date().toISOString(), gems: ST_GEMS, coins: ST_COINS});
  });
  return true;
}
function stCheer(label, right, total, rewarded) {
  const head = right >= total - 1 ? '太棒了！' : right * 10 >= total * 7 ? '做得好！' : '辛苦了！';
  const body = right >= total - 1 ? label + '越來越穩了。' : right * 10 >= total * 7 ? '錯的都訂正了，下次會更熟。' : '錯的題都訂正了，這就是在變強。';
  return head + label + '第一次就答對 ' + right + '/' + total + '。' + body +
    (rewarded ? '　＋' + ST_GEMS + '寶石＋' + ST_COINS + '金幣' : '　今天的強化獎勵已領完，這回是額外練習。');
}

// ---- 國文：分類、挑最弱的一類、出題
function stCnCat(q) {
  if (!q || q.passageId || q.cnMixKind === 'app' || q.cnMixKind === 'appx' || q.cnMixKind === 'xuzi') return null;
  if (q.commonCat) return ST_CN_LABELS[q.commonCat] ? q.commonCat : null;
  if (q.placementCategory) return ST_CN_PLACE[q.placementCategory] || null;
  if (/成語/.test(q.skill || '')) return 'idiom';
  if (/修辭|標點|六書|題辭|書信|典故|敬謙|詞語/.test(q.skill || '')) return null;
  // 字義只收「字義、詞義」題（時辰、節氣、稱謂等雜項不算進來，挑戰才集中在同一件事上）。
  const cat = cnMixSoundCat(q), skill = q.skill || '';
  if (cat === 'meaning' || cat === 'classic') return /^文言/.test(skill) ? 'classic' : /字義|詞義/.test(skill) ? 'meaning' : null;
  return cat;
}
const ST_CN_KINDS = ['一般混合', '成語', '四季時間詞回測', '易混字音回測', '文言強化', '字形改錯'];
let stCnPoolCache = null;
function stCnPool() {
  const day = date();
  if (stCnPoolCache?.day === day && stCnPoolCache.rev === S.practicePool?.revision) return stCnPoolCache.list;
  const out = new Map();
  const add = q => { if (q && q.stem && Array.isArray(q.opts) && q.group !== 'placement' && stCnCat(q)) { const f = cn40Family(q); if (!out.has(f)) out.set(f, q); } };
  try {
    const pool = S.practicePool, retired = new Set(pool?.retired?.map(r => r.itemId) || []);
    poolItems(pool).filter(it => ST_CN_KINDS.includes(poolEntryKind(it)) && poolVerified(it) && !retired.has(it.itemId) &&
      !(day < it.earliestDate) && !(it.latestDate && day > it.latestDate)).forEach(it => add(poolChineseQuestion(it, pool)));
  } catch (error) { console.warn('強化挑戰：讀題目池失敗', error); }
  try { [...cn33Questions, ...cn80Pool()].filter(q => !q.passageId).forEach(add); } catch (error) { console.warn('強化挑戰：讀國文題庫失敗', error); }
  CNMIX_COMMON_QS.forEach(add);
  stCnPoolCache = {day, rev: S.practicePool?.revision, list: [...out.values()]};
  return stCnPoolCache.list;
}
function stDaysAgo(day, n) { return new Date(Date.parse(day) - n * 864e5).toISOString().slice(0, 10); }
// 每一類的分數：最近 7 天第一次作答答錯的比例（至少答過 3 題才算），加上定位測驗「先教」0.35、「還要練」0.15。
function stCnWeakest(history = cn40First(), day = date()) {
  const from = stDaysAgo(day, 7), tally = {};
  for (const row of history) {
    if (String(row.day || '') < from) continue;
    const cat = stCnCat(row.question);
    if (!cat) continue;
    const t = tally[cat] ||= {n: 0, miss: 0};
    t.n++; if (row.correct === false) t.miss++;
  }
  const boost = {};
  try {
    const done = cnPlacementDone();
    if (done) for (const c of cnPlacementSummary(done).list) {
      const cat = ST_CN_PLACE[c.cat];
      if (cat) boost[cat] = c.level === '先教' ? .35 : c.level === '還要練' ? .15 : 0;
      if (c.cat === 'liushu' && boost[cat]) boost['題辭'] = boost[cat];
    }
  } catch (error) { console.warn(error); }
  const pool = stCnPool(), count = Map.groupBy(pool, stCnCat);
  const list = Object.keys(ST_CN_LABELS).filter(cat => (count.get(cat)?.length || 0) >= ST_SIZE).map(cat => {
    const t = tally[cat] || {n: 0, miss: 0};
    return {cat, n: t.n, miss: t.miss, rate: t.n ? (t.n - t.miss) / t.n : null, score: (t.n >= 3 ? t.miss / t.n : 0) + (boost[cat] || 0)};
  }).sort((a, b) => b.score - a.score || b.miss - a.miss || Object.keys(ST_CN_LABELS).indexOf(a.cat) - Object.keys(ST_CN_LABELS).indexOf(b.cat));
  return list[0] || {cat: 'shape', n: 0, miss: 0, rate: null, score: 0};
}
// 出題：上次答錯的先（每 3 題 2 題錯題），再來沒做過的，再來最久沒做的；今天強化挑戰已出過的不重複。
function stCnQuestions(cat, history = cn40First(), day = date()) {
  const byFamily = Map.groupBy(history, row => cn40Family(row.question));
  const todayDone = new Set(cn40Runs().filter(r => r.cn40Scope === 'strengthen' && r.date === day).flatMap(r => r.questions.map(q => cn40Family(q))));
  const cands = stCnPool().filter(q => stCnCat(q) === cat && !todayDone.has(cn40Family(q))).map((q, i) => {
    const rows = byFamily.get(cn40Family(q)) || [];
    return {q, i, miss: rows.at(-1)?.correct === false, seen: rows.length, last: String(rows.at(-1)?.day || '')};
  });
  const wrong = cands.filter(x => x.miss).sort((a, b) => a.last.localeCompare(b.last) || a.i - b.i);
  const rest = cands.filter(x => !x.miss).sort((a, b) => Number(a.seen > 0) - Number(b.seen > 0) || a.last.localeCompare(b.last) || a.i - b.i);
  const out = [];
  while (out.length < ST_SIZE && (wrong.length || rest.length)) {
    for (const from of [wrong, wrong, rest]) { const x = from.shift() || rest.shift() || wrong.shift(); if (x && out.length < ST_SIZE) out.push(x.q); }
  }
  return out;
}
// 一般強化挑戰和長篇挑戰各自接著做（long = true 找長篇那一回）。
function stCnOpen(long = false) {
  const c = cnState(), mine = r => r?.cn40Scope === 'strengthen' && (r.strengthen?.cat === 'long') === long;
  if (mine(c.active)) return c.active;
  return cn40Runs().find(r => mine(r) && !r.complete && r.date === date()) || null;
}
function stCnLabel(r) { return r?.strengthen?.cat === 'long' ? '長篇〈' + (r.strengthen.title || '') + '〉' : ST_CN_LABELS[r?.strengthen?.cat] || ''; }
const ST_LONG_TIP = '先把全文讀一遍，再一段一段想：這段在寫什麼、怎麼寫、和主旨有什麼關係。看不懂的詞先查文章最後的【詞語】。';

// ---- 國文：長篇挑戰。先做完開了頭的那篇，再照順序開新篇，全部做過才回頭挑最久沒做的。
function stLongPick(history = cn40First()) {
  return CNMIX_APPX_QS.map((qs, a) => {
    const rows = history.filter(row => row.question?.passageId === 'cnmix-appx-' + a), done = new Set(rows.map(row => row.question.id));
    const fresh = qs.filter(q => !done.has(q.id)).length;
    return {a, qs, last: String(rows.at(-1)?.day || ''), group: fresh && rows.length ? 0 : fresh ? 1 : 2};
  }).sort((x, y) => x.group - y.group || (x.group === 1 ? 0 : x.last.localeCompare(y.last)) || x.a - y.a)[0] || null;
}
function stLongStart() {
  const open = stCnOpen(true);
  if (open) { if (cnState().active !== open) cn40Activate(open); else page('cnQuiz'); return; }
  const pick = stLongPick();
  if (!pick) { note('長篇挑戰的文章還沒準備好。'); return; }
  const title = pick.qs[0]?.passageTitle || '';
  cn40Suspend();
  cnState().active = {id: crypto.randomUUID(), subject: '國文', cn40Scope: 'strengthen', cn40Plan: 'strengthen:' + date(), cn40Task: 'long',
    area: 'cnStrengthen', title: '強化挑戰：長篇〈' + title + '〉', date: date(), mission: missionDate(new Date()), started: new Date().toISOString(),
    questions: pick.qs.map((q, i) => cn40QuestionSnapshot(q, 'strengthen-long:' + i)), rows: [], corrections: [], pos: 0, hint: false, feedback: false,
    complete: false, reward: 0, strengthen: {cat: 'long', before: null, title}};
  page('cnQuiz');
}
function stCnStart() {
  const open = stCnOpen();
  if (open) { if (cnState().active !== open) cn40Activate(open); else page('cnQuiz'); return; }
  const weak = stCnWeakest(), qs = stCnQuestions(weak.cat);
  if (qs.length < ST_SIZE) { note('這一類的題目今天都練過了，明天再來挑戰！'); return; }
  cn40Suspend();
  cnState().active = {id: crypto.randomUUID(), subject: '國文', cn40Scope: 'strengthen', cn40Plan: 'strengthen:' + date(), cn40Task: weak.cat,
    area: 'cnStrengthen', title: '強化挑戰：' + ST_CN_LABELS[weak.cat], date: date(), mission: missionDate(new Date()), started: new Date().toISOString(),
    questions: qs.map((q, i) => cn40QuestionSnapshot(q, 'strengthen:' + i)), rows: [], corrections: [], pos: 0, hint: false, feedback: false,
    complete: false, reward: 0, strengthen: {cat: weak.cat, before: weak.rate}};
  page('cnQuiz');
}

const stBeforeCnPause = cn40Pause;
cn40Pause = function () {
  if (cnState().active?.cn40Scope !== 'strengthen') { stBeforeCnPause(); return; }
  cn40Suspend(); page('cnDaily');
};
const stBeforeCnFinish = cnFinish;
cnFinish = function (done) {
  const c = cnState(), r = c.active;
  if (r?.cn40Scope !== 'strengthen') { stBeforeCnFinish(done); return; }
  if (!done) { cn40Pause(); return; }
  if (!r.questions.every((q, i) => cn40Resolved(r, i)) || new Set(r.rows.filter(x => x.attempt === 1).map(x => x.q)).size !== r.questions.length) return;
  r.complete = true; r.ended = new Date().toISOString(); r.reward = 0;
  const right = r.questions.filter((q, i) => r.rows.find(x => x.q === i && x.attempt === 1)?.correct === true).length;
  const rewarded = stGrant('chinese', r.id, r.strengthen?.cat);
  if (rewarded) { r.reward = ST_GEMS; r.extraReward = {gems: ST_GEMS, coins: ST_COINS}; }
  r.strengthen = {...r.strengthen, right};
  c.runs = c.runs.filter(x => x.id !== r.id); c.runs.push(r); c.active = null;
  page('cnDaily'); save();
  note('💪 ' + stCheer(r.strengthen.cat === 'long' ? '長篇閱讀' : stCnLabel(r), right, r.questions.length, rewarded));
};
const stBeforeCnQuiz = cnQuiz;
cnQuiz = function () {
  stBeforeCnQuiz();
  const r = cnState().active;
  if (r?.cn40Scope !== 'strengthen') return;
  const scope = document.querySelector('.cn40-scope');
  if (scope) scope.textContent = '💪 強化挑戰：' + stCnLabel(r) + '　第 ' + (r.pos + 1) + ' / ' + r.questions.length + ' 題';
  const pause = document.querySelector('button[onclick="cn40Pause()"]');
  if (pause) pause.textContent = '先休息，下次接著做';
  document.querySelectorAll('#app .quest > p.muted').forEach(x => x.remove());
  const tip = r.strengthen?.cat === 'long' ? ST_LONG_TIP : ST_CN_TIPS[r.strengthen?.cat];
  const quest = document.querySelector('#app .quest');
  if (tip && r.pos === 0 && !r.feedback && quest?.firstElementChild) quest.firstElementChild.insertAdjacentHTML('afterend', '<aside class="feedback st-tip">💡 ' + E(tip) + '</aside>');
};

// ---- 英文：文法弱點考點 10 題
function stEnKey() { return 'strengthen:' + date() + ':en'; }
function stEnOpen() { return S.active?.activityKey === stEnKey() ? S.active : progressStore()[stEnKey()] || null; }
// 單元1「介系詞與交通」的 4 題其實考所有格和主詞動詞一致，解說卻講介系詞，強化挑戰先不出（之後修正題目再放回）。
function stEnSkip(q) { return String(q.unit) === '1' && q.point === '介系詞與交通'; }
function stEnPlan() {
  const base = focusGrammarPool;
  focusGrammarPool = () => base().filter(q => !stEnSkip(q));
  try { return focusGrammarPlan(ST_SIZE, 5); } finally { focusGrammarPool = base; }
}
function stEnStart() {
  const key = stEnKey();
  switchStudy(key, () => {
    const {qs} = stEnPlan();
    if (qs.length < 5) { note('今天需要加強的文法都練過了，明天再來挑戰！'); return; }
    const points = [...new Set(qs.map(q => q[8].point))];
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 0, pos: 0, rows: [], hint: false,
      revealed: false, waiting: false, questionSet: qs, activityKey: key, strengthen: {subject: 'english', points},
      lessonTitle: '💪 強化挑戰｜文法'};
    page('quest');
  });
}
const stBeforeFinish = finish;
finish = function (complete) {
  const a = S.active;
  if (a?.strengthen?.subject !== 'english') { stBeforeFinish(complete); return; }
  const qs = questions(a), done = !!complete && qs.every((_, i) => a.rows.findLast(r => r.q === i)?.correct === true);
  a.complete = done; a.ended = new Date().toISOString(); a.finishedDate = date(); a.video = '依家長設定不提供短片'; a.reward = 0;
  let rewarded = false;
  if (done) rewarded = stGrant('english', a.id, (a.strengthen.points || []).join('、'));
  const right = qs.filter((_, i) => a.rows.find(r => r.q === i && (r.attempt || 1) === 1)?.correct === true).length;
  a.strengthen = {...a.strengthen, right, rewarded};
  if (rewarded) a.extraReward = {gems: ST_GEMS, coins: ST_COINS};
  delete progressStore()[studyKey(a)];
  S.sessions = S.sessions.filter(s => s.id !== a.id); S.sessions.push(a); selected = a.id; S.active = null;
  page('result');
  if (done) note('💪 ' + stCheer('文法', right, qs.length, rewarded));
};
const stBeforeQuest = quest;
quest = function () {
  stBeforeQuest();
  const a = S.active;
  if (a?.strengthen?.subject !== 'english' || a.pos !== 0 || a.rows.length) return;
  $('#app').insertAdjacentHTML('afterbegin', '<aside class="feedback st-tip">💪 強化挑戰：練你最近容易錯的文法。💡 先圈出句子裡的關鍵字（時間、主詞、連接詞），再套公式。</aside>');
};
const stBeforeResult = result;
result = function () {
  stBeforeResult();
  const a = S.sessions.find(s => s.id === selected);
  if (a?.strengthen?.subject !== 'english' || !a.complete) return;
  $('#app').insertAdjacentHTML('afterbegin', '<section class="panel"><h2>💪 強化挑戰完成</h2><p>' +
    E(stCheer('文法', a.strengthen.right || 0, questions(a).length, a.strengthen.rewarded)) + '</p></section>');
};

// ---- 首頁卡片
// 國文卡片下面多一列「長篇挑戰」：國中程度的長文，一篇 6 題，和上面共用每天 2 回的獎勵。
function stLongRow() {
  try {
    const r = stCnOpen(true), pick = r ? null : stLongPick();
    const title = r?.strengthen?.title || pick?.qs[0]?.passageTitle;
    if (!title) return '';
    const n = r ? r.questions.length : pick.qs.length;
    return '<article class="focus-task" data-task-state="' + (r ? 'current' : 'waiting') + '"><div class="focus-task-info"><div class="focus-task-title"><h2>📖 長篇挑戰</h2></div>' +
      '<p class="focus-quiet">' + E('國中程度的長文：〈' + title + '〉（' + n + '題）') + '</p></div><div class="focus-task-actions">' +
      focusButton(r ? '繼續' : '挑戰長篇', 'stLongStart()') + '</div></article>';
  } catch (error) { console.warn('長篇挑戰卡片失敗', error); return ''; }
}
function stPanel(subject) {
  try {
    const left = stRewardLeft(subject);
    let title, open, action;
    if (subject === 'chinese') {
      const r = stCnOpen();
      open = !!r;
      title = ST_CN_LABELS[r?.strengthen?.cat || stCnWeakest().cat];
      action = 'stCnStart()';
    } else {
      open = !!stEnOpen();
      title = '文法弱點';
      action = 'stEnStart()';
    }
    const line = '今天練：' + title + '（' + ST_SIZE + '題）　' + (left ? '完成得 ' + ST_GEMS + '寶石＋' + ST_COINS + '金幣（今天還有 ' + left + ' 回）' : '今天的獎勵領完了，想練還可以做');
    return '<section class="panel focus-daily" aria-label="強化挑戰"><div class="focus-task-grid"><article class="focus-task" data-task-state="' +
      (open ? 'current' : 'waiting') + '"><div class="focus-task-info"><div class="focus-task-title"><h2>💪 強化挑戰</h2></div>' +
      '<p class="focus-quiet">' + E(line) + '</p></div><div class="focus-task-actions">' + focusButton(open ? '繼續' : '開始挑戰', action) +
      '</div></article>' + (subject === 'chinese' ? stLongRow() : '') + '</div></section>';
  } catch (error) { console.warn('強化挑戰卡片失敗', error); return ''; }
}
const stBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) { return stBeforeEnglishHub(...args) + stPanel('english'); };
const stBeforeChineseHub = focusedChineseHub;
focusedChineseHub = function (...args) { return stBeforeChineseHub(...args) + stPanel('chinese'); };

// ---- 存檔驗證：S.strengthen 可有可無；有的話結構要對。
const stValidBase = valid;
valid = function (s) {
  if (!stValidBase(s)) return false;
  const x = s.strengthen;
  if (!x) return true;
  return x.version === 1 && Array.isArray(x.claims) && new Set(x.claims.map(c => c?.id)).size === x.claims.length &&
    x.claims.every(c => c && typeof c.id === 'string' && ['chinese', 'english'].includes(c.subject) && typeof c.day === 'string' &&
      typeof c.time === 'string' && c.gems === ST_GEMS && c.coins === ST_COINS);
};
