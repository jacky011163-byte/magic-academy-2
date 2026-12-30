'use strict';
// 單字活用（家長 12/26「開始吧」），三件事：
// 1. 延長回測：到期的英檢中級字，如果是文法或閱讀某一題的「關鍵字」，第一次就答對，算複習一次，間隔往後拉長（wordKeyEvents）。
//    只在文章或句子裡出現不算；剛答錯的字要先直接考對一次，才適用（規則寫在 practice-pool.js 的 poolGeptReview）。
// 2. 單字短文：每天第一回放 2 篇、共 6 題，每篇 3 個字，讀前後文判斷意思或用法；換掉的是舊單元複習字，單字仍 30 題。
//    沒有合適的短文時，照原本的單字題出。同一篇 14 天內不重複。
// 3. 答錯先給線索（文章裡標出線索句），再錯才給解說；先說為什麼。
// 短文題存成一般的單字題（題型 cloze），舊版程式也讀得懂；文章用 q[8].use 的編號找 word-use-data.js。
const WORD_USE = {passages: 2, perPassage: 3, minDue: 2, repeatDays: 14};
const wordUsePassage = q => typeof WORD_USE_PASSAGES !== 'undefined' && q?.[8]?.use ? WORD_USE_PASSAGES.find(p => p.id === q[8].use) : null;
const wordUseItem = q => wordUsePassage(q)?.qs.find(x => x.w === q[4]) || null;

