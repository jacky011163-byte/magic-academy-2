'use strict';
// 單字定位測驗（2026-12-12 家長要求：和文法定位一起做進這次更新）。
// 目的跟文法定位一樣：知道哪裡有問題、該加強什麼（家長原話見 CLAUDE.md 第 3 節）。
// 兩部分，一次做完：
//   1. 中級字抽測 40 題：從單字分組表的 2,554 個中級字，依字母順序每隔約 64 個抽 1 個
//      （跳過第 1–6 天已排進每日練習的字與不教的字），看英文選中文，用第一次就答對的比例推算大約認得幾個中級字。
//   2. 部件 15 題：常見字首、字尾。題目給一個拆得開的字和前面熟悉部分的意思，看能不能靠部件猜出整個字。
// 只有第一次作答、沒看提示就答對才算會；訂正後答對不算。
// 這份抽樣只是全部中級字的一小部分；官方字表本身不放進本倉庫。
const VOCAB_PLACEMENT_KEY = 'placement-vocab:v1';
const VOCAB_PLACEMENT_TITLE = '單字定位 55 題：中級字抽測＋字首字尾';
const VOCAB_PLACEMENT_LIST_SIZE = 2554;
const VOCAB_PLACEMENT_VERIFY = {claude: '2026-12-12', check: '2026-12-12'};

