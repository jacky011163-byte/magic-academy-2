'use strict';
// 遇到常錯題型時的大字提醒（家長 12/24：「可以在他練習的顯眼處加大提醒」「提醒應該再~遇到這些時給他」）。
// - 只有正在作答的這一題，題型剛好是最近錯過的，才在題目上方放那一種的提醒句；其他題、各科首頁都不放。
// - 何時出現（家長 2027-01-01：「連錯3次再提醒就好」）：同類題第一次作答連錯 3 次才出現；出現後連對 3 次就消失，
//   之後要再連錯 3 次才回來。只錯一兩次不提醒。
// - 有些題有更具體的句子（TIP_SPECIAL，像被動語態的問句）：那一小類自己連錯 3 次，或它所屬的大類正在提醒時，
//   就放具體的那一句。大類的規則和次數不受影響。
// - 第一次作答送出後就收起來，讓位給提示和解說。不顯示題型名稱、分數或對錯數，只有提醒句。
// - 只讀紀錄，不新增或修改任何存檔欄位，也不影響題目、題數和計分。
// - 要改句子或加題型：只改 TIP_TEXT、TIP_SPECIAL 和下面的分類函式。提醒在作答前出現，句子只能教怎麼想，不能講出答案。

const TIP_STREAK = 3; // 連錯幾次才出現、連對幾次就消失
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

// 更具體的提醒句（家長 2027-01-01）：碰到這一小類題目時，代替大類的句子。
const TIP_SPECIAL = {
  passiveAsk: '先想主詞是不是「被」做，再想問句要把哪個字搬到前面。',
  letMake: '先看是不是「叫誰去做」，再想後面的動詞要不要變。',
  remember: '先想這件事是「還沒做」，還是「已經做過了」。',
  lateOrLittle: '先想問題出在「太少不夠用」，還是「太慢趕不上」。'
};
function tipSpecialEnglish(q, kind) {
  if (!q) return null;
  const stem = String(q[0] || ''), opts = (q[1] || []).map(String), m = q[8] || {};
  if (kind === 'passive') return /^(?:(?:wh\w+|how)\b[^.!?]*?)?_{2,}[^.!]*\?/i.test(stem.trim()) ? 'passiveAsk' : null;
  // 選項要在 let／make 和別的動詞之間挑時不算，免得提醒先透露線索。
  const all = re => re.test(stem) || opts.length > 0 && opts.every(o => re.test(o));
  if (kind === 'form' && /使役|causative/i.test([m.topic, m.skill, m.pool && m.pool.family, q[3]].join(' ')) && all(/\b(?:lets?|makes?|made)\b/i)) return 'letMake';
  if (/\bremember(?:ed|s)?\s+_{2,}/i.test(stem)) return 'remember';
  return null;
}
function tipSpecialChinese(q) {
  const pair = q && q.idiomPair;
  return Array.isArray(pair) && pair.includes('緩不濟急') && pair.includes('杯水車薪') ? 'lateOrLittle' : null;
}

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
  return /跨句|INTEGRATION/.test(sub) ? 'cross' : /主旨|標題|MAIN_IDEA/.test(sub) ? 'main' : /順序/.test(sub) ? 'order' : /詞義|字義/.test(sub) ? 'guess' :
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
  solid: ['表面積與體積', '表面積反推高', '柱體體積', '無蓋盒子容積', '切開多出的面', '切正方體', '堆疊正方體'],
  water: ['水位變化'],
  move: ['相遇追及', '相對速度', '環形跑道', '終點前追上', '船速和水速', '兩列火車過橋', '火車經過月臺'],
  clock: ['時間', '時鐘快慢'],
  profit: ['賺賠', '賺賠反推成本', '賺率和賠率', '同售價一賺一賠'],
  ratio: ['比與比例', '正比', '比例尺', '比例尺大小', '面積單位換算'],
  inverse: ['反比', '速度比', '速度時間反比'],
  work: ['工程', '輪流做工程'],
  average: ['平均', '加入一個數的平均', '目標平均'],
  keep: ['濃度', '年齡'],
  pair: ['聯立方程式', '雞兔', '過與不足'],
  array: ['方陣', '三角形數'],
  count: ['排成一列', '相鄰和不相鄰', '分類搭配', '路徑數', '容斥', '機率', '骰子點數差'],
  part: ['分數應用', '分數除法', '分數連除', '百分比', '百分率和個數', '分數小數比大小'],
  split: ['分數裂項', '分數巧算'],
  back: ['看錯數字反推', '看錯除法', '逆推'],
  segment: ['和差問題', '分數和差', '合買分攤', '人數問題'],
  factor: ['因數', '公因數', '連乘的質因數'],
  decimal: ['小數乘法'],
  ask: ['答題目問的', '面積和邊長', '循環小數', '新運算', '小數提公因數', '圓圈填數', '最多和最少', '規律求和', '數字倒過來', '連續偶數和']
};
function tipKindMath(concept) { return Object.keys(TIP_MATH).find(k => TIP_MATH[k].includes(concept)) || 'ask'; }

