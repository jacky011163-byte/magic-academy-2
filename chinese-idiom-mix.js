'use strict';
// 每日成語 10 題的題型分配＋答錯說明（家長 2026-12-24：「同意成語加入情境用法跟分辨」）。
// 題數不變：到期回測（第 3、14 天）先出，再出上次答錯的，剩下的名額補到
//   相近成語分辨 3 題、情境用法 4 題（其中「哪一句用對」2 題）、其他 3 題（多半是還沒學過的成語，先認識意思）。
// 只改「成語應用」這一項；字音、字形、字義、文言、白話、長篇都不動。出題失敗時沿用原本的題目。
const CNIDIOM_TARGET = {near: 3, use: 2, scene: 2, mean: 3}, CNIDIOM_SIZE = 10, CNIDIOM_REST = 3, CNIDIOM_NEW = 2;

// near＝相近成語分辨、use＝哪一句用對、scene＝看情境選成語、mean＝認識意思
function cnIdiomKind(q) {
  const s = q.stem || '';
  if (q.idiomKind === 'near') return 'near';
  if (/＿|（　*）|空格/.test(s)) return 'scene';
  if (/哪一?句|哪一?個情境/.test(s)) return 'use';
  return /意思|形容什麼|比喻什麼|是指|人物|典故|出自/.test(s) ? 'mean' : 'scene';
}
// 同一個成語在不同題庫的考點名稱不一樣（「成語：馬齒徒增」「成語應用-揠苗助長」「守株待兔」），統一成成語本身。
function cnIdiomName(q) {
  const family = cn40Family(q);
  return q.idiomKind === 'near' ? family : String(family).replace(/^成語[^：:\-]*[：:\-]\s*/, '');
}
const cnIdiomDays = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;
// 到期回測（家長 12/28「成語改回3.14天」）：從最近一次答錯算，滿第 3 天考一次、滿第 14 天再考一次；
// 那之後答對過就不再排，又答錯就從那天重新算。
function cnIdiomDue(list, day) {
  const miss = list.findLast(r => r.correct === false);
  if (!miss?.day) return 0;
  const gap = d => Math.round(cnIdiomDays(miss.day, d));
  const later = list.filter(r => r.day > miss.day).map(r => gap(r.day)), elapsed = gap(day);
  if (elapsed >= 14 && !later.some(g => g >= 14)) return 14;
  if (elapsed >= 3 && !later.some(g => g >= 3)) return 3;
  return 0;
}

