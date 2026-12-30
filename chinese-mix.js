'use strict';
// 國文新計畫（家長 12/12 定案；網站版待家長試做後說「發布」才上線）。
// 一三五（組成A）：形音義20（新題10＋到期複習10）、成語10、語文常識5（修辭／標點／六書／題辭輪流）、白話1篇3題、
//                 文言1篇3題（家長 12/14 加：先複習 3 天前以上做過的篇，沒有才開新篇）；
//                 星期三另加「長篇閱讀賞析」：課本名篇1篇，6題抽3題。
// 二四六（組成B）：形音義20（到期複習優先）、成語10、白話1篇4題、文言1篇3題＋虛字2題。
// 週日不排練習；若仍練習，照組成A（沒有長篇賞析）。
// 複習回測改成答錯後第3天、第14天（原本第3、7天）。
// 定位測驗（另一份 PR）做完後，「還要練」「先教」的類別排在前面；沒做定位測驗時照原本排序。
// 作法：沿用「項目各自一回」（item-rounds.js），只在產生題目快照時依星期調整各項題量，並加上「語文常識」「長篇閱讀賞析」兩個項目。
// 舊版相容：快照仍保留 sound／idiom／vern／classic 四個欄位（沒有就是空陣列），退回舊版時仍讀得懂。

const CNMIX_ORDER = ['sound', 'idiom', 'common', 'vern', 'classic', 'app'];
const CNMIX_TITLES = {sound: '形音義', idiom: '成語應用', common: '語文常識', vern: '白話文閱讀', classic: '文言文閱讀', app: '長篇閱讀賞析'};
const CNMIX_COMMON_CATS = ['修辭', '標點', '六書', '題辭', '書信', '人物典故'];
const CNMIX_START = '2026-12-14';

// ---- 題目：把資料轉成國文練習用的格式
function cnMixQuestion(kind, id, item, extra) {
  const [stem, opts, ai, clue, rule, elim, example] = item;
  const elimList = Object.entries(elim || {}).map(([i, t]) => '「' + opts[i] + '」：' + t);
  return {id, family: id, group: 'cnmix', concept: 'cnmix:' + id, stem, opts: opts.slice(), ans: opts[ai], hint: clue,
    explain: '① 找線索：' + clue + '\n② 想規則：' + rule + (elimList.length ? '\n③ 刪選項：' + elimList.join('；') : ''),
    level: 0, cnMixKind: kind, cnSteps: {clue, rule, elim: elimList, example: example || ''}, ...extra};
}
function cnMixPassage(p, id) {
  return {passageId: id, passageTitle: p.title, passageAuthor: p.author,
    passageText: p.paras.join('\n\n') + (p.words ? '\n\n【詞語】' + p.words : '')};
}
const CNMIX_APP_QS = CNMIX_APPS.map((p, a) => p.qs.map((q, n) => cnMixQuestion('app', 'cnmix-app-' + a + '-' + n, q,
  {skill: '長篇閱讀賞析', origin: '課本名篇', source: p.note || p.author, appIndex: a, ...cnMixPassage(p, 'cnmix-app-' + a)})));
// 💪 強化挑戰的長篇（國中程度，家長 12/16）：不進每週三的輪替，題號另起 cnmix-appx-。
const CNMIX_APPX_QS = (typeof CNMIX_APPS_CHALLENGE === 'undefined' ? [] : CNMIX_APPS_CHALLENGE).map((p, a) => p.qs.map((q, n) =>
  cnMixQuestion('appx', 'cnmix-appx-' + a + '-' + n, q,
    {skill: '長篇閱讀挑戰', origin: '國中程度名篇', source: p.note || p.author, appIndex: a, ...(p.clueFirst ? {clueFirst: true} : {}), ...cnMixPassage(p, 'cnmix-appx-' + a)})));
