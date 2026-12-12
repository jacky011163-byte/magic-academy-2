'use strict';
// 定位測驗（第一次能力檢核）— 2026-12-12 家長要求：獨立一格，30 題一次做完，不再每天混 10 題在文法裡。
// 家長的原則：學習是為了知道哪邊有問題、怎麼改善問題和觀念；掌握文法的關鍵要素才是重點。
// 所以做完後依文法類別列出「第一次就答對」與「需要加強」，訂正時照常顯示三步驟解說與一句記法。
// 題目來自題目池中 family 以 place- 開頭的 30 題（15 類各 2 題），排序讓同一類不會連續出現。
const PLACEMENT_KEY = 'placement-test:v1';
const PLACEMENT_TITLE = '定位測驗 30 題：第一次能力檢核';
const PLACEMENT_SHOW_RESULT_DAYS = 3;
const PLACEMENT_LABELS = {
  'present-simple': '現在簡單式與主詞動詞一致', 'present-progressive': '現在進行式', past: '過去簡單式與過去進行式',
  future: '未來式', 'present-perfect': '現在完成式', modal: '助動詞', comparison: '比較級與最高級', pronoun: '代名詞',
  'to-ving': '不定詞與動名詞', 'wh-question': '疑問詞問句', preposition: '介系詞', conjunction: '連接詞',
  passive: '被動語態', quantifier: '數量詞', 'tag-agree': '附加問句與附和句'
};

function placementPool() {
  if (typeof ensureBuiltinPool === 'function') ensureBuiltinPool();
  return S.practicePool || (typeof BUILTIN_PRACTICE_POOL === 'object' ? BUILTIN_PRACTICE_POOL : null);
}
function placementItems(pool = placementPool()) {
  const retired = new Set(pool?.retired || []);
  const items = (pool?.english?.grammar || []).filter(i => /^place-/.test(i.family || '') && !retired.has(i.itemId));
  // 依類別分組，輪流各取一題：第 1 輪 15 類各一題，第 2 輪再各一題。
  const groups = new Map();
  for (const i of items) { const f = i.family; if (!groups.has(f)) groups.set(f, []); groups.get(f).push(i); }
  for (const g of groups.values()) g.sort((a, b) => a.priority - b.priority || String(a.itemId).localeCompare(String(b.itemId)));
  const out = [];
  for (let k = 0; out.length < items.length; k++) for (const g of groups.values()) if (g[k]) out.push(g[k]);
  return out;
}
function placementQuestions() {
  const pool = placementPool();
  return placementItems(pool).map(i => {
    const q = poolGrammarQuestion(i, pool, 'review');
    q[8] = {...q[8], placement: true, placementCategory: i.family.slice(6)};
    return q;
  });
}
function placementInProgress() {
  if (S.active?.activityKey === PLACEMENT_KEY) return S.active;
  return progressStore()[PLACEMENT_KEY] || null;
}
function placementDone() { return S.sessions.findLast(s => s.activityKey === PLACEMENT_KEY && s.complete) || null; }

// 每一類第一次作答的結果：第一次就答對才算會；訂正後答對不算。
function placementSummary(s) {
  const qs = questions(s), cats = new Map();
  qs.forEach((q, i) => {
    const cat = q?.[8]?.placementCategory || '其他', first = s.rows.find(r => r.q === i);
    const c = cats.get(cat) || {cat, total: 0, right: 0};
    c.total++; if (first?.correct === true) c.right++;
    cats.set(cat, c);
  });
  const list = [...cats.values()];
  return {right: list.reduce((n, c) => n + c.right, 0), total: qs.length,
    weak: list.filter(c => c.right < c.total), strong: list.filter(c => c.right === c.total)};
}
const placementLabel = cat => PLACEMENT_LABELS[cat] || cat;

function startPlacementTest() {
  if (placementDone()) { page('daily'); return; }
  let qs = null;
  if (!placementInProgress()) {
    qs = placementQuestions();
    if (!qs.length) { note('定位測驗的題目還沒準備好。'); return; }
  }
  switchStudy(PLACEMENT_KEY, () => {
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 0, pos: 0, rows: [],
      hint: false, revealed: false, waiting: false, activityKey: PLACEMENT_KEY, lessonTitle: PLACEMENT_TITLE,
      placementTest: true, questionSet: structuredClone(qs)};
    page('quest');
  });
}

function placementPanel() {
  const done = placementDone();
  if (done) {
    const days = (Date.parse(date()) - Date.parse(String(done.ended || done.date).slice(0, 10))) / 864e5;
    if (!(days < PLACEMENT_SHOW_RESULT_DAYS)) return '';
    const sum = placementSummary(done);
    return '<section class="panel focus-daily" aria-label="定位測驗結果">' +
      itemHeader('森林學院 · 第一次能力檢核', '文法定位結果', sum.right + ' / ' + sum.total).replace('<small> 項完成</small>', '<small> 第一次就答對</small>') +
      // 家長 12/12 選擇：需要加強的類別點一下就讀那張文法卡（grammar-cards.js）。
      (sum.weak.length ? '<p>需要加強（點一下讀文法卡）：</p><div class="gc-links">' + sum.weak.map(c =>
        btn('📘 ' + placementLabel(c.cat) + ' ' + c.right + '/' + c.total, "openGrammarCard('" + c.cat + "')")).join('') + '</div>' :
        '<p>15 類文法第一次就全部答對。</p>') +
      (sum.strong.length ? '<p class="focus-quiet">已經掌握：' + sum.strong.map(c => E(placementLabel(c.cat))).join('、') + '</p>' : '') +
      '<div class="actions">' + btn('全部文法卡', 'openGrammarCardList()') + '</div></section>';
  }
  const a = placementInProgress(), total = a ? questions(a).length : placementItems().length;
  if (!total) return '';
  const n = a ? new Set(a.rows.filter(r => (r.attempt ?? 1) === 1).map(r => r.q)).size : 0;
  return '<section class="panel focus-daily" aria-label="定位測驗">' +
    itemHeader('森林學院 · 第一次能力檢核', '文法定位測驗', 0).replace(/<strong class="focus-total">.*<\/strong>/, '') +
    '<div class="focus-task-grid">' + itemCard({title: '文法定位', desc: '30題',
      n: Math.min(n, total), max: total, done: false, lap: 0, state: n ? 'current' : 'next', action: 'startPlacementTest()',
      note: ''}) + '</div></section>';
}

const placementBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) { return placementPanel() + placementBeforeEnglishHub(...args); };
