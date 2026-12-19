'use strict';
// 研究院：每日數學 5 題（2026-12-02 家長要求）。
// 題目在 math-daily-data.js（每晚交接補日期）；作答記在 S.math，跟其他紀錄一起自動回傳到私人 repo。
// 證據：第 1 次作答＝首次獨立；答錯後看提示再答＝提示後（attempt 2, help 'hint'）。之後顯示完整算法。
const MATH_REWARD_GEMS = 3;
let mathUi = {set: null, pos: 0, phase: 'ask', last: null};
// 12/15 改版：12/16 起（家長 12/15 下午改）沒有寫好的題組，就用 math-gen.js 依紀錄換數字出題（出了就存進 S.math.gen，當天不再變）。
const MATH_DAILY_COUNT = 5, MATH_RETEST_MAX = 3;
// 12/19 家長：每天 3 回合、每回合 5 題，做完一回合就出現下一回合。每回合 1 個新觀念，其他是綜合練習（錯過的觀念先出）。第 1 回合算當天完成，第 2、3 回合是加練。
const MATH_ROUNDS = 3;

function mathStore() {
  if (!S.math || S.math.version !== 1) S.math = {version: 1, runs: {}, claims: []};
  if (!S.math.gen) S.math.gen = {};
  if (!S.math.taught) S.math.taught = [];
  return S.math;
}
function mathSets() {
  const fixed = (typeof MATH_DAILY === 'object' && MATH_DAILY.sets) || [], gen = S && S.math && S.math.gen ? Object.values(S.math.gen) : [];
  return gen.length ? fixed.concat(gen.filter(g => !fixed.some(f => f.id === g.id))).sort((a, b) => a.date.localeCompare(b.date)) : fixed;
}
function mathSet(id) { return mathSets().find(s => s.id === id); }
function mathRun(id) { return mathStore().runs[id] || null; }
function mathDone(run, q) { return !!run && run.rows.some(r => r.q === q.id && (r.correct || r.attempt >= 2)); }
function mathFirst(run, q) { return run ? run.rows.find(r => r.q === q.id && r.attempt === 1) : null; }
function mathTried(run, q) { return !!run && run.rows.some(r => r.q === q.id); }
function mathComplete(set) { const r = mathRun(set.id); return !!r && set.questions.every(q => mathDone(r, q)); }
// 今天的題組：日期＝今天那組；題目池沒補到今天時，改給最早還沒做完的一組。
// 試做模式專用（家長 12/18）：網址再加 &mathtry=觀念（例如 濃度），今天的題組換成這個觀念的每一種題目（&mathtry=新題 看 12/18 新加的四種）；只在試做的記憶體裡，不影響正式存檔。
function mathTrySet(day) {
  let c = ''; try { c = new URLSearchParams(location.search).get('mathtry') || ''; } catch (e) { c = ''; }
  if (!window.TZ_TRIAL || !c || typeof MATH_GEN === 'undefined') return null;
  const tpls = MATH_GEN.filter(t => t.concept === c || t.tryTag === c); if (!tpls.length) return null;
  const st = mathStore(), id = 'mathtry-' + day.replace(/-/g, '');
  if (!st.gen[id]) st.gen[id] = {id, date: day, trial: true, note: '試做：' + c, questions: tpls.map((t, i) => mathMakeQ(t, mathSeed(id + ':' + i), 't' + day.replace(/-/g, '').slice(2) + '-' + (i + 1)))};
  return st.gen[id];
}
function mathToday() {
  const today = date(), sets = mathSets(), tryset = mathTrySet(today);
  if (tryset) return tryset;
  const first = sets.find(s => s.date === today) || sets.find(s => s.date > today && !mathComplete(s)) ||
    (typeof MATH_GEN !== 'undefined' ? mathGenSet(today) : null);
  if (!first || first.trial || first.id !== 'math-' + today.replace(/-/g, '')) return first;
  let cur = first;
  for (let n = 2; n <= MATH_ROUNDS && mathComplete(cur); n++) { const nx = mathStore().gen[first.id + '-r' + n]; if (!nx) break; cur = nx; }
  return cur;
}
// 下一回合：這一回合做完、還沒到第 3 回合，而且是今天的換數字題組。
function mathCanNext(set) { return !!set && !set.trial && set.date === date() && /^math-\d{8}(-r\d)?$/.test(set.id) && (set.round || 1) < MATH_ROUNDS && mathComplete(set); }
function mathNextRound(id) {
  const set = mathSet(id); if (!mathCanNext(set)) return;
  const nx = mathGenSet(set.date, (set.round || 1) + 1); save(); mathStart(nx.id);
}
function mathDay(iso) { return new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(iso)); }
function mathAddDays(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
function mathConcept(q) { return typeof mathConceptOf === 'function' ? mathConceptOf(q) : String(q.unit || ''); }
// 所有第一次作答（每題一筆），附觀念與台北日期，照時間排。
function mathFirstRows() {
  const out = [];
  for (const run of Object.values(mathStore().runs)) {
    const set = mathSet(run.id);
    for (const r of run.rows) if (r.attempt === 1) {
      const q = set && set.questions.find(x => x.id === r.q);
      out.push({q: r.q, unit: r.unit, skill: r.skill, concept: r.concept || mathConcept(q || {unit: r.unit}), correct: r.correct, read: r.read || null, day: mathDay(r.time), time: r.time});
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
// 出當天的題組：①家長教過的觀念回測 ②錯題滿 3 天、14 天換數字回測（①②合計最多 3 題）③優先複習觀念還沒出過的（一天最多 3 題）④其餘從舊單元挑「比較久沒練＋比較常錯」的觀念。
function mathGenSet(day, round) {
  round = round || 1;
  const st = mathStore(), base = 'math-' + day.replace(/-/g, ''), id = round > 1 ? base + '-r' + round : base;
  if (st.gen[id]) return st.gen[id];
  // 第 2、3 回合也看今天前面回合的作答（今天錯的觀念會換數字再出一次）。
  const hist = mathFirstRows().filter(r => round > 1 ? r.day <= day : r.day < day), used = new Set(), picks = [];
  for (const s of Object.values(st.gen)) for (const q of s.questions) if (q.retest) used.add(q.retest);
  if (round === 1) for (const t of st.taught) {
    const key = 'taught:' + t.concept + ':' + t.time;
    if (!used.has(key) && mathDay(t.time) < day && mathTemplatesFor(t.concept).length && picks.length < MATH_RETEST_MAX) picks.push({concept: t.concept, retest: key});
  }
  const due = [];
  if (round === 1) for (const r of hist) if (!r.correct) for (const n of [3, 14]) {
    const key = r.q + '@' + n, d = mathAddDays(r.day, n);
    if (d <= day && !used.has(key) && mathTemplatesFor(r.concept, r.unit).length) due.push({d, key, r});
  }
  due.sort((a, b) => a.d.localeCompare(b.d));
  // 同一觀念一天最多回測 1 題，其餘留到之後（避免同一個不會的觀念一天連考好幾題）。
  for (const x of due) { if (picks.length >= MATH_RETEST_MAX) break; if (!picks.some(p => p.concept === x.r.concept)) picks.push({concept: x.r.concept, unit: x.r.unit, retest: x.key}); }
  const R = mathRng(mathSeed(id)), stat = {}, served = {}, todayOk = new Set(), todayWrong = new Set();
  for (const r of hist) { const t = stat[r.concept] ||= {n: 0, ok: 0, last: ''}; t.n++; if (r.correct) t.ok++; t.last = r.day; }
  for (const s of Object.values(st.gen)) if ((s.date < day || s.date === day && (s.round || 1) < round) && !s.trial) for (const q of s.questions) if (!served[q.concept] || served[q.concept] < s.date) served[q.concept] = s.date;
  for (const r of hist) if (r.day === day) (r.correct ? todayOk : todayWrong).add(r.concept);
  // 優先複習的觀念（math-gen.js 的 MATH_PRIORITY）：從 from 那天起還沒出過的先排。
  const PR = typeof MATH_PRIORITY !== 'undefined' && day >= MATH_PRIORITY.from ? MATH_PRIORITY : null;
  let prN = 0;
  if (PR) for (const c of PR.concepts) {
    if (prN >= (PR.perRound || PR.perDay) || picks.length >= MATH_DAILY_COUNT) break;
    const seen = (served[c] && served[c] >= PR.from) || (stat[c] && stat[c].last >= PR.from);
    if (!seen && !picks.some(p => p.concept === c) && mathTemplatesFor(c).length) { picks.push({concept: c}); prN++; }
  }
  const gapOf = d => d ? (Date.parse(day) - Date.parse(d)) / 864e5 : 30;
  const score = c => { const t = stat[c], last = [t && t.last, served[c]].filter(Boolean).sort().pop(); return gapOf(last) + (t ? 7 * (1 - t.ok / t.n) : 3) + (PR && PR.concepts.includes(c) ? PR.bonus : 0) + R.next(); };
  // 錯過的觀念先出：最近一次第一次作答是答錯的（之後答對就回到一般排序）。今天已經答對的觀念，後面回合不再出。
  const lastOk = {}; for (const r of hist) lastOk[r.concept] = r.correct;
  const wrong = c => lastOk[c] === false;
  const concepts = [...new Set(MATH_GEN.map(t => t.concept))].filter(c => !picks.some(p => p.concept === c) && !(round > 1 && todayOk.has(c) && !todayWrong.has(c)))
    .map(c => [c, (wrong(c) ? 100 : 0) + score(c)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  for (const c of concepts) { if (picks.length >= MATH_DAILY_COUNT) break; picks.push({concept: c}); }
  const questions = picks.map((p, i) => {
    const tpls = mathTemplatesFor(p.concept, p.unit), tpl = tpls[Math.floor(R.next() * tpls.length)];
    return mathMakeQ(tpl, mathSeed(id + ':' + i + ':' + (p.retest || '')), 'g' + day.replace(/-/g, '').slice(2) + (round > 1 ? '-r' + round : '') + '-' + (i + 1), p.retest ? {retest: p.retest} : null);
  });
  const set = {id, date: day, round, note: '第 ' + round + ' 回合' + (round > 1 ? '（加練）' : '') + '：' + [...new Set(questions.map(q => q.concept))].join('、'), questions};
  st.gen[id] = set;
  return set;
}
// 同一觀念「第一次作答」連續答錯 3 題（不同題目）＝要家長教。家長按「已教過」後重新計算。
function mathAlerts() {
  const st = mathStore(), taught = {}, by = {};
  for (const t of st.taught) if (!taught[t.concept] || t.time > taught[t.concept]) taught[t.concept] = t.time;
  for (const r of mathFirstRows()) {
    if (taught[r.concept] && r.time <= taught[r.concept]) continue;
    const b = by[r.concept] ||= [];
    if (r.correct) b.length = 0; else b.push(r);
  }
  return Object.entries(by).filter(([, b]) => b.length >= 3)
    .map(([concept, b]) => ({concept, n: b.length, day: b[2].day, skills: [...new Set(b.map(x => x.skill))]}));
}
function mathTaught(concept) {
  mathStore().taught.push({concept: String(concept), time: new Date().toISOString()});
  save(); note('已記下：' + concept + ' 教過了，明天會換數字再考一題。'); render();
}
function mathParentPanel() {
  const today = date(), list = mathAlerts(), red = list.filter(a => a.day < today), soon = list.filter(a => a.day >= today);
  return '<section class="panel math-alert"><h2>數學：要你來教的觀念</h2>' +
    (red.length ? red.map(a => '<div class="math-red"><b>🔴 ' + E(a.concept) + '</b>　連錯 ' + a.n + ' 題（' + E(a.skills.slice(0, 3).join('、')) + '）' +
      btn('已教過', 'mathTaught(' + E(JSON.stringify(a.concept)) + ')') + '</div>').join('') : '<p class="muted">目前沒有連錯 3 題的觀念。</p>') +
    (soon.length ? '<p class="muted">今天剛連錯 3 題：' + soon.map(a => E(a.concept)).join('、') + '（明天在這裡亮紅色）</p>' : '') + '</section>';
}
function mathMakeups() { const today = date(); return mathSets().filter(s => s.date < today && (s.round || 1) === 1 && !mathComplete(s)); }

// ---- 判分：只看數值。接受全形、千分位、單位文字、分數 3/4、帶分數 1又1/3 或 1 1/3、百分比。
function mathParse(raw) {
  const s = String(raw || '').replace(/[０-９．／％]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[，,]/g, '').replace(/÷/g, '/');
  const m = s.match(/(\d+)\s*(?:又|\s)\s*(\d+)\s*\/\s*(\d+)|(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)|\d+(?:\.\d+)?|\.\d+/);
  if (!m) return null;
  let v;
  if (m[1] !== undefined) v = +m[1] + m[2] / m[3];
  else if (m[4] !== undefined) v = +m[5] === 0 ? NaN : m[4] / m[5];
  else v = +m[0];
  return isFinite(v) ? {v} : null;
}
function mathNear(a, b) { return Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-4); }
function mathPartOk(part, raw) {
  const p = mathParse(raw);
  if (!p) return false;
  return [part.answer, ...(part.alt || [])].some(x => mathNear(p.v, x));
}
function mathAnswerText(q) {
  return q.type === 'choice' ? '(' + (q.ans + 1) + ') ' + q.opts[q.ans] : q.parts.map(p => p.label + ' ' + (p.show != null ? p.show : p.answer) + (p.unit ? ' ' + p.unit : '')).join('；');
}

function mathStem(t) { return E(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
function mathStart(id) {
  const set = mathSet(id); if (!set) return;
  const st = mathStore();
  if (!st.runs[id]) st.runs[id] = {id, date: set.date, started: new Date().toISOString(), rows: [], complete: false};
  const run = st.runs[id], pos = set.questions.findIndex(q => !mathDone(run, q));
  mathUi = {set: id, pos: pos < 0 ? 0 : pos, phase: pos < 0 ? 'review' : mathTried(run, set.questions[pos]) ? 'retry' : 'ask', last: null, read: null};
  save(); page('lab');
}
function mathAnswer(choice) {
  const set = mathSet(mathUi.set), run = mathRun(mathUi.set), q = set?.questions[mathUi.pos];
  if (!q || !run || mathUi.phase !== 'ask' && mathUi.phase !== 'retry') return;
  let answer, correct, parts = null;
  if (q.type === 'choice') { answer = String(choice); correct = choice === q.ans; }
  else {
    parts = q.parts.map((p, i) => (document.getElementById('math-in-' + i)?.value || '').trim());
    if (parts.some(x => !x)) { note(q.parts.length > 1 ? '每一格都要填，兩問都要答喔！' : '請先填答案'); return; }
    if (parts.some(x => !mathParse(x))) { note('請填數字（可以寫分數，例如 3/4）'); return; }
    answer = parts.join('｜'); correct = q.parts.every((p, i) => mathPartOk(p, parts[i]));
  }
  const attempt = run.rows.filter(r => r.q === q.id).length + 1;
  const row = {q: q.id, unit: q.unit, skill: q.skill, concept: mathConcept(q), attempt, answer, correct, help: attempt > 1 ? 'hint' : 'none', time: new Date().toISOString()};
  if (attempt === 1 && mathUi.read && mathUi.read.done) row.read = {ask: mathUi.read.ask === 0, key: mathUi.read.key === 0};
  if (parts) row.parts = q.parts.map((p, i) => ({label: p.label, answer: parts[i], ok: mathPartOk(p, parts[i])}));
  run.rows.push(row);
  mathUi.last = row;
  mathUi.phase = correct || attempt >= 2 ? 'explain' : 'hint';
  if (set.questions.every(x => mathDone(run, x)) && !run.complete) {
    run.complete = true; run.ended = new Date().toISOString();
    const st = mathStore();
    if (!st.claims.some(c => c.set === set.id)) { st.claims.push({set: set.id, gems: MATH_REWARD_GEMS, time: run.ended}); S.gems += MATH_REWARD_GEMS; run.reward = MATH_REWARD_GEMS; }
  }
  save(); mathScreen();
}
function mathRetry() { mathUi.phase = 'retry'; mathScreen(); }
function mathNext() {
  const set = mathSet(mathUi.set), run = mathRun(mathUi.set);
  const next = set.questions.findIndex((q, i) => i > mathUi.pos && !mathDone(run, q));
  const any = next >= 0 ? next : set.questions.findIndex(q => !mathDone(run, q));
  mathUi.read = null;
  if (any < 0) { mathUi.phase = 'finish'; } else { mathUi.pos = any; mathUi.phase = mathTried(run, set.questions[any]) ? 'retry' : 'ask'; mathUi.last = null; }
  mathScreen();
}
function mathLeave() { mathUi = {set: null, pos: 0, phase: 'ask', last: null}; page('lab'); }
function mathReview(id) { mathUi = {set: id, pos: 0, phase: 'review', last: null}; page('lab'); }

// 再想一下：只錯一格時點出哪一格對、哪一格錯，有該格的提示就用它；兩格剛好放反也直接說。
function mathHint(q, last) {
  const lp = last && last.parts, qp = q.parts || [];
  if (!lp || qp.length < 2) return {msg: '這次還不對。', tip: q.tip};
  if (qp.length === 2 && !lp[0].ok && !lp[1].ok && mathPartOk(qp[0], lp[1].answer) && mathPartOk(qp[1], lp[0].answer))
    return {msg: '兩個數字都算對了，但是「' + qp[0].label + '」和「' + qp[1].label + '」兩格放反了。', tip: q.tip};
  const okL = qp.filter((p, i) => lp[i] && lp[i].ok).map(p => p.label), bad = qp.filter((p, i) => lp[i] && !lp[i].ok);
  if (!okL.length) return {msg: '這次還不對。', tip: q.tip};
  const hints = bad.filter(p => p.hint).map(p => p.hint);
  return {msg: '「' + okL.join('、') + '」對了！「' + bad.map(p => p.label).join('、') + '」再檢查。', tip: hints.length ? hints.join(' ') : q.tip};
}
function mathSteps(q) {
  return '<p><b>記法：</b>' + E(q.tip) + '</p><ol class="math-steps">' + q.steps.map(s => '<li>' + E(s) + '</li>').join('') + '</ol>';
}
function mathInputs(q, disabled) {
  if (q.type === 'choice') return '<div class="choices">' + q.opts.map((o, i) => '<button ' + (disabled ? 'disabled' : '') + ' onclick="mathAnswer(' + i + ')">(' + (i + 1) + ')　' + E(o) + '</button>').join('') + '</div>';
  return '<div class="math-parts">' + q.parts.map((p, i) => '<label><span>' + E(p.label) + '</span><input id="math-in-' + i + '" inputmode="decimal" autocomplete="off" ' + (disabled ? 'disabled' : '') +
    ' onkeydown="if(event.key===\'Enter\')' + (i === q.parts.length - 1 ? 'mathAnswer()' : 'document.getElementById(\'math-in-' + (i + 1) + '\').focus()') + '"><em>' + E(p.unit || '') + '</em></label>').join('') + '</div>' +
    (disabled ? '' : btn('送出答案', 'mathAnswer()', 'primary'));
}
// 讀題先做一步：先選「題目問什麼」「關鍵條件」，再計算（家長 12/15）。選項順序每題固定打亂，正解是 read 陣列第 0 個。
function mathReadOrder(q, k) { const R = mathRng(mathSeed(q.id + k)), o = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(R.next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
function mathReadPick(k, i) { if (mathUi.read && mathUi.read.done) return; mathUi.read = mathUi.read || {}; mathUi.read[k] = i; mathScreen(); }
function mathReadCheck() {
  if (!mathUi.read || mathUi.read.ask == null || mathUi.read.key == null) { note('兩題都先選一個'); return; }
  mathUi.read.done = true; mathScreen();
}
function mathReadBlock(q) {
  const r = mathUi.read || {}, done = r.done;
  const row = (k, title) => '<p><b>' + title + '</b></p><div class="choices math-read">' + mathReadOrder(q, k).map(i => {
    const cls = done ? (i === 0 ? ' class="ok"' : i === r[k] ? ' class="no"' : '') : r[k] === i ? ' class="picked"' : '';
    return '<button' + cls + (done ? ' disabled' : '') + ' onclick="mathReadPick(\'' + k + '\',' + i + ')">' + (done && i === 0 ? '✅ ' : done && i === r[k] ? '❌ ' : '') + E(q.read[k][i]) + '</button>';
  }).join('') + '</div>';
  return '<aside class="feedback math-read-step"><h3>🔎 先讀題</h3>' + row('ask', '① 題目問什麼？') + row('key', '② 關鍵條件是哪一個？') +
    (done ? '<p>' + (r.ask === 0 && r.key === 0 ? '讀對了，開始算！' : '看綠色的，再開始算。') + '</p>' : '<div class="actions">' + btn('確認', 'mathReadCheck()', 'primary') + '</div>') + '</aside>';
}
function mathQuestionScreen() {
  const set = mathSet(mathUi.set), run = mathRun(mathUi.set), q = set.questions[mathUi.pos], last = mathUi.last;
  const dots = set.questions.map((x, i) => '<i class="' + (mathDone(run, x) ? 'on' : '') + (i === mathUi.pos ? ' now' : '') + '"></i>').join('');
  let body = '<p class="question math-q">' + mathStem(q.stem) + '</p>';
  if (mathUi.phase === 'ask' || mathUi.phase === 'retry') {
    if (mathUi.phase === 'retry') body += '<aside class="feedback"><b>🔭 提示：</b>' + E(q.tip) + '</aside>';
    const reading = mathUi.phase === 'ask' && q.read && !mathTried(run, q);
    if (reading) body += mathReadBlock(q);
    if (!reading || mathUi.read && mathUi.read.done) body += mathInputs(q, false);
  } else if (mathUi.phase === 'hint') {
    const h = mathHint(q, last);
    body += mathInputs(q, true) + '<aside class="feedback"><h3>🔭 再想一下</h3><p>' + E(h.msg) + '</p><p><b>提示：</b>' + E(h.tip) + '</p></aside>' +
      '<div class="actions">' + btn('看提示再算一次', 'mathRetry()', 'primary') + '</div>';
  } else {
    const ok = last ? last.correct : mathRun(set.id).rows.some(r => r.q === q.id && r.correct);
    body += '<aside class="feedback"><h3>' + (ok ? (last && last.attempt > 1 ? '✅ 改對了！' : '✅ 答對了！') : '📘 一起看算法') + '</h3><p>正確答案：<b>' + E(mathAnswerText(q)) + '</b></p>' + mathSteps(q) + '</aside>' +
      '<div class="actions">' + btn(set.questions.every(x => mathDone(run, x)) ? '看結果 →' : '下一題 →', 'mathNext()', 'primary') + '</div>';
  }
  $('#app').innerHTML = '<section class="quest panel math-lab"><small>研究院 · ' + E(set.date) + ' 每日數學 · 第 ' + (mathUi.pos + 1) + '/' + set.questions.length + ' 題</small>' +
    '<div class="progress">' + dots + '</div><h2>' + E(q.unit) + '<span class="math-level">' + E(q.level) + '</span></h2>' + body +
    '<div class="actions">' + btn('暫停，回研究院', 'mathLeave()') + '</div><p class="muted">可以用紙筆計算。答錯會先給提示再算一次，第二次後看完整算法。</p></section>';
  const first = document.getElementById('math-in-0'); if (first) first.focus();
}
function mathFinishScreen() {
  const set = mathSet(mathUi.set), run = mathRun(set.id);
  const first = set.questions.filter(q => mathFirst(run, q)?.correct).length;
  const fixed = set.questions.filter(q => !mathFirst(run, q)?.correct && run.rows.some(r => r.q === q.id && r.correct)).length;
  $('#app').innerHTML = '<section class="quest panel math-lab"><small>研究院 · ' + E(set.date) + '</small><h1>🔬 ' + (set.round > 1 ? '第 ' + set.round + ' 回合完成！' : '今日研究完成！') + '</h1>' +
    '<div class="stats"><span><b>' + first + ' / ' + set.questions.length + '</b>第一次就答對</span><span><b>' + fixed + '</b>看提示後改對</span><span><b>＋' + (run.reward || 0) + '</b>寶石</span></div>' +
    mathReviewList(set) + '<div class="actions">' + (mathCanNext(set) ? btn('第 ' + ((set.round || 1) + 1) + ' 回合 →', "mathNextRound('" + set.id + "')", 'primary') + btn('回研究院', 'mathLeave()') : btn('回研究院', 'mathLeave()', 'primary')) + '</div></section>';
}
function mathReviewList(set) {
  const run = mathRun(set.id);
  return '<div class="math-review">' + set.questions.map((q, i) => {
    const f = mathFirst(run, q), ok = f?.correct, fixed = !ok && run?.rows.some(r => r.q === q.id && r.correct);
    return '<details class="panel"><summary>' + (i + 1) + '. ' + E(q.unit) + '　' + (!f ? '未作答' : ok ? '✅ 答對' : fixed ? '🟡 提示後改對' : '❌ 再複習') + '</summary><p>' + mathStem(q.stem) + '</p>' +
      (f ? '<p class="muted">你的答案：' + E(run.rows.filter(r => r.q === q.id).map(r => q.type === 'choice' ? '(' + (+r.answer + 1) + ')' : r.answer.replace(/｜/g, '、')).join(' → ')) + '</p>' : '') +
      (f ? '<p>正確答案：<b>' + E(mathAnswerText(q)) + '</b></p>' + mathSteps(q) : '') + '</details>';
  }).join('') + '</div>';
}
function mathHome() {
  const today = mathToday(), make = mathMakeups().filter(s => s !== today), st = mathStore();
  const done = Object.values(st.runs).filter(r => r.complete).sort((a, b) => b.date.localeCompare(a.date));
  const card = s => {
    const r = mathRun(s.id), n = r ? s.questions.filter(q => mathDone(r, q)).length : 0, c = mathComplete(s);
    return '<article class="panel math-card"><div><small>' + E(s.date) + (s.date === date() ? ' · 今天' : s.date > date() ? ' · 加練' : ' · 補做') + '</small><h2>每日數學 ' + (s.round ? '第 ' + s.round + ' 回合 · ' : '') + s.questions.length + ' 題</h2><p>' + E(s.note || '') + '</p><progress value="' + n + '" max="' + s.questions.length + '"></progress><p>' + n + ' / ' + s.questions.length + ' 題' + (c ? ' · 已完成' : '') + '</p></div>' +
      (c ? (mathCanNext(s) ? btn('第 ' + ((s.round || 1) + 1) + ' 回合 →', "mathNextRound('" + s.id + "')", 'primary') : '') + btn('看解說', "mathReview('" + s.id + "')") : btn(r ? '繼續 →' : '開始研究 →', "mathStart('" + s.id + "')", 'primary')) + '</article>';
  };
  $('#app').innerHTML = '<section class="math-lab-home"><div class="panel math-hero"><small>RESEARCH INSTITUTE</small><h1>🔬 研究院</h1><p>每天 3 回合、每回合 5 題舊單元數學（第 1 回合必做，第 2、3 回合加練）：先看懂「問什麼、關鍵條件」，再計算。錯過的觀念 3 天、14 天後換數字再考。完成一組得 ' + MATH_REWARD_GEMS + ' 寶石。</p></div>' +
    (today ? card(today) : '<section class="panel"><h2>今天的題目還沒準備好</h2><p>晚上整理好就會出現。</p></section>') +
    (make.length ? '<h2 class="math-sub">還沒做完的前幾天（選做）</h2>' + make.map(card).join('') : '') +
    (done.length ? '<details class="panel"><summary>做過的題組（' + done.length + ' 組，可看解說）</summary>' + done.map(r => { const s = mathSet(r.id); return s ? '<p>' + E(s.date) + '　' + (s.round > 1 ? '第 ' + s.round + ' 回合　' : '') + s.questions.filter(q => mathFirst(r, q)?.correct).length + '/' + s.questions.length + ' 第一次答對　' + btn('看解說', "mathReview('" + s.id + "')") + '</p>' : ''; }).join('') + '</details>' : '') +
    '</section>';
}
function mathReviewScreen() {
  const set = mathSet(mathUi.set);
  $('#app').innerHTML = '<section class="quest panel math-lab"><small>研究院 · ' + E(set.date) + ' 解說</small><h1>🔬 題目與算法</h1>' + mathReviewList(set) + '<div class="actions">' + btn('回研究院', 'mathLeave()', 'primary') + '</div></section>';
}
function mathScreen() {
  mathStore();
  if (!mathUi.set || !mathSet(mathUi.set)) mathHome();
  else if (mathUi.phase === 'review') mathReviewScreen();
  else if (mathUi.phase === 'finish') mathFinishScreen();
  else mathQuestionScreen();
}

// 存檔驗證：S.math 可有可無；有的話結構要對。
const mathValidBase = valid;
valid = function (s) {
  if (!mathValidBase(s)) return false;
  const m = s.math; if (!m) return true;
  return m.version === 1 && m.runs && typeof m.runs === 'object' && Object.values(m.runs).every(r => r && typeof r.id === 'string' && Array.isArray(r.rows) &&
    r.rows.every(x => x && typeof x.q === 'string' && typeof x.correct === 'boolean' && Number.isInteger(x.attempt))) &&
    Array.isArray(m.claims) && m.claims.every(c => c && typeof c.set === 'string' && c.gems === MATH_REWARD_GEMS) && new Set(m.claims.map(c => c.set)).size === m.claims.length &&
    (m.gen === undefined || !!m.gen && typeof m.gen === 'object' && Object.values(m.gen).every(g => g && typeof g.id === 'string' && typeof g.date === 'string' && Array.isArray(g.questions) &&
      g.questions.every(q => q && typeof q.id === 'string' && Array.isArray(q.parts) && Array.isArray(q.steps)))) &&
    (m.taught === undefined || Array.isArray(m.taught) && m.taught.every(t => t && typeof t.concept === 'string' && typeof t.time === 'string'));
};

// 上方分頁加「研究院」（在家長管理前面）。
if (typeof SOLO_TOP_NAV !== 'undefined' && !SOLO_TOP_NAV.some(x => x[0] === '研究院')) SOLO_TOP_NAV.splice(2, 0, ['研究院', "page('lab')", ['lab']]);
const mathRenderBase = render;
render = function () {
  if (view === 'archive') {
    mathRenderBase();
    const first = $('#app') && $('#app').firstElementChild;
    if (first) first.insertAdjacentHTML('afterend', mathParentPanel());
    return;
  }
  if (view !== 'lab') return mathRenderBase();
  save(); mathScreen();
  if (typeof soloTopNav === 'function') soloTopNav();
};
if (location.hash === '#lab') view = 'lab';
