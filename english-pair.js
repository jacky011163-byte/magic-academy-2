'use strict';
// 英文「跨句找證據」：每天多 1 小篇、3 題（家長 2026-12-24：「英文閱讀每天多 1 小篇（約 3 題）一起做」）。
// - 原本每日閱讀照舊；這是另外一格卡片，週一到週六各 1 篇，星期日不出。不算進「完成每天的練習」。
// - 每題的答案都要合起來看兩句：先讀完短文 → 在文章點出兩句證據 → 再選答案。
// - 證據找錯兩次就用黃色標出來；答案第一次錯只給線索，第二次錯才給完整解說（照「答錯先給線索」的規則）。
// - 選文：上一次答錯的題型，下一篇優先選同題型多的；26 篇做完後，先回來做以前沒全對、隔 14 天以上的。
// - 每完成 1 篇 5 金幣＋5 寶石（家長 12/18「每完成一回合就給獎勵」），一篇只領一次。
// - 紀錄在 S.pairRead（新欄位，退回舊版時舊版會忽略它）。題目在 english-pair-data.js。

const PAIR_TYPES = {calc: '數字合算', match: '條件配對', check: '逐項核對', why: '找原因', infer: '合起來推想'};
const PAIR_COINS = 5, PAIR_GEMS = 5, PAIR_REST = 14;

function pairStore() { return S.pairRead || (S.pairRead = {version: 1, runs: []}); }
function pairDay() { return poolDay(missionDate()); }
function pairTrial() { return !!(typeof window !== 'undefined' && window.TZ_TRIAL); }
function pairToday(day = pairDay()) {
  return !!poolDate(day) && (pairTrial() || new Date(day + 'T00:00:00Z').getUTCDay() !== 0);
}
function pairItem(id) { return PAIR_BANK.find(p => p.id === id) || null; }
function pairRun(day = pairDay()) { return pairStore().runs.filter(r => r.day === day).at(-1) || null; }
function pairMisses(run) {
  const p = pairItem(run?.item);
  return p ? p.qs.filter((q, i) => run.rows[i] && !run.rows[i].correct).map(q => q.t) : [];
}

// ---- 短文切句：[a] 這種標記只用來認證據句，畫面不顯示。
function pairParse(text) {
  return String(text).split(/\n+/).map(par => {
    const out = [];
    for (const piece of par.split(/(?<=[.!?]["”]?)(?<!\b(?:Mr|Mrs|Ms|Dr)\.)\s+(?=(?:\[[a-z]\])?["“]?[A-Z0-9])/)) {
      const m = piece.match(/^\[([a-z])\]/);
      out.push({tag: m ? m[1] : '', text: piece.replace(/\[[a-z]\]/g, '')});
    }
    return out;
  });
}
function pairSentences(p) { return pairParse(p.text).flat(); }
// 點的兩句對不對：回傳 {slots:[true,false], hit:[句號…]}
function pairJudge(p, q, picks) {
  const list = pairSentences(p), tags = picks.map(i => list[i]?.tag || '');
  const find = (a, b) => [!!a && q.e[0].includes(a), !!b && q.e[1].includes(b)];
  const one = find(tags[0], tags[1]), two = find(tags[1], tags[0]);
  const useTwo = two.filter(Boolean).length > one.filter(Boolean).length;
  const best = useTwo ? two : one;
  return {ok: best[0] && best[1], hits: picks.filter((_, i) => best[useTwo ? 1 - i : i])};
}

