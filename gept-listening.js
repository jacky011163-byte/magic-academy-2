'use strict';
// 英檢題型聽力。家長 12/12「開始做」（二四六）；12/16 家長選「每天都有聽力」，週日休息。
// 家長 12/17「聽力改4題就好」：每回 4 題（看圖辨義、問答、簡短對話、簡短談話各 1 題）。
// 12/17 起每題要先聽兩次才能作答（第二次專心聽關鍵句）；可再重播，記錄播放次數。
// 現在是寬鬆期：題目與選項都印出來、播放不限次數；M3 起改成照正式考試播放（另行調整）。
// 自成一項，不走 quest 引擎，避免把聽力題算進文法回測證據。
const LISTEN_PARTS = [['picture', '看圖辨義'], ['response', '問答'], ['dialogue', '簡短對話'], ['talk', '簡短談話']];
const LISTEN_PER_PART = 1;
const LISTEN_MIN_PLAYS = 2; // 家長 12/17：放慢，先聽兩次再作答
let listenFeedback = null;

function listenStore() { return S.geptListening || (S.geptListening = {version: 1, runs: []}); }
function listenBank() { return typeof GEPT_LISTEN_BANK === 'undefined' ? [] : GEPT_LISTEN_BANK; }
function listenItem(id) { return listenBank().find(x => x.id === id) || null; }
function listenDay() { return poolDay(missionDate()); }
function listenToday(day = listenDay()) {
  // 試做版（?trial=）星期天也開聽力，方便家長試聽；正式版星期天照舊休息。
  return poolDate(day) && (new Date(day + 'T00:00:00Z').getUTCDay() !== 0 || !!window.TZ_TRIAL) && listenBank().length > 0;
}
function listenPerPart() { return LISTEN_PER_PART; } // 家長 12/17：每天 4 題
function listenRuns(day = listenDay()) { return listenStore().runs.filter(r => r.day === day); }
function listenCurrent(day = listenDay()) { return listenRuns(day).at(-1) || null; }
function listenFirstRows(run) { return run.items.map((_, i) => run.rows.find(r => r.q === i)).filter(Boolean); }

// 每題最近一次「第一次作答」的結果與日期。
function listenHistory() {
  const h = new Map();
  for (const run of listenStore().runs) for (const row of listenFirstRows(run)) {
    h.set(run.items[row.q].id, {day: run.day, correct: row.correct});
  }
  return h;
}
function listenShuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// 選題：每種題型先放 1 題「以前第一次答錯」的回測，再補沒做過的；今天已出過的不再出。
// 第一回（lap 0）若新題與回測都不夠，就拿最久以前做過的題目補上，讓有聽力的日子每天都有題目。
function listenPick(day, lap) {
  const history = listenHistory(), usedToday = new Set(listenRuns(day).flatMap(r => r.items.map(x => x.id)));
  const picked = [];
  for (const [part] of LISTEN_PARTS) {
    const pool = listenBank().filter(x => x.part === part && !usedToday.has(x.id));
    const review = listenShuffle(pool.filter(x => history.get(x.id)?.correct === false && history.get(x.id).day < day));
    const fresh = listenShuffle(pool.filter(x => !history.has(x.id)));
    const take = [...review.slice(0, 1), ...fresh, ...review.slice(1)];
    const per = listenPerPart(day);
    if (lap === 0 && take.length < per) {
      const old = pool.filter(x => history.has(x.id) && !take.includes(x)).sort((a, b) => history.get(a.id).day.localeCompare(history.get(b.id).day));
      take.push(...old);
    }
    picked.push(...take.slice(0, per));
  }
  return picked.map(x => ({id: x.id, order: listenShuffle(x.options.map((_, i) => i))}));
}
function listenCanStart(day = listenDay()) {
  if (!listenToday(day)) return false;
  const cur = listenCurrent(day);
  if (cur && !cur.complete) return true;
  return listenPick(day, listenRuns(day).length).length > 0;
}
function listenNewRun(day) {
  const lap = listenRuns(day).length, items = listenPick(day, lap);
  if (!items.length) return null;
  const run = {id: crypto.randomUUID(), day, lap, items, pos: 0, rows: [], plays: items.map(() => 0), complete: false,
    started: new Date().toISOString(), ended: null};
  listenStore().runs.push(run);
  save();
  return run;
}
function listenStart() {
  const day = listenDay();
  let run = listenCurrent(day);
  if (!run || run.complete) run = listenNewRun(day);
  if (!run) { note('今天的聽力新題目用完了，明天再來。'); return; }
  listenFeedback = null;
  page('listen');
}