const CNMIX_CLS_QS = CNMIX_CLS.map((p, c) => p.qs.map((q, n) => cnMixQuestion('classic', 'cnmix-cls-' + c + '-' + n, q,
  {skill: /^虛字題/.test(q[0]) ? '文言虛字' : '文言閱讀', origin: '文言名篇', source: p.author, ...(p.clueFirst ? {clueFirst: true} : {}), ...cnMixPassage(p, 'cnmix-cls-' + c)})));
const CNMIX_XUZI_QS = CNMIX_XUZI.map((q, i) => cnMixQuestion('xuzi', 'cnmix-xuzi-' + i, q,
  {skill: '文言虛字', origin: '古文名句', source: '例句出自《論語》與古文名篇'}));
// 優先複習題放最前面（同類題中先出）；原有題目編號不變，作答紀錄照舊對得上。
const CNMIX_COMMON_QS = [
  ...(typeof CNMIX_COMMON_PRI === 'undefined' ? [] : CNMIX_COMMON_PRI).map(([cat, ...q], i) => cnMixQuestion('common', 'cnmix-commonp-' + i, q,
    {skill: '語文常識・' + cat, commonCat: cat, origin: '優先複習', source: CNMIX_COMMON_SRC[cat] || ''})),
  ...CNMIX_COMMON.map(([cat, ...q], i) => cnMixQuestion('common', 'cnmix-common-' + i, q,
    {skill: '語文常識・' + cat, commonCat: cat, origin: '語文常識', source: CNMIX_COMMON_SRC[cat] || ''}))];
const CNMIX_ALL = [...CNMIX_APP_QS.flat(), ...CNMIX_CLS_QS.flat(), ...CNMIX_XUZI_QS, ...CNMIX_COMMON_QS];

// ---- 日子
function cnMixWeekday(day) { return new Date(String(day).slice(0, 10) + 'T00:00:00Z').getUTCDay(); }
function cnMixIsB(day) { return [2, 4, 6].includes(cnMixWeekday(day)); }
// 第幾個「一三五」：語文常識照這個順序輪流換類別。
function cnMixADayIndex(day) {
  let n = 0;
  for (let t = Date.parse(CNMIX_START); t < Date.parse(String(day).slice(0, 10)); t += 864e5)
    if ([1, 3, 5].includes(new Date(t).getUTCDay())) n++;
  return n;
}

// ---- 複習回測：答錯後第3天、第14天（家長 12/12）。
// 第二次回測沿用原本的「7」當代號（題目池資料用這個代號標第二次回測），只是時間改成第14天。
cn60ReviewWindow = function (rows, today) {
  const missed = rows.findLast(row => !row.correct);
  if (!missed?.day) return 0;
  const elapsed = (Date.parse(today) - Date.parse(missed.day)) / 864e5;
  const later = rows.filter(row => row.time > missed.time && row.question?.cn60ReviewWindow);
  if (elapsed >= 14 && !later.some(row => row.question.cn60ReviewWindow === 7)) return 7;
  if (elapsed >= 3 && elapsed < 14 && !later.some(row => row.question.cn60ReviewWindow === 3)) return 3;
  return 0;
};

// ---- 定位測驗：「還要練」「先教」的類別（沒有做過就是空的）。
const CNMIX_PLACE_MAP = {rhetoric: ['修辭'], punct: ['標點'], liushu: ['六書', '題辭'], sound: ['sound'], shape: ['shape'], meaning: ['meaning']};
function cnMixWeak() {
  const runs = cn40Runs().filter(r => r.cn40Scope === 'placement' && r.complete);
  const r = runs.sort((a, b) => String(a.ended).localeCompare(String(b.ended))).at(-1);
  const weak = new Set();
  if (!r) return weak;
  const tally = {};
  r.questions.forEach((q, i) => {
    const cat = q.placementCategory, first = r.rows.find(x => x.q === i && x.attempt === 1);
    if (!cat) return;
    (tally[cat] ||= {n: 0, ok: 0}).n++;
    if (first?.correct === true) tally[cat].ok++;
  });
  for (const [cat, t] of Object.entries(tally)) if (t.ok < t.n) (CNMIX_PLACE_MAP[cat] || []).forEach(x => weak.add(x));
  return weak;
}