// ---- 選文
function pairPick(day) {
  const runs = pairStore().runs.filter(r => r.complete && r.day <= day);
  const done = new Set(runs.map(r => r.item)), weak = pairMisses(runs.at(-1));
  const fresh = PAIR_BANK.filter(p => !done.has(p.id));
  if (fresh.length) {
    // 照難度往上走：只在接下來 4 篇裡面，挑含有上次答錯題型最多的那篇。
    const near = fresh.slice(0, 4), score = p => p.qs.filter(q => weak.includes(q.t)).length;
    const best = near.slice().sort((a, b) => score(b) - score(a) || PAIR_BANK.indexOf(a) - PAIR_BANK.indexOf(b))[0];
    return {item: best, why: weak.length && score(best) ? 'weak:' + [...new Set(weak)].join('+') : 'next'};
  }
  const last = new Map();
  for (const r of runs) last.set(r.item, r);
  const gap = r => (Date.parse(day + 'T00:00:00Z') - Date.parse(r.day + 'T00:00:00Z')) / 86400000;
  const again = [...last.values()].filter(r => pairMisses(r).length && gap(r) >= PAIR_REST).sort((a, b) => a.day.localeCompare(b.day))[0];
  return again ? {item: pairItem(again.item), why: 'retest'} : null;
}
function pairStart(more) {
  const day = pairDay();
  if (!pairToday(day)) { note('星期日休息。'); return; }
  let run = pairRun(day);
  // 正式網站一天一篇；試做模式可以一直換下一篇，方便檢查。
  if (!run || (more && run.complete && pairTrial())) {
    const pick = pairPick(day);
    if (!pick) { note('這一區的短文都做完了，等新的短文。'); return; }
    run = {id: crypto.randomUUID(), day, item: pick.item.id, why: pick.why, pos: 0, read: false, rows: [], now: null,
      complete: false, reward: null, started: new Date().toISOString(), ended: null};
    pairStore().runs.push(run);
    save();
  }
  page('pairRead');
}
function pairNow(run) {
  return run.now || (run.now = {picks: [], hits: [], tries: 0, found: null, done: false, msg: '', wrong: null, first: null, end: false});
}
function pairTop() { try { tapWordClose(); scrollTo(0, 0); } catch {} }
function pairReadDone() { const run = pairRun(); if (run) { run.read = true; save(); render(); pairTop(); } }

// ---- 找兩句證據
function pairPickSentence(i) {
  const run = pairRun(), p = pairItem(run?.item);
  if (!p || !run.read || run.complete) return;
  const now = pairNow(run), q = p.qs[run.pos];
  if (now.done) return;
  if (now.picks.includes(i)) now.picks = now.picks.filter(x => x !== i);
  else now.picks = [...now.picks, i].slice(-2);
  if (now.picks.length === 2) {
    const res = pairJudge(p, q, now.picks);
    if (res.ok) {
      Object.assign(now, {done: true, found: now.tries === 0, msg: '✓ 兩句都找到了！合起來想，再選答案。'});
    } else {
      now.tries += 1;
      if (now.tries >= 2) Object.assign(now, {done: true, found: false, msg: '證據是黃色這兩句。先讀這兩句，再選答案。'});
      else {
        now.picks = now.hits = res.hits;
        now.msg = res.hits.length ? '有一句對了（綠色）。再找另一句：' + q.clue : '這兩句還不是。' + q.clue;
      }
    }
  }
  save();
  render();
}

// ---- 選答案
function pairAnswer(k) {
  const run = pairRun(), p = pairItem(run?.item);
  if (!p || run.complete) return;
  const now = pairNow(run), q = p.qs[run.pos];
  if (!now.done || now.end || now.wrong === k) return;
  try { tapWordClose(); } catch {}
  if (now.first === null) now.first = k;
  if (k === q.a || now.wrong !== null) {
    now.end = true;
    now.last = k;
    run.rows[run.pos] = {q: run.pos, type: q.t, answer: now.first, correct: now.first === q.a, second: now.wrong === null ? null : k,
      evidence: {found: now.found, tries: now.tries}, time: new Date().toISOString()};
  } else now.wrong = k;
  save();
  render();
}
function pairNext() {
  const run = pairRun(), p = pairItem(run?.item);
  if (!p || !run.now?.end) return;
  run.now = null;
  if (run.pos + 1 < p.qs.length) run.pos += 1;
  else {
    run.complete = true;
    run.ended = new Date().toISOString();
    pairReward(run);
  }
  save();
  render();
  pairTop();
}
function pairReward(run) {
  if (run.reward || !saving || loadValidationFailed) return;
  journalAction('完成「跨句找證據」1 篇：' + PAIR_COINS + '金幣＋' + PAIR_GEMS + '寶石', () => {
    initCampaign().coins += PAIR_COINS;
    S.gems += PAIR_GEMS;
    run.reward = {coins: PAIR_COINS, gems: PAIR_GEMS, time: new Date().toISOString()};
  });
}
function pairLeave() { page('daily'); }

