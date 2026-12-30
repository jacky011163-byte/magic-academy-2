'use strict';
// 2026-12-10（家長決定）：今天的英文冒險、今天的國文冒險改成「項目各自一回」。
// 英文：文法20題、單字30題（含新單元單字10題）、閱讀1篇5題。
// 國文：形音義30題（注音選擇、文字填空選擇、字義選擇）、成語應用20題、白話閱讀1篇3題、文言文1篇3題。
// 每個項目完成（含訂正）就自動領 5 金幣＋5 寶石，並立刻換上同一項目的新一回；其他項目照舊，可以隨時休息。
// 作法：題目池每一回（round）裡，每個項目各有自己的 laps 計數；完成後只換這個項目的題目，已作答的紀錄都不動。
// 每天 60 分鐘上限已於 2026-12-10 取消（家長決定），完成的項目一律自動出下一回。

const ITEM_EN = [
  // 2026-12-11 家長定案：一三五、二四六兩種組成穿插（題量在 practice-pool.js 依星期決定）。
  ['grammar', '文法', '20題'],
  ['words', '單字', '30題'],
  ['read', '閱讀', '一篇文章'],
];
const ITEM_CN = [
  ['sound', '形音義', '注音選擇、文字填空選擇、字義選擇'],
  ['idiom', '成語應用', '成語情境與用法'],
  ['vern', '白話文閱讀', '一篇白話文3題'],
  ['classic', '文言文閱讀', '一篇文言文3題'],
];
const ITEM_COINS = 5, ITEM_GEMS = 5;
const ITEM_KIND = {vern: '白話', classic: '文言', read: '英文閱讀'};

// ---- 國文：項目各自一份卷軸
const itemBeforeCnTasks = cn40Tasks;
cn40Tasks = function (p) {
  return p?.itemRound ? ITEM_CN.map(([k, title, desc]) => [k, title, p.questions[k].length, desc, '可分段完成']) : itemBeforeCnTasks(p);
};

const itemBeforeCnStart = cn40Start;
cn40Start = function (k, id) {
  const p = id ? cn40GetPlan(id) : cn40Plan();
  // 計畫的 policy 維持 60（舊版相容）；啟動時暫時改掉，避免被舊程式強制改成「每日混合卷軸」。
  const policy = p?.policy;
  if (p?.itemRound) p.policy = 61;
  try { itemBeforeCnStart(k, id); }
  finally { if (p?.itemRound) p.policy = policy; }
  const r = cnState().active;
  if (p?.itemRound && r && r.cn40Plan === p.id && r.cn40Task === k && !r.itemRound) {
    r.itemRound = true;
    r.lap = poolRound(p.mission)?.laps?.[k] || 0;
    save();
  }
};

// 國文項目完成：訂正完才算完成，領 5 金幣＋5 寶石，再換上新一回。
const itemBeforeCnFinish = cnFinish;
cnFinish = function (done) {
  const c = cnState(), r = c.active;
  if (!r?.itemRound) return itemBeforeCnFinish(done);
  if (!done) { cn40Pause(); return; }
  if (!r.questions.every((q, i) => cn40Resolved(r, i)) ||
      new Set(r.rows.filter(x => x.attempt === 1).map(x => x.q)).size !== r.questions.length) return;
  r.complete = true;
  r.ended = new Date().toISOString();
  r.reward = 0;
  c.runs = c.runs.filter(x => x.id !== r.id);
  c.runs.push(r);
  c.active = null;
  cn40Store().lastFinishedPlan = r.cn40Plan;
  const notes = itemSettle();
  page('cnDaily');
  if (notes.length) note(notes.join('；'));
};

// ---- 英文：每回的作答要記下是第幾回
const itemBeforeTaskCount = taskCount;
taskCount = function (k) {
  const round = poolRound(missionDate());
  if (!round?.chineseItems || !['grammar', 'words', 'read'].includes(k)) return itemBeforeTaskCount(k);
  const lap = round.laps?.[k] || 0;
  if (k === 'read') {
    return Math.min(5, Math.max(0, ...missionRecords(round.key).readings.filter(r => (r.lap || 0) === lap)
      .map(r => new Set(r.rows.map(x => x.q)).size)));
  }
  return daySessions(round.key).filter(s => s.task === k && s.complete && (s.lap || 0) === lap)
    .reduce((n, s) => n + stat(s)[0].length, 0);
};