// [單字, 正確意思, 三個錯誤選項, 提示例句, 補充（可空）]
const VOCAB_PLACEMENT_WORDS = [
  ['acquire', '取得、學到', ['要求', '回答', '放棄'], 'You can acquire new skills by practicing every day.', ''],
  ['appetite', '食慾、胃口', ['態度', '機會', '習慣'], 'After playing soccer, he had a big appetite.', ''],
  ['avenue', '大街、大道', ['平均', '冒險', '廚房'], 'The museum is on Fifth Avenue.', ''],
  ['blend', '混合', ['彎曲', '借出', '祝福'], 'Blend the milk and bananas to make a drink.', ''],
  ['calculate', '計算', ['收集', '慶祝', '取消'], 'Can you calculate how much the tickets cost?', ''],
  ['chop', '切、劈', ['煮', '嚼', '倒'], 'Mom chopped the onions for dinner.', ''],
  ['communication', '溝通、交流', ['社區', '比賽', '慶祝活動'], 'Good communication helps a team work well.', 'communicate（溝通）＋ -tion → 名詞「溝通」。'],
  ['consult', '請教、諮詢', ['建造', '包含', '消費'], 'You should consult a doctor if the pain gets worse.', ''],
  ['critical', '關鍵的；愛批評的', ['有創意的', '有禮貌的', '好奇的'], 'Sleep is critical for your health.', ''],
  ['depart', '出發、離開', ['到達', '依賴', '部門'], 'The train departs at 8:15.', '小心：department 才是「部門」。'],
  ['discovery', '發現', ['折扣', '疾病', '失望'], 'The discovery of the old map surprised everyone.', 'discover（發現）＋ -y → 名詞「發現」。'],
  ['eager', '渴望的、熱切的', ['生氣的', '害怕的', '提早的'], 'The kids were eager to open their presents.', ''],
  ['ensure', '確保', ['享受', '進入', '擴大'], 'Check your answers to ensure they are correct.', ''],
  ['explosion', '爆炸', ['解釋', '探險', '表情'], 'We heard a loud explosion from the factory.', 'explode（爆炸）→ explosion 名詞。'],
  ['flexible', '有彈性的、可變通的', ['易碎的', '可怕的', '新鮮的'], 'This ruler is flexible, so it will not break.', '-ible＝可以…的。'],
  ['garlic', '大蒜', ['薑', '洋蔥', '青椒'], 'This soup smells of garlic.', ''],
  ['gum', '口香糖', ['糖果', '膠帶', '手套'], 'Please do not chew gum in class.', ''],
  ['horizon', '地平線、水平線', ['地震', '喇叭', '溫度'], 'The sun went down below the horizon.', ''],
  ['indoor', '室內的', ['戶外的', '獨立的', '工業的'], 'We played indoor games because it was raining.', 'in（裡面）＋ door（門）→ 門裡面的、室內的。'],
  ['intruder', '闖入的人', ['介紹的人', '發明家', '旅客'], 'The dog barked at the intruder.', 'intrude（闖入）＋ -er（人）。'],
  ['launch', '發射；推出', ['吃午餐', '洗衣服', '大笑'], 'They will launch the rocket tomorrow.', '小心：lunch 才是午餐。'],
  ['loop', '圈、環', ['洞', '階梯', '屋頂'], 'Tie the string into a loop.', ''],
  ['memorial', '紀念碑；紀念的', ['記憶力', '會員', '菜單'], 'There is a memorial to the famous poet in the park.', ''],
  ['mountainous', '多山的', ['山頂', '爬山的人', '山洞'], 'Taiwan is a mountainous island.', 'mountain（山）＋ -ous（有…性質的）。'],
  ['oak', '橡樹', ['松樹', '竹子', '柳樹'], 'There is a big oak tree in our yard.', ''],
  ['owe', '欠（錢、人情）', ['擁有', '允許', '欣賞'], 'I owe you ten dollars.', ''],
  ['permit', '允許；許可證', ['表演', '堅持', '說服'], 'Dogs are not permitted in the store.', ''],
  ['poster', '海報', ['郵差', '郵票', '姿勢'], 'She put a poster of her favorite singer on the wall.', ''],
  ['protest', '抗議', ['保護', '證明', '承諾'], 'The students protested against the new rule.', ''],
  ['recovery', '恢復、康復', ['錄音', '推薦', '發現'], 'Grandpa made a quick recovery after he got sick.', 'recover（恢復）＋ -y → 名詞。'],
  ['resign', '辭職', ['設計', '簽名', '抵抗'], 'He resigned from his job last month.', '這個字不能照 re＋sign 猜意思，要整字記。'],
  ['sadden', '使…難過', ['很安全的', '突然地', '坐下來'], 'The sad news saddened everyone.', 'sad（難過的）＋ -en（使…）。'],
  ['shady', '陰涼的、有樹蔭的', ['淺的', '閃亮的', '害羞的'], 'Let us sit in a shady place under the tree.', 'shade（陰涼處）＋ -y（有…的）。'],
  ['sociable', '喜歡交朋友的', ['社會的', '合適的', '可靠的'], 'Amy is sociable and makes friends easily.', '小心：social 才是「社會的」。'],
  ['steel', '鋼', ['偷', '蒸氣', '台階'], 'The bridge is made of steel.', '小心：steal（偷）唸法一樣，拼法不同。'],
  ['surround', '包圍、圍繞', ['投降', '調查', '驚訝'], 'Tall trees surround the lake.', ''],
  ['therapy', '治療', ['理論', '主題', '劇院'], 'She goes to therapy for her back pain.', ''],
  ['troublesome', '麻煩的、令人困擾的', ['有用的', '有趣的', '安靜的'], 'The broken printer is troublesome.', 'trouble（麻煩）＋ -some（有…的）。'],
  ['violet', '紫羅蘭；紫色', ['小提琴', '花瓶', '玫瑰'], 'She painted the door violet.', ''],
  ['wit', '機智、風趣', ['女巫', '證人', '願望'], 'His wit made everyone laugh.', '']
];