function cnIdiomPlan(base, day, history) {
  const bank = [...new Map([...cn33Questions, ...cn80Pool()].filter(q => !q.passageId).map(q => [q.id, q])).values()]
    .filter(q => !cn60SeasonTerms(q) && !cn60IsSound(q) && /成語/.test(q.skill)).map((q, i) => ({q, i, kind: cnIdiomKind(q), name: cnIdiomName(q)}));
  const rows = Map.groupBy(history.filter(r => /成語/.test(r.question.skill || '') || r.question.dailyCategory === '成語應用'), r => cnIdiomName(r.question));
  const seen = new Map();
  for (const r of history) seen.set(r.question.id, (seen.get(r.question.id) || 0) + 1);
  const info = new Map();
  const about = name => {
    if (!info.has(name)) {
      const list = rows.get(name) || [];
      info.set(name, {n: list.length, due: cnIdiomDue(list, day), miss: list.at(-1)?.correct === false,
        missed: list.some(r => r.correct === false), known: list.some(r => r.correct === true), last: String(list.at(-1)?.day || '')});
    }
    return info.get(name);
  };
  const today = new Set(history.filter(r => r.day === day).map(r => r.question.id));
  const out = [], used = new Set(), ids = new Set();
  const add = (q, name, kind, due = 0) => {
    if (out.length >= CNIDIOM_SIZE || used.has(name) || ids.has(q.id) || today.has(q.id)) return false;
    used.add(name); ids.add(q.id);
    out.push({q, kind, due});
    return true;
  };
  const byName = Map.groupBy(bank, x => x.name);
  // 換句回測：同一個成語先挑沒做過的，再挑情境用法，最後才是意思題。
  const variant = name => (byName.get(name) || []).slice().sort((a, b) => (seen.get(a.q.id) || 0) - (seen.get(b.q.id) || 0) ||
    Number(a.kind === 'mean') - Number(b.kind === 'mean') || a.i - b.i);
  const review = (test, due) => [...rows.keys()].filter(name => byName.has(name) && test(about(name)))
    .sort((a, b) => about(a).last.localeCompare(about(b).last))
    .forEach(name => { const x = variant(name).find(v => !today.has(v.q.id)); if (x && out.length < CNIDIOM_SIZE - CNIDIOM_NEW) add(x.q, name, x.kind, due ? about(name).due : 0); });
  // 1. 題目池排好的回測：也要照第 3、14 天到期才出；從沒答錯過或還沒到期的，不再每天排在前面。
  for (const q of base) if (q.scheduledProbe && about(cnIdiomName(q)).due > 0) add(q, cnIdiomName(q), cnIdiomKind(q), about(cnIdiomName(q)).due);
  // 2. 其他答錯過、到第 3／14 天的。至少留 2 題給分辨和用法，排不下的隔天再出。
  review(x => x.due > 0, true);
  review(x => x.miss && x.last < day, false);    // 　 上次答錯
  // 3. 補到目標比例。最近 3 天內出過的成語先休息，不夠時才放寬。
  const count = kind => out.filter(x => x.kind === kind).length;
  const rested = name => !about(name).last || cnIdiomDays(about(name).last, day) > CNIDIOM_REST;
  const pairScore = q => q.idiomPair.reduce((sum, n) => sum + (about(n).missed ? 4 : 0) + (about(n).n ? 1 : 0), 0);
  const rank = {
    near: (a, b) => pairScore(b.q) - pairScore(a.q),
    use: (a, b) => Number(about(b.name).missed) - Number(about(a.name).missed) || Number(about(b.name).known) - Number(about(a.name).known),
    scene: (a, b) => Number(about(b.name).missed) - Number(about(a.name).missed) || Number(about(b.name).known) - Number(about(a.name).known),
    mean: (a, b) => about(a.name).n - about(b.name).n,
  };
  const fill = (kind, want) => {
    if (count(kind) >= want || out.length >= CNIDIOM_SIZE) return;
    const pooled = base.filter(q => !q.scheduledProbe && q.pool && cnIdiomKind(q) === kind).map(q => ({q, name: cnIdiomName(q)}));
    const own = bank.filter(x => x.kind === kind).sort((a, b) => (seen.get(a.q.id) || 0) - (seen.get(b.q.id) || 0) ||
      rank[kind](a, b) || about(a.name).last.localeCompare(about(b.name).last) || a.i - b.i);
    for (const strict of [true, false]) for (const x of [...pooled, ...own]) {
      if (count(kind) >= want || out.length >= CNIDIOM_SIZE) return;
      if (strict && !rested(x.name)) continue;
      if (kind === 'near' && strict && x.q.idiomPair.some(n => used.has(n))) continue;
      add(x.q, x.name, kind);
    }
  };
  const step = {near: 0, use: 0, scene: 0, mean: 0};
  for (const kind of ['near', 'use', 'mean', 'near', 'scene', 'mean', 'near', 'use', 'scene', 'mean']) fill(kind, Math.max(count(kind), Math.min(++step[kind], CNIDIOM_TARGET[kind])));
  for (const kind of ['scene', 'mean', 'use', 'near']) fill(kind, CNIDIOM_SIZE);
  // 回測在前；其餘各題型輪流出，不連著出同一種。
  const first = out.filter(x => x.due), groups = Map.groupBy(out.filter(x => !x.due), x => x.kind), rest = [];
  for (let i = 0; rest.length < out.length - first.length; i++) for (const kind of ['scene', 'near', 'mean', 'use']) { const x = groups.get(kind)?.[i]; if (x) rest.push(x); }
  return [...first, ...rest].map(({q, due}, i) => {
    const slot = 'idiom:' + i;
    if (q.slot) return {...q, slot, ...(due > 0 ? {cn60ReviewWindow: due} : {})};
    return cn40QuestionSnapshot({...q, scheduledProbe: due > 0, cn60ReviewWindow: Math.max(0, due), dailyCategory: '成語應用'}, slot);
  });
}

const cnIdiomBeforeSnapshot = poolMakeSnapshot;
poolMakeSnapshot = function (key, day, ...rest) {
  const snap = cnIdiomBeforeSnapshot.call(this, key, day, ...rest);
  if (!snap?.chineseItems?.idiom?.length) return snap;
  try {
    const next = cnIdiomPlan(snap.chineseItems.idiom, day, cn40First());
    if (next.length === CNIDIOM_SIZE) {
      snap.chineseItems.idiom = next;
      snap.chinese = CNMIX_ORDER.flatMap(k => snap.chineseItems[k] || []);
    }
  } catch (error) { console.warn('成語題型分配失敗，沿用原本題目', error); }
  return snap;
};