const itemBeforeStartTask = startTask;
startTask = function (k) {
  itemBeforeStartTask(k);
  const round = poolRound(missionDate());
  if (!round?.chineseItems) return;
  const lap = round.laps?.[k] || 0, a = S.active, reading = initCampaign().reading;
  if (a?.task === k && a.mission === round.key && a.lap === undefined) {
    a.lap = lap;
    a.lessonTitle = k === 'grammar' ? '文法20題' : '單字30題';
  }
  if (k === 'read' && reading && !reading.complete && reading.mission === round.key && reading.lap === undefined) reading.lap = lap;
  save();
};

// 每個項目的獎勵統一是 5 金幣＋5 寶石（item 獎勵），所以舊的「每天每區第一次完成 +4 寶石」不再另外加。
const itemBeforeFinish = finish;
finish = function (done) {
  const a = S.active, round = a?.task && poolRound(missionDate());
  const key = a && a.date + ':' + a.zone;
  const hold = !!(done && round?.chineseItems && a.mission === round.key && a.lap !== undefined && !S.rewards.includes(key));
  if (hold) S.rewards.push(key);
  try { itemBeforeFinish(done); }
  finally { if (hold) S.rewards = S.rewards.filter(k => k !== key); }
};

// 加碼／單獨練習的入口不再出現（結果頁、每日頁都不放）。
extraBuddyPanel = function () { return ''; };

// ---- 進度與完成判斷
function itemEnglishProgress(round, task) {
  const lap = round.laps?.[task] || 0;
  if (task === 'read') return taskCount('read');
  const sessions = new Map(daySessions(round.key).filter(s => s.task === task && (s.lap || 0) === lap).map(s => [s.id, s]));
  return [...sessions.values()].reduce((n, s) => n + new Set(s.rows.filter(r => (r.attempt ?? 1) === 1).map(r => r.q)).size, 0);
}
function itemChinesePlan(round) { return cn40Store().plans[round.key + ':80']; }
function itemChineseResolved(plan, k) {
  const run = cn40Run(plan, k);
  return !!run?.complete && cn40Count(plan, k) === plan.questions[k].length;
}
function itemResolved(round, task) {
  if (ITEM_CN.some(([k]) => k === task)) {
    const plan = itemChinesePlan(round);
    return !!plan && plan.questions[task].length > 0 && itemChineseResolved(plan, task);
  }
  return itemCount(round, task) > 0 && poolTaskResolved(round, task);
}
function itemCount(round, task) {
  if (task === 'read') return round.passages['英文閱讀'] ? 5 : 0;
  if (ITEM_CN.some(([k]) => k === task)) return itemChinesePlan(round)?.questions[task].length || 0;
  return round[task].length;
}

