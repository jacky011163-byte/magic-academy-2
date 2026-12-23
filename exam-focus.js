'use strict';
// 考試題型加強（家長 12/17「開始」）：英文首頁另外一格「📝 考試題型」，兩項各自一回：
//   生活閱讀：2 份生活文件（每份 3 題）＋ 2 題報時＝8 題；時態：完成式／過去式看時間詞 10 題。
// 選題：以前第一次答錯、今天以前的先回測，再出沒做過的，最後才出最久以前做過的。做完可以再練一回。
// 家長 12/23「取消考試題型」：首頁不再放這一格（EF_HOME = false）；程式和題庫留著，讓以前的作答照樣讀得到，時態與動詞形式答錯的題由 💪 強化挑戰回測。
// 跟「📗 新單元」一樣，不算進「完成每天的練習」，也不另給獎勵。題目都是自編，不含作答資料。
const EF_HOME = false;
const EF_ITEMS = {life: {name: '生活閱讀', size: 8, docs: 2, clock: 2}, tense: {name: '時態：完成式／過去式', size: 10}, form: {name: '動詞形式與片語', size: 10}};
// form（家長 12/18）：spend／cost／take、介系詞後接 V-ing、if 子句、被動、祈使句、常考片語，題目在 EXAM_FORM。
function efPrefix(kind) { return 'examfocus:' + date() + ':' + kind + ':'; }
function efOpen(kind) {
  const prefix = efPrefix(kind);
  if (String(S.active?.activityKey || '').startsWith(prefix)) return S.active;
  return Object.entries(progressStore()).find(([k]) => k.startsWith(prefix))?.[1] || null;
}
function efDoneToday(kind) {
  const prefix = efPrefix(kind);
  return S.sessions.filter(s => String(s.activityKey || '').startsWith(prefix) && s.complete).length;
}
function efShuffle(list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// 每題最近一次第一次作答：{day, correct}。
function efHistory() {
  const h = new Map();
  const runs = S.sessions.filter(s => String(s.activityKey || '').startsWith('examfocus:'))
    .sort((a, b) => String(a.started || '').localeCompare(String(b.started || '')));
  for (const s of runs) {
    const qs = questions(s);
    for (const r of s.rows || []) if ((r.attempt || 1) === 1 && qs[r.q]?.[4]) h.set(qs[r.q][4], {day: s.date, correct: r.correct === true});
  }
  return h;
}
// 排序：今天以前答錯 → 沒做過 → 最久以前做過；今天出過的放最後。
function efRank(list, idOf, history) {
  const today = date(), rank = x => {
    const ids = idOf(x), hs = ids.map(id => history.get(id)).filter(Boolean);
    if (hs.some(h => h.day === today)) return [3, ''];
    if (hs.some(h => h.correct === false)) return [0, ''];
    if (!hs.length) return [1, ''];
    return [2, hs.map(h => h.day).sort()[0]];
  };
  return efShuffle(list).map(x => ({x, r: rank(x)})).sort((a, b) => a.r[0] - b.r[0] || a.r[1].localeCompare(b.r[1])).map(o => o.x);
}
function efQuestion(item, meta) {
  const q = [item.q, efShuffle(item.o), item.a, item.why, item.id, 'grammar'];
  q[8] = {examFocus: true, topic: meta.topic, doc: meta.doc || null, pool: {family: meta.family}};
  return q;
}
function efQuestions(kind) {
  const history = efHistory();
  if (kind === 'life') {
    const cfg = EF_ITEMS.life, docs = efRank(EXAM_DOCS, d => d.qs.map(q => q.id), history).slice(0, cfg.docs);
    const out = docs.flatMap(d => d.qs.map(it => efQuestion(it, {topic: '生活閱讀：' + d.kind, doc: d.id, family: 'exam:life:' + d.kind})));
    efRank(EXAM_CLOCK, c => [c.id], history).slice(0, cfg.clock).forEach(it => out.push(efQuestion(it, {topic: '報時說法', family: 'exam:clock'})));
    return out;
  }
  if (kind === 'form') return efRank(typeof EXAM_FORM === 'undefined' ? [] : EXAM_FORM, t => [t.id], history).slice(0, EF_ITEMS.form.size)
    .map(it => efQuestion(it, {topic: '動詞形式與片語：' + it.t, family: 'exam:form:' + it.t}));
  return efRank(EXAM_TENSE, t => [t.id], history).slice(0, EF_ITEMS.tense.size)
    .map(it => efQuestion(it, {topic: '完成式 vs 過去式', family: 'exam:tense'}));
}
function efStart(kind) {
  const open = efOpen(kind), key = open?.activityKey || efPrefix(kind) + (S.sessions.filter(s => String(s.activityKey || '').startsWith(efPrefix(kind))).length + 1);
  switchStudy(key, () => {
    const qs = efQuestions(kind);
    if (qs.length < 3) { note('題目還沒準備好。'); return; }
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 0, pos: 0, rows: [], hint: false,
      revealed: false, waiting: false, questionSet: qs, activityKey: key, examFocus: {kind},
      lessonTitle: '📝 ' + EF_ITEMS[kind].name};
    page('quest');
  });
}
// 每列作答記下題型（晚上的分析用）。
const efBeforeAnswer = answer;
answer = function (...args) {
  const a = S.active, n = a?.rows?.length || 0;
  efBeforeAnswer.apply(this, args);
  try {
    if (a?.examFocus && a.rows.length > n) { const q = questions(a)[a.rows.at(-1).q]; a.rows.at(-1).family = q?.[8]?.pool?.family || 'exam'; }
  } catch (error) { console.warn('考試題型紀錄', error); }
};
const efBeforeFinish = finish;
finish = function (complete) {
  const a = S.active;
  if (!a?.examFocus) { efBeforeFinish(complete); return; }
  const qs = questions(a), done = !!complete && qs.every((_, i) => a.rows.findLast(r => r.q === i)?.correct === true);
  a.complete = done; a.ended = new Date().toISOString(); a.finishedDate = date(); a.video = '依家長設定不提供短片'; a.reward = 0;
  a.examFocus = {...a.examFocus, right: qs.filter((_, i) => a.rows.find(r => r.q === i && (r.attempt || 1) === 1)?.correct === true).length};
  delete progressStore()[studyKey(a)];
  S.sessions = S.sessions.filter(s => s.id !== a.id); S.sessions.push(a); selected = a.id; S.active = null;
  page('result');
};
const efBeforeResult = result;
result = function () {
  efBeforeResult();
  const a = S.sessions.find(s => s.id === selected);
  if (!a?.examFocus || !a.complete) return;
  $('#app').insertAdjacentHTML('afterbegin', '<section class="panel"><h2>📝 ' + E(EF_ITEMS[a.examFocus.kind]?.name || '') +
    ' 完成</h2><p>第一次就答對 ' + (a.examFocus.right || 0) + ' / ' + questions(a).length + ' 題。想再練可以再開一回。</p></section>');
};

