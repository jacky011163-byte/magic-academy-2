'use strict';
// 研究院：每日數學 5 題（2026-12-02 家長要求）。
// 題目在 math-daily-data.js（每晚交接補日期）；作答記在 S.math，跟其他紀錄一起自動回傳到私人 repo。
// 證據：第 1 次作答＝首次獨立；答錯後看提示再答＝提示後（attempt 2, help 'hint'）。之後顯示完整算法。
const MATH_REWARD_GEMS = 3;
let mathUi = {set: null, pos: 0, phase: 'ask', last: null};
// 12/15 改版：12/16 起（家長 12/15 下午改）沒有寫好的題組，就用 math-gen.js 依紀錄換數字出題（出了就存進 S.math.gen，當天不再變）。
const MATH_DAILY_COUNT = 5, MATH_RETEST_MAX = 3;
// 12/24 家長：只出錯題觀念，沒有要補的就少出（一回合最多 5 題，不拿已經會的題目補滿）。第 1 回合算當天完成；還有要補的才出現第 2、3 回合（加練）。
// 答錯先提示、再教算法；換數字再考還是錯（連續 2 次）就停下來，請家長教。
const MATH_ROUNDS = 3, MATH_ALERT_MISSES = 2;
// 12/26 家長「改成隔天先回來」：這一天起第一次答錯的觀念，下一個練習日第 1 回合先出；更早的紀錄照原本 3、14 天。
const MATH_NEXT_DAY_FROM = '2026-12-26';
// 12/30 家長：同一個觀念連續答對 3 次＝穩定，剩下沒做的、補做、3 和 14 天再考都取消。之後又答錯，或這一天之後的新錯題清單又列到它，就重新算。
const MATH_STABLE_RUN = 3, MATH_STABLE_FROM = '2026-12-30';
// 試做模式可以跳日期，一次看完「答錯→教→再考→請家長教」；正式網站 mathShift 永遠是 0。
let mathShift = 0, mathTrialFresh = false;
function mathDateNow() { return mathShift ? mathAddDays(date(), mathShift) : date(); }
function mathTimeNow() { return new Date(Date.now() + mathShift * 864e5).toISOString(); }
function mathJump(n) { if (!window.TZ_TRIAL) return; mathShift += n; mathUi = {set: null, pos: 0, phase: 'ask', last: null}; render(); }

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
// 前幾天沒做到的題目，觀念後來穩定了就取消，不用補做。
function mathDropped(set, q, st) { return set.date < mathDateNow() && !mathTried(mathRun(set.id), q) && set.date < ((st || mathStable())[mathConcept(q)] || ''); }
function mathTodo(set) { const r = mathRun(set.id), st = mathStable(); return set.questions.filter(q => !mathDone(r, q) && !mathDropped(set, q, st)); }
function mathKept(set) { const st = mathStable(); return set.questions.filter(q => !mathDropped(set, q, st)); }
function mathComplete(set) { return !!mathRun(set.id) && !mathTodo(set).length; }
// 今天的題組：日期＝今天那組；題目池沒補到今天時，改給最早還沒做完的一組。
// 試做模式專用（家長 12/18）：網址再加 &mathtry=觀念（例如 濃度），今天的題組換成這個觀念的每一種題目（&mathtry=新題 看 12/18 新加的四種）；只在試做的記憶體裡，不影響正式存檔。
function mathTrySet(day) {
  let c = ''; try { c = new URLSearchParams(location.search).get('mathtry') || ''; } catch (e) { c = ''; }
  if (!window.TZ_TRIAL || !c || typeof MATH_GEN === 'undefined') return null;
  const tpls = MATH_GEN.filter(t => t.concept === c || [].concat(t.tryTag || []).includes(c)); if (!tpls.length) return null;
  const st = mathStore(), id = 'mathtry-' + day.replace(/-/g, '');
  if (!st.gen[id]) st.gen[id] = {id, date: day, trial: true, note: '試做：' + ({geo: '圖形新題', new2: '新題型', new3: '考卷新題型', new4: '易錯新題型', new5: '模考錯題新題型', new6: '得分王第 2 回新題型', new7: '聯合模考錯題新題型', new8: '圖形加強 8 種', new9: '得分王第 3 回新題型'}[c] || c), questions: tpls.map((t, i) => mathMakeQ(t, mathSeed(id + ':' + i), 't' + day.replace(/-/g, '').slice(2) + '-' + (i + 1)))};
  return st.gen[id];
}
function mathToday() {
  const today = mathDateNow(), tryset = mathShift ? null : mathTrySet(today);
  if (tryset) return tryset;
  // 試做時，裝置存檔裡今天還沒動過的舊題組改用新規則重出（只在記憶體）。
  if (window.TZ_TRIAL && !mathTrialFresh) { mathTrialFresh = true; const old = 'math-' + today.replace(/-/g, ''); if (!mathRun(old)) delete mathStore().gen[old]; }
  const sets = mathSets();
  const first = sets.find(s => s.date === today) || sets.find(s => s.date > today && !mathComplete(s)) ||
    (typeof MATH_GEN !== 'undefined' ? mathGenSet(today) : null);
  if (!first || first.trial || first.id !== 'math-' + today.replace(/-/g, '')) return first;
  let cur = first;
  for (let n = 2; n <= MATH_ROUNDS && mathComplete(cur); n++) { const nx = mathStore().gen[first.id + '-r' + n]; if (!nx) break; cur = nx; }
  return cur;
}
// 下一回合：這一回合做完、還沒到第 3 回合，而且是今天的換數字題組。
function mathCanNext(set) { return !!set && !set.trial && set.date === mathDateNow() && /^math-\d{8}(-r\d)?$/.test(set.id) && (set.round || 1) < MATH_ROUNDS && mathComplete(set) && mathPlan(set.date, (set.round || 1) + 1).length > 0; }
function mathNextRound(id) {
  const set = mathSet(id); if (!mathCanNext(set)) return;
  const nx = mathGenSet(set.date, (set.round || 1) + 1); if (!nx) return; save(); mathStart(nx.id);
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
// 穩定的觀念：第一次作答連續答對 3 次（當天先錯後對的不算）。回傳 {觀念: 日期}：這天以前沒做的題目都取消；現在還穩定的是 '9999'，後來又錯的是那次答錯的日期。
function mathStable(rows, day) {
  const run = {}, bad = {}, seen = {}, out = {}, back = {};
  for (const b of typeof MATH_PRIORITY !== 'undefined' ? MATH_PRIORITY : []) if (b.from > MATH_STABLE_FROM && b.from <= (day || mathDateNow())) for (const c of b.concepts) (back[c] ||= []).push(b.from);
  const stop = (c, d) => { if (run[c] >= MATH_STABLE_RUN) out[c] = d; run[c] = 0; };
  const reset = (c, d) => { for (const f of back[c] || []) if (f <= d && !(seen[c] >= f)) stop(c, f); seen[c] = d; };
  for (const r of rows || mathFirstRows()) {
    reset(r.concept, r.day);
    if (!r.correct) { stop(r.concept, r.day); bad[r.concept] = r.day; } else if (bad[r.concept] !== r.day) run[r.concept] = (run[r.concept] || 0) + 1;
  }
  for (const c of Object.keys(run)) { reset(c, day || mathDateNow()); if (run[c] >= MATH_STABLE_RUN) out[c] = '9999'; }
  return out;
}
// 到期的再考（滿 3、14 天），排好先後。
function mathDue(day, hist, used, batches) {
  const ok = mathStable(hist, day), due = [], push = (r, n) => { const key = r.q + '@' + n, d = mathAddDays(r.day, n); if (ok[r.concept] !== '9999' && d <= day && !used.has(key) && mathTemplatesFor(r.concept, r.unit).length) due.push({d, key, r}); };
  // 同一種題型錯過好幾次，從最近一次算 3、14 天，不重複累加。
  const miss = {}; for (const r of hist) if (!r.correct) miss[r.concept + '|' + r.unit] = r;
  for (const r of Object.values(miss)) { push(r, 3); push(r, 14); }
  // 優先複習的觀念第一次就做對：14 天後再確認一次。
  for (const b of batches) for (const c of b.concepts) { const r = hist.find(x => x.concept === c && x.day >= b.from); if (r && r.correct) push(r, 14); }
  // 到期的再考太多時，得分王、模擬考的先出；其他來源晚了 7 天以上就不再往後讓。
  const turn = x => mathAddDays(x.d, 7) <= day ? 0 : mathConceptRank(x.r.concept);
  due.sort((a, b) => turn(a) - turn(b) || a.d.localeCompare(b.d));
  return due;
}
// 排這一回合要補的觀念（只有錯過的觀念，一回合最多 5 題，可能更少，也可能是空的）：
// ①家長教過的觀念回測 ②上一個練習日答錯的（mathNextDay）③錯題滿 3 天、14 天換數字再考（還有④時最多 3 題）④優先複習清單裡還沒做過的（得分王→模擬考→其他）⑤最近一次還是錯、卻沒排到再考的。
// 第 2、3 回合先出今天做錯的，再接②沒排完的，再接④。②多到占滿 5 題的那天不上新觀念，第 2、3 回合改出被擠掉的③；沒出到的③留到下次，不會消失。
// 等家長教的觀念先停出，按「已教過」後從①接回來。
// 上次答錯、之後還沒再作答的觀念：看有沒有真的作答，不看有沒有出過，所以中間停幾天也不會漏。隔 3 天以上才回來的，就算第 3 天那次。
function mathNextDay(day, rows) {
  const taught = {}, last = {};
  for (const t of mathStore().taught) if (!taught[t.concept] || t.time > taught[t.concept]) taught[t.concept] = t.time;
  for (const r of rows) if (r.day < day) {
    // 同一天先錯後對（下一回合剛教完再考）不算會了，隔天還是要回來。
    if (!r.correct) last[r.concept] = r; else if (last[r.concept] && last[r.concept].day < r.day) delete last[r.concept];
  }
  return Object.values(last).filter(r => r.day >= MATH_NEXT_DAY_FROM && !(taught[r.concept] && r.time <= taught[r.concept]) && mathTemplatesFor(r.concept, r.unit).length)
    .sort((a, b) => a.day.localeCompare(b.day) || mathConceptRank(a.concept) - mathConceptRank(b.concept))
    .map(r => ({concept: r.concept, unit: r.unit, retest: r.q + (mathAddDays(r.day, 3) <= day ? '@3' : '@1')}));
}
function mathPlan(day, round) {
  round = round || 1;
  const st = mathStore(), hist = mathFirstRows().filter(r => round > 1 ? r.day <= day : r.day < day), used = new Set(), served = {}, last = {}, picks = [];
  for (const s of Object.values(st.gen)) if (!s.trial) for (const q of s.questions) {
    if (q.retest) used.add(q.retest);
    if (s.date <= day && (!served[q.concept] || served[q.concept] < s.date)) served[q.concept] = s.date;
  }
  for (const r of hist) last[r.concept] = r;
  const wait = new Set(mathAlerts().map(a => a.concept)), has = c => mathTemplatesFor(c).length > 0;
  const add = p => { if (picks.length < MATH_DAILY_COUNT && !wait.has(p.concept) && !picks.some(x => x.concept === p.concept)) picks.push(p); };
  const batches = (typeof MATH_PRIORITY !== 'undefined' ? MATH_PRIORITY : []).filter(b => day >= b.from).sort((a, b) => mathSrcRank(a.src) - mathSrcRank(b.src));
  // 清單裡還沒做過的；最近 3 天才出過、還沒作答的先不重出（在「還沒做完的前幾天」）。
  const fresh = [], ok = mathStable(hist, day);
  for (const b of batches) for (const c of b.concepts) if (has(c) && ok[c] !== '9999' && !fresh.includes(c) && !(last[c] && last[c].day >= b.from) && !(served[c] && served[c] >= b.from && mathAddDays(served[c], 3) > day)) fresh.push(c);
  const back = mathNextDay(day, hist);
  if (round > 1) {
    const did = new Set(hist.filter(r => r.day === day).map(r => r.concept)), early = new Set(mathAlerts().filter(a => a.day < day).map(a => a.concept));
    for (const r of Object.values(last)) if (!r.correct && r.day === day && !used.has(r.q + '@0') && mathTemplatesFor(r.concept, r.unit).length) add({concept: r.concept, unit: r.unit, retest: r.q + '@0'});
    for (const p of back) if (!did.has(p.concept)) add(p);
    if (back.filter(p => !early.has(p.concept)).length < MATH_DAILY_COUNT) { for (const c of fresh) add({concept: c}); return picks; }
    mathDue(day, hist, used, batches).forEach(x => { if (!did.has(x.r.concept)) add({concept: x.r.concept, unit: x.r.unit, retest: x.key}); });
    return picks;
  }
  for (const t of st.taught) { const key = 'taught:' + t.concept + ':' + t.time; if (!used.has(key) && mathDay(t.time) < day && has(t.concept)) add({concept: t.concept, retest: key}); }
  const taughtN = picks.length;
  for (const p of back) add(p);
  const backN = picks.length - taughtN;
  const rest = [];
  for (const x of mathDue(day, hist, used, batches)) { const p = {concept: x.r.concept, unit: x.r.unit, retest: x.key}; if (picks.length - backN < MATH_RETEST_MAX) add(p); else rest.push(p); }
  for (const c of fresh) add({concept: c});
  for (const p of rest) add(p);
  for (const r of Object.values(last).sort((a, b) => mathConceptRank(a.concept) - mathConceptRank(b.concept))) if (!r.correct && mathAddDays(r.day, 3) <= day && !(served[r.concept] && mathAddDays(served[r.concept], 3) > day) && mathTemplatesFor(r.concept, r.unit).length) add({concept: r.concept, unit: r.unit});
  return picks;
}
// 出題組並存起來（當天不再變）；沒有要補的觀念就不出，回傳 null。
function mathGenSet(day, round) {
  round = round || 1;
  const st = mathStore(), base = 'math-' + day.replace(/-/g, ''), id = round > 1 ? base + '-r' + round : base;
  if (st.gen[id]) return st.gen[id];
  const picks = mathPlan(day, round), R = mathRng(mathSeed(id));
  if (!picks.length) return null;
  const questions = picks.map((p, i) => {
    const tpls = mathTemplatesFor(p.concept, p.unit), tpl = tpls[Math.floor(R.next() * tpls.length)];
    return mathMakeQ(tpl, mathSeed(id + ':' + i + ':' + (p.retest || '')), 'g' + day.replace(/-/g, '').slice(2) + (round > 1 ? '-r' + round : '') + '-' + (i + 1), p.retest ? {retest: p.retest} : null);
  });
  const set = {id, date: day, round, note: '第 ' + round + ' 回合' + (round > 1 ? '（加練）' : '') + '：' + [...new Set(questions.map(q => q.concept))].join('、'), questions};
  st.gen[id] = set;
  return set;
}
// 同一觀念「第一次作答」連續答錯 2 題（不同題目，中間已經看過提示和算法）＝要家長教。家長按「已教過」後重新計算。
function mathAlerts() {
  const st = mathStore(), taught = {}, by = {};
  for (const t of st.taught) if (!taught[t.concept] || t.time > taught[t.concept]) taught[t.concept] = t.time;
  for (const r of mathFirstRows()) {
    if (taught[r.concept] && r.time <= taught[r.concept]) continue;
    const b = by[r.concept] ||= [];
    // 同一天教完再考答對，不算會了：隔天第一次又錯，仍算連錯 2 次。
    if (!r.correct) b.push(r); else if (!(b.length && r.day >= MATH_NEXT_DAY_FROM && b[b.length - 1].day === r.day)) b.length = 0;
  }
  return Object.entries(by).filter(([, b]) => b.length >= MATH_ALERT_MISSES)
    .map(([concept, b]) => ({concept, n: b.length, day: b[MATH_ALERT_MISSES - 1].day, skills: [...new Set(b.map(x => x.skill))]}));
}
function mathTaught(concept) {
  mathStore().taught.push({concept: String(concept), time: mathTimeNow()});
  save(); note('已記下：' + concept + ' 教過了，明天會換數字再考一題。'); render();
}
function mathParentPanel() {
  const today = mathDateNow(), list = mathAlerts(), red = list.filter(a => a.day < today), soon = list.filter(a => a.day >= today);
  return '<section class="panel math-alert"><h2>數學：要你來教的觀念</h2>' +
    (red.length ? red.map(a => '<div class="math-red"><b>🔴 ' + E(a.concept) + '</b>　連錯 ' + a.n + ' 題（' + E(a.skills.slice(0, 3).join('、')) + '）' +
      btn('已教過', 'mathTaught(' + E(JSON.stringify(a.concept)) + ')') + '</div>').join('') : '<p class="muted">目前沒有要你教的觀念。</p>') +
    (soon.length ? '<p class="muted">今天再考還是錯：' + soon.map(a => E(a.concept)).join('、') + '（明天在這裡亮紅色）</p>' : '') + '</section>';
}
function mathMakeups() { const today = mathDateNow(); return mathSets().filter(s => s.date < today && (s.round || 1) === 1 && mathTodo(s).length); }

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
  if (!st.runs[id]) st.runs[id] = {id, date: set.date, started: mathTimeNow(), rows: [], complete: false};
  const run = st.runs[id], pos = set.questions.indexOf(mathTodo(set)[0]);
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
  const row = {q: q.id, unit: q.unit, skill: q.skill, concept: mathConcept(q), attempt, answer, correct, help: attempt > 1 ? 'hint' : 'none', time: mathTimeNow()};
  if (attempt === 1 && mathUi.read && mathUi.read.done) row.read = {ask: mathUi.read.ask === 0, key: mathUi.read.key === 0};
  if (parts) row.parts = q.parts.map((p, i) => ({label: p.label, answer: parts[i], ok: mathPartOk(p, parts[i])}));
  run.rows.push(row);
  mathUi.last = row;
  mathUi.phase = correct || attempt >= 2 ? 'explain' : 'hint';
  if (!mathTodo(set).length && !run.complete) {
    run.complete = true; run.ended = mathTimeNow();
    const st = mathStore();
    if (!st.claims.some(c => c.set === set.id)) { st.claims.push({set: set.id, gems: MATH_REWARD_GEMS, time: run.ended}); S.gems += MATH_REWARD_GEMS; run.reward = MATH_REWARD_GEMS; }
  }
  save(); mathScreen();
}
function mathRetry() { mathUi.phase = 'retry'; mathScreen(); }
function mathNext() {
  const set = mathSet(mathUi.set), run = mathRun(mathUi.set);
  const todo = mathTodo(set).map(q => set.questions.indexOf(q)), next = todo.find(i => i > mathUi.pos);
  const any = next != null ? next : todo.length ? todo[0] : -1;
  mathUi.read = null;
  if (any < 0) { mathUi.phase = 'finish'; } else { mathUi.pos = any; mathUi.phase = mathTried(run, set.questions[any]) ? 'retry' : 'ask'; mathUi.last = null; }
  mathScreen();
}
function mathLeave() { mathUi = {set: null, pos: 0, phase: 'ask', last: null}; page('lab'); }
function mathReview(id) { mathUi = {set: id, pos: 0, phase: 'review', last: null}; page('lab'); }

