'use strict';
// 練習前大字提醒（家長 12/24：「可以在他練習的顯眼處加大提醒」）。
// - 國文、英文、數學各自的首頁，以及每一回合的第一題（作答前）放一句大字提醒；一次只放一句，第二題起不再出現。
// - 依這台裝置上最近兩週的第一次作答挑題型：越近的錯題比重越大，答錯比例高的優先；最近 3 次都答對的題型不再提醒。
//   最近沒有答錯就不顯示。不顯示題型名稱、分數或對錯數，只有提醒句。
// - 只讀紀錄，不新增或修改任何存檔欄位，也不影響題目、題數和計分。
// - 要改句子或加題型：只改 TIP_TEXT 和下面三個分類函式。

const TIP_DAYS = 15; // 要涵蓋滿 14 天的回測
const TIP_TEXT = {
  chinese: {
    shape: '先唸讀音，再想整個詞的意思，選對字。',
    sound: '先想這個字在句子裡的意思，再選讀音。',
    meaning: '把字放回句子裡，換成白話說說看通不通。',
    idiom: '先圈出句子的關鍵詞，再選意思合的成語。',
    classic: '先找出這個字在句子裡當什麼用，再換成白話。',
    classicRead: '讀古文，先找出人物，再想誰做了什麼事。',
    xuzi: '把虛字換成白話唸一遍，句子通順才對。',
    read: '先看題目問什麼，再回文章找到那一句。',
    long: '先想這一段在說什麼，再想作者為什麼這樣寫。',
    修辭: '先找關鍵字：是在比喻，還是把東西當成人來寫？',
    標點: '先看句子在做什麼：引用、列舉，還是在問問題？',
    六書: '先看字形像不像圖，再看各部分表示意思還是聲音。',
    題辭: '先看送給誰、什麼場合，再選題辭。',
    書信: '先分清楚對方是長輩、平輩還是晚輩。',
    人物典故: '先想故事裡的主角做了什麼事，再選答案。',
    season: '先找出季節或時間的線索，再選答案。'
  },
  english: {
    cross: '用題目的關鍵字找齊兩句，再選答案。',
    main: '先想整篇都在說什麼，再選答案。',
    order: '先找出每件事的時間，排好先後再選。',
    detail: '用題目的關鍵字找到那一句，再選答案。',
    infer: '先找到線索的句子，再想它代表什麼。',
    guess: '不認識的字，先看它前後的句子來猜。',
    time: '先圈出時間字，再決定動詞怎麼變。',
    perfect: '看到 since、for、never、yet，先想 have / has。',
    passive: '先想主詞是自己做，還是「被」做。',
    agree: '先看是一個還是很多，再選動詞。',
    either: '先看前一句是肯定還是否定，再選答案。',
    tag: '先圈出前句的主詞和動詞，再接問句。',
    form: '先看空格前面的動詞，再想後面接哪一種。',
    amount: '先看後面的名詞能不能數，再選答案。',
    emotion: '人的感受用 -ed，讓人有這種感受的用 -ing。',
    compare: '先看是兩個比，還是一群裡面最…的。',
    prep: '先看空格前後的字，想想它們常和哪個字一起用。',
    grammar: '先圈出句子裡的線索字，再選答案。',
    spell: '先慢慢唸出來，分成幾小段再拼。',
    pp: '先把動詞三個樣子一起唸一遍，再寫答案。',
    word: '先想這個字在哪個句子看過，再想意思。',
    cloze: '先把整句讀完，想想空格是什麼意思再選。',
    listen: '先看選項，想想會聽到什麼，再開始聽。'
  },
  math: {
    cut: '先圈出剪掉的形狀和尺寸，再計算。',
    figure: '先把圖畫出來，標上知道的數字，再計算。',
    solid: '先看題目問表面積還是體積，再想要算哪些數字。',
    water: '先看東西有沒有全部沉進水裡，再想水上升多少。',
    move: '先畫線段圖，標出誰從哪裡出發、走了多久。',
    clock: '先畫出時鐘，記得時針也會跟著走。',
    profit: '先分清楚成本、定價、售價，再列式。',
    ratio: '先把單位換成一樣，再寫成比。',
    inverse: '先看兩個量相乘是不是固定不變，再判斷。',
    work: '先把整件工作當成 1，算每人一天做多少。',
    average: '先用「平均 × 個數」算出總和。',
    keep: '先找出哪一個量沒有變。',
    pair: '先把兩個條件排在一起，比一比差在哪裡。',
    array: '先畫出最外面一圈，四個角不要重複算。',
    count: '先照順序一個一個列，不漏掉也不重複。',
    part: '先問「是誰的幾分之幾」，再列式。',
    split: '先把每一項拆開寫，看看哪些會抵消。',
    back: '從最後的結果倒著想：加變減，乘變除。',
    segment: '先畫線段圖，看誰比誰多、多多少。',
    factor: '先把數字拆成質因數，再看題目要什麼。',
    decimal: '先估一估答案大約多少，再算小數點。',
    ask: '圈出題目問的是什麼，寫答案前再看一次。'
  }
};