// ---- 排序：到期回測 → 沒做過 → 上次答錯 → 做得少、做得早的
function cnMixRank(list, day, history) {
  const byFamily = Map.groupBy(history, row => cn40Family(row.question));
  return list.map((q, i) => {
    const rows = byFamily.get(q.family) || [];
    return {q, i, due: cn60ReviewWindow(rows, day), seen: rows.length, miss: rows.at(-1)?.correct === false, last: String(rows.at(-1)?.day || '')};
  }).sort((a, b) => Number(b.due > 0) - Number(a.due > 0) || Number(a.seen > 0) - Number(b.seen > 0) ||
    Number(b.miss) - Number(a.miss) || a.seen - b.seen || a.last.localeCompare(b.last) || a.i - b.i)
    .map(x => ({...x.q, scheduledProbe: x.due > 0, cn60ReviewWindow: x.due}));
}
const cnMixSnap = (list, key) => list.map((q, i) => cn40QuestionSnapshot(q, key + ':' + i));
const cnMixReslot = (list, key) => list.map((q, i) => ({...q, slot: key + ':' + i}));

// 形音義：分字音／字形／字義三類輪流取，弱的類別先取。
// 分四類輪流取：字音、字形（含改錯字）、字義（含四季時間詞）、文言與詞義（家長 12/13：錯題、一般題、新舊日期交錯出）。
function cnMixSoundCat(q) {
  if (cn60IsSound(q) || /讀音|注音/.test(q.stem || '')) return 'sound';
  if (/字形|改錯/.test(q.skill || '')) return 'shape';
  if (/^文言|詞義/.test(q.skill || '')) return 'classic';
  return 'meaning';
}
function cnMixRoundRobin(list, weak) {
  const groups = Map.groupBy(list, cnMixSoundCat);
  const order = ['sound', 'shape', 'meaning', 'classic'].sort((a, b) => Number(weak.has(b)) - Number(weak.has(a)));
  const out = [];
  for (let i = 0; out.length < list.length; i++) for (const g of order) { const x = groups.get(g)?.[i]; if (x) out.push(x); }
  return out;
}
// 形音義回測日（家長 12/12：國文只排第 3 天和第 14 天兩次回測）。
// 用作答日期算：最後一次答錯後，第 3 天以後還沒再做過 → 到期 3；第 14 天以後還沒再做過 → 到期 14。
// 不靠題目上的回測標記，因為題目池的題沒有記這個標記，舊算法會讓答錯過的題從第 3 天起天天到期。
function cnMixSoundDue(rows, day) {
  const miss = rows.findLast(row => row.correct === false);
  if (!miss?.day) return 0;
  const gap = d => Math.round((Date.parse(d) - Date.parse(miss.day)) / 86400000);
  const later = rows.filter(row => row.day > miss.day).map(row => gap(row.day)), elapsed = gap(day);
  if (elapsed >= 14 && !later.some(g => g >= 14)) return 14;
  if (elapsed >= 3 && !later.some(g => g >= 3)) return 3;
  return 0;
}
// 形音義選題（家長 12/28「排除一直重複出題的結果」）：
// 1. 到期回測（答錯後第 3、14 天）先出，最多佔一半；
// 2. 沒做過的新題補上；
// 3. 還不夠才用做過的題：上次答錯的先，再來答對次數少、最久沒做的；答錯後已經答對 2 次的放最後。
// 只是題目池第 1 級、或以前做過，不再算到期（舊規則讓答對過的題隔 1–2 天一直回來）。
function cnMixSoundBank() {
  if (typeof cn80Pool !== 'function') return [];
  const base = typeof cn33Questions !== 'undefined' ? cn33Questions : [];
  return [...new Map([...base, ...cn80Pool()].filter(q => !q.passageId && !cn60SeasonTerms(q) &&
    (cn60IsSound(q) || /字形|改錯字/.test(q.skill || ''))).map(q => [q.id, q])).values()];
}
function cnMixSound(list, isB, history, weak, day) {
  const byFamily = Map.groupBy(history, row => cn40Family(row.question));
  const size = 20; // 家長 12/30：形音義一次 20 題（二四六也是）。
  const info = new Map(list.map(q => {
    const rows = byFamily.get(cn40Family(q)) || [], miss = rows.findLast(row => row.correct === false);
    return [q, {rows, due: rows.length ? cnMixSoundDue(rows, day) : 0, lastWrong: rows.at(-1)?.correct === false,
      rights: rows.filter(row => row.correct === true && (!miss || row.time > miss.time)).length, last: String(rows.at(-1)?.day || '')}];
  }));
  // 到期的錯題不在候選題裡時，從作答紀錄找回那一題（形音義做過的題），錯題照樣按第 3、14 天回來。
  const listFamilies = new Set(list.map(q => cn40Family(q)));
  for (const [family, rows] of byFamily) {
    if (listFamilies.has(family) || !rows.some(row => row.question?.dailyCategory === '形音義')) continue;
    const d = cnMixSoundDue(rows, day);
    if (!d) continue;
    const q = cn40QuestionSnapshot({...rows.findLast(row => row.correct === false).question}, 'sound:due');
    const miss = rows.findLast(row => row.correct === false);
    info.set(q, {rows, due: d, lastWrong: rows.at(-1)?.correct === false,
      rights: rows.filter(row => row.correct === true && row.time > miss.time).length, last: String(rows.at(-1)?.day || '')});
    list = [...list, q];
  }
  const due = list.filter(q => info.get(q).due > 0), fresh = list.filter(q => !info.get(q).rows.length);
  const dueSorted = cnMixRoundRobin(due, weak), cap = size / 2;
  // 新題不夠時，從國文題庫補沒做過的字音、字形題（不含四季時間詞）。
  const need = size - Math.min(cap, due.length) - fresh.length;
  if (need > 0) {
    const used = new Set(list.map(q => cn40Family(q)));
    for (const q of cnMixSoundBank()) {
      if (fresh.length >= size - Math.min(cap, due.length)) break;
      const family = cn40Family(q);
      if (used.has(family) || byFamily.has(family)) continue;
      used.add(family);
      const snap = cn40QuestionSnapshot({...q, dailyCategory: '形音義'}, 'sound:bank');
      info.set(snap, {rows: [], due: 0, lastWrong: false, rights: 0, last: ''});
      fresh.push(snap);
    }
  }
  // 做過又沒到期的題只在題目不夠時補：最近 2 天做過的放最後，答錯後已答對 2 次的再往後。
  const recent = x => x.last && (Date.parse(day) - Date.parse(x.last)) / 86400000 <= 2;
  const rest = list.filter(q => info.get(q).rows.length && !info.get(q).due).sort((a, b) => {
    const x = info.get(a), y = info.get(b);
    return Number(recent(x)) - Number(recent(y)) || Number(x.rights >= 2) - Number(y.rights >= 2) ||
      Number(y.lastWrong) - Number(x.lastWrong) || x.rights - y.rights || x.last.localeCompare(y.last);
  });
  const chosen = [...new Set([...dueSorted.slice(0, cap), ...cnMixRoundRobin(fresh, weak), ...dueSorted.slice(cap), ...rest])].slice(0, size);
  return cnMixRoundRobin(chosen, weak).map(q => ({...q, scheduledProbe: info.get(q).due > 0, cn60ReviewWindow: info.get(q).due}));
}

