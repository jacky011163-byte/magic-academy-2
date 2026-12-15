'use strict';
// 拆字教學（2026-12-12 家長同意）：英檢中級字照單字分組表的順序，一次學一組共用同一個部件的字。
// 作答後（不在作答前，免得直接透露答案）在回饋裡加「🧩 拆一拆」：
//   - 每一回第一次遇到某一組的字時，先給這組的部件卡：部件的意思和同組的字。
//   - 每個分組字：基礎字＋部件 → 整個字的意思；意思和字面不同的字特別標出來。
//   - 整字記的字答錯時，提醒這個字拆不開，用例句記。
// 新的一批英檢中級字加進題目池時，要在這裡補上它們的拆法（不放官方字表本身）。
const WORD_PART_GROUPS = {
  ful: {part: '-ful', rule: '充滿…的、有…的（多半是形容詞）', words: 'meaningful、handful、helpful、careful'},
  less: {part: '-less', rule: '沒有…的', words: 'useless、regardless、careless'},
  ness: {part: '-ness', rule: '把形容詞變成名詞（…的性質）', words: 'goodness、illness、kindness、happiness、darkness'},
  y: {part: '-y', rule: '加在名詞或動詞後面，變成「有…的」', words: 'guilty、mighty、scary、wealthy、worthy'},
  ly: {part: '-ly', rule: '加在形容詞後面變成「…地」；少數字意思會變，要特別記', words: 'exactly、fully、highly、lately'},
  un: {part: 'un-', prefix: true, rule: '放在字前面，意思變成「不…；相反」', words: 'unhappy、unlock'},
  dis: {part: 'dis-', prefix: true, rule: '放在字前面，意思變成「不…；相反」', words: 'dislike、disagree'},
  mis: {part: 'mis-', prefix: true, rule: '放在字前面，意思變成「錯誤地…」', words: 'mistake、misunderstand'},
  person: {part: '-er／-or／-ee', rule: '-er、-or＝做這件事的人；-ee＝被…的人', words: 'consumer、editor、founder、employee'}
};
// 單字 → [組別, 基礎字（意思）, 整個字的意思, 補充]；組別 whole＝整字記。
const WORD_PARTS = {
  goodness: ['ness', 'good（好的）', '善良；（感嘆）天哪', ''],
  handful: ['ful', 'hand（手）', '一把；少數', '一手抓得到的量，所以是「一把」。'],
  illness: ['ness', 'ill（生病的）', '疾病', ''],
  kindness: ['ness', 'kind（親切的）', '仁慈；好心', ''],
  meaningful: ['ful', 'meaning（意義）', '有意義的', ''],
  happiness: ['ness', 'happy（快樂的）', '快樂；幸福', '拼法：happy 的 y 要改成 i 再加 ness。'],
  darkness: ['ness', 'dark（黑暗的）', '黑暗', ''],
  careful: ['ful', 'care（小心）', '小心的', '-ful 只有一個 l。'],
  helpful: ['ful', 'help（幫助）', '有幫助的', '-ful 只有一個 l。'],
  unhappy: ['un', 'happy（快樂的）', '不快樂的', ''],
  unlock: ['un', 'lock（鎖上）', '打開（鎖）', 'un- 加在動詞前面是「做相反的動作」。'],
  dislike: ['dis', 'like（喜歡）', '不喜歡', ''],
  disagree: ['dis', 'agree（同意）', '不同意', ''],
  mistake: ['mis', 'take（拿）', '錯誤', '拿錯了，就是「錯誤」。'],
  misunderstand: ['mis', 'understand（了解）', '誤會；誤解', ''],
  regardless: ['less', 'regard（考慮）', '不管；無論如何', '常用 regardless of…（不管…）。'],
  useless: ['less', 'use（用處）', '沒用的', ''],
  guilty: ['y', 'guilt（罪過、內疚）', '內疚的；有罪的', ''],
  mighty: ['y', 'might（力量）', '強大的', 'might 也有「可能」的意思，這裡是「力量」。'],
  scary: ['y', 'scare（嚇）', '可怕的', '拼法：scare 去掉 e 再加 y。'],
  wealthy: ['y', 'wealth（財富）', '富有的', ''],
  worthy: ['y', 'worth（價值）', '值得的；配得上的', ''],
  exactly: ['ly', 'exact（精確的）', '確切地；正是', ''],
  fully: ['ly', 'full（滿的）', '完全地', '拼法：full＋ly 寫成 fully，少一個 l。'],
  highly: ['ly', 'high（高的）', '非常；高度地', '意思有變：不是「高高地」。'],
  honestly: ['ly', 'honest（誠實的）', '誠實地；說真的', ''],
  immediately: ['ly', 'immediate（立即的）', '立刻', ''],
  particularly: ['ly', 'particular（特別的）', '特別地', ''],
  relatively: ['ly', 'relative（相對的）', '相對地；比較', ''],
  barely: ['ly', 'bare（光禿的、僅有的）', '幾乎沒有；勉強', '意思有變：要整句看。'],
  fairly: ['ly', 'fair（公平的）', '相當地；公平地', ''],
  hopefully: ['ly', 'hopeful（抱著希望的）', '但願；抱著希望地', ''],
  largely: ['ly', 'large（大的）', '大部分；主要地', '意思有變：不是「大大地」。'],
  necessarily: ['ly', 'necessary（必要的）', '必然地', '常用 not necessarily（不一定）。拼法：y 改成 i 再加 ly。'],
  shortly: ['ly', 'short（短的）', '不久', '意思有變：shortly after…＝…之後不久。'],
  surely: ['ly', 'sure（確定的）', '一定；必定', ''],
  elderly: ['ly', 'elder（年長的）', '年長的', '這個 -ly 字是形容詞，不是「…地」。'],
  essentially: ['ly', 'essential（基本的）', '本質上；基本上', ''],
  greatly: ['ly', 'great（大的）', '非常；大大地', ''],
  increasingly: ['ly', 'increasing（越來越多的）', '越來越', ''],
  lately: ['ly', 'late（晚的）', '最近', '意思有變：不是「晚地」；「晚到」是 late。'],
  rarely: ['ly', 'rare（少見的）', '很少', ''],
  roughly: ['ly', 'rough（粗略的）', '大約；粗略地', ''],
  kindly: ['ly', 'kind（親切的）', '親切地', '也可以當形容詞。'],
  namely: ['ly', 'name（名字）', '也就是說；即', '意思有變：用來接著說出名字或內容。'],
  consumer: ['person', 'consume（消費）', '消費者', '拼法：consume 去掉 e 再加 er。'],
  editor: ['person', 'edit（編輯）', '編輯', ''],
  employee: ['person', 'employ（僱用）', '員工', '-ee：被僱用的人。對照 employer（僱主）。'],
  founder: ['person', 'found（創立）', '創辦人', 'found 在這裡是「創立」，不是 find 的過去式。'],
  coming: ['whole'], research: ['whole'], season: ['whole'],
  account: ['whole'], instead: ['whole'], issue: ['whole'], series: ['whole'], site: ['whole'],
  average: ['whole'], lead: ['whole'], rate: ['whole'],
  league: ['whole'], stuff: ['whole'], tax: ['whole'],
  lord: ['whole'], property: ['whole'], various: ['whole'],
  code: ['whole'], committee: ['whole'], release: ['whole'], situation: ['whole']
};