// ---- 分類：把一筆第一次作答對到一種提醒；分不出來回傳 null（數學、文法有通用句） ----
function tipKindChinese(q) {
  if (!q) return null;
  const skill = String(q.skill || '');
  if (q.passageId) {
    if (/虛字/.test(skill) || q.cnMixKind === 'xuzi') return 'xuzi';
    if (q.cnMixKind === 'classic' || /文言/.test(skill)) return 'classicRead';
    return q.cnMixKind === 'app' || q.cnMixKind === 'appx' || /賞析/.test(skill) ? 'long' : 'read';
  }
  const cat = stCnCat(q);
  if (cat) return TIP_TEXT.chinese[cat] ? cat : null;
  if (/時辰|節氣|季節|曆法|月份/.test(skill)) return 'season';
  return null;
}
function tipKindReading(sub) {
  sub = String(sub || '');
  return /跨句/.test(sub) ? 'cross' : /主旨|標題/.test(sub) ? 'main' : /順序/.test(sub) ? 'order' : /詞義|字義/.test(sub) ? 'guess' :
    /推論|因果|目的/.test(sub) ? 'infer' : 'detail';
}
function tipKindEnglish(e) {
  if (e.kind === 'w') return e.mode === 'spell' ? 'spell' : e.mode === 'pp' ? 'pp' : e.mode === 'cloze' ? 'cloze' : e.mode === 'listen' ? 'listen' : 'word';
  const q = e.q || [], m = q[8] || {}, id = [m.topic, m.skill, m.pool && m.pool.family, m.topic ? '' : q[3]].filter(Boolean).join(' '), key = teacherKeyFor(q, null);
  if (/附加問句|-tag-/.test(id)) return 'tag';
  if (/附和|-agree-(?:either|neither|invert|end|hasto)/.test(id)) return 'either';
  if (/被動|passive/.test(id)) return 'passive';
  if (/完成式|have gone|have been|never|since|\byet\b|perfect|unit:34:(?!past|when)|過去分詞/i.test(id)) return 'perfect';
  if (/情緒|emotion/.test(id) || key === 'emotion') return 'emotion';
  if (/使役|感官|causative|sensory|動名詞|不定詞|原形|V-ing|help|spend|花費|花時間|take[s]?＋|gerund|verb-pattern|like-to/i.test(id) && !/didn.t/.test(id)) return 'form';
  if (/比較|最高級|comparative|comparison|than/i.test(id)) return 'compare';
  if (/單數|複數|There (?:is|was|were|are)|There＋be|either A or B|each of|every|Every|agreement|主詞動詞|there-be/.test(id)) return 'agree';
  if (/可數|數量|How much|how many|some.any|amount|countability|quantity/i.test(id) || key === 'how-much-many' || key === 'some-any') return 'amount';
  if (/過去|進行式|時態|didn.t|昨天|last |ago|tense|when-did/i.test(id)) return 'time';
  if (/介系詞|prep|with|known for|交通|transport|日期用/i.test(id)) return 'prep';
  return 'grammar';
}
const TIP_MATH = {
  cut: ['剪掉後的面積'],
  figure: ['多邊形內角和', '四邊形性質', '三角形三邊', '斜邊估算', '邊長比和面積比', '放大縮小圖', '頂點邊面'],
  solid: ['表面積與體積', '表面積反推高', '柱體體積', '無蓋盒子容積', '切開多出的面', '切正方體'],
  water: ['水位變化'],
  move: ['相遇追及', '相對速度', '環形跑道', '終點前追上', '船速和水速'],
  clock: ['時間', '時鐘快慢'],
  profit: ['賺賠', '賺賠反推成本', '賺率和賠率', '同售價一賺一賠'],
  ratio: ['比與比例', '正比', '比例尺', '比例尺大小', '面積單位換算'],
  inverse: ['反比', '速度比', '速度時間反比'],
  work: ['工程', '輪流做工程'],
  average: ['平均', '加入一個數的平均'],
  keep: ['濃度', '年齡'],
  pair: ['聯立方程式', '雞兔', '過與不足'],
  array: ['方陣', '三角形數'],
  count: ['排成一列', '相鄰和不相鄰', '分類搭配', '路徑數', '容斥', '機率'],
  part: ['分數應用', '分數除法', '分數連除', '百分比', '百分率和個數', '分數小數比大小'],
  split: ['分數裂項', '分數巧算'],
  back: ['看錯數字反推', '看錯除法', '逆推'],
  segment: ['和差問題', '分數和差', '合買分攤', '人數問題'],
  factor: ['因數', '公因數', '連乘的質因數'],
  decimal: ['小數乘法'],
  ask: ['答題目問的']
};
function tipKindMath(concept) { return Object.keys(TIP_MATH).find(k => TIP_MATH[k].includes(concept)) || 'ask'; }

