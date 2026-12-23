// 新單元獨立練習（家長 12/16 選擇「兩邊都出」）：每天的混合練習照舊，英文首頁另外一格「📗 新單元」，
// 文法、單字各自一回 10 題，只出最新上課單元。做完可以再練一回；不算進「完成每天的練習」，也不另給獎勵。
// 家長 12/23「取消單元35」：首頁不再放這一格（UF_HOME = false）；程式留著，讓以前的作答、獎勵和存檔照樣讀得到，答錯的題由 💪 強化挑戰回測。
// 新單字一律拼字（孩子要求，家長 12/13），沿用 selectVocabulary／vocabularyQuestion 的規則。不含作答資料。
const UF_SIZE = 10, UF_HOME = false;
function ufKey(kind) {
  const prefix = 'unitfocus:' + date() + ':' + kind + ':';
  const done = S.sessions.filter(s => String(s.activityKey || '').startsWith(prefix)).length;
  return prefix + (done + 1);
}
function ufOpen(kind) {
  const prefix = 'unitfocus:' + date() + ':' + kind + ':';
  if (String(S.active?.activityKey || '').startsWith(prefix)) return S.active;
  return Object.entries(progressStore()).find(([k]) => k.startsWith(prefix))?.[1] || null;
}
function ufDoneToday(kind) {
  const prefix = 'unitfocus:' + date() + ':' + kind + ':';
  return S.sessions.filter(s => String(s.activityKey || '').startsWith(prefix) && s.complete).length;
}
function ufShuffle(list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// 文法：最新單元的新教材題，每回隨機抽 10 題；今天新單元練習裡出過的題排後面。
function ufGrammarQuestions() {
  const unit = String(latestWeeklyUnit().unit);
  const usedToday = new Set(S.sessions.filter(s => String(s.activityKey || '').startsWith('unitfocus:' + date() + ':g:'))
    .flatMap(s => questions(s).map(q => q[0])));
  const out = [], seen = new Set();
  const add = q => { if (!q || seen.has(q[0]) || out.length >= UF_SIZE * 3) return; seen.add(q[0]); const x = structuredClone(q); x[7] = 'new'; out.push(x); };
  try { ufShuffle(newUnitPool()).forEach(q => add(newUnitApplication(q, newUnitLevel(q)))); } catch (e) { console.warn('新單元文法題', e); }
  return [...out.filter(q => !usedToday.has(q[0])), ...out.filter(q => usedToday.has(q[0]))].slice(0, UF_SIZE);
}
// 單字：最新單元的新字（拼字），照字庫原本的排法挑 10 個。
function ufWordQuestions() {
  const all = libraryWords('existing'), unitWords = libraryWords('new');
  return selectVocabulary(unitWords, UF_SIZE, 'new').map(c => vocabularyQuestion(c, all)).filter(Boolean).slice(0, UF_SIZE)
    .map(q => { const x = structuredClone(q); x[6] = 'new'; return x; });
}
function ufStart(kind) {
  const open = ufOpen(kind), key = open?.activityKey || ufKey(kind);
  switchStudy(key, () => {
    const qs = kind === 'g' ? ufGrammarQuestions() : ufWordQuestions();
    if (qs.length < 3) { note('這個單元的題目還沒準備好。'); return; }
    const unit = latestWeeklyUnit().unit;
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 0, pos: 0, rows: [], hint: false,
      revealed: false, waiting: false, questionSet: qs, activityKey: key, unitFocus: {kind, unit},
      lessonTitle: '📗 Unit ' + unit + (kind === 'g' ? ' 文法' : ' 單字')};
    page('quest');
  });
}
const ufBeforeFinish = finish;
finish = function (complete) {
  const a = S.active;
  if (!a?.unitFocus) { ufBeforeFinish(complete); return; }
  const qs = questions(a), done = !!complete && qs.every((_, i) => a.rows.findLast(r => r.q === i)?.correct === true);
  a.complete = done; a.ended = new Date().toISOString(); a.finishedDate = date(); a.video = '依家長設定不提供短片'; a.reward = 0;
  a.unitFocus = {...a.unitFocus, right: qs.filter((_, i) => a.rows.find(r => r.q === i && (r.attempt || 1) === 1)?.correct === true).length};
  delete progressStore()[studyKey(a)];
  S.sessions = S.sessions.filter(s => s.id !== a.id); S.sessions.push(a); selected = a.id; S.active = null;
  page('result');
};
const ufBeforeResult = result;
result = function () {
  ufBeforeResult();
  const a = S.sessions.find(s => s.id === selected);
  if (!a?.unitFocus || !a.complete) return;
  $('#app').insertAdjacentHTML('afterbegin', '<section class="panel"><h2>📗 Unit ' + E(a.unitFocus.unit) + (a.unitFocus.kind === 'g' ? ' 文法' : ' 單字') +
    '完成</h2><p>第一次就答對 ' + (a.unitFocus.right || 0) + ' / ' + questions(a).length + ' 題。想再練可以再開一回。</p></section>');
};
function ufRow(kind) {
  const open = !!ufOpen(kind), n = ufDoneToday(kind), name = kind === 'g' ? '文法' : '單字（拼字）';
  return '<article class="focus-task" data-task-state="' + (open ? 'current' : 'waiting') + '"><div class="focus-task-info"><div class="focus-task-title"><h2>' +
    E(name) + '</h2></div><p class="focus-quiet">' + UF_SIZE + '題' + (n ? ' · 今天練了 ' + n + ' 回' : '') + '</p></div><div class="focus-task-actions">' +
    focusButton(open ? '繼續' : (n ? '再練一回' : '開始'), "ufStart('" + kind + "')") + '</div></article>';
}
function ufPanel() {
  try {
    const unit = latestWeeklyUnit().unit;
    return '<section class="panel focus-daily" aria-label="新單元練習"><div class="focus-task-grid">' +
      '<h2 class="uf-title">📗 Unit ' + E(unit) + ' 新單元</h2>' + ufRow('g') + ufRow('w') + '</div></section>';
  } catch (error) { console.warn('新單元卡片失敗', error); return ''; }
}
// 放在「今天的英文冒險」那一格後面。
const ufBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = ufBeforeEnglishHub(...args);
  if (!UF_HOME) return html;
  const panel = ufPanel();
  const i = html.indexOf('</section>');
  return i < 0 ? html + panel : html.slice(0, i + 10) + panel + html.slice(i + 10);
};