// ---- 畫面
function pairPassage(p, run) {
  const now = run.now, q = p.qs[run.pos], asking = run.read && !run.complete;
  let i = -1;
  return '<div class="stone-text pair-text' + (asking && !now?.done ? ' ev-mode' : '') + '">' + pairParse(p.text).map(par => '<p>' + par.map(s => {
    i += 1;
    let cls = 'ev-s';
    if (asking && now) {
      const isEv = !!s.tag && q.e.some(slot => slot[0] === s.tag);
      if (now.done && now.found === false && now.tries >= 2) cls += isEv ? ' ev-show' : '';
      else if (now.picks.includes(i)) cls += now.done || now.hits.includes(i) ? ' ev-hit' : ' pair-on';
    }
    return '<span class="' + cls + '" data-pair="' + i + '">' + E(s.text) + '</span>';
  }).join(' ') + '</p>').join('') + '</div>';
}
function pairExplain(p, q) {
  return '<ol class="pair-steps"><li>第一句：' + E(q.s[0]) + '</li><li>第二句：' + E(q.s[1]) + '</li><li><b>合起來：' + E(q.sum) + '</b></li></ol>' +
    '<p class="pair-no">其他選項：' + E(q.no) + '</p>';
}
function pairScreen() {
  const run = pairRun(), p = pairItem(run?.item);
  if (!run || !p) { view = 'daily'; return pairRenderBase(); }
  const app = $('#app');
  const head = '<section class="quest panel pair-read"><div class="tag">跨句找證據' + (run.why === 'retest' ? ' · 再練一次' : '') + '</div>';
  if (run.complete) {
    const right = run.rows.filter(r => r.correct).length, ev = run.rows.filter(r => r.evidence.found).length;
    const miss = [...new Set(pairMisses(run))].map(t => PAIR_TYPES[t]);
    app.innerHTML = head + '<h1>' + E(p.title) + ' 完成！' + (run.reward ? ' <span class="round-reward">+' + PAIR_COINS + '金幣 +' + PAIR_GEMS + '寶石</span>' : '') + '</h1>' +
      '<p>第一次就找到兩句證據：' + ev + ' / ' + p.qs.length + ' 題</p><p>第一次就答對：' + right + ' / ' + p.qs.length + ' 題</p>' +
      (miss.length ? '<p>下一篇再練：' + miss.join('、') + '</p>' : '') +
      '<p class="actions">' + btn('回首頁', 'pairLeave()', 'primary') + (pairTrial() ? btn('試做：看下一篇', 'pairStart(true)') : '') + '</p></section>';
    return;
  }
  if (!run.read) {
    app.innerHTML = head + '<h1>' + E(p.title) + '</h1><p>先把短文讀完。不會的字點一下，看中文、聽發音。</p>' + pairPassage(p, run) +
      '<p class="pair-tip">等一下的題目，答案都分散在<b>兩句</b>：找到兩句，合起來想。</p>' +
      '<p class="actions">' + btn('讀完了，看題目', 'pairReadDone()', 'primary') + btn('先離開', 'pairLeave()') + '</p></section>';
  } else {
    const now = pairNow(run), q = p.qs[run.pos];
    const ask = now.done ? (now.end ? '' : '<p class="ev-ask ev-done" role="status">' + E(now.msg) + '</p>')
      : '<p class="ev-ask" role="status">🔎 在文章點出兩句證據（已選 ' + now.picks.length + ' / 2）' + (now.msg ? '<br><b>' + E(now.msg) + '</b>' : '') + '</p>';
    const choices = '<div class="choices reading-choices">' + q.o.map((o, k) => '<button type="button" class="choice' +
      (now.end && k === q.a ? ' pair-right' : now.wrong === k || now.end && now.last === k && k !== q.a ? ' pair-wrong' : '') + '" onclick="pairAnswer(' + k + ')"' +
      (!now.done || now.end || now.wrong === k ? ' disabled' : '') + '>' + 'ABCD'[k] + '. ' + E(o) + '</button>').join('') + '</div>';
    let after = '';
    if (now.end) {
      const last = run.pos + 1 >= p.qs.length;
      after = '<aside class="panel feedback" role="status"><h3>' + (now.first === q.a ? '✓ 答對了！' : now.last === q.a ? '✓ 這次對了！' : '答案是 ' + 'ABCD'[q.a]) + '</h3>' + pairExplain(p, q) +
        btn(last ? '完成' : '下一題', 'pairNext()', 'primary') + '</aside>';
    } else if (now.wrong !== null) {
      after = '<aside class="panel feedback" role="status"><p>還不是這個。<b>找線索：</b>' + E(q.clue) + '</p><p>再讀一次標色的兩句，想好了再選。</p></aside>';
    }
    app.innerHTML = head + '<h1>' + E(p.title) + '</h1>' +
      '<p class="tag">第 ' + (run.pos + 1) + ' / ' + p.qs.length + ' 題 · ' + PAIR_TYPES[q.t] + '</p><h2 class="question">' + E(q.q) + '</h2>' + ask + pairPassage(p, run) + choices + after +
      '<p class="actions">' + btn('先離開', 'pairLeave()') + '</p></section>';
  }
  try { if (typeof decorateNotebook === 'function') decorateNotebook(); } catch (error) { console.warn('跨句閱讀點字失敗', error); }
  const box = app.querySelector('.pair-text');
  if (!box || !run.read || run.now?.done) return;
  // 找證據時點文章是選句子；兩句都找到後，點字查字義照常。
  const pick = event => {
    const s = event.target.closest?.('[data-pair]');
    if (!s || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    event.stopPropagation();
    pairPickSentence(Number(s.dataset.pair));
  };
  box.addEventListener('click', pick, true);
  box.addEventListener('keydown', pick, true);
}
const pairRenderBase = render;
render = function () {
  if (view !== 'pairRead') return pairRenderBase();
  pairScreen();
};
(function pairStyle() {
  if (document.getElementById('pairStyle')) return;
  const s = document.createElement('style');
  s.id = 'pairStyle';
  s.textContent = '.pair-read .tag{color:#6b4e16}.pair-text{line-height:1.9}.pair-text p{margin:.5em 0}.ev-s.pair-on{background:rgba(255,215,0,.35);outline:1px dashed #b08a2e}' +
    '.pair-tip{padding:.5em .7em;border-radius:8px;background:rgba(255,215,0,.15)}.pair-steps{line-height:1.8;padding-left:1.4em}.pair-no{opacity:.85}' +
    '.pair-read .choice.pair-right{outline:3px solid #3a9d5d}.pair-read .choice.pair-wrong{outline:3px solid #c0504d;opacity:.75}';
  document.head.appendChild(s);
})();

// ---- 首頁卡片：放在「今天的英文冒險」最後一格
function pairCardHTML() {
  const run = pairRun(), done = !!run?.complete, n = done ? 3 : run?.rows.length || 0;
  if (!run && !pairPick(pairDay())) return '';
  return itemCard({title: '跨句找證據', desc: '1 小篇 3 題', n, max: 3, done, state: done ? 'complete' : n || run ? 'current' : 'waiting', lap: 0, action: 'pairStart()', note: ''});
}
const pairBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = pairBeforeEnglishHub(...args);
  if (!pairToday()) return html;
  let card;
  try { card = pairCardHTML(); } catch (error) { console.warn('跨句閱讀卡片失敗', error); return html; }
  if (!card) return html;
  const start = html.indexOf('aria-label="今天的英文冒險"'), mark = '</div><p class="focus-quiet">每完成一項';
  const at = start < 0 ? -1 : html.indexOf(mark, start);
  if (at >= 0) return html.slice(0, at) + card + html.slice(at);
  return html + '<section class="panel focus-daily" aria-label="跨句找證據"><div class="focus-task-grid">' + card + '</div></section>';
};