// ---- 播放：男聲、女聲、旁白用不同的聲音或音高
function listenVoices() {
  const all = (window.speechSynthesis?.getVoices?.() || []).filter(v => /^en[-_]US/i.test(v.lang));
  const female = all.find(v => /female|samantha|zira|aria|jenny|google us english/i.test(v.name));
  const male = all.find(v => /male|david|guy|alex|fred/i.test(v.name) && v !== female && !/female/i.test(v.name));
  return {W: female || all[0] || null, M: male || all[1] || all[0] || null, N: all[0] || null};
}
function listenSpeechOK() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; }
function listenLines(item, run, i) {
  const lines = item.audio.slice();
  // 看圖辨義：問題後面接著念四個選項（照考試的聽法）。
  if (item.part === 'picture') run.items[i].order.forEach((o, k) => lines.push({who: 'N', text: 'ABCD'[k] + '. ' + item.options[o]}));
  return lines;
}
// 播放：念完整段才算聽了一次（12/17 試做：連按兩下就解鎖，改成播完才計次；按到一半重按不計）。
let listenPlayToken = 0, listenPlaying = 0;
function listenPlayDone(run, i, token) {
  if (token !== listenPlayToken || listenPlaying !== token) return;
  listenPlaying = 0;
  if (run.pos !== i || run.complete) return;
  run.plays[i] = (run.plays[i] || 0) + 1;
  save();
  if (view === 'listen' && listenCurrent() === run && run.pos === i) render();
}
function listenPlay() {
  const run = listenCurrent();
  if (!run || run.complete) return;
  const i = run.pos, item = listenItem(run.items[i].id);
  if (!listenSpeechOK()) { run.plays[i] = (run.plays[i] || 0) + 1; save(); note('此裝置沒有語音朗讀功能。'); render(); return; }
  const voices = listenVoices(), token = ++listenPlayToken, lines = listenLines(item, run, i);
  listenPlaying = token;
  try { speechSynthesis.cancel(); } catch {}
  lines.forEach((line, n) => {
    const u = new SpeechSynthesisUtterance(line.text);
    u.lang = 'en-US'; u.rate = .85 * listenSpeed();
    u.pitch = line.who === 'W' ? 1.25 : line.who === 'M' ? .8 : 1;
    if (voices[line.who]) u.voice = voices[line.who];
    if (n === lines.length - 1) {
      u.onend = () => listenPlayDone(run, i, token);
      u.onerror = e => { if (!/interrupted|canceled/.test(e?.error || '')) listenPlayDone(run, i, token); };
    }
    speechSynthesis.speak(u);
  });
  // 有些裝置念完不回報：依字數估播放時間，時間到仍沒回報就算聽完。
  const words = lines.reduce((n, l) => n + l.text.split(/\s+/).length, 0);
  setTimeout(() => listenPlayDone(run, i, token), (words * 0.5 / listenSpeed() + lines.length * 0.6 + 3) * 1000);
  render();
}

// ---- 作答：答錯可再聽再選一次；第二次還錯就顯示答案。
function listenAnswer(k) {
  const run = listenCurrent();
  if (!run || run.complete || listenFeedback?.done) return;
  const i = run.pos, item = listenItem(run.items[i].id);
  if (listenSpeechOK() && (run.plays[i] || 0) < LISTEN_MIN_PLAYS) { note(run.plays[i] ? '再聽一次，專心聽關鍵句。' : '先按「🔊 播放」聽一次。'); return; }
  const choice = item.options[run.items[i].order[k]], correct = choice === item.answer;
  const attempt = run.rows.filter(r => r.q === i).length + 1;
  run.rows.push({q: i, id: item.id, part: item.part, choice, correct, attempt, plays: run.plays[i], speed: listenSpeed(), time: new Date().toISOString()});
  const wrong = [...(listenFeedback?.wrong || []), ...(correct ? [] : [k])];
  listenFeedback = {wrong, done: correct || attempt >= 2, correct};
  save();
  render();
}
function listenNext() {
  const run = listenCurrent();
  if (!run || !listenFeedback?.done) return;
  listenPlaying = 0;
  listenFeedback = null;
  try { speechSynthesis.cancel(); } catch {}
  if (run.pos < run.items.length - 1) { run.pos += 1; save(); render(); try { scrollTo(0, 0); } catch {} return; }
  run.complete = true;
  run.ended = new Date().toISOString();
  const round = poolRound(missionDate());
  const granted = typeof itemGrant === 'function' && itemGrant('english', 'listen', {key: round?.key || run.day, laps: {listen: run.lap}}, '聽力');
  save();
  render();
  if (granted) note('「聽力」完成！+' + ITEM_COINS + '金幣 +' + ITEM_GEMS + '寶石');
}
function listenLeave() {
  listenFeedback = null;
  listenPlaying = 0;
  try { speechSynthesis.cancel(); } catch {}
  page('daily');
}