// ---- 讀紀錄：每筆 {kind, part, ok, day, time} ----
function tipRowsChinese() {
  return cn40First().map(r => ({kind: tipKindChinese(r.question), ok: !!r.correct, day: r.day, time: r.time || ''}));
}
function tipRowsEnglish() {
  const out = stEnFirsts().map(e => ({kind: tipKindEnglish(e), part: e.kind === 'w' ? 'words' : 'grammar', ok: !e.wrong, day: e.day, time: e.time || ''}));
  const c = initCampaign(), seen = new Set();
  for (const r of [...(c.readings || []), c.reading]) {
    if (!r || seen.has(r.id)) continue; seen.add(r.id);
    const pos = new Set();
    for (const x of r.rows || []) {
      if (pos.has(x.q)) continue; pos.add(x.q);
      out.push({kind: tipKindReading(x.subSkill || x.family), part: 'read', ok: !!x.correct, day: r.date, time: x.time || ''});
    }
  }
  for (const run of (S.pairRead && S.pairRead.runs) || []) for (const x of run.rows || []) out.push({kind: 'cross', part: 'read', ok: !!x.correct, day: run.day, time: x.time || ''});
  for (const r of (S.geptListening && S.geptListening.runs) || [])
    for (const x of r.rows || []) if (x.attempt === 1) out.push({kind: 'listen', part: 'listen', ok: !!x.correct, day: r.day, time: x.time || ''});
  return out;
}
function tipRowsMath() {
  return mathFirstRows().map(r => ({kind: tipKindMath(r.concept), ok: !!r.correct, day: r.day, time: r.time || ''}));
}

// ---- 挑一種：最近一個練習日算 1，往前每個練習日減半（停一天不練不影響），再看答錯比例；只有一兩題時不會一次就衝到最前面 ----
function tipPick(rows, today) {
  const t0 = Date.parse(today), by = new Map();
  rows = rows.filter(r => { const ago = (t0 - Date.parse(r.day)) / 86400000; return ago >= 0 && ago < TIP_DAYS; });
  const days = [...new Set(rows.map(r => r.day))].sort().reverse();
  for (const r of rows) {
    if (!r.kind) continue;
    const w = Math.pow(0.5, days.indexOf(r.day)), x = by.get(r.kind) || {all: 0, miss: 0, rows: []};
    x.all += w; if (!r.ok) x.miss += w; x.rows.push(r); by.set(r.kind, x);
  }
  let best = null;
  for (const [kind, x] of by) {
    if (!x.miss) continue;
    const last = x.rows.slice().sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time)).slice(-3);
    if (last.length === 3 && last.every(r => r.ok)) continue;
    const score = x.miss / (x.all + 2);
    if (!best || score > best.score) best = {kind, score};
  }
  return best && best.kind;
}
function tipMathToday() {
  const set = mathUi.set ? mathSet(mathUi.set) : mathToday();
  return set ? set.questions.map(q => tipKindMath(mathConceptOf(q))) : [];
}
function practiceTip(subject, part) {
  let rows = subject === 'chinese' ? tipRowsChinese() : subject === 'english' ? tipRowsEnglish() : tipRowsMath();
  if (part) rows = rows.filter(r => part === 'pair' ? r.kind === 'cross' : r.part === part); // 跨句短文只看跨句題
  let kind = tipPick(rows, date());
  if (subject === 'math' && kind) { // 數學只提醒今天這組真的會遇到的題型；都沒有就用通用句
    const now = tipMathToday();
    kind = tipPick(rows.map(r => now.includes(r.kind) ? r : {...r, kind: null}), date()) || 'ask';
  }
  // 試做網址在沒有近期錯題的裝置上打開時，先放示範句，家長才看得到樣子；正式網站不會。
  if (!kind && window.TZ_TRIAL) kind = {chinese: 'shape', english: {words: 'spell', grammar: 'grammar', listen: 'listen'}[part] || 'cross', math: tipMathToday()[0] || 'cut'}[subject];
  return (kind && TIP_TEXT[subject][kind]) || '';
}