// 再想一下：只錯一格時點出哪一格對、哪一格錯，有該格的提示就用它；兩格剛好放反也直接說。
// 算對了中間結果、卻不是題目問的：該格的 near（v 是那個數）有專用提示就先用它（msg 可換掉「差最後一步」）。
function mathNearHit(q, last) {
  const lp = last && last.parts;
  for (const [i, p] of (q.parts || []).entries()) if (p.near && lp && lp[i] && !lp[i].ok) { const n = p.near.find(x => mathPartOk({answer: x.v}, lp[i].answer)); if (n) return n; }
  return null;
}
function mathNearTip(q, last) { return mathNearHit(q, last)?.tip || ''; }
function mathHint(q, last) {
  const lp = last && last.parts, qp = q.parts || [], near = mathNearHit(q, last);
  if (near) return {msg: near.msg || '這次還不對，差最後一步。', tip: near.tip};
  if (!lp || qp.length < 2) return {msg: '這次還不對。', tip: q.tip};
  if (qp.length === 2 && !lp[0].ok && !lp[1].ok && mathPartOk(qp[0], lp[1].answer) && mathPartOk(qp[1], lp[0].answer))
    return {msg: '兩個數字都算對了，但是「' + qp[0].label + '」和「' + qp[1].label + '」兩格放反了。', tip: q.tip};
  const okL = qp.filter((p, i) => lp[i] && lp[i].ok).map(p => p.label), bad = qp.filter((p, i) => lp[i] && !lp[i].ok);
  if (!okL.length) return {msg: '這次還不對。', tip: q.tip};
  const hints = bad.filter(p => p.hint).map(p => p.hint);
  return {msg: '「' + okL.join('、') + '」對了！「' + bad.map(p => p.label).join('、') + '」再檢查。', tip: hints.length ? hints.join(' ') : q.tip};
}
function mathSteps(q) {
  // 有 why 的題型：先講為什麼這樣想，再一步一步算，最後提醒容易錯的地方。沒有的照舊用提示當記法。
  return '<p><b>' + (q.why ? '為什麼這樣想：' : '記法：') + '</b>' + E(q.why || q.tip) + '</p><ol class="math-steps">' + q.steps.map(s => '<li>' + E(s) + '</li>').join('') + '</ol>' +
    (q.done && typeof mathFig === 'function' ? '<p><b>' + E(q.done.title) + '：</b></p>' + mathFig(q.done.fig) + '<p>' + E(q.done.ask) + '</p>' : '') +
    (q.trap ? '<p><b>容易錯的地方：</b>' + E(q.trap) + '</p>' : '');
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
function mathFigOf(q) { return q.fig && typeof mathFig === 'function' ? mathFig(q.fig) : ''; }
function mathQuestionScreen() {
  const set = mathSet(mathUi.set), run = mathRun(mathUi.set), q = set.questions[mathUi.pos], last = mathUi.last, kept = mathKept(set);
  const dots = kept.map(x => '<i class="' + (mathDone(run, x) ? 'on' : '') + (x === q ? ' now' : '') + '"></i>').join('');
  let body = (q.retest ? '<p class="math-again">🔁 再考一次</p>' : '') + '<p class="question math-q">' + mathStem(q.stem) + '</p>' + mathFigOf(q);
  if (mathUi.phase === 'ask' || mathUi.phase === 'retry') {
    if (mathUi.phase === 'retry') body += '<aside class="feedback"><b>🔭 提示：</b>' + E(mathNearTip(q, mathUi.last) || q.tip) + '</aside>';
    const reading = mathUi.phase === 'ask' && q.read && !mathTried(run, q);
    if (reading) body += mathReadBlock(q);
    if (!reading || mathUi.read && mathUi.read.done) body += mathInputs(q, false);
  } else if (mathUi.phase === 'hint') {
    const h = mathHint(q, last);
    body += mathInputs(q, true) + '<aside class="feedback"><h3>🔭 再想一下</h3><p>' + E(h.msg) + '</p><p><b>提示：</b>' + E(h.tip) + '</p></aside>' +
      '<div class="actions">' + btn('看提示再算一次', 'mathRetry()', 'primary') + '</div>';
  } else {
    const ok = last ? last.correct : mathRun(set.id).rows.some(r => r.q === q.id && r.correct);
    body += '<aside class="feedback"><h3>' + (ok ? (last && last.attempt > 1 ? '✅ 改對了！' : '✅ 答對了！') : '📘 一起看算法') + '</h3><p>正確答案：<b>' + E(mathAnswerText(q)) + '</b></p>' + mathSteps(q) +
      (!set.trial && last && !mathFirst(run, q)?.correct ? '<p><b>' + (mathAlerts().some(a => a.concept === mathConcept(q)) ? '✋ 這個觀念先停一下，請爸媽教你。' : '🔁 之後會換數字再考一次。') + '</b></p>' : '') + '</aside>' +
      '<div class="actions">' + btn(!mathTodo(set).length ? '看結果 →' : '下一題 →', 'mathNext()', 'primary') + '</div>';
  }
  $('#app').innerHTML = '<section class="quest panel math-lab"><small>' + (set.trial ? '試做 · ' + E(mathTryName(set)) : '研究院 · ' + E(set.date) + ' 每日數學') + ' · 第 ' + (kept.indexOf(q) + 1) + '/' + kept.length + ' 題</small>' +
    '<div class="progress">' + dots + '</div><h2>' + E(q.unit) + '<span class="math-level">' + E(q.level) + '</span></h2>' + body +
    '<div class="actions">' + btn('暫停，回研究院', 'mathLeave()') + '</div><p class="muted">可以用紙筆計算。答錯會先給提示再算一次，第二次後看完整算法。</p></section>';
  const first = document.getElementById('math-in-0'); if (first) first.focus();
}
function mathFinishScreen() {
  const set = mathSet(mathUi.set), run = mathRun(set.id);
  const first = set.questions.filter(q => mathFirst(run, q)?.correct).length, kept = mathKept(set).length;
  const fixed = set.questions.filter(q => !mathFirst(run, q)?.correct && run.rows.some(r => r.q === q.id && r.correct)).length;
  $('#app').innerHTML = '<section class="quest panel math-lab"><small>研究院 · ' + E(set.date) + '</small><h1>🔬 ' + (set.round > 1 ? '第 ' + set.round + ' 回合完成！' : '今日研究完成！') + '</h1>' +
    '<div class="stats"><span><b>' + first + ' / ' + kept + '</b>第一次就答對</span><span><b>' + fixed + '</b>看提示後改對</span><span><b>＋' + (run.reward || 0) + '</b>寶石</span></div>' +
    mathReviewList(set) + '<div class="actions">' + (mathCanNext(set) ? btn('第 ' + ((set.round || 1) + 1) + ' 回合 →', "mathNextRound('" + set.id + "')", 'primary') + btn('回研究院', 'mathLeave()') : btn('回研究院', 'mathLeave()', 'primary')) + '</div></section>';
}
function mathReviewList(set) {
  const run = mathRun(set.id);
  return '<div class="math-review">' + set.questions.map((q, i) => {
    const f = mathFirst(run, q), ok = f?.correct, fixed = !ok && run?.rows.some(r => r.q === q.id && r.correct);
    return '<details class="panel"><summary>' + (i + 1) + '. ' + E(q.unit) + '　' + (!f ? (mathDropped(set, q) ? '已經會了，不用做' : '未作答') : ok ? '✅ 答對' : fixed ? '🟡 提示後改對' : '❌ 再複習') + '</summary><p>' + mathStem(q.stem) + '</p>' + mathFigOf(q) +
      (f ? '<p class="muted">你的答案：' + E(run.rows.filter(r => r.q === q.id).map(r => q.type === 'choice' ? '(' + (+r.answer + 1) + ')' : r.answer.replace(/｜/g, '、')).join(' → ')) + '</p>' : '') +
      (f ? '<p>正確答案：<b>' + E(mathAnswerText(q)) + '</b></p>' + mathSteps(q) : '') + '</details>';
  }).join('') + '</div>';
}
function mathJumpBar() {
  if (!window.TZ_TRIAL || typeof mathPlan !== 'function') return '';
  return '<section class="panel"><b>試做專用</b>　現在是 ' + mathDateNow() + '<div class="actions">' + btn('跳到隔天', 'mathJump(1)') + btn('跳到 3 天後', 'mathJump(3)') + btn('看家長提醒', "page('archive')") + (mathShift && mathTrySet(date()) ? btn('回到這次的新題', 'mathJump(' + -mathShift + ')', 'primary') : '') + '</div></section>';
}
function mathHome() {
  const today = mathToday(), make = mathMakeups().filter(s => s !== today), st = mathStore();
  // 試做指定的新題（家長 12/31「試作我看不到第三回」）：畫面只放這一組，點題型就到那一題；跳日期的按鈕收到最下面。
  if (today && today.trial) return mathTryHome(today);
  const done = Object.values(st.runs).filter(r => r.complete || mathSet(r.id) && mathComplete(mathSet(r.id))).sort((a, b) => b.date.localeCompare(a.date));
  const card = s => {
    const r = mathRun(s.id), n = r ? s.questions.filter(q => mathDone(r, q)).length : 0, c = mathComplete(s), all = mathKept(s).length;
    return '<article class="panel math-card"><div><small>' + E(s.date) + (s.date === mathDateNow() ? ' · 今天' : s.date > mathDateNow() ? ' · 加練' : ' · 補做') + '</small><h2>每日數學 ' + (s.round ? '第 ' + s.round + ' 回合 · ' : '') + all + ' 題</h2><p>' + E(s.note || '') + '</p><progress value="' + n + '" max="' + all + '"></progress><p>' + n + ' / ' + all + ' 題' + (c ? ' · 已完成' : '') + '</p></div>' +
      (c ? (mathCanNext(s) ? btn('第 ' + ((s.round || 1) + 1) + ' 回合 →', "mathNextRound('" + s.id + "')", 'primary') : '') + btn('看解說', "mathReview('" + s.id + "')") : btn(r ? '繼續 →' : '開始研究 →', "mathStart('" + s.id + "')", 'primary')) + '</article>';
  };
  $('#app').innerHTML = '<section class="math-lab-home"><div class="panel math-hero"><small>RESEARCH INSTITUTE</small><h1>🔬 研究院</h1><p>只練錯過的觀念，學會就不再出。答錯先看提示和算法，之後換數字再考。完成一組得 ' + MATH_REWARD_GEMS + ' 寶石。</p></div>' + mathJumpBar() +
    (today ? card(today) : '<section class="panel"><h2>✨ 今天沒有要補的觀念</h2><p>有要再考的那天會自動出現。</p></section>') +
    (make.length ? '<h2 class="math-sub">還沒做完的前幾天（選做）</h2>' + make.map(card).join('') : '') +
    (done.length ? '<details class="panel"><summary>做過的題組（' + done.length + ' 組，可看解說）</summary>' + done.map(r => { const s = mathSet(r.id); return s ? '<p>' + E(s.date) + '　' + (s.round > 1 ? '第 ' + s.round + ' 回合　' : '') + s.questions.filter(q => mathFirst(r, q)?.correct).length + '/' + mathKept(s).length + ' 第一次答對　' + btn('看解說', "mathReview('" + s.id + "')") + '</p>' : ''; }).join('') + '</details>' : '') +
    '</section>';
}
function mathTryName(set) { return String(set.note || '').replace(/^試做：/, '').replace(/新題型$/, ''); }
function mathTryStart(id, i) { mathStart(id); mathUi.pos = i; mathUi.phase = mathTried(mathRun(id), mathSet(id).questions[i]) ? 'retry' : 'ask'; mathUi.last = null; mathUi.read = null; mathScreen(); }
function mathTryHome(set) {
  const r = mathRun(set.id), n = set.questions.filter(q => mathDone(r, q)).length, all = set.questions.length;
  $('#app').innerHTML = '<section class="math-lab-home"><div class="panel math-hero"><small>試做</small><h1>🔬 ' + E(mathTryName(set)) + '</h1><p>一共 ' + all + ' 題，做了 ' + n + ' 題。</p>' +
    (n < all ? btn((r ? '繼續做 →' : '從第 1 題開始 →'), "mathStart('" + set.id + "')", 'primary') : btn('看解說', "mathReview('" + set.id + "')", 'primary')) + '</div>' +
    '<section class="panel"><b>想先看哪一題，直接點</b><div class="actions math-try">' + set.questions.map((q, i) => mathDone(r, q) ? '<button disabled>✓ ' + (i + 1) + '. ' + E(q.concept || q.unit) + '</button>' : btn((i + 1) + '. ' + E(q.concept || q.unit), "mathTryStart('" + set.id + "'," + i + ')')).join('') + '</div></section>' +
    '<details class="panel"><summary>看孩子每天的排法（不是這次的新題）</summary><div class="actions">' + btn('跳到隔天', 'mathJump(1)') + btn('跳到 3 天後', 'mathJump(3)') + btn('看家長提醒', "page('archive')") + '</div></details></section>';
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