// [部件, 題目的字, 拆法（給熟悉部分的意思）, 正確意思, 三個錯誤選項, 部件的意思, 同組例子]
const VOCAB_PLACEMENT_PARTS = [
  ['-ful', 'playful', 'play（玩）＋ -ful', '愛玩的、調皮的', ['不愛玩的', '玩家', '玩具'], '-ful＝充滿…的、有…的', 'helpful、colorful、careful'],
  ['-less', 'sleepless', 'sleep（睡）＋ -less', '睡不著的', ['很好睡的', '睡過頭的', '想睡的'], '-less＝沒有…的', 'careless、homeless、useless'],
  ['-ness', 'darkness', 'dark（暗的）＋ -ness', '黑暗', ['變暗', '暗暗地', '不暗的'], '-ness＝把形容詞變成名詞（…的狀態）', 'kindness、illness、happiness'],
  ['-y', 'windy', 'wind（風）＋ -y', '風很大的', ['沒有風的', '吹風機', '風向'], '-y＝有…的、帶有…的', 'rainy、sunny、salty'],
  ['-ly', 'quietly', 'quiet（安靜的）＋ -ly', '安靜地', ['安靜', '不安靜的', '變安靜'], '-ly＝加在形容詞後面，變成「…地」', 'slowly、carefully、loudly'],
  ['-er', 'farmer', 'farm（農場）＋ -er', '農夫', ['農場的', '種田', '農作物'], '-er／-or＝做這件事的人', 'teacher、singer、visitor'],
  ['-ment', 'enjoyment', 'enjoy（享受）＋ -ment', '樂趣、享受', ['享受地', '不享受', '享受的人'], '-ment＝把動詞變成名詞（事情或結果）', 'payment、agreement、movement'],
  ['-able', 'washable', 'wash（洗）＋ -able', '可以洗的', ['洗過的', '洗衣服的人', '不能洗的'], '-able／-ible＝可以…的', 'readable、comfortable、flexible'],
  ['-en', 'widen', 'wide（寬的）＋ -en', '把…變寬', ['寬度', '很寬地', '不寬的'], '-en＝使…變成', 'shorten、darken、sadden'],
  ['-tion', 'invention', 'invent（發明）＋ -tion', '發明出來的東西', ['發明家', '能發明的', '重新發明'], '-tion／-sion＝把動詞變成名詞（動作或結果）', 'action、education、explosion'],
  ['un-', 'unlock', 'un- ＋ lock（鎖上）', '打開鎖', ['鎖得更緊', '鎖匠', '鎖錯'], 'un-＝不、相反的動作', 'unhappy、unusual、untie'],
  ['dis-', 'dishonest', 'dis- ＋ honest（誠實的）', '不誠實的', ['很誠實的', '誠實地', '誠實'], 'dis-＝不、相反', 'dislike、disagree、disappear'],
  ['re-', 'retell', 're- ＋ tell（說）', '再說一次', ['說錯', '先說', '不說'], 're-＝再、重新', 'rewrite、rebuild、replay'],
  ['mis-', 'misread', 'mis- ＋ read（讀）', '讀錯', ['再讀一次', '先讀', '讀很多'], 'mis-＝錯誤地', 'misspell、misunderstand、mislead'],
  ['pre-', 'prepay', 'pre- ＋ pay（付錢）', '事先付錢', ['付錯錢', '不付錢', '再付一次'], 'pre-＝在…之前、事先', 'preview、preschool、pretest']
];

function vocabPlacementShuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function vocabPlacementQuestions() {
  const words = VOCAB_PLACEMENT_WORDS.map(([w, zh, wrong, ex, extra]) => {
    const q = ['單字定位：' + w + ' 的意思是？', vocabPlacementShuffle([zh, ...wrong]), zh,
      w + '＝' + zh + '。例句：' + ex + (extra ? ' ' + extra : ''), undefined, 'vocab-place'];
    q[8] = {placementVocab: true, placementCategory: 'sample', word: w, hint: '看看例句：' + ex, verify: VOCAB_PLACEMENT_VERIFY};
    return q;
  });
  const parts = VOCAB_PLACEMENT_PARTS.map(([part, w, split, zh, wrong, rule, family]) => {
    const q = ['字首字尾：' + w + ' ＝ ' + split + '，意思是？', vocabPlacementShuffle([zh, ...wrong]), zh,
      rule + '。' + split + ' → ' + w + '＝' + zh + '。同組的字：' + family + '。', undefined, 'vocab-place'];
    q[8] = {placementVocab: true, placementCategory: 'part', part, word: w,
      hint: '想一想 ' + part + ' 平常出現在哪些字：' + family + '。', verify: VOCAB_PLACEMENT_VERIFY};
    return q;
  });
  return [...words, ...parts];
}
function vocabPlacementInProgress() {
  if (S.active?.activityKey === VOCAB_PLACEMENT_KEY) return S.active;
  return progressStore()[VOCAB_PLACEMENT_KEY] || null;
}
function vocabPlacementDone() { return S.sessions.findLast(s => s.activityKey === VOCAB_PLACEMENT_KEY && s.complete) || null; }