// ---- 存檔驗證（只檢查自己的欄位）
const pairValidBase = valid;
valid = function (s) {
  if (!pairValidBase(s)) return false;
  const x = s.pairRead;
  return !x || x.version === 1 && Array.isArray(x.runs) && x.runs.every(r => r && typeof r.id === 'string' && typeof r.item === 'string' && Array.isArray(r.rows));
};

// ---- 家長每日分析
const pairParentReport = parentReport;
parentReport = function (d = date()) {
  const r = pairParentReport(d);
  const runs = pairStore().runs.filter(x => x.rows.length && x.day === (r.date || d));
  if (!runs.length) return r;
  const lines = ['\n【跨句找證據】'];
  for (const run of runs) {
    const p = pairItem(run.item);
    if (!p) continue;
    lines.push('《' + p.title + '》' + (run.complete ? '完成' : '未完成') + '：第一次答對 ' + run.rows.filter(x => x.correct).length + '/' + run.rows.length +
      '，第一次就找到兩句證據 ' + run.rows.filter(x => x.evidence.found).length + '/' + run.rows.length);
    for (const x of run.rows) {
      if (x.correct) continue;
      const q = p.qs[x.q];
      lines.push('✗ ' + PAIR_TYPES[q.t] + '｜' + q.q + '｜她選：' + q.o[x.answer] + '｜正解：' + q.o[q.a] + (x.second === q.a ? '（看線索後答對）' : ''));
    }
  }
  const recent = {};
  for (const run of pairStore().runs.slice(-6)) for (const x of run.rows) {
    const t = recent[x.type] || (recent[x.type] = [0, 0]);
    t[1] += 1;
    if (x.correct) t[0] += 1;
  }
  lines.push('最近 6 篇各題型第一次答對：' + Object.entries(recent).map(([t, [a, b]]) => PAIR_TYPES[t] + ' ' + a + '/' + b).join('、'));
  r.text += lines.join('\n');
  return r;
};