function wordPartsOf(word) {
  const info = WORD_PARTS[String(word || '').toLowerCase()];
  return info ? {group: info[0], base: info[1], meaning: info[2], extra: info[3] || ''} : null;
}
function wordPartsLine(word) {
  const p = wordPartsOf(word), g = p && WORD_PART_GROUPS[p.group];
  if (!g) return '';
  return '🧩 拆一拆：' + (g.prefix ? g.part + ' ＋ ' + p.base : p.base + ' ＋ ' + g.part) + ' → ' + word + '＝' + p.meaning + '。' + (p.extra ? p.extra : '');
}
function wordPartsCard(group) {
  const g = WORD_PART_GROUPS[group];
  return g ? '🧩 新部件 ' + g.part + '：' + g.rule + '。這一組的字：' + g.words + '。' : '';
}
// 這一回裡，這組的字是不是第一次出現（只看目前這題之前的題目）。
function wordPartsFirstInRound(a, group) {
  const qs = questions(a);
  for (let i = 0; i < a.pos; i++) if (wordPartsOf(qs[i]?.[4])?.group === group) return false;
  return true;
}

const wordPartsBaseQuest = quest;
quest = function (...args) {
  const out = wordPartsBaseQuest.apply(this, args);
  const a = S.active, q = a && a.zone === 1 && a.waiting && questions(a)[a.pos], p = q && wordPartsOf(q[4]);
  const fb = p && document.querySelector('#app .quest .feedback');
  if (!fb || fb.querySelector('.word-parts')) return out;
  const correct = a.rows.at(-1)?.correct, lines = [];
  if (p.group === 'whole') { if (!correct) lines.push('🧩 整字記：' + q[4] + ' 拆不開，多讀幾次例句把它記住。'); }
  else {
    if (wordPartsFirstInRound(a, p.group)) lines.push(wordPartsCard(p.group));
    lines.push(wordPartsLine(q[4]));
  }
  if (lines.length) fb.insertAdjacentHTML('beforeend', '<div class="word-parts">' + lines.map(l => '<p>' + E(l) + '</p>').join('') + '</div>');
  return out;
};