// ---- 現在這個畫面要不要放提醒 ----
function tipWhere() {
  if (view === 'daily') return ['english'];
  if (view === 'middleEarth' || view === 'cnDaily') return ['chinese'];
  if (view === 'lab') {
    if (typeof mathUi === 'undefined' || !mathUi.set) return ['math'];
    const run = mathRun(mathUi.set);
    return mathUi.phase === 'ask' && !(run && run.rows.length) ? ['math'] : null;
  }
  if (view === 'quest') {
    const a = S.active;
    if (!a || a.rows.length || a.pos || a.placementTest) return null;
    return ['english', a.zone === 1 ? 'words' : 'grammar'];
  }
  if (view === 'reading') { const r = initCampaign().reading; return r && !r.complete && !r.rows.length ? ['english', 'read'] : null; }
  if (view === 'pairRead') { const r = pairRun(); return r && !r.complete && !r.rows.length ? ['english', 'pair'] : null; }
  if (view === 'listen') { const r = listenCurrent(); return r && !r.rows.length ? ['english', 'listen'] : null; }
  if (view === 'cnQuiz') { const r = cnState().active; return r && !r.rows.length && !r.pos && r.cn40Scope !== 'placement' ? ['chinese'] : null; }
  return null;
}
let tipOnQuestion = false; // 這一回的第一題是不是已經顯示過提醒（只在剛進去時捲到最上面一次）
function placePracticeTip() {
  document.querySelectorAll('.practice-tip').forEach(el => el.remove());
  const at = tipWhere(), app = $('#app');
  const text = at && app ? practiceTip(...at) : '', question = !!text && !['daily', 'middleEarth', 'cnDaily'].includes(view) && !(view === 'lab' && !mathUi.set);
  // 從首頁往下捲再按「開始」時，新畫面會停在中間，提醒就看不到，所以剛進第一題時捲回最上面。
  const enter = question && !tipOnQuestion;
  tipOnQuestion = question;
  if (!text) return;
  app.insertAdjacentHTML('afterbegin', '<p class="practice-tip" role="note"><span aria-hidden="true">💡</span><b>' + E(text) + '</b></p>');
  if (enter) { try { scrollTo(0, 0); } catch {} }
}

const practiceTipRenderBase = render;
render = function (...args) {
  const out = practiceTipRenderBase(...args);
  try { placePracticeTip(); } catch (error) { console.warn('練習提醒：這次不顯示', error); }
  return out;
};
// 研究院點讀題選項時只重畫 mathScreen()，提醒要留到第一題送出為止。
const practiceTipMathBase = mathScreen;
mathScreen = function (...args) {
  const out = practiceTipMathBase(...args);
  try { placePracticeTip(); } catch (error) { console.warn('練習提醒：這次不顯示', error); }
  return out;
};
try {
  document.head.insertAdjacentHTML('beforeend', '<style>.practice-tip{display:flex;gap:14px;align-items:center;margin:0 0 18px;padding:18px 22px;background:#fff3c4;color:#3a2a00;border:3px solid #e0a100;border-radius:16px;font-size:clamp(26px,4.2vw,38px);line-height:1.4}.practice-tip b{font-weight:800;color:inherit}.practice-tip span{font-size:1.2em;line-height:1}@media print{.practice-tip{display:none}}</style>');
} catch (error) {}