// 單字選擇題：每個英文選項旁邊加 🔊（家長 12/16）。只在單字練習（每天的單字、新單元單字、強化挑戰的單字弱點）出現，按了只唸、不算作答。
const ufWordRound = a => a && (a.task === 'words' || a.unitFocus?.kind === 'w' || a.strengthen?.kind === 'w');
const ufBeforeQuest = quest;
quest = function (...args) {
  const out = ufBeforeQuest.apply(this, args);
  try {
    if (!ufWordRound(S.active)) return out;
    for (const b of document.querySelectorAll('#app .quest .choices > button')) {
      const word = b.textContent.replace(/^[A-D]\s*/, '').trim();
      if (!/^[A-Za-z][A-Za-z '’.\-]*$/.test(word) || b.parentElement.classList.contains('uf-say-row')) continue;
      const row = document.createElement('div'); row.className = 'uf-say-row';
      b.replaceWith(row); row.appendChild(b);
      const say = document.createElement('button'); say.type = 'button'; say.className = 'uf-say'; say.textContent = '🔊';
      say.setAttribute('aria-label', '聽發音：' + word); say.onclick = ev => { ev.stopPropagation(); speak(word); };
      row.appendChild(say);
    }
  } catch (error) { console.warn('選項發音失敗', error); }
  return out;
};
(function ufStyles() {
  const style = document.createElement('style');
  style.textContent = '.uf-title{grid-column:1/-1;margin:0}.uf-say-row{display:flex;gap:.4rem;align-items:stretch}.uf-say-row>button:first-child{flex:1}' +
    '.uf-say{min-width:3rem;flex:0 0 auto}';
  document.head.appendChild(style);
})();