function cnMixCommon(day, history, weak) {
  const ranked = cnMixRank(CNMIX_COMMON_QS, day, history);
  const at = cnMixADayIndex(day) % CNMIX_COMMON_CATS.length, main = CNMIX_COMMON_CATS[at];
  const due = ranked.filter(q => q.scheduledProbe).slice(0, 2);
  const chosen = [...due, ...ranked.filter(q => !due.includes(q) && q.commonCat === main).slice(0, 3)];
  // 其餘名額：從其他類別各取一題（定位測驗弱的類別先），讓四類都常常碰到。
  const rest = [1, 2, 3].map(n => CNMIX_COMMON_CATS[(at + n) % CNMIX_COMMON_CATS.length])
    .sort((a, b) => Number(weak.has(b)) - Number(weak.has(a)));
  for (const cat of rest) {
    if (chosen.length >= 5) break;
    const q = ranked.find(x => !chosen.includes(x) && x.commonCat === cat);
    if (q) chosen.push(q);
  }
  return [...chosen, ...ranked.filter(q => !chosen.includes(q))].slice(0, 5);
}

function cnMixApp(day, history) {
  if (history.some(row => row.day === day && row.question?.cnMixKind === 'app')) return [];
  const passages = CNMIX_APP_QS.map((qs, a) => {
    const rows = history.filter(row => row.question?.passageId === 'cnmix-app-' + a);
    const done = new Set(rows.map(row => row.question.id));
    const fresh = qs.filter(q => !done.has(q.id)).length;
    // 先做完開了頭的那篇，再照陣列順序開新篇（後來補的篇章排在最後，不插隊），全部做過才回頭挑最久沒做的。
    return {a, qs, fresh, last: String(rows.at(-1)?.day || ''), group: fresh && rows.length ? 0 : fresh ? 1 : 2};
  }).sort((x, y) => x.group - y.group || (x.group === 1 ? 0 : x.last.localeCompare(y.last)) || x.a - y.a);
  const pick = passages[0];
  return cnMixRank(pick.qs, day, history).slice(0, 3).sort((x, y) => x.id.localeCompare(y.id, 'en', {numeric: true}));
}