// ---- 讀紀錄：每筆 {kind, part, ok, day, time} ----
function tipRowsChinese() {
  return cn40First().map(r => ({kind: tipKindChinese(r.question), special: tipSpecialChinese(r.question), ok: !!r.correct, day: r.day, time: r.time || ''}));
}
function tipRowsEnglish() {
  const out = stEnFirsts().map(e => ({kind: tipKindEnglish(e), special: e.kind === 'w' ? null : tipSpecialEnglish(e.q, tipKindEnglish(e)), part: e.kind === 'w' ? 'words' : 'grammar', ok: !e.wrong, day: e.day, time: e.time || ''}));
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

// ---- 正在提醒的題型：連錯 TIP_STREAK 次打開，連對 TIP_STREAK 次關掉 ----
function tipActive(rows, today) {
  const by = new Map(), out = new Set();
  const list = rows.filter(r => r.day <= today).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  for (const r of list) for (const key of [r.kind, r.special]) {
    if (!key) continue;
    const st = by.get(key) || {ok: null, n: 0};
    if (st.ok === r.ok) st.n++; else { st.ok = r.ok; st.n = 1; }
    by.set(key, st);
    if (st.n >= TIP_STREAK) { if (r.ok) out.delete(key); else out.add(key); }
  }
  return out;
}
function tipTextFor(subject, kind, special, active) {
  if (special && (active.has(special) || active.has(kind))) return TIP_SPECIAL[special];
  return kind && active.has(kind) && TIP_TEXT[subject][kind] || '';
}
// 試做網址在沒有舊紀錄的裝置上打開時，先當作這幾種昨天連錯 3 次，家長才看得到樣子；正式網站不會。
// 試做網址再加 &tiptry=1：有舊紀錄也一樣當作連錯 3 次，並在首頁列出新的提醒句樣子。
const TIP_DEMO = {chinese: ['shape', 'idiom', 'classicRead'], english: ['cloze', 'time', 'detail', 'listen', 'passive', 'form'], math: []};
const TIP_TRY = !!window.TZ_TRIAL && /[?&]tiptry=1(?:&|$)/.test(location.search);
function tipRows(subject) {
  const rows = subject === 'chinese' ? tipRowsChinese() : subject === 'english' ? tipRowsEnglish() : tipRowsMath(), today = date();
  if (!window.TZ_TRIAL || !TIP_TRY && rows.some(r => r.day < today)) return rows;
  const day = new Date(Date.parse(today) - 86400000).toISOString().slice(0, 10);
  const demo = subject === 'math' ? tipDemoMath() : TIP_DEMO[subject];
  return [...demo.flatMap(k => Array.from({length: TIP_STREAK}, () => ({kind: k, ok: false, day, time: '~'}))), ...rows];
}
function tipDemoMath() { const set = mathToday(); return set && set.questions.length ? [tipKindMath(mathConceptOf(set.questions[0]))] : []; }

// ---- 現在這個畫面是不是正在等第一次作答；是的話回傳 {subject, kind, id, spot} ----
const tipFirstOpen = (rows, pos) => !(rows || []).some(r => r && r.q === pos);
function tipNow() {
  if (view === 'quest') {
    const a = S.active;
    if (!a || a.zone === 2 || a.placementTest || String(a.activityKey || '').startsWith('placement') || a.waiting || a.revealed || !tipFirstOpen(a.rows, a.pos)) return null;
    const q = questions(a)[a.pos];
    if (!q || q[5] === 'reading' || q[5] === 'vocab-place') return null;
    const word = a.zone === 1 || ['en', 'zh', 'cloze', 'spell', 'listen', 'pp'].includes(q[5]);
    const kind = tipKindEnglish({q, kind: word ? 'w' : 'g', mode: q[5] || a.mode});
    return {subject: 'english', kind, special: word ? null : tipSpecialEnglish(q, kind), id: a.id + ':' + a.pos, spot: '.question'};
  }
  if (view === 'reading') {
    const r = initCampaign().reading;
    if (!r || r.complete || r.phase !== 'answer' || !(r.pos < 5) || !tipFirstOpen(r.rows, r.pos)) return null;
    const q = r.data.q[r.pos];
    return {subject: 'english', kind: tipKindReading(r.poolReadingDetails?.[r.pos]?.subSkill || q.subSkill || q.tag), id: r.id + ':' + r.pos, spot: '.question'};
  }
  if (view === 'pairRead') {
    const r = pairRun();
    if (!r || r.complete || !r.read || r.rows[r.pos] || r.now && (r.now.end || r.now.wrong !== null)) return null;
    return {subject: 'english', kind: 'cross', id: r.id + ':' + r.pos, spot: '.question'};
  }
  if (view === 'listen') {
    const r = listenCurrent();
    return !r || r.complete || !tipFirstOpen(r.rows, r.pos) ? null : {subject: 'english', kind: 'listen', id: r.id + ':' + r.pos, spot: '.listen-progress'};
  }
  if (view === 'cnQuiz') {
    const r = cnState().active;
    if (!r || r.feedback || r.cn40Scope === 'placement' || !tipFirstOpen(r.rows, r.pos)) return null;
    return {subject: 'chinese', kind: tipKindChinese(r.questions[r.pos]), special: tipSpecialChinese(r.questions[r.pos]), id: r.id + ':' + r.pos, spot: '.question'};
  }
  if (view === 'lab' && typeof mathUi !== 'undefined' && mathUi.set && mathUi.phase === 'ask') {
    const set = mathSet(mathUi.set), q = set && set.questions[mathUi.pos];
    if (!q || (mathRun(set.id)?.rows || []).some(x => x.q === q.id)) return null;
    return {subject: 'math', kind: tipKindMath(mathConceptOf(q)), id: set.id + ':' + q.id, spot: '.question'};
  }
  return null;
}
const tipHtml = text => '<p class="practice-tip" role="note"><span aria-hidden="true">💡</span><b>' + E(text) + '</b></p>';
let tipSeen = {id: '', text: ''}; // 同一題重畫時沿用，不重算也不重捲
function placePracticeTip() {
  document.querySelectorAll('.practice-tip,.practice-tip-try').forEach(el => el.remove());
  const now = tipNow(), app = $('#app');
  if (TIP_TRY && app && view === 'daily') app.insertAdjacentHTML('afterbegin', '<section class="practice-tip-try"><p><b>試做預覽：</b>這次新加的 4 句，正式網站的首頁不會放。</p>' + Object.values(TIP_SPECIAL).map(tipHtml).join('') + '</section>');
  if (!now || !app) { tipSeen = {id: '', text: ''}; return; }
  const id = now.subject + ':' + now.id + ':' + now.kind, fresh = id !== tipSeen.id;
  if (fresh) tipSeen = {id, text: tipTextFor(now.subject, now.kind, now.special, tipActive(tipRows(now.subject), date()))};
  if (!tipSeen.text) return;
  const html = tipHtml(tipSeen.text), spot = app.querySelector(now.spot);
  if (spot) spot.insertAdjacentHTML('beforebegin', html); else app.insertAdjacentHTML('afterbegin', html);
  // 按「下一題」時畫面常停在下面，提醒會在看不到的上方，所以剛進這一題時捲回提醒。
  const el = app.querySelector('.practice-tip');
  if (fresh && el && el.getBoundingClientRect().top < 0) { try { el.scrollIntoView({block: 'start'}); } catch {} }
}

const practiceTipRenderBase = render;
render = function (...args) {
  const out = practiceTipRenderBase(...args);
  try { placePracticeTip(); } catch (error) { console.warn('練習提醒：這次不顯示', error); }
  return out;
};
// 研究院點讀題選項時只重畫 mathScreen()，提醒要留到第一次送出為止。
const practiceTipMathBase = mathScreen;
mathScreen = function (...args) {
  const out = practiceTipMathBase(...args);
  try { placePracticeTip(); } catch (error) { console.warn('練習提醒：這次不顯示', error); }
  return out;
};
try {
  document.head.insertAdjacentHTML('beforeend', '<style>.practice-tip{scroll-margin-top:84px;display:flex;gap:14px;align-items:center;margin:0 0 18px;padding:18px 22px;background:#fff3c4;color:#3a2a00;border:3px solid #e0a100;border-radius:16px;font-size:clamp(26px,4.2vw,38px);line-height:1.4}.practice-tip b{font-weight:800;color:inherit}.practice-tip span{font-size:1.2em;line-height:1}@media print{.practice-tip{display:none}}</style>');
} catch (error) {}