// ---- 取得某個項目的下一回題目（用一份暫時的新題目池快照，只取需要的那一項）
function itemFreshSnapshot() {
  const c = initCampaign(), day = date(), temp = poolNextKey(day), current = c.activeMissionDay;
  c.activeMissionDay = temp;
  try { return poolMakeSnapshot(temp, day); }
  finally { c.activeMissionDay = current; }
}
function itemApply(round, task, snap) {
  round.laps ||= {};
  round.laps[task] = (round.laps[task] || 0) + 1;
  if (task === 'grammar' || task === 'words') {
    round[task] = snap[task];
    if (task === 'words') round.wordGate = snap.wordGate || null;
    return;
  }
  const kind = ITEM_KIND[task];
  round.passages[kind] = snap.passages[kind];
  round.rereadReading ||= {};
  if (snap.rereadReading?.[kind]) round.rereadReading[kind] = snap.rereadReading[kind];
  else delete round.rereadReading[kind];
  round.missingReading = POOL_KINDS.filter(k => !round.passages[k]);
  if (task === 'read') return;
  const plan = itemChinesePlan(round);
  plan.questions[task] = structuredClone(snap.chineseItems[task]);
  delete plan.tasks[task];
  round.chineseItems[task] = snap.chineseItems[task];
  round.chinese = ITEM_CN.flatMap(([k]) => round.chineseItems[k]);
  plan.questions.mixed = structuredClone(round.chinese);
}
function itemNextSize(snap, task) {
  if (task === 'read') return snap.passages['英文閱讀'] ? 5 : 0;
  if (ITEM_CN.some(([k]) => k === task)) return snap.chineseItems[task].length;
  return snap[task].length;
}
// ---- 獎勵：完成一個項目（含訂正）領 5 金幣＋5 寶石；每個「項目×回」只領一次。
function itemRewardStore() { return S.itemRewards || (S.itemRewards = {version: 1, claims: []}); }
function itemGrant(subject, task, round, title) {
  const lap = round.laps?.[task] || 0, id = round.key + ':' + task + ':' + lap, store = itemRewardStore();
  if (store.claims.some(c => c.id === id)) return false;
  journalAction('完成「' + title + '」：' + ITEM_COINS + '金幣＋' + ITEM_GEMS + '寶石', () => {
    initCampaign().coins += ITEM_COINS;
    S.gems += ITEM_GEMS;
    store.claims.push({id, subject, task, round: round.key, lap, time: new Date().toISOString(), coins: ITEM_COINS, gems: ITEM_GEMS});
  });
  return true;
}

// 把已完成的項目結算：領獎、換上新一回。回傳要告訴孩子的話。
let itemSettling = false;
function itemSettle() {
  const notes = [];
  if (itemSettling || !saving || loadValidationFailed) return notes;
  const round = poolRound(missionDate());
  if (!round?.chineseItems) return notes;
  itemSettling = true;
  try {
    round.laps ||= {};
    const all = [...ITEM_EN.map(([k, t]) => ['english', k, t]), ...ITEM_CN.map(([k, t]) => ['chinese', k, t])];
    let changed = false;
    for (const [subject, task, title] of all) {
      if (!itemResolved(round, task) || round.exhausted?.[task]) continue;
      const granted = itemGrant(subject, task, round, title);
      changed = true;
      let snap = null;
      try { snap = itemFreshSnapshot(); } catch (error) { console.warn('下一回題目產生失敗', error); }
      const size = snap ? itemNextSize(snap, task) : 0;
      if (granted) notes.push('「' + title + '」完成！+' + ITEM_COINS + '金幣 +' + ITEM_GEMS + '寶石');
      if (!snap || !size) {
        (round.exhausted ||= {})[task] = true;
        notes.push('「' + title + '」今天的新題目用完了，明天再來');
      } else {
        itemApply(round, task, snap);
        notes.push('「' + title + '」新的一回已準備好');
      }
    }
    if (changed) save();
  } finally { itemSettling = false; }
  return notes;
}

// 上線前就已開始的舊式回合（一回85題／60題）照舊做完；還沒作答的舊回合，直接換成新式。
let itemEnsureTried = null;
function itemEnsureRound() {
  if (itemEnsureTried === date() + ':' + missionDate()) return;
  if (!saving || loadValidationFailed || typeof DurableStore === 'undefined' || !DurableStore.status().active) return;
  const key = missionDate(), round = poolRound(key);
  if (round?.chineseItems || poolDay(key) !== date() && round) return;
  if (round) {
    const records = missionRecords(key), plan = cn40Store().plans[key + ':80'];
    if (records.sessions.some(a => a.rows.length) || records.readings.some(a => a.rows.length) || (plan && Object.keys(plan.tasks).length)) return;
  }
  if (S.active && !S.active.complete && S.active.mission === key) return;
  itemEnsureTried = date() + ':' + missionDate();
  const go = page, completeBase = poolCurrentComplete;
  page = () => {};
  poolCurrentComplete = () => true;
  try { startNextPracticeRound(); }
  finally { page = go; poolCurrentComplete = completeBase; }
}