function cnMixClassic(base, day, history) {
  // 先開沒做過的篇（一次最多 5 題）；都開過了，再做之後補進舊篇、還沒做過的題；都做完才回到「舊題 3 題＋虛字 2 題」。
  const ranked = CNMIX_CLS_QS.map((qs, c) => {
    const rows = history.filter(row => row.question?.passageId === 'cnmix-cls-' + c), done = new Set(rows.map(row => row.question.id));
    return {c, qs, used: rows.length > 0, fresh: qs.filter(q => !done.has(q.id)), last: String(rows.at(-1)?.day || ''), first: !rows.length && !!CNMIX_CLS[c].first};
  }).sort((x, y) => Number(y.first) - Number(x.first) || Number(x.used) - Number(y.used) || Number(!x.fresh.length) - Number(!y.fresh.length) || x.last.localeCompare(y.last) || x.c - y.c);
  const top = ranked[0];
  if (top.fresh.length) return {list: top.fresh.slice(0, 5), own: true};
  if (!base.length) return {list: top.qs.slice(0, 5), own: true};
  return {list: [...base.slice(0, 3), ...cnMixRank(CNMIX_XUZI_QS, day, history).slice(0, 2)], own: false};
}

// 一三五的文言（家長 12/14）：1 篇 3 題，先複習做過的篇：有到期回測的先，再來 3 天前以上做過的（上次答錯的先、最久沒做的先）；
// 都沒有時才開下一篇還沒做過的（前 3 題），再沒有就挑最久沒做的。今天做過的篇不重複。
function cnMixClassicA(day, history) {
  const info = CNMIX_CLS_QS.map((qs, c) => {
    const rows = history.filter(row => row.question?.passageId === 'cnmix-cls-' + c);
    const ranked = cnMixRank(qs, day, history), done = new Set(rows.map(row => row.question.id));
    return {c, qs, ranked, used: rows.length > 0, today: rows.some(row => row.day === day),
      due: ranked.some(q => q.scheduledProbe && done.has(q.id)), missed: rows.some(row => !row.correct), last: String(rows.at(-1)?.day || '')};
  }).filter(x => !x.today);
  const old = x => x.used && (Date.parse(day) - Date.parse(x.last)) / 864e5 >= 3;
  const byAge = (x, y) => Number(y.missed) - Number(x.missed) || x.last.localeCompare(y.last) || x.c - y.c;
  // 模考錯題加的新篇（first）：還沒讀過時，排在舊篇複習前面；到期回測仍最先。
  const pick = info.filter(x => x.used && x.due).sort(byAge)[0] || info.find(x => !x.used && CNMIX_CLS[x.c].first) || info.filter(old).sort(byAge)[0];
  let list;
  if (pick) list = (pick.used ? pick.ranked : pick.qs).slice(0, 3);
  else {
    const fresh = info.find(x => !x.used), any = info.filter(x => x.used).sort((x, y) => x.last.localeCompare(y.last) || x.c - y.c)[0];
    list = fresh ? fresh.qs.slice(0, 3) : any ? any.ranked.slice(0, 3) : [];
  }
  return list.slice().sort((x, y) => x.id.localeCompare(y.id, 'en', {numeric: true}));
}

