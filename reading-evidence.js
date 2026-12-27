// 英文每日閱讀：先點出證據句，才能選答案（家長 12/17「開始」）。
// 做法：每題先從幾個句子裡選出「答案的證據」，選對（或選錯兩次後顯示證據）才開放答案選項。
// 家長 12/27：「找證據用選擇方式~證據有時候比較主觀」→ 不再在文章裡點句子，改成選擇題：1 句證據＋最多 3 句同篇其他句子。
// 沒標證據句（evidenceLine）的題目不出這一步。文章裡點字查字義隨時可用。
// 紀錄：reading.evidence[題號] = {tries, found, done, pick}；每題作答列也存 row.evidence = {found, tries}。

const EV_ABBR = /(?:\b(?:Mr|Mrs|Ms|Dr|St|No|Mt|vs|etc)\.|\b[ap]\.m\.)$/i;
function evSplit(text) {
  // 依句號、問號、驚嘆號（後面可接引號、括號）或換行切句，保留中間的空白。
  const parts = String(text).split(/((?<=[.!?]["”’')]*)[ \t]+|\s*\n\s*)/);
  const out = [];
  for (let i = 0; i < parts.length; i += 2) {
    const piece = parts[i], gap = parts[i + 1] || '';
    if (out.length && EV_ABBR.test(out.at(-1).text.trim()) && !/\n/.test(out.at(-1).gap)) {
      const last = out.at(-1);
      last.text += last.gap + piece; last.gap = gap;
    } else out.push({text: piece, gap});
  }
  return out;
}
function evNorm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function evEvidenceLine(r) {
  const d = r?.poolReadingDetails?.[r.pos];
  if (d?.evidenceLine) return d.evidenceLine;
  const src = r?.reviewedSource?.questions?.[r.pos];
  return src?.evidenceLine || '';
}
function evMatches(sentence, evidence) {
  const s = evNorm(sentence);
  if (!s || s.length < 4) return false;
  return evSplit(evidence).some(p => {
    const e = evNorm(p.text);
    return e && (e.includes(s) || s.includes(e));
  });
}
function evState(r) {
  r.evidence ||= {};
  return r.evidence[r.pos] ||= {tries: 0, found: null, done: false, pick: null};
}
function evActive(r) {
  return r && !r.complete && r.phase === 'answer' && r.pos < 5 && !!evEvidenceLine(r) && !EV_SKIP.test(evQuestion(r)?.stem || '') && !(r.evidence?.[r.pos]?.done);
}

// 把文章拆成可以點的句子
function evWrap(passage) {
  const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.parentElement.closest('h1,h2,h3,.tag,.reading-vocabulary-guide,button,a,script,style')) continue;
    if (/[a-z]/i.test(n.textContent)) nodes.push(n);
  }
  let k = 0;
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const p of evSplit(node.textContent)) {
      if (/[a-z]/i.test(p.text)) {
        const span = document.createElement('span');
        span.className = 'ev-s';
        span.dataset.ev = String(k++);
        span.textContent = p.text;
        frag.appendChild(span);
      } else if (p.text) frag.appendChild(document.createTextNode(p.text));
      if (p.gap) frag.appendChild(document.createTextNode(p.gap));
    }
    node.replaceWith(frag);
  }
}