// ---- 畫面
function listenScreen() {
  const run = listenCurrent();
  if (!run) { view = 'daily'; return listenRenderBase(); }
  if (run.complete) {
    const first = listenFirstRows(run), right = first.filter(r => r.correct).length;
    const more = listenCanStart(run.day);
    $('#app').innerHTML = '<section class="quest panel listen"><div class="tag">英檢聽力 · 第 ' + (run.lap + 1) + ' 回</div>' +
      '<h1>這回完成！</h1><p>第一次就答對 ' + right + ' / ' + run.items.length + ' 題</p>' +
      '<div class="listen-actions">' + (more ? btn('下一回', 'listenStart()', 'primary') : '<p>今天的新題目用完了，明天再來。</p>') +
      btn('回首頁', 'listenLeave()') + '</div></section>';
    return;
  }
  const i = run.pos, item = listenItem(run.items[i].id), part = LISTEN_PARTS.find(p => p[0] === item.part)[1];
  const fb = listenFeedback, plays = run.plays[i] || 0, needPlay = listenSpeechOK() && plays < LISTEN_MIN_PLAYS, playing = !!listenPlaying;
  const opts = run.items[i].order.map((o, k) => {
    const text = item.options[o], isAnswer = text === item.answer;
    const cls = fb?.done && isAnswer ? 'listen-right' : fb?.wrong.includes(k) ? 'listen-wrong' : '';
    const off = fb?.done || fb?.wrong.includes(k) || needPlay;
    return '<button class="' + cls + '" onclick="listenAnswer(' + k + ')"' + (off ? ' disabled' : '') + '>(' + 'ABCD'[k] + ') ' + E(text) + '</button>';
  }).join('');
  let feedback = '';
  if (fb && !fb.done) feedback = '<p class="listen-feedback" role="status">✗ 再聽一次，再選一次。</p>';
  if (fb?.done) {
    const k = run.items[i].order.findIndex(o => item.options[o] === item.answer);
    feedback = '<div class="listen-feedback" role="status"><p>' + (fb.correct ? '✓ 答對了' : '✗ 答案是 (' + 'ABCD'[k] + ')') + '</p>' +
      '<div class="listen-script">' + item.audio.map(l => '<p><b>' + (l.who === 'N' ? '' : l.who === 'M' ? '男：' : '女：') + '</b>' + E(l.text) + '</p>').join('') + '</div>' +
      '<p>' + E(item.why) + '</p>' + btn(i < run.items.length - 1 ? '下一題' : '完成這回', 'listenNext()', 'primary') + '</div>';
  }
  $('#app').innerHTML = '<section class="quest panel listen"><div class="tag">英檢聽力 · 第 ' + (run.lap + 1) + ' 回</div>' +
    '<p class="listen-progress">第 ' + (i + 1) + ' / ' + run.items.length + ' 題 · ' + part + '</p>' +
    (item.scene ? '<div class="listen-scene" aria-label="圖">' + E(item.scene) + '</div>' : '') +
    '<p>' + btn(playing ? '🔊 播放中…' : plays === 1 && needPlay ? '🔊 再聽一次' : '🔊 播放', 'listenPlay()', needPlay && !playing ? 'primary' : '') + ' <small>聽了 ' + plays + ' 次</small></p>' +
    '<p>' + listenSpeedBar() + '</p>' +
    (needPlay && !fb ? '<p class="listen-step" role="status">' + (playing ? '播完才算聽一次，請聽到最後。' : plays ? '第二次：專心聽關鍵句，聽完就能作答。' : '先聽兩次再作答：第一次聽懂在說什麼。') + '</p>' : '') +
    (item.ask ? '<p class="listen-ask"><b>' + E(item.ask) + '</b></p>' : '') +
    '<div class="listen-options">' + opts + '</div>' + feedback +
    '<p class="listen-actions">' + btn('先離開', 'listenLeave()') + '</p></section>';
}
const listenRenderBase = render;
render = function () {
  if (view !== 'listen') return listenRenderBase();
  listenScreen();
  if (view !== 'listen') return;
  try { decorateNotebook(); } catch (error) { console.warn('聽力點字失敗', error); }
};
(function listenStyle() {
  if (document.getElementById('listenStyle')) return;
  const s = document.createElement('style');
  s.id = 'listenStyle';
  s.textContent = '.listen-scene{font-size:3.2em;letter-spacing:.15em;margin:.3em 0}.listen-options{display:grid;gap:.45em;margin:.6em 0}' +
    '.listen-options button{text-align:left;min-height:44px}.listen-right{outline:2px solid #3a9d5d}.listen-wrong{outline:2px solid #c0504d}' +
    '.listen-script{padding:.6em .8em;border-radius:10px;background:rgba(128,128,128,.08);line-height:1.6}.listen-script p{margin:.2em 0}' +
    '.listen-actions{display:flex;flex-wrap:wrap;gap:.5em;align-items:center;margin-top:.8em}';
  document.head.appendChild(s);
})();