// ---- 題目快照：依星期調整國文各項
const cnMixBeforeSnapshot = poolMakeSnapshot;
poolMakeSnapshot = function (key, day, ...rest) {
  const isB = cnMixIsB(day), wed = cnMixWeekday(day) === 3, sizes = POOL_ITEM_SIZES, vern = sizes.vern;
  if (isB) sizes.vern = 4;
  let snap;
  try { snap = cnMixBeforeSnapshot.call(this, key, day, ...rest); }
  finally { sizes.vern = vern; }
  if (!snap?.chineseItems) return snap;
  try {
    const items = snap.chineseItems, history = cn40First(), weak = cnMixWeak();
    items.sound = cnMixReslot(cnMixSound(items.sound || [], isB, history, weak, day), 'sound');
    items.idiom = cnMixReslot((items.idiom || []).slice(0, 10), 'idiom');
    items.common = isB ? [] : cnMixSnap(cnMixCommon(day, history, weak), 'common');
    items.app = wed ? cnMixSnap(cnMixApp(day, history), 'app') : [];
    if (isB) {
      const c = cnMixClassic(items.classic || [], day, history);
      items.classic = c.own ? cnMixSnap(c.list, 'classic') : cnMixReslot(c.list.map(q => q.slot ? q : cn40QuestionSnapshot(q, 'x')), 'classic');
      if (c.own && snap.rereadReading) delete snap.rereadReading['文言'];
    } else {
      items.classic = cnMixSnap(cnMixClassicA(day, history), 'classic');
      if (items.classic.length && snap.rereadReading) delete snap.rereadReading['文言'];
    }
    items.vern ||= [];
    snap.chinese = CNMIX_ORDER.flatMap(k => items[k]);
    snap.cnMix = {version: 1, type: isB ? 'B' : 'A', wednesday: wed};
  } catch (error) { console.warn('國文新組成產生失敗，沿用原本題目', error); }
  return snap;
};

// ---- 項目清單：跟著當天這份計畫有哪些項目走（沒有題目的項目不顯示）
function cnMixDesc(k, qs) {
  if (k === 'sound') return '注音、字形、字義';
  if (k === 'idiom') return '成語情境與用法';
  if (k === 'common') return '修辭、標點、六書、題辭、書信、人物典故';
  if (k === 'vern') return '一篇白話文';
  if (k === 'classic') return qs.some(q => q.cnMixKind === 'xuzi' || q.skill === '文言虛字') ? '一篇文言文＋虛字' : '一篇文言文';
  if (k === 'app') return '課本名篇《' + (qs[0]?.passageTitle || '') + '》';
  return '';
}
function cnMixItemsFor(plan) {
  return CNMIX_ORDER.filter(k => plan?.questions?.[k]?.length).map(k => [k, CNMIX_TITLES[k], cnMixDesc(k, plan.questions[k])]);
}
function cnMixSync(plan) {
  if (!plan?.itemRound) return;
  const list = cnMixItemsFor(plan);
  if (list.length) ITEM_CN.splice(0, ITEM_CN.length, ...list);
}