// ---- 答錯說明：只講她選的那一個，為什麼不能用、差在哪裡。
let cnIdiomMeanings = null;
function cnIdiomMeaning(name) {
  cnIdiomMeanings ||= new Map(cn80Pool().filter(q => /成語/.test(q.skill || '') && q.idiomKind !== 'near' && /意思/.test(q.stem) && cnIdiomKind(q) === 'mean' && q.stem.includes('「' + cnIdiomName(q) + '」'))
    .map(q => [cnIdiomName(q), q.ans]));
  return cnIdiomMeanings.get(name) || '';
}
function cnIdiomWhy(q, answer) {
  if (!q || !answer || answer === q.ans) return '';
  const near = CN_IDIOM_NEAR_WHY[q.id];
  if (near) return near[answer] || '';
  const why = CN_IDIOM_WHY[q.id];
  if (why) { const at = cn80Pool().find(x => x.id === q.id)?.opts.indexOf(answer); return why[at] || ''; }
  if (!/成語/.test(q.skill || '') || cnIdiomKind(q) !== 'scene') return '';
  const text = cnIdiomMeaning(answer);
  return text ? '意思是「' + text + '」，和這句說的情形不合。' : '';
}
const cnIdiomBeforeQuiz = cnQuiz;
cnQuiz = function () {
  cnIdiomBeforeQuiz();
  const r = cnState().active, q = r?.questions?.[r.pos];
  if (!r?.feedback || !q) return;
  const box = document.querySelector('#app aside.feedback'), target = box && [...box.querySelectorAll(':scope > p')][1];
  if (!target) return;
  const near = q.idiomKind === 'near', last = r.rows.filter(x => x.q === r.pos).at(-1), why = last?.correct ? '' : cnIdiomWhy(q, last?.answer);
  if (near) target.innerHTML = '<b>差在哪裡</b>　' + E(q.explain);
  if (!why) return;
  const title = cnIdiomKind(q) === 'use' || /-2$/.test(q.id) && near ? '為什麼你選的這句不能用' : '為什麼不能選「' + last.answer + '」';
  target.insertAdjacentHTML('beforebegin', '<p class="idiom-why"><b>' + E(title) + '</b>　' + E(why) + '</p>');
  if (!q.pool) box.querySelectorAll('.teach-chant').forEach(x => x.remove());
};

// ---- 答錯先看線索，再選一次（家長 2026-12-24：「照改」）。用在每日和強化挑戰的成語題，
// 和標了 clueFirst 的文章（教學合一、未有天才之前、象鼻吸水又吸砂；家長 12/24 12:59「照改」）；字音、文言、其他白話和長篇不動。
// 第一次選錯：只講那個選項為什麼不能用＋提示問句，不給答案，選過的不能再選；第二次還是錯才給答案和教學。
// 紀錄格式不變：第一次＝attempt 1（首答），再選一次＝attempt 2；要不要再選一次從作答列推算，中途離開回來也接得上。
function cnIdiomTwoTries(r, q = r?.questions?.[r.pos]) {
  return Boolean(q) && ['daily', 'strengthen'].includes(r.cn40Scope) &&
    (q.clueFirst === true || !q.passageId && /成語/.test(q.skill || '') && !cn60IsSound(q));
}
function cnIdiomFirstMiss(r) {
  const rows = r.rows.filter(x => x.q === r.pos);
  return !r.feedback && rows.length === 1 && !rows[0].correct && cnIdiomTwoTries(r) ? rows[0] : null;
}
// 文章題：只講她選的那一個哪裡不對（長篇在 cnSteps.elim，每日白話在 clueWhy）。
function cnPassageWhy(q, answer) {
  const head = '「' + answer + '」：';
  return q.clueWhy?.[answer] || q.cnSteps?.elim?.find(t => t.startsWith(head))?.slice(head.length) || '';
}
// 認識意思題：告訴她選到的其實是哪個成語的意思。
function cnIdiomClue(q, answer) {
  if (q.clueFirst) return cnPassageWhy(q, answer);
  const why = cnIdiomWhy(q, answer);
  if (why || cnIdiomKind(q) !== 'mean') return why;
  cnIdiomMeaning('');
  const other = [...cnIdiomMeanings].find(([name, text]) => text === answer && name !== cnIdiomName(q))?.[0];
  return other ? '你選的是「' + other + '」的意思。' : '';
}
const cnIdiomBeforeAnswer = cnAnswer;
cnAnswer = function (...args) {
  const r = cnState().active, n = r?.rows?.length, miss = r && cnIdiomFirstMiss(r);
  if (miss && r.questions[r.pos].opts[args[0]] === miss.answer) return;
  cnIdiomBeforeAnswer(...args);
  const row = r?.rows?.at(-1);
  if (!r || r.rows.length === n || !cnIdiomTwoTries(r) || row.attempt !== 1 || row.correct) return;
  r.feedback = false;
  render(); save();
};
const cnIdiomBeforeTwoTries = cnQuiz;
cnQuiz = function () {
  cnIdiomBeforeTwoTries();
  const r = cnState().active, q = r?.questions?.[r.pos];
  if (!cnIdiomTwoTries(r)) return;
  document.querySelectorAll('#app .quest > p.muted').forEach(x => { x.textContent = x.textContent.replace('同考點同日最多一次教後確認', '答錯先看線索，再選一次'); });
  const miss = cnIdiomFirstMiss(r);
  if (!miss) {
    if (r.feedback && q.clueFirst && !q.cnSteps) {
      const box = document.querySelector('#app aside.feedback'), text = box && [...box.querySelectorAll(':scope > p')][1];
      if (text) text.style.whiteSpace = 'pre-line';
      box?.querySelectorAll('.teach-chant').forEach(x => x.remove());
    }
    const rows = r.rows.filter(x => x.q === r.pos), head = document.querySelector('#app aside.feedback > p');
    if (r.feedback && rows.length === 2 && rows[1].correct && head) head.textContent = '這次選對了！';
    return;
  }
  const choices = document.querySelector('#app .quest .choices');
  if (!choices) return;
  const chosen = choices.querySelectorAll('button')[q.opts.indexOf(miss.answer)], clue = cnIdiomClue(q, miss.answer);
  if (chosen) { chosen.disabled = true; chosen.classList.add('idiom-tried'); }
  document.querySelectorAll('#app .quest > aside.feedback, #app .quest button[onclick="cnHint()"]').forEach(x => x.remove());
  choices.insertAdjacentHTML('afterend', '<aside class="feedback idiom-clue" role="status"><h3>🧚 先看線索，再選一次</h3>' +
    (clue ? '<p><b>剛才選的不對</b>　' + E(clue) + '</p>' : '<p><b>剛才選的不對。</b></p>') +
    (q.hint ? '<p><b>想一想</b>　' + E(q.hint) + '</p>' : '') + '</aside>');
};