// 第一次作答、沒看提示就答對才算會。
function vocabPlacementSummary(s) {
  const qs = questions(s), firstOk = i => { const r = s.rows.find(r => r.q === i); return r?.correct === true && (r.help || 'none') === 'none'; };
  let sampleRight = 0, sampleTotal = 0;
  const partsKnown = [], partsWeak = [];
  qs.forEach((q, i) => {
    const m = q?.[8] || {};
    if (m.placementCategory === 'sample') { sampleTotal++; if (firstOk(i)) sampleRight++; }
    else if (m.placementCategory === 'part') (firstOk(i) ? partsKnown : partsWeak).push(m.part);
  });
  const p = sampleTotal ? sampleRight / sampleTotal : 0;
  const estimate = Math.round(p * VOCAB_PLACEMENT_LIST_SIZE / 10) * 10;
  // 抽 40 字的推算誤差（約 95% 範圍），取到 50。
  const margin = sampleTotal ? Math.max(50, Math.round(1.96 * Math.sqrt(p * (1 - p) / sampleTotal) * VOCAB_PLACEMENT_LIST_SIZE / 50) * 50) : 0;
  return {sampleRight, sampleTotal, estimate, margin, partsKnown, partsWeak};
}

function startVocabPlacement() {
  if (vocabPlacementDone()) { page('daily'); return; }
  const qs = vocabPlacementInProgress() ? null : vocabPlacementQuestions();
  switchStudy(VOCAB_PLACEMENT_KEY, () => {
    S.active = {id: crypto.randomUUID(), date: date(), started: new Date().toISOString(), zone: 0, pos: 0, rows: [],
      hint: false, revealed: false, waiting: false, activityKey: VOCAB_PLACEMENT_KEY, lessonTitle: VOCAB_PLACEMENT_TITLE,
      placementTest: true, questionSet: structuredClone(qs)};
    page('quest');
  });
}

function vocabPlacementPanel() {
  const done = vocabPlacementDone();
  // 單字定位結果只給家長看（家長 12/16），見檔案最後的「家長管理」區塊。
  if (done) return '';
  return vocabPlacementTestPanel();
}

function vocabPlacementResultPanel(done) {
  {
    const sum = vocabPlacementSummary(done);
    return '<section class="panel" aria-label="單字定位結果">' +
      '<h2>英文單字定位結果（抽測字答對 ' + sum.sampleRight + ' / ' + sum.sampleTotal + '）</h2>' +
      '<p>推算認得的中級字：大約 ' + sum.estimate.toLocaleString('en-US') + ' 個（全部 ' + VOCAB_PLACEMENT_LIST_SIZE.toLocaleString('en-US') +
        ' 個，抽 40 字推算，可能差上下 ' + sum.margin + ' 個）。</p>' +
      '<p>' + (sum.partsWeak.length ? '字首字尾還要學：' + sum.partsWeak.map(E).join('、') : '15 個字首字尾第一次就全部答對。') + '</p>' +
      (sum.partsKnown.length ? '<p class="focus-quiet">已經會用：' + sum.partsKnown.map(E).join('、') + '</p>' : '') +
      '</section>';
  }
}