// ---- 試做模式專用（?trial=）：直接打開 12/24 練習卷錯題換句和兩篇新短文，方便家長和 GPT 測。正式網站沒有這一塊。
const PAIR_TRIAL_SETS = [['although、has written／was written、reasons', ['w13', 'w26', 'w29']], ['remember／forget、whose、make money', ['w14', 'w17', 'w27']],
  ['開車騎車上下車、單字搭配', ['w07', 'w02', 'w15', 'w30']], ['單複數與容器、it／them／one、many of', ['w01', 'w03', '1223-w02']]];
const pairTrialItems = i => poolItems(BUILTIN_PRACTICE_POOL).filter(q => {
  const m = String(q.family || '').match(/^t(122[34])-(w\d+)$/);
  return m && PAIR_TRIAL_SETS[i][1].includes(m[2] === 'w02' && m[1] === '1223' ? '1223-w02' : m[2]);
});
function pairTrialGrammar(i) {
  const key = 'paper-trial-' + i;
  switchStudy(key, () => {
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 0, pos: 0, rows: [], hint: false, revealed: false, waiting: false,
      questionSet: pairTrialItems(i).map(q => poolGrammarQuestion(q, BUILTIN_PRACTICE_POOL, 'review')), activityKey: key, paperTrial: true, lessonTitle: '🧪 錯題換句第 ' + (i + 1) + ' 組'};
    page('quest');
  });
}
function pairTrialPassage(id) {
  pairStore().runs.push({id: crypto.randomUUID(), day: pairDay(), item: id, why: 'next', pos: 0, read: false, rows: [], now: null,
    complete: false, reward: null, started: new Date().toISOString(), ended: null});
  save(); page('pairRead');
}
const pairBeforeTrialFinish = finish;
finish = function (complete) {
  const a = S.active;
  if (!a?.paperTrial) { pairBeforeTrialFinish(complete); return; }
  a.complete = !!complete; a.ended = new Date().toISOString(); a.finishedDate = date(); a.reward = 0;
  delete progressStore()[studyKey(a)];
  S.sessions = S.sessions.filter(s => s.id !== a.id); S.sessions.push(a); selected = a.id; S.active = null;
  page('result');
};
const pairBeforeTrialHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = pairBeforeTrialHub(...args);
  if (!pairTrial()) return html;
  return '<section class="panel focus-daily" aria-label="試做：練習卷錯題換句"><div class="focus-task-grid"><article class="focus-task"><div class="focus-task-info">' +
    '<div class="focus-task-title"><h2>🧪 試做：錯題換句 39 題＋短文 2 篇</h2></div><p class="focus-quiet">按一組就會打開。只在試做時出現。</p></div><div class="focus-task-actions">' +
    PAIR_TRIAL_SETS.map((x, i) => focusButton('第 ' + (i + 1) + ' 組：' + x[0] + '（' + pairTrialItems(i).length + ' 題）', 'pairTrialGrammar(' + i + ')')).join('') +
    PAIR_BANK.filter(p => /^pr2[56]$/.test(p.id)).map(p => focusButton('短文：' + p.title, "pairTrialPassage('" + p.id + "')")).join('') +
    '</div></article></div></section>' + html;
};