// ---- 首頁：週一到週六在「今天的英文冒險」加一格「聽力」
function listenCardHTML() {
  const day = listenDay(), runs = listenRuns(day), cur = runs.at(-1);
  const active = cur && !cur.complete ? cur : null;
  const lap = active ? active.lap : runs.length;
  const can = listenCanStart(day);
  const n = active ? new Set(active.rows.filter(r => r.attempt === 1).map(r => r.q)).size : 0;
  const max = active ? active.items.length : LISTEN_PARTS.length * listenPerPart(day);
  const done = !can;
  const state = done ? 'complete' : n ? 'current' : 'waiting';
  return itemCard({title: '聽力', desc: max + '題', n: done ? max : n, max, done, state, lap: done ? Math.max(0, lap - 1) : lap,
    action: 'listenStart()', note: done && runs.length ? '今天的新題目用完了，明天再來' : ''});
}
const listenBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = listenBeforeEnglishHub(...args);
  if (!listenToday()) return html;
  let card;
  try { card = listenCardHTML(); } catch (error) { console.warn('聽力卡片失敗', error); return html; }
  const start = html.indexOf('aria-label="今天的英文冒險"');
  const mark = '</div><p class="focus-quiet">每完成一項';
  const at = start < 0 ? -1 : html.indexOf(mark, start);
  if (at >= 0) return html.slice(0, at) + card + html.slice(at);
  return html + '<section class="panel focus-daily" aria-label="聽力"><div class="focus-task-grid">' + card + '</div></section>';
};

// ---- 完成判斷：有聽力的日子（週一到週六）要做完一回聽力，才算完成今天的英文。
function listenDayResolved(day = listenDay()) {
  if (!listenToday(day)) return true;
  if (listenRuns(day).some(r => r.complete)) return true;
  return !listenCanStart(day);
}
const listenBeforeComplete = poolCurrentComplete;
poolCurrentComplete = function (...args) { return listenBeforeComplete(...args) && listenDayResolved(); };

// ---- 家長每日分析
const listenParentReport = parentReport;
parentReport = function (d = date()) {
  const r = listenParentReport(d);
  const dayRuns = listenStore().runs.filter(x => x.day === (r.date || d));
  if (!dayRuns.length) return r;
  const lines = ['\n【英檢聽力】'];
  for (const run of dayRuns) {
    const first = listenFirstRows(run);
    const byPart = LISTEN_PARTS.map(([k, t]) => {
      const a = first.filter(x => x.part === k);
      return t + ' ' + a.filter(x => x.correct).length + '/' + a.length;
    }).join('、');
    const wrong = first.filter(x => !x.correct).map(x => x.id + '「' + (listenItem(x.id)?.ask || listenItem(x.id)?.audio[0].text || '') + '」');
    lines.push('第 ' + (run.lap + 1) + ' 回' + (run.complete ? '' : '（未完成）') + '：首答 ' + first.filter(x => x.correct).length + '/' + first.length +
      '（' + byPart + '）；播放次數 ' + run.plays.join(',') + (wrong.length ? '；首答錯：' + wrong.join('；') : ''));
  }
  lines.push('寬鬆期：題目與選項印出、可重播；首答錯的題目之後會回測。');
  r.text += lines.join('\n');
  return r;
};