// ---------- 1. 文法、閱讀的關鍵字 ----------
// 可靠的標法只有兩種，其他一律不算：
// (a) 正確選項就是這個字（或它的變化形），而且其他選項都不是同一個字的變化形——要認得這個字才選得出來；
// (b) 題目直接問這個字的意思（closer meaning to X、What does X mean）。
function wordKeyOf(stem, options, answer, forms) {
  const one = v => { const t = String(v || '').trim().replace(/[.!?]$/, ''); return /^[A-Za-z]+(?:-[A-Za-z]+)*$/.test(t) ? t : ''; };
  const find = v => { for (const f of tapWordForms(wordKey(v))) if (forms.has(f)) return f; return ''; };
  const asked = String(stem || '').match(/\bmeaning (?:to|of) (?:the word )?["“'‘]?([A-Za-z-]+)/i) ||
    String(stem || '').match(/\bwhat (?:does|might|can) (?:the word )?["“'‘]?([A-Za-z-]+)["”'’]? (?:most likely |probably )?mean\b/i);
  if (asked && find(asked[1])) return find(asked[1]);
  const right = one(answer), hit = right && find(right);
  if (!hit || (options || []).filter(o => one(o) && tapWordForms(wordKey(one(o))).includes(hit)).length !== 1) return '';
  return hit;
}
// 回傳 [{word, day}]：第一次作答、沒看提示、那天沒被教過，而且答對的關鍵字題。答錯不算這個字答錯，因為可能是別的地方不懂。
function wordKeyEvents(items) {
  const forms = new Set(items.map(it => wordKey(it.word))), out = [];
  if (!forms.size) return out;
  const add = (stem, options, answer, row, fallback) => {
    if (row.correct !== true || row.help !== 'none' || (row.attempt || 1) !== 1 || row.teachingExposure || row.lookupExposure) return;
    const word = wordKeyOf(stem, options, answer, forms), day = word && localEventDate(row, fallback);
    if (word && !wordWasExposed(word, day, row.time)) out.push({word, day});
  };
  for (const a of allReportSessions()) {
    if (a.zone !== 0 || a.placementTest) continue;
    for (const r of stat(a)[0]) { const q = questions(a)[r.q]; if (Array.isArray(q?.[1])) add(q[0], q[1], q[2], r, a.date); }
  }
  for (const x of initCampaign().readings) {
    const seen = new Set();
    for (const r of x.rows || []) {
      const q = x.data?.q?.[r.q];
      if (seen.has(r.q) || !Array.isArray(q?.o)) continue;
      seen.add(r.q);
      add(q.q, q.o, q.o[q.a], r, x.date);
    }
  }
  return out;
}

// ---------- 2. 選短文 ----------
function wordUseQuestion(p, x) {
  return [x.q, shuffled(x.o), x.o[0], '① 找線索：' + x.clue + ' ② 想規則：' + x.why + ' ③ 刪選項：' + x.no,
    x.w, 'cloze', 'existing', undefined, {gept: true, use: p.id, source: '單字短文（自編）'}];
}
// 最近出過的短文：看作答紀錄和今天其他回的題組。
function wordUseRecent(day, key) {
  const used = new Set(), from = poolOffset(day, 1 - WORD_USE.repeatDays);
  let today = false;
  for (const a of allReportSessions()) if (a.zone === 1 && !a.trialUse) for (const r of a.rows || []) {
    const id = questions(a)[r.q]?.[8]?.use, d = id && localEventDate(r, a.date);
    if (id && d >= from) { used.add(id); if (d === day) today = true; }
  }
  for (const [k, r] of Object.entries(poolRounds())) if (k !== key && r?.day === day && (r.words || []).some(q => q?.[8]?.use)) today = true;
  return {used, today};
}
// review：每個學過的字目前的複習狀態；due：今天該複習的（已排好順序，答錯的在前）。每天只在第一回出。
function wordUsePick(day, review, due, key) {
  if (typeof WORD_USE_PASSAGES === 'undefined') return [];
  const {used, today} = wordUseRecent(day, key);
  if (today) return [];
  const known = new Set(review.map(r => wordKey(r.item.word))), rank = new Map(due.map((r, i) => [wordKey(r.item.word), {i, missed: r.missed}]));
  const score = p => { const d = p.words.map(w => rank.get(w)).filter(Boolean); return {p, n: d.length, missed: d.filter(x => x.missed).length, at: d.reduce((s, x) => s + x.i, 0) / (d.length || 1)}; };
  return WORD_USE_PASSAGES.filter(p => !used.has(p.id) && p.words.every(w => known.has(w))).map(score)
    .filter(x => x.n >= WORD_USE.minDue).sort((a, b) => b.missed - a.missed || b.n - a.n || a.at - b.at)
    // 第二批有幾個字也在第一批出現過：同一天的兩篇不放同一個字。
    .reduce((list, x) => list.length < WORD_USE.passages && !list.some(y => y.p.words.some(w => x.p.words.includes(w))) ? list.concat(x) : list, [])
    .flatMap(({p}) => p.qs.map(x => wordUseQuestion(p, x)));
}

// ---------- 3. 畫面 ----------
function wordUseTextHtml(p, x, showClue) {
  const re = new RegExp('\\b(' + x.w + '(?:s|es|d|ed|ing)?)\\b', 'gi');
  return p.text.split('\n\n').map(par => {
    let html = E(par);
    if (showClue) for (const s of x.ev) html = html.replace(E(s), m => '<mark>' + m + '</mark>');
    return '<p>' + html.replace(re, '<b>$1</b>') + '</p>';
  }).join('');
}
const wordUseBaseQuest = quest;
quest = function (...args) {
  const out = wordUseBaseQuest.apply(this, args);
  try {
    const a = S.active, q = a && a.zone === 1 && questions(a)[a.pos], p = wordUsePassage(q), x = p && wordUseItem(q);
    const box = x && document.querySelector('#app .quest .question');
    if (!box) return out;
    // 「為什麼」已經在題目下面，不再重複一張小幫手教學卡。
    document.querySelectorAll('#app aside.panel[role="status"]').forEach(el => el.remove());
    const n = p.qs.indexOf(x) + 1, wrongBefore = a.rows.some(r => r.q === a.pos && r.correct === false);
    box.insertAdjacentHTML('beforebegin', '<div class="word-use"><p class="word-use-head">📖 ' + E(p.title) + '<small>單字短文 ' + n + '／' + p.qs.length + '</small></p>' +
      '<div class="reading-passage" lang="en">' + wordUseTextHtml(p, x, a.waiting || wrongBefore) + '</div></div>');
  } catch (error) { console.warn('單字短文顯示失敗', error); }
  return out;
};
const wordUseBaseTeach = teachWordFeedback;
teachWordFeedback = function (a) {
  const q = questions(a)[a.pos], x = wordUseItem(q), last = a.rows.at(-1);
  if (!x) return wordUseBaseTeach(a);
  // 第一次答錯只給線索，不出現單字的中文。
  if (!last || last.correct || a.rows.filter(r => r.q === a.pos && r.correct === false).length < 2) return '';
  return '<section class="teach-word"><h3>👩‍🏫 為什麼</h3><p>' + E(x.why) + '</p><p>' + E('其他選項：' + x.no) + '</p></section>';
};
(function wordUseStyles() {
  const s = document.createElement('style');
  s.textContent = '.word-use{margin:0 0 1rem;padding:.8rem 1rem;border-radius:12px;background:#fffaf0;color:#2f2a22;border:1px solid #c89c56;text-align:left}' +
    '.word-use-head{margin:0 0 .4rem;font-weight:700}.word-use-head small{float:right;font-weight:400;opacity:.8}' +
    '.word-use .reading-passage{line-height:1.85;font-size:1.05rem}.word-use .reading-passage p{margin:.5em 0}.word-use mark{background:#ffe48a;color:inherit;border-radius:4px}';
  document.head.appendChild(s);
})();

// ---------- 點字中文修正：短文常用字在共用字典裡的第一個意思不適合國小生（kid＝小山羊、save＝救球）----------
const WORD_USE_GLOSS = {
  use: '使用', uses: '使用', used: '用過；使用（過去式）', plane: '飛機', planes: '飛機（複數）', times: '次；倍', write: '寫', writes: '寫', mean: '意思是', means: '意思是',
  works: '工作；動手處理', covers: '蓋住', say: '說', said: '說（過去式）', found: '找到（find 的過去式）', fix: '修理', fixed: '修好（過去式）', fly: '飛', save: '救；存（錢）', kid: '小孩', will: '會；將要', hide: '躲；藏',
  still: '仍然；不動的', well: '好；很好地', just: '只是；剛剛', open: '打開；開著的', live: '住；生活', nobody: '沒有人', right: '對的；右邊', safe: '安全的', kind: '親切的；種類',
  only: '只；唯一的', look: '看；看起來', back: '回來；後面', drive: '開車', break: '弄壞；打破', watch: '看；手錶', cry: '哭；大叫', help: '幫忙', want: '想要', keep: '保留；繼續',
  // 第二批短文用到的字（12/30）
  sick: '生病的', drone: '無人機', woke: '醒來（wake 的過去式）', app: '應用程式（手機軟體）', jellyfish: '水母', rainy: '下雨的', dumplings: '水餃（複數）', dumpling: '水餃',
  hugo: 'Hugo（人名）', tsai: '蔡（姓）', peng: '彭（姓）', ma: '馬（姓）', kao: '高（姓）', lu: '呂（姓）', elsa: 'Elsa（人名）', ray: 'Ray（人名）；光線', joy: 'Joy（人名）；喜悅', york: 'New York 紐約',
  roses: '玫瑰（複數）', coach: '教練', drill: '演練；鑽孔機', laps: '圈（跑一圈＝a lap）', lap: '一圈；膝蓋', beam: '平衡木；橫樑', grew: '長大；種（grow 的過去式）', grow: '長大；種植', lay: '產（蛋）；放', cut: '剪；切',
  signed: '簽名（過去式）', sign: '簽名；招牌', rings: '（鈴）響', ring: '（鈴）響；戒指', turn: '轉；變成', called: '打電話（過去式）；叫做', quiet: '安靜的', show: '節目；顯示', typed: '打字（過去式）', cover: '蓋住；遮住',
  feeding: '餵', lines: '排隊的隊伍；線', sleeps: '睡覺', sounds: '聲音；聽起來', sound: '聲音；聽起來', records: '紀錄', dead: '（電池）沒電的；死的', legs: '腿；桌腳', spots: '斑點', hard: '用力地；硬的；難的', shared: '分享（過去式）', cards: '紙牌；卡片',
  hold: '抓住；握住', stand: '站', find: '找到', spring: '春天', feel: '覺得', hit: '打；撞', catch: '抓到；捕', begin: '開始', give: '給', fall: '掉下；秋天', like: '喜歡；像', fine: '沒事的；很好的', told: '告訴；說（tell 的過去式）',
};
const wordUseBaseGlossTable = tapGlossTable;
tapGlossTable = function () {
  const fresh = !tapGlossCache, table = wordUseBaseGlossTable();
  if (fresh) for (const [w, zh] of Object.entries(WORD_USE_GLOSS)) table.set(w, zh);
  return table;
};

// ---------- 試做模式專用：英文頁多一顆按鈕，直接看全部短文 ----------
// 試做只放最新一批（第二批 wu09 起），第一批已經上線。
const WORD_USE_TRIAL_FROM = 9;
const wordUseTrialList = () => WORD_USE_PASSAGES.filter(p => Number(p.id.slice(2)) >= WORD_USE_TRIAL_FROM);
function wordUseTrialStart() {
  if (!window.TZ_TRIAL) return;
  const key = 'wordusetrial:' + date();
  switchStudy(key, () => {
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 1, pos: 0, rows: [], hint: false,
      revealed: false, waiting: false, questionSet: wordUseTrialList().flatMap(p => p.qs.map(x => wordUseQuestion(p, x))), activityKey: key, trialUse: true, lessonTitle: '試做：單字短文'};
    page('quest');
  });
}
const wordUseBaseHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = wordUseBaseHub.apply(this, args);
  if (!window.TZ_TRIAL) return html;
  return '<section class="panel focus-daily" aria-label="試做：單字短文"><div class="focus-task-grid"><article class="focus-task"><div class="focus-task-info">' +
    '<div class="focus-task-title"><h2>🧪 試做：單字短文（第二批）</h2></div><p class="focus-quiet">' + wordUseTrialList().length + ' 篇新短文，每篇 3 題。每天的單字練習只會出 2 篇。</p></div>' +
    '<div class="focus-task-actions">' + focusButton('開始試做', 'wordUseTrialStart()') + '</div></article></div></section>' + html;
};