// ---- 試做模式專用（?trial=）：直接從新題型開始，方便家長和 GPT 測。正式網站沒有這一塊。
function cnIdiomTrialStart() {
  const open = stCnOpen();
  if (open) { if (cnState().active !== open) cn40Activate(open); else page('cnQuiz'); return; }
  const seen = new Map();
  for (const r of cn40First()) seen.set(r.question.id, (seen.get(r.question.id) || 0) + 1);
  const pool = cn80Pool().filter(q => !q.passageId && /成語/.test(q.skill || '') && !cn60SeasonTerms(q) && !cn60IsSound(q));
  const pick = (kind, n) => pool.filter(q => cnIdiomKind(q) === kind && !seen.has(q.id)).slice(0, n);
  const near = pick('near', 6), use = pick('use', 4), qs = [...near, ...use];
  if (!qs.length) { note('新題型都試過了。'); return; }
  cn40Suspend();
  cnState().active = {id: crypto.randomUUID(), subject: '國文', cn40Scope: 'strengthen', cn40Plan: 'strengthen:' + date(), cn40Task: 'idiom',
    area: 'cnStrengthen', title: '試做：成語分辨與用法', date: date(), mission: missionDate(new Date()), started: new Date().toISOString(),
    questions: qs.map((q, i) => cn40QuestionSnapshot(q, 'strengthen:' + i)), rows: [], corrections: [], pos: 0, hint: false, feedback: false,
    complete: false, reward: 0, strengthen: {cat: 'idiom', before: null}};
  page('cnQuiz');
}
const cnIdiomBeforeHub = focusedChineseHub;
focusedChineseHub = function (...args) {
  const html = cnIdiomBeforeHub(...args);
  if (!window.TZ_TRIAL) return html;
  return '<section class="panel focus-daily" aria-label="試做：成語分辨與用法"><div class="focus-task-grid"><article class="focus-task"><div class="focus-task-info">' +
    '<div class="focus-task-title"><h2>🧪 試做：成語分辨與用法</h2></div><p class="focus-quiet">一回 10 題：相近成語分辨 6 題、哪一句用對 4 題。答錯先看線索，再選一次；第二次還是錯才給答案。做完再按一次會換新題。只在試做時出現。</p></div>' +
    '<div class="focus-task-actions">' + focusButton('開始試做', 'cnIdiomTrialStart()') + '</div></article></div></section>' + html;
};
