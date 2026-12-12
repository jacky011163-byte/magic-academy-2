'use strict';
// 點字查詢與發音（家長 2026-12-12 決定）：
// 1. 例句、閱讀文章、解說裡的每個英文字都可以點：馬上出現中文、唸出發音，並自動收進「我的生字本」。
//    點錯可以按「取消收藏」。作答前點字會照原本規則記成「看過提示」，不算獨立答對。
// 2. 選項解說、老師提醒、例句旁邊加上 🔊，可以聽整句或片語的發音。
// 原本的「＋ 收集單字」（自己輸入）照舊保留。

const TAP_IRREGULAR = {
  is: 'be', am: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
  has: 'have', had: 'have', does: 'do', did: 'do', done: 'do', went: 'go', gone: 'go',
  made: 'make', took: 'take', taken: 'take', came: 'come', saw: 'see', seen: 'see', got: 'get', gotten: 'get',
  said: 'say', ran: 'run', ate: 'eat', eaten: 'eat', gave: 'give', given: 'give', knew: 'know', known: 'know',
  wrote: 'write', written: 'write', bought: 'buy', brought: 'bring', thought: 'think', taught: 'teach',
  caught: 'catch', found: 'find', felt: 'feel', left: 'leave', kept: 'keep', slept: 'sleep', met: 'meet',
  sat: 'sit', stood: 'stand', told: 'tell', sold: 'sell', heard: 'hear', held: 'hold', won: 'win', lost: 'lose',
  paid: 'pay', spent: 'spend', sent: 'send', built: 'build', began: 'begin', begun: 'begin', drank: 'drink',
  drunk: 'drink', drove: 'drive', driven: 'drive', flew: 'fly', flown: 'fly', grew: 'grow', grown: 'grow',
  swam: 'swim', sang: 'sing', sung: 'sing', rode: 'ride', ridden: 'ride', broke: 'break', broken: 'break',
  chose: 'choose', chosen: 'choose', forgot: 'forget', forgotten: 'forget', spoke: 'speak', spoken: 'speak',
  wore: 'wear', worn: 'wear', threw: 'throw', thrown: 'throw', fell: 'fall', fallen: 'fall', hid: 'hide',
  children: 'child', men: 'man', women: 'woman', feet: 'foot', teeth: 'tooth', mice: 'mouse', people: 'person',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad', him: 'he', her: 'she', them: 'they', us: 'we', me: 'i',
};
// 字形變化：先找原字，再找去掉 -s／-es／-ed／-ing／'s 的原形。
function tapWordForms(key) {
  const out = [key], add = w => { if (w && w.length > 1 && !out.includes(w)) out.push(w); };
  if (TAP_IRREGULAR[key]) add(TAP_IRREGULAR[key]);
  const k = key.replace(/['’]s$/, '');
  add(k);
  if (k.endsWith('ies')) add(k.slice(0, -3) + 'y');
  if (k.endsWith('es')) add(k.slice(0, -2));
  if (k.endsWith('s')) add(k.slice(0, -1));
  if (k.endsWith('ied')) add(k.slice(0, -3) + 'y');
  if (k.endsWith('ed')) { add(k.slice(0, -2)); add(k.slice(0, -1)); if (/(.)\1ed$/.test(k)) add(k.slice(0, -3)); }
  if (k.endsWith('ing')) { add(k.slice(0, -3)); add(k.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(k)) add(k.slice(0, -4)); }
  if (k.endsWith('er')) { add(k.slice(0, -2)); add(k.slice(0, -1)); }
  if (k.endsWith('est')) { add(k.slice(0, -3)); add(k.slice(0, -2)); }
  if (k.endsWith('ly')) add(k.slice(0, -2));
  return out;
}
let tapGlossCache = null;
function tapGlossTable() {
  if (tapGlossCache) return tapGlossCache;
  const table = new Map(), put = (w, m) => {
    const key = wordKey(w), meaning = String(m || '').replace(/\\r|\r/g, '').trim();
    if (key && meaning && !table.has(key)) table.set(key, meaning);
  };
  // 題目池的英檢中級字、單字定位與拆字教學的中文，和題目用的詞義一致。
  for (const it of S.practicePool?.english?.words || []) if (it.gloss) put(it.word, it.gloss);
  if (typeof VOCAB_PLACEMENT_WORDS !== 'undefined') for (const [w, zh] of VOCAB_PLACEMENT_WORDS) put(w, zh);
  tapGlossCache = table;
  return table;
}
function tapWordGloss(word) {
  const table = tapGlossTable();
  for (const form of tapWordForms(wordKey(word))) {
    const hit = table.get(form) || dictionaryWord(form)?.[1];
    if (hit) return {base: form, meaning: String(hit).replace(/\\r|\r/g, '').trim()};
  }
  return {base: wordKey(word), meaning: ''};
}

let tapWordLast = null;
function tapWord(word, context) {
  const shown = String(word || '').trim(), key = wordKey(shown);
  if (!/^[a-z][a-z' -]{0,59}$/.test(key)) return;
  const {base, meaning} = tapWordGloss(key);
  speak(shown);
  recordWordLookup(key);
  const before = notebook().entries.find(e => e.word === base && !e.archived);
  const ctx = context || readingWordContext() || currentWordContext();
  const entry = saveNotebookWord(base, meaning, ctx?.text || '', ctx?.source || '點字查詢', !!meaning);
  tapWordLast = {shown, base, created: !!entry && !before, id: entry?.id, view};
  tapWordShow(meaning);
}
function tapWordShow(meaning) {
  const t = tapWordLast;
  document.getElementById('tapWordPop')?.remove();
  if (!t) return;
  const pop = document.createElement('div');
  pop.id = 'tapWordPop';
  pop.className = 'tapword-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', '單字 ' + t.shown);
  pop.innerHTML = '<p class="tapword-head"><b lang="en">' + E(t.shown) + '</b>' +
    (t.base !== wordKey(t.shown) ? '<small>（原形 <span lang="en">' + E(t.base) + '</span>）</small>' : '') + '</p>' +
    '<p class="tapword-meaning">' + (meaning ? E(meaning) : '還沒有中文，已收進生字本') + '</p>' +
    '<p class="tapword-saved" role="status">' + (t.id ? '⭐ 已收進生字本' : '這個字沒辦法收進生字本') + '</p>' +
    '<div class="actions"><button type="button" onclick="speak(tapWordLast.shown)">🔊 再聽一次</button>' +
    (t.created ? '<button type="button" onclick="tapWordUndo()">取消收藏</button>' : '') +
    '<button type="button" onclick="tapWordClose()">關閉</button></div>';
  document.body.appendChild(pop);
}
function tapWordUndo() {
  const t = tapWordLast;
  if (!t?.created) return tapWordClose();
  const n = notebook();
  n.entries = n.entries.filter(e => e.id !== t.id);
  t.created = false; t.id = null;
  save();
  const saved = document.querySelector('#tapWordPop .tapword-saved');
  if (saved) saved.textContent = '已取消收藏';
  document.querySelector('#tapWordPop button[onclick="tapWordUndo()"]')?.remove();
}
function tapWordClose() { document.getElementById('tapWordPop')?.remove(); tapWordLast = null; }

// ---- 🔊 整句／片語發音：放在解說、老師提醒、例句旁邊。
const TAP_POS = new Set(['n', 'v', 'vt', 'vi', 'adj', 'adv', 'prep', 'conj', 'pron', 'art', 'aux', 'phr', 'pl']);
// 片語、句子才加 🔊（單字直接點字就會唸）；「你選的／本題答案」這類選項說明，單字也加。
function sayRuns(text, singles, seen) {
  const runs = [];
  for (const m of String(text || '').matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*(?:[ ,]+[A-Za-z]+(?:['’-][A-Za-z]+)*)*[.!?]?/g)) {
    const run = m[0].replace(/[ ,]+$/, '').trim(), words = run.match(/[A-Za-z]+/g) || [];
    if (words.length === 1 && (!singles || words[0].length < 2 || TAP_POS.has(words[0].toLowerCase()))) continue;
    const key = run.toLowerCase().replace(/[.!?]$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    runs.push(run);
  }
  return runs.slice(0, 4);
}
function addSayChips(root) {
  const blocks = new Set(), seen = new Set();
  for (const c of root.querySelectorAll('.feedback,.teach-word,.grammar-helper,.quest ~ aside.panel,aside.panel[role="status"],.reading-feedback')) {
    blocks.add(c);
    for (const b of c.querySelectorAll('p,li')) blocks.add(b);
  }
  for (const el of blocks) {
    if (el.dataset.sayDone) continue;
    el.dataset.sayDone = '1';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('p,li,ol,ul,div,section,details,aside,button,h2,summary,.say-chips').forEach(x => x.remove());
    clone.querySelectorAll('br').forEach(x => x.replaceWith('\n'));
    const text = clone.textContent, choice = /選|答案/.test(text);
    const runs = sayRuns(text, choice, seen);
    if (!runs.length) continue;
    const html = '<span class="say-chips">' + runs.map(r => '<button type="button" class="say-chip" data-say="' + E(r) +
      '" onclick="speak(this.dataset.say)" aria-label="聽發音：' + E(r) + '">🔊 ' + E(r.length <= 28 ? r : '聽這一句') + '</button>').join('') + '</span>';
    const firstBlock = [...el.children].find(x => x.matches('p,li,ol,ul,div,section,details'));
    if (firstBlock) firstBlock.insertAdjacentHTML('beforebegin', html);
    else el.insertAdjacentHTML('beforeend', html);
  }
}

// ---- 把英文字變成可以點的字（取代原本「點字→開收藏視窗」）；範圍加上老師提醒、文法小幫手與拆字。
decorateNotebook = function () {
  const root = $('#app');
  if (!root?.querySelectorAll) return;
  const reading = readingWordContext();
  if (['reading', 'quest', 'inferno', 'health', 'notebook', 'daily'].includes(view) && !root.querySelector('.notebook-actions')) {
    root.insertAdjacentHTML('afterbegin', '<div class="actions notebook-actions">' + btn('⭐ 我的生字本', "page('notebook')") +
      btn(reading ? '輸入英文單字或片語' : '＋ 收集單字', 'openWordCard()') + '</div>');
  }
  const passage = root.querySelector('.stone-text,.reading-passage');
  if (reading && passage && !passage.querySelector('.reading-vocabulary-guide')) {
    passage.insertAdjacentHTML('afterbegin', '<p class="reading-vocabulary-guide" lang="zh-Hant">點英文字：看中文、聽發音</p>');
  }
  try { addSayChips(root); } catch (error) { console.warn('發音按鈕加入失敗', error); }
  const nodes = new Set();
  for (const container of root.querySelectorAll('.stone-text,.reading-passage,.question,.feedback,.inferno-work h2,.inferno-feedback,.word-origin,article.panel p,td,.teach-word,.grammar-helper,.grammar-card-body,.listen-script,aside.panel[role="status"]')) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement.closest('button,a,input,textarea,select,.collect-word,.reading-vocabulary-guide,.say-chips,script,style') &&
          /[a-z]/i.test(node.textContent)) nodes.add(node);
    }
  }
  const defaultContext = reading || currentWordContext();
  for (const node of nodes) {
    const text = node.textContent, fragment = document.createDocumentFragment();
    let offset = 0;
    for (const match of text.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)) {
      const word = match[0], start = match.index, end = start + word.length;
      if (word.length === 1 && !reading) continue;
      fragment.appendChild(document.createTextNode(text.slice(offset, start)));
      const span = document.createElement('span');
      span.className = 'collect-word';
      span.textContent = word;
      span.tabIndex = 0;
      span.setAttribute('role', 'button');
      span.setAttribute('lang', 'en');
      span.setAttribute('aria-label', '查字並收進生字本 ' + word);
      span.onclick = () => tapWord(word, {...defaultContext, text: wordExcerpt(text, start, end)});
      span.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); span.onclick(); } };
      fragment.appendChild(span);
      offset = end;
    }
    if (offset === 0) continue;
    fragment.appendChild(document.createTextNode(text.slice(offset)));
    node.replaceWith(fragment);
  }
};

// 換頁就收起單字小卡，免得蓋住下一個畫面。
const tapWordRenderBase = render;
render = function () {
  if (tapWordLast && tapWordLast.view !== view) tapWordClose();
  tapWordRenderBase();
};

(function tapWordStyle() {
  if (document.getElementById('tapWordStyle')) return;
  const style = document.createElement('style');
  style.id = 'tapWordStyle';
  style.textContent = '.tapword-pop{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:50;max-width:min(92vw,420px);' +
    'background:#fffaf0;color:#2f2a22;border:2px solid #c89c56;border-radius:14px;padding:12px 16px;box-shadow:0 8px 24px rgba(0,0,0,.25)}' +
    '.tapword-pop p{margin:4px 0}.tapword-head b{font-size:1.4em;margin-right:6px}.tapword-meaning{font-size:1.1em}' +
    '.tapword-saved{color:#5b7d3a}.say-chips{display:inline-flex;flex-wrap:wrap;gap:4px;margin:2px 6px;vertical-align:middle}' +
    '.say-chip{font-size:.85em;padding:2px 8px;border-radius:999px;min-height:auto}';
  document.head.appendChild(style);
})();
