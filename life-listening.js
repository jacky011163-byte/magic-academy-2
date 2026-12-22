'use strict';
// 生活聽力（家長 12/23）：連到外部網頁聽一篇、做 5 題，回來自己記答對幾題。
// 網站讀不到外部網頁的作答，所以紀錄一律標「自己回報」，不混進站內聽力正確率、不算每日完成、不給獎勵。
// 選篇：主線照 LIFE_LISTEN 的順序，5 題對 4 題以上就往下一篇；沒過就先插一篇簡單的，再回來聽同一篇。
const LIFE_LISTEN_PASS = 4, LIFE_LISTEN_DETAILS = 4;
let lifeNow = null; // {id, main, detail, slow, run}

function lifeStore() { return S.lifeListening || (S.lifeListening = {version: 1, runs: []}); }
function lifeItem(id) { return LIFE_LISTEN.find(x => x.id === id) || null; }
function lifePassed(id) { return lifeStore().runs.some(r => r.item === id && r.right >= LIFE_LISTEN_PASS); }
function lifeNext() {
  const open = use => LIFE_LISTEN.find(x => x.use === use && !lifePassed(x.id)) || null;
  const main = open('path'), easy = open('easy'), last = lifeStore().runs.at(-1);
  if (!main) return easy;
  return easy && last?.item === main.id && last.right < LIFE_LISTEN_PASS ? easy : main;
}
function lifeStart(id) {
  const item = lifeItem(id) || lifeNext() || LIFE_LISTEN[0];
  lifeNow = {id: item.id, main: null, detail: null, slow: false, run: null};
  page('life');
  try { scrollTo(0, 0); } catch {}
}
function lifeLeave() { lifeNow = null; page('daily'); }

// 兩項都選了才記；記完還能改（改同一筆，不會多一筆）。
function lifeSet(key, value) {
  if (!lifeNow) return;
  lifeNow[key] = value;
  if (lifeNow.main !== null && lifeNow.detail !== null) {
    if (!lifeNow.run) {
      lifeNow.run = {id: crypto.randomUUID(), day: poolDay(missionDate()), item: lifeNow.id, self: true};
      lifeStore().runs.push(lifeNow.run);
    }
    Object.assign(lifeNow.run, {main: lifeNow.main, detail: lifeNow.detail, right: lifeNow.main + lifeNow.detail, total: 1 + LIFE_LISTEN_DETAILS,
      slow: lifeNow.slow, time: new Date().toISOString()});
    save();
  }
  render();
}