const cnMixBeforeTasks = cn40Tasks;
cn40Tasks = function (p) {
  return p?.itemRound ? cnMixItemsFor(p).map(([k, title, desc]) => [k, title, p.questions[k].length, desc, '可分段完成']) : cnMixBeforeTasks(p);
};

const cnMixBeforeApply = itemApply;
itemApply = function (round, task, snap) {
  if (!['common', 'app'].includes(task)) return cnMixBeforeApply(round, task, snap);
  round.laps ||= {};
  round.laps[task] = (round.laps[task] || 0) + 1;
  const plan = itemChinesePlan(round), next = snap.chineseItems?.[task] || [];
  plan.questions[task] = structuredClone(next);
  delete plan.tasks[task];
  round.chineseItems[task] = next;
  round.chinese = CNMIX_ORDER.flatMap(k => round.chineseItems[k] || []);
  plan.questions.mixed = structuredClone(round.chinese);
};
const cnMixBeforeNextSize = itemNextSize;
itemNextSize = function (snap, task) {
  if (['common', 'app'].includes(task)) return snap.chineseItems?.[task]?.length || 0;
  return cnMixBeforeNextSize(snap, task);
};

const cnMixBeforeRender = render;
render = function () {
  try { const round = poolRound(missionDate()); if (round?.chineseItems) cnMixSync(itemChinesePlan(round)); } catch (error) { console.warn(error); }
  cnMixBeforeRender();
};
const cnMixBeforeHub = focusedChineseHub;
focusedChineseHub = function (...args) {
  try { cnMixSync(cn40Plan()); } catch (error) { console.warn(error); }
  return cnMixBeforeHub(...args);
};

// ---- 作答畫面：新題目用三步解說（答對給 ①②，答錯三步全寫再加同類例子），畫面只留孩子要看的
const cnMixBeforeQuiz = cnQuiz;
cnQuiz = function () {
  cnMixBeforeQuiz();
  const r = cnState().active, q = r?.questions?.[r.pos];
  if (!q?.cnSteps) return;
  const h2 = document.querySelector('#app .quest > h2');
  if (h2) h2.textContent = q.skill;
  const small = document.querySelector('#app .cn-passage small');
  if (small) small.textContent = q.passageAuthor || '';
  document.querySelectorAll('#app .quest > p.muted, #app aside.feedback > p.muted').forEach(x => x.remove());
  if (!r.feedback) return;
  const s = q.cnSteps, last = r.rows.filter(x => x.q === r.pos).at(-1), box = document.querySelector('#app aside.feedback');
  if (!box) return;
  box.querySelectorAll('.teach-chant').forEach(x => x.remove());
  const target = [...box.querySelectorAll(':scope > p')][1];
  if (!target) return;
  let html = '<div class="cn-mix-steps"><p><b>① 找線索</b>　' + E(s.clue) + '</p><p><b>② 想規則</b>　' + E(s.rule) + '</p>';
  if (!last?.correct) {
    if (s.elim.length) html += '<p><b>③ 刪選項</b></p>' + s.elim.map(t => '<p>・' + E(t) + '</p>').join('');
    if (s.example) html += '<p><b>同類例子</b>　' + E(s.example) + '</p>';
  }
  target.outerHTML = html + '</div>';
};

(function cnMixStyles() {
  const style = document.createElement('style');
  style.textContent = '.cn-mix-steps p{margin:.3rem 0}';
  document.head.appendChild(style);
})();