// ---- 選項：正確的是證據句；干擾句取自同一篇，且不含任何一句證據。
function evHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
const EV_STOP = new Set('the and for that with was were his her him she they them their you your are but not have has had will can its from this there then than what when who why how did does'.split(' '));
function evWords(s) { return new Set(evNorm(s).split(' ').filter(w => w.length > 2 && !EV_STOP.has(w))); }
// 人工核對後排除的干擾句（那一句也說得通）：鍵是題目，值是句子開頭。
const EV_BAN = {
  'In "It\'s still in my math book," what does "It" mean?': ['It\'s still in my math book'],
  "How will Ken's class get to the farm?": ['The bus will leave school', 'We were going to take a train']
};
// 主旨、順序、推論這類題目,好幾句都能當證據,太主觀,不出「選證據」
const EV_SKIP = /mainly|mostly about|main idea|best title|correct order|writing this email|write this email|can we learn|can we infer|NOT said|NOT part|NOT get|How many examples|wet in every part|How do we know the Sun won|This list might be about|friend most likely change her ways/i;
// 證據要兩處不相鄰的句子才完整時，手寫整組選項（第一個是正解；干擾項也用兩句，長度不洩題）
const EV_FIXED = {
  "Why will Kevin's mom love his plant?": [
    'First, Kevin gave his cactus to Rita, and Rita gave her mint to Kevin. […] "My mom will love mine. She cooks with it every day."',
    'Kevin brought a cactus, Rita brought a mint plant, and Joy brought a tiny tomato plant. […] Rita took Joy\'s tomato plant instead.',
    'Then Joy wanted the cactus, so Rita gave it to Joy. Rita took Joy\'s tomato plant instead.',
    'Our class had a plant swap on Friday. Each student brought one small plant.'
  ]
};
function evChoices(sentences, q, seed) {
  const line = q.evidenceLine || '';
  if (!line || EV_SKIP.test(q.stem)) return null;
  const fixed = EV_FIXED[q.stem];
  if (fixed) {
    const list = [...fixed].sort((a, b) => evHash(seed + '|' + a) - evHash(seed + '|' + b));
    return {list, answer: list.indexOf(fixed[0])};
  }
  const right = sentences.filter(x => evMatches(x, line));
  // 證據跨三句以上多半是整段主旨,不出題;跨兩句時干擾項也用相鄰兩句,長度才不會洩漏答案
  if (right.length > 2) return null;
  const answer = (right.length ? right.map(x => x.trim()).join(' ') : line).trim();
  const size = Math.max(1, right.length);
  const units = sentences.slice(0, sentences.length - size + 1).map((x, i) => sentences.slice(i, i + size).map(y => y.trim()));
  const others = [line, ...(Array.isArray(q.evidence) ? q.evidence.map(e => e[1]) : [])];
  const ban = (EV_BAN[q.stem] || []).map(evNorm);
  const key = evWords(q.options?.[q.answer] || '');
  const overlap = x => [...evWords(x)].filter(w => key.has(w)).length;
  // 正解是文字句時，表格列常常也能證明答案，不當干擾句；正解本身是表格列時照舊用其他列
  const usable = x => (line.includes('|') || !x.includes('|')) && evNorm(x).split(' ').length >= 4 && !/[\u4e00-\u9fff]/.test(x) &&
    !others.some(o => evMatches(x, o)) && !ban.some(b => evNorm(x).startsWith(b));
  const wrong = [...new Set(units.filter(u => u.every(usable)).map(u => u.join(' ')))]
    .sort((a, b) => overlap(a) - overlap(b) || evHash(seed + a) - evHash(seed + b)).slice(0, 3);
  if (wrong.length < 2) return null;
  const list = [answer, ...wrong].sort((a, b) => evHash(seed + '|' + a) - evHash(seed + '|' + b));
  return {list, answer: list.indexOf(answer)};
}
function evQuestion(r) {
  const src = r?.reviewedSource?.questions?.[r.pos];
  const data = r?.data?.q?.[r.pos];
  return {stem: src?.stem || data?.stem || '', options: src?.options || data?.opts || [], answer: src?.answer ?? data?.ans,
    evidence: src?.evidence, evidenceLine: evEvidenceLine(r)};
}
function evPickOption(k) {
  const r = initCampaign().reading;
  if (!evActive(r)) return;
  const st = evState(r), opt = st.options;
  if (!opt || !opt.list[k] || (st.wrongs || []).includes(k)) return;
  st.pick = opt.list[k];
  if (k === opt.answer) {
    Object.assign(st, {done: true, found: st.tries === 0, msg: '✓ 找到了！答案就藏在這裡。現在選答案。'});
  } else {
    st.tries += 1;
    st.wrongs = [...(st.wrongs || []), k];
    if (st.tries >= 2) Object.assign(st, {done: true, found: false, msg: '證據在黃色這裡。先讀這句，再選答案。'});
    else st.msg = '這句還不是。再看一次題目在問什麼，找有關的那一句。';
  }
  st.at = new Date().toISOString();
  save();
  render();
}