// 題目上方顯示生活文件（表格＋文字）。
function efDocHtml(id) {
  const d = EXAM_DOCS.find(x => x.id === id);
  if (!d) return '';
  const table = d.table ? '<table class="ef-table">' + d.table.map((row, i) => '<tr>' + row.map(c => i ? '<td>' + E(c) + '</td>' : '<th>' + E(c) + '</th>').join('') + '</tr>').join('') + '</table>' : '';
  return '<div class="ef-doc" aria-label="' + E(d.kind) + '"><p class="ef-kind">' + E(d.kind) + '</p><h3>' + E(d.title) + '</h3>' + table +
    (d.lines || []).map(l => '<p>' + E(l) + '</p>').join('') + '</div>';
}
const efBeforeQuest = quest;
quest = function (...args) {
  const out = efBeforeQuest.apply(this, args);
  try {
    const a = S.active, q = a?.examFocus ? questions(a)[a.pos] : null;
    if (q?.[8]?.doc) document.querySelector('#app .quest .question')?.insertAdjacentHTML('beforebegin', efDocHtml(q[8].doc));
  } catch (error) { console.warn('生活文件顯示', error); }
  return out;
};

function efRow(kind) {
  const open = !!efOpen(kind), n = efDoneToday(kind), cfg = EF_ITEMS[kind];
  return '<article class="focus-task" data-task-state="' + (open ? 'current' : 'waiting') + '"><div class="focus-task-info"><div class="focus-task-title"><h2>' +
    E(cfg.name) + '</h2></div><p class="focus-quiet">' + cfg.size + '題' + (n ? ' · 今天練了 ' + n + ' 回' : '') + '</p></div><div class="focus-task-actions">' +
    focusButton(open ? '繼續' : (n ? '再練一回' : '開始'), "efStart('" + kind + "')") + '</div></article>';
}
function efPanel() {
  try {
    if (typeof EXAM_DOCS === 'undefined') return '';
    return '<section class="panel focus-daily" aria-label="考試題型練習"><div class="focus-task-grid">' +
      '<h2 class="uf-title">📝 考試題型</h2>' + efRow('life') + efRow('tense') + (typeof EXAM_FORM === 'undefined' ? '' : efRow('form')) + '</div></section>';
  } catch (error) { console.warn('考試題型卡片失敗', error); return ''; }
}
// 放在「📗 新單元」那一格後面。
const efBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = efBeforeEnglishHub(...args);
  if (!EF_HOME) return html;
  const panel = efPanel();
  const mark = 'aria-label="新單元練習"', at = html.indexOf(mark);
  const end = at < 0 ? -1 : html.indexOf('</section>', at);
  if (end >= 0) return html.slice(0, end + 10) + panel + html.slice(end + 10);
  const i = html.indexOf('</section>');
  return i < 0 ? html + panel : html.slice(0, i + 10) + panel + html.slice(i + 10);
};
(function efStyles() {
  const style = document.createElement('style');
  style.textContent = '.ef-doc{background:#fffaf0;border:1px solid #b9a06a;border-radius:6px;padding:14px 16px;margin:0 0 14px;font-family:Georgia,serif;line-height:1.6}' +
    '.ef-doc h3{margin:0 0 8px;font-size:19px}.ef-doc p{margin:4px 0;font-size:16px}.ef-kind{font-size:12px!important;color:#8a7344}' +
    '.ef-table{border-collapse:collapse;width:100%;margin:6px 0;font-size:15px}.ef-table th,.ef-table td{border:1px solid #c9b382;padding:5px 8px;text-align:left}.ef-table th{background:#efe2bd}';
  document.head.appendChild(style);
})();
// 生活閱讀與報時的錯題教學只放三步解說，不接文法記憶卡（記憶卡是照關鍵字配的，例如 How much，會配錯考點）。
if (typeof helperMemoryCard === 'function') {
  const efBeforeMemoryCard = helperMemoryCard;
  helperMemoryCard = function (q, ...rest) {
    return q?.[8]?.examFocus && !['exam:tense'].includes(q[8].pool?.family) && !String(q[8].pool?.family).startsWith('exam:form') ? '' : efBeforeMemoryCard(q, ...rest);
  };
}