// 今天的回合已經排好、但這一項還沒開始作答：裡面有停出單元（EN_PAUSED_UNITS）的題目就換一份，題數不變；已經開始的照舊做完。
// 停拼字（EN_TYPING_ON）時，排好的回合裡還留著的拼字題，同一個字原地改成中翻英點選，其他題不動。
function itemNoSpell(q) {
  if (EN_TYPING_ON || q[1] !== null || q[5] !== 'spell') return q;
  const pick = vocabularyQuestion({w: [q[4], String(q[0]).replace(/^[^：]*：/, '')], mode: 'zh'}, libraryWords());
  if (!pick) return q;
  pick[6] = q[6];
  if (q[8]) pick[8] = {...q[8], ...pick[8]};
  return pick;
}
let itemPausedTried = null;
function itemDropPaused() {
  const key = missionDate(), round = poolRound(key);
  if (itemPausedTried === date() + ':' + key || !saving || loadValidationFailed || !round?.chineseItems || poolDay(key) !== date()) return;
  itemPausedTried = date() + ':' + key;
  const begun = k => daySessions(key).some(s => s.task === k && (s.lap || 0) === (round.laps?.[k] || 0));
  if (!begun('words') && round.words.some(q => q[1] === null)) { round.words = round.words.map(itemNoSpell); save(); }
  const words = enPausedWords(), has = {grammar: enPausedGrammar, words: q => words.has(wordKey(q[4]))};
  const stale = ['grammar', 'words'].filter(k => round[k].some(has[k]) && !begun(k));
  if (!stale.length) return;
  const snap = itemFreshSnapshot();
  for (const k of stale) if (snap[k].length >= round[k].length) {
    round[k] = snap[k];
    if (k === 'words') round.wordGate = snap.wordGate || null;
  }
  save();
}

const itemRenderBase = render;
render = function () {
  if (['daily', 'middleEarth', 'cnDaily', 'map'].includes(view) && !S.active && !cnState().active) {
    try { itemEnsureRound(); itemDropPaused(); itemSettle(); } catch (error) { console.warn('項目結算失敗', error); }
  }
  itemRenderBase();
};

// ---- 畫面：項目卡片
function itemCard(opts) {
  const {title, desc, n, max, done, state, lap, action, note: extra} = opts;
  return '<article class="focus-task" data-task-state="' + state + '"' + (state === 'next' || state === 'current' ? ' data-recommended' : '') + '>' +
    '<div class="focus-task-info"><div class="focus-task-title"><h2>' + title + '</h2>' + focusTaskStatus(state) + '</div>' +
    '<p class="focus-quiet">第 ' + (lap + 1) + ' 回 · ' + desc + '</p>' +
    '<div class="focus-task-meter"><progress aria-label="' + title + '進度" value="' + n + '" max="' + max + '"></progress><span>' + n + ' / ' + max + ' 題</span></div>' +
    (extra ? '<p class="focus-quiet">' + extra + '</p>' : '') + '</div>' +
    '<div class="focus-task-actions">' + focusButton(done ? '今天先到這裡 ✓' : n ? '繼續練習' : '開始練習', action, done, !done) + '</div></article>';
}
function itemStateOf(done, n, first) { return done ? 'complete' : n ? 'current' : first ? 'next' : 'waiting'; }
function itemTodayClaims(subject, round) {
  return itemRewardStore().claims.filter(c => c.subject === subject && poolDay(c.round) === poolDay(round.key)).length;
}
function itemHeader(kicker, h1, count) {
  return '<div class="focus-heading"><div><span class="focus-kicker">' + kicker + '</span><h1>' + h1 + '</h1></div>' +
    '<strong class="focus-total">' + count + '<small> 項完成</small></strong></div>';
}
function itemFootNote(round, tasks) {
  const stops = tasks.filter(k => round.exhausted?.[k]);
  return '<p class="focus-quiet">每完成一項：' + ITEM_COINS + '金幣＋' + ITEM_GEMS + '寶石</p>' +
    (stops.length ? '<p role="status">' + '有項目今天的新題目用完了，明天再來。' + '</p>' : '');
}

const itemLegacyEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const day = missionDate(), round = poolRound(day);
  if (!round?.chineseItems) return itemLegacyEnglishHub(...args);
  const first = ITEM_EN.find(([k]) => !itemResolved(round, k))?.[0];
  const reread = round.rereadReading?.['英文閱讀'];
  return '<section class="panel focus-daily" aria-label="今天的英文冒險">' +
    itemHeader('森林學院 · ' + E(poolDay(day)), '今天的英文冒險', itemTodayClaims('english', round)) +
    '<div class="focus-task-grid">' + ITEM_EN.map(([k, title, desc]) => {
      const max = itemCount(round, k), n = Math.min(max, itemEnglishProgress(round, k)), done = itemResolved(round, k);
      const stopped = !!(round.exhausted?.[k]);
      const missing = !max;
      return itemCard({title, desc, n, max: max || 1, done: done && stopped || missing, lap: round.laps?.[k] || 0,
        state: missing ? 'blocked' : itemStateOf(done && stopped, n, k === first),
        action: "startTask('" + k + "')",
        note: k === 'read' && reread ? '已讀再練：《' + E(reread.title || reread.id) + '》（上次 ' + E(reread.lastRead) + '）' : missing ? '目前沒有可出的新文章' :
          k === 'words' && typeof poolWordGateLine === 'function' ? E(poolWordGateLine(round.wordGate)) : ''});
    }).join('') + '</div>' + itemFootNote(round, ITEM_EN.map(([k]) => k)) + '</section>';
};

const itemLegacyChineseHub = focusedChineseHub;
focusedChineseHub = function (...args) {
  const plan = cn40Plan(), round = plan?.itemRound ? poolRound(plan.mission) : null;
  if (!round?.chineseItems) return itemLegacyChineseHub(...args);
  const first = ITEM_CN.find(([k]) => !itemChineseResolved(plan, k) && plan.questions[k].length)?.[0];
  return '<section class="panel focus-daily" aria-label="今天的國文冒險">' +
    itemHeader('中土世界 · ' + E(poolDay(plan.mission)), '今天的國文冒險', itemTodayClaims('chinese', round)) +
    '<div class="focus-task-grid">' + ITEM_CN.map(([k, title, desc]) => {
      const max = plan.questions[k].length, n = Math.min(max, cn40Count(plan, k)), done = itemChineseResolved(plan, k);
      const stopped = !!(round.exhausted?.[k]);
      const kind = ITEM_KIND[k], reread = kind && round.rereadReading?.[kind];
      const missing = !max;
      return itemCard({title, desc, n, max: max || 1, done: done && stopped || missing, lap: round.laps?.[k] || 0,
        state: missing ? 'blocked' : itemStateOf(done && stopped, n, k === first),
        action: "cn40Start('" + k + "')",
        note: reread ? '已讀再練：《' + E(reread.title || reread.id) + '》（上次 ' + E(reread.lastRead) + '）' : missing ? '目前沒有可出的新文章' : ''});
    }).join('') + '</div>' + itemFootNote(round, ITEM_CN.map(([k]) => k)) + '</section>';
};

// ---- 存檔驗證：項目獎勵紀錄
const itemValidBase = valid;
valid = function (s) {
  if (!itemValidBase(s)) return false;
  const x = s.itemRewards;
  if (!x) return true;
  return x.version === 1 && Array.isArray(x.claims) && new Set(x.claims.map(c => c?.id)).size === x.claims.length &&
    x.claims.every(c => c && typeof c.id === 'string' && ['english', 'chinese'].includes(c.subject) && typeof c.task === 'string' &&
      typeof c.time === 'string' && c.coins === ITEM_COINS && c.gems === ITEM_GEMS);
};

window.addEventListener('tingzhen-storage-ready', () => { try { if (view === 'daily' || view === 'middleEarth') render(); } catch (error) { console.warn(error); } });