// ---- 畫面
function lifePick(key, value, label) {
  const on = lifeNow[key] === value;
  return '<button class="life-pick' + (on ? ' life-on' : '') + '" aria-pressed="' + on + '" onclick="lifeSet(\'' + key + '\',' + value + ')">' + label + '</button>';
}
function lifeScreen() {
  const it = lifeItem(lifeNow.id), run = lifeNow.run, next = run ? lifeNext() : null;
  const row = (label, buttons) => '<div class="life-row"><b>' + label + '</b><span>' + buttons + '</span></div>';
  $('#app').innerHTML = '<section class="quest panel life"><div class="tag">生活聽力 · 約 ' + it.sec + ' 秒</div>' +
    '<h1>' + it.icon + ' ' + E(it.zh) + '</h1><p lang="en">' + E(it.en) + '</p>' +
    '<ol class="life-steps"><li>聽一次，選大意（Step 1）</li><li>再聽，選細節（Step 2）</li><li>按 Check answers，回來記分</li></ol>' +
    '<p><a class="life-go" href="' + LIFE_LISTEN_SITE + it.at + '#player-title" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">🎧 去聽 ↗</a></p>' +
    '<p class="life-tip">太快？按 <b lang="en">A bit slower</b>（慢一點）</p>' +
    '<div class="life-score" aria-label="第一次對答案的結果"><h2>第一次對了幾題？</h2>' +
    row('大意', lifePick('main', 1, '✓ 對') + lifePick('main', 0, '✗ 錯')) +
    row('細節', [0, 1, 2, 3, 4].map(n => lifePick('detail', n, n)).join('')) +
    row('語速', lifePick('slow', false, '正常') + lifePick('slow', true, '有放慢')) + '</div>' +
    (run ? '<p class="life-saved" role="status">✓ 記好了：' + run.right + ' / ' + run.total + '</p>' : '') +
    '<div class="life-actions">' + (next ? btn((next.id === it.id ? '再聽一次：' : '下一篇：') + next.icon + ' ' + E(next.zh), "lifeStart('" + next.id + "')", 'primary') : '') +
    btn('回首頁', 'lifeLeave()') + '</div>' +
    '<details class="life-all"><summary>全部 ' + LIFE_LISTEN.length + ' 篇</summary>' + LIFE_LISTEN.map(x =>
      '<button onclick="lifeStart(\'' + x.id + '\')">' + (lifePassed(x.id) ? '✓ ' : '') + x.icon + ' ' + E(x.zh) + '</button>').join('') + '</details>' +
    '<p class="life-from">聲音與題目：Thomas’s Classroom</p></section>';
}
const lifeRenderBase = render;
render = function () {
  if (view !== 'life') return lifeRenderBase();
  if (!lifeNow) { view = 'daily'; return lifeRenderBase(); }
  lifeScreen();
};
(function lifeStyle() {
  if (document.getElementById('lifeStyle')) return;
  const s = document.createElement('style');
  s.id = 'lifeStyle';
  s.textContent = '.life{max-width:680px;margin-inline:auto}.life .tag{color:#6b5a2e!important}.life-steps{line-height:1.8;padding-left:1.4em}' +
    '.life-go{display:inline-block;padding:.7em 1.4em;border-radius:12px;background:#2f6f8f;color:#fff!important;font-size:1.15em;font-weight:700;text-decoration:none}' +
    '.life-go:focus-visible{outline:3px solid #e0a030;outline-offset:2px}.life-tip,.life-from{font-size:.9em}.life-from{opacity:.75}' +
    '.life-score{border-top:1px solid rgba(128,128,128,.35);margin-top:1em;padding-top:.4em}.life-score h2{font-size:1.1em}' +
    '.life-row{display:flex;flex-wrap:wrap;align-items:center;gap:.3em .8em;margin:.5em 0}.life-row span{display:flex;flex-wrap:wrap;gap:.4em}' +
    '.life-row .life-pick{min-width:46px;min-height:44px}.life-row .life-on{background:#2f6f8f!important;color:#fff!important}' +
    '.life-saved{font-weight:700}.life-actions{display:flex;flex-wrap:wrap;gap:.5em;margin:.8em 0}.life-all button{margin:.3em .3em 0 0;min-height:44px}';
  document.head.appendChild(s);
})();

// ---- 首頁：英文那一頁的「生活聽力」一格，放在情境對話後面
function lifePanel() {
  const day = poolDay(missionDate()), today = lifeStore().runs.some(r => r.day === day), next = lifeNext(), it = next || LIFE_LISTEN[0];
  return '<section class="panel focus-daily" aria-label="生活聽力"><div class="focus-task-grid"><h2 class="uf-title">🎧 生活聽力</h2>' +
    '<article class="focus-task" data-task-state="waiting"><div class="focus-task-info"><div class="focus-task-title"><h2>' + it.icon + ' ' + E(it.zh) + '</h2></div>' +
    '<p class="focus-quiet">' + (next ? '約 ' + it.sec + ' 秒 · 5 題' : '7 篇都聽完了') + (today ? ' · 今天聽過了' : '') + '</p></div>' +
    '<div class="focus-task-actions">' + focusButton(next ? (today ? '再聽一篇' : '開始') : '再聽一次', "lifeStart('" + it.id + "')") + '</div></article></div></section>';
}
const lifeBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = lifeBeforeEnglishHub(...args);
  let panel;
  try { panel = lifePanel(); } catch (error) { console.warn('生活聽力卡片失敗', error); return html; }
  const at = html.indexOf('aria-label="情境對話"'), end = at < 0 ? -1 : html.indexOf('</section>', at);
  return end >= 0 ? html.slice(0, end + 10) + panel + html.slice(end + 10) : html + panel;
};

// ---- 家長每日分析
const lifeParentReport = parentReport;
parentReport = function (d = date()) {
  const r = lifeParentReport(d), runs = lifeStore().runs.filter(x => x.day === (r.date || d));
  if (!runs.length) return r;
  const lines = ['\n【生活聽力（外部網頁，自己回報）】'];
  for (const run of runs) {
    const it = lifeItem(run.item);
    lines.push('・' + (it ? it.zh + '（約 ' + it.sec + ' 秒）' : run.item) + '：大意 ' + run.main + '/1、細節 ' + run.detail + '/' + LIFE_LISTEN_DETAILS + '，語速' + (run.slow ? '有放慢' : '正常'));
  }
  lines.push('分數是孩子自己填的，網站看不到錯哪一題；不算進站內聽力正確率。');
  r.text += lines.join('\n');
  return r;
};