function vocabPlacementTestPanel() {
  const a = vocabPlacementInProgress(), total = a ? questions(a).length : VOCAB_PLACEMENT_WORDS.length + VOCAB_PLACEMENT_PARTS.length;
  const n = a ? new Set(a.rows.filter(r => (r.attempt ?? 1) === 1).map(r => r.q)).size : 0;
  return '<section class="panel focus-daily" aria-label="單字定位測驗">' +
    itemHeader('森林學院 · 第一次能力檢核', '單字定位測驗', 0).replace(/<strong class="focus-total">.*<\/strong>/, '') +
    '<div class="focus-task-grid">' + itemCard({title: '單字定位', desc: '55題',
      n: Math.min(n, total), max: total, done: false, lap: 0, state: n ? 'current' : 'next', action: 'startVocabPlacement()',
      note: ''}) + '</div></section>';
}

// 答錯時的教學：單字定位不是文法題，不套文法小幫手。
const vocabPlacementBaseHelper = examHelper;
examHelper = function (explain, expected, q = null, row = null) {
  const m = q?.[8];
  if (!m?.placementVocab) return vocabPlacementBaseHelper(explain, expected, q, row);
  return '<aside class="panel grammar-helper" aria-label="單字小幫手教學"><div class="grammar-helper-heading">' + helperSprite() +
    '<div><span class="grammar-helper-eyebrow">森林小幫手 · 認識這個字</span><h2>' + E(m.word) + '</h2><p>' +
    (m.placementCategory === 'part' ? '字首字尾：' + E(m.part) : '中級字抽測') + '</p></div></div>' +
    '<p>' + E(explain) + '</p>' +
    '<p>你剛才選：<b>' + E(row?.answer ?? '') + '</b>　本題答案：<b>' + E(expected) + '</b></p>' +
    '<p class="grammar-helper-footer">看懂後再選一次。原來的錯誤會保留，訂正後答對不算進推算。</p></aside>';
};

// 題目下方的回饋：提示只給例句或同組例子，不直接給答案。
const vocabPlacementBaseQuest = quest;
quest = function (...args) {
  const out = vocabPlacementBaseQuest.apply(this, args);
  const a = S.active, q = a && questions(a)[a.pos], m = q?.[8];
  const fb = m?.placementVocab && document.querySelector('#app .quest .feedback');
  if (!fb) return out;
  const last = a.rows.at(-1);
  if (!a.waiting) fb.innerHTML = '<b>提示</b><br>' + E(m.hint);
  else if (last?.correct) fb.innerHTML = '<b>✓ 答對了！</b><br>' + E(q[3]);
  else fb.innerHTML = '<b>一起修復：正確答案是 ' + E(q[2]) + '</b>';
  return out;
};

const vocabPlacementBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = vocabPlacementBeforeEnglishHub(...args), panel = vocabPlacementPanel();
  // 放在文法定位測驗那一格的後面；沒有文法定位那一格時放最上面。
  const marker = html.match(/<section class="panel focus-daily" aria-label="定位測驗(結果)?">[\s\S]*?<\/section>/);
  return marker ? html.replace(marker[0], marker[0] + panel) : panel + html;
};

// 英文定位結果只給家長看（家長 12/16）：文法與單字定位結果不放在孩子的英文首頁，改放在「家長管理」頁。
// 定位資料照常保存，照常影響出題。
const enPlacementBeforeRender = render;
render = function (...args) {
  enPlacementBeforeRender(...args);
  if (view !== 'archive') return;
  const head = document.querySelector('#app')?.firstElementChild;
  if (!head) return;
  let html = '';
  try { const d = placementDone(); if (d) html += placementResultPanel(d); } catch (e) {}
  try { const d = vocabPlacementDone(); if (d) html += vocabPlacementResultPanel(d); } catch (e) {}
  if (html) head.insertAdjacentHTML('afterend', html);
};