const evReadingScreenBase = readingScreen;
readingScreen = function (...args) {
  evReadingScreenBase(...args);
  try {
    const r = initCampaign().reading;
    if (view !== 'reading' || !r || r.complete || r.pos >= 5) return;
    const passage = document.querySelector('#app .stone-text');
    if (!passage) return;
    evWrap(passage);
    const sentences = [...passage.querySelectorAll('.ev-s')].map(s => s.textContent);
    let st = r.evidence?.[r.pos];
    const line = evEvidenceLine(r);
    if (r.phase === 'answer' && evActive(r)) {
      const made = st?.options || evChoices(sentences, evQuestion(r), r.id + ':' + r.pos);
      if (made) { st = evState(r); st.options = made; }
    }
    const showHit = st?.done && line && (st.found !== null);
    if (showHit) for (const span of passage.querySelectorAll('.ev-s')) if (evMatches(span.textContent, line)) span.classList.add(st.found ? 'ev-hit' : 'ev-show');
    if (r.phase !== 'answer') return;
    const choices = document.querySelector('#app .reading-choices');
    if (evActive(r) && st?.options) {
      for (const b of choices?.querySelectorAll('button') || []) b.disabled = true;
      choices?.insertAdjacentHTML('beforebegin', '<div class="ev-ask" role="status">🔎 先選：答案的證據是哪一句？' +
        (st.msg ? '<br><b>' + E(st.msg) + '</b>' : '') + evOptionsHTML(st) + '</div>');
    } else if (st?.msg) {
      choices?.insertAdjacentHTML('beforebegin', '<p class="ev-ask ev-done" role="status">' + E(st.msg) + '</p>');
    }
  } catch (error) { console.warn('證據句加入失敗', error); }
};
function evOptionsHTML(st) {
  return '<div class="ev-options">' + st.options.list.map((x, k) => {
    const wrong = (st.wrongs || []).includes(k);
    return '<button type="button" class="ev-option' + (wrong ? ' ev-wrong' : '') + '" onclick="evPickOption(' + k + ')"' + (wrong ? ' disabled' : '') + '>' + E(x) + '</button>';
  }).join('') + '</div>';
}

const evReadingAnswerBase = readingAnswer;
readingAnswer = function (...args) {
  const r = initCampaign().reading;
  if (evActive(r) && r.evidence?.[r.pos]?.options) { note('先選出證據句，再選答案。'); return; }
  const n = r?.rows.length, pos = r?.pos;
  evReadingAnswerBase(...args);
  if (r && r.rows.length > n) {
    const st = r.evidence?.[pos];
    if (st) r.rows.at(-1).evidence = {found: st.found, tries: st.tries};
    save();
  }
};

(function evStyle() {
  if (document.getElementById('evStyle')) return;
  const s = document.createElement('style');
  s.id = 'evStyle';
  s.textContent = '.ev-options{display:flex;flex-direction:column;gap:.4em;margin-top:.5em}.ev-ask .ev-option{text-align:left;white-space:normal;line-height:1.5;font-weight:400}.ev-option.ev-wrong{opacity:.6;text-decoration:line-through}' +
    '.ev-s.ev-hit{background:rgba(58,157,93,.22);outline:1px solid #3a9d5d}.ev-s.ev-show{background:rgba(255,215,0,.45)}' +
    '' +
    '.ev-ask{margin:.6em 0;padding:.5em .7em;border-radius:8px;background:rgba(255,215,0,.15)}.ev-ask.ev-done{background:rgba(58,157,93,.12)}';
  document.head.appendChild(s);
})();
