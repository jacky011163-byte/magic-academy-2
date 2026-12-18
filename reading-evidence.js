// 英文每日閱讀：先點出證據句，才能選答案（家長 12/17「開始」）。
// 做法：每題先在文章點一句「答案的證據」，點對（或點錯兩次後顯示證據）才開放選項。
// 有標證據句（題庫閱讀都有 evidenceLine）就檢查對錯；沒標的題目點任何一句都接受，只記錄。
// 找證據時點文章是「選句子」；找到證據後，點字查字義照常可用。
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
  return r && !r.complete && r.phase === 'answer' && r.pos < 5 && !(r.evidence?.[r.pos]?.done);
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

function evPick(span) {
  const r = initCampaign().reading;
  if (!evActive(r)) return;
  const st = evState(r), sentence = span.textContent, line = evEvidenceLine(r);
  st.pick = sentence;
  if (!line) {
    Object.assign(st, {done: true, found: null, msg: '好，記住這一句，現在選答案。'});
  } else if (evMatches(sentence, line)) {
    Object.assign(st, {done: true, found: st.tries === 0, msg: '✓ 找到了！答案就藏在這裡。現在選答案。'});
  } else {
    st.tries += 1;
    st.wrong = sentence;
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
    const st = r.evidence?.[r.pos], line = evEvidenceLine(r), showHit = st?.done && line && (st.found !== null);
    for (const span of passage.querySelectorAll('.ev-s')) {
      if (showHit && evMatches(span.textContent, line)) span.classList.add(st.found ? 'ev-hit' : 'ev-show');
      else if (st?.done && !line && st.pick === span.textContent) span.classList.add('ev-hit');
      else if (!st?.done && st?.wrong === span.textContent) span.classList.add('ev-wrong');
    }
    if (r.phase !== 'answer') return;
    const choices = document.querySelector('#app .reading-choices');
    if (evActive(r)) {
      passage.classList.add('ev-mode');
      passage.addEventListener('click', event => {
        const span = event.target.closest?.('.ev-s');
        if (!span || !evActive(initCampaign().reading)) return;
        event.preventDefault();
        event.stopPropagation();
        evPick(span);
      }, true);
      // 用鍵盤（Enter／空白鍵）按句子裡的字，也算選這一句；原本會直接查字義，句子選不到。
      passage.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const span = event.target.closest?.('.ev-s');
        if (!span || !evActive(initCampaign().reading)) return;
        event.preventDefault();
        event.stopPropagation();
        evPick(span);
      }, true);
      for (const b of choices?.querySelectorAll('button') || []) b.disabled = true;
      choices?.insertAdjacentHTML('beforebegin', '<p class="ev-ask" role="status">🔎 先在文章點一句：答案的證據在哪一句？（點句子裡任何一個字都可以）' +
        (st?.msg ? '<br><b>' + E(st.msg) + '</b>' : '') + '</p>');
    } else if (st?.msg) {
      choices?.insertAdjacentHTML('beforebegin', '<p class="ev-ask ev-done" role="status">' + E(st.msg) + '</p>');
    }
  } catch (error) { console.warn('證據句加入失敗', error); }
};

const evReadingAnswerBase = readingAnswer;
readingAnswer = function (...args) {
  const r = initCampaign().reading;
  if (evActive(r)) { note('先在文章點出證據句，再選答案。'); return; }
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
  s.textContent = '.ev-mode .ev-s{cursor:pointer;border-radius:4px}.ev-mode .ev-s:hover{background:rgba(255,215,0,.25)}' +
    '.ev-s.ev-hit{background:rgba(58,157,93,.22);outline:1px solid #3a9d5d}.ev-s.ev-show{background:rgba(255,215,0,.45)}' +
    '.ev-s.ev-wrong{background:rgba(192,80,77,.18);text-decoration:line-through}' +
    '.ev-ask{margin:.6em 0;padding:.5em .7em;border-radius:8px;background:rgba(255,215,0,.15)}.ev-ask.ev-done{background:rgba(58,157,93,.12)}';
  document.head.appendChild(s);
})();
