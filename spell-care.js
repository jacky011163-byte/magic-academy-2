'use strict';
// 拼字小幫手（家長 12/15 決定：英文拼字只能多拼，拼錯有挫折感，要鼓勵跟引導）
// 1. 拼錯時拼對的字母標綠鎖住，只補錯的字母。
// 2. 提示分三步：第一個字母 → 音節 → 整字給看，看完藏起來自己拼。
// 3. 一回合內連續 3 個字第一次就拼錯，先插 2 個以前一次就拼對的舊字暖身，再回來。
// 4. 鼓勵看進步：「差 N 個字母，快對了」；回合結束顯示今天多拼對幾個字。
// 第 3 次拼錯（或看過整字）才給整字，避免一錯就直接看答案。
const SC_SYLLABLES = {
  newspaper:'news·pa·per', message:'mes·sage', opinion:'o·pin·ion', comment:'com·ment', 'e-mail':'e-·mail',
  software:'soft·ware', program:'pro·gram', channel:'chan·nel', broadcast:'broad·cast', cable:'ca·ble',
  'flash drive':'flash· drive', machine:'ma·chine', cellphone:'cell·phone', upload:'up·load', download:'down·load',
  receive:'re·ceive', kindness:'kind·ness', happiness:'hap·pi·ness', darkness:'dark·ness', careful:'care·ful',
  helpful:'help·ful', meaningful:'mean·ing·ful', unhappy:'un·hap·py', unlock:'un·lock', dislike:'dis·like',
  disagree:'dis·a·gree', mistake:'mis·take', misunderstand:'mis·un·der·stand', homework:'home·work',
  internet:'in·ter·net', computer:'com·pu·ter', website:'web·site', password:'pass·word', keyboard:'key·board'
};
const SC_MAX_WARM = 4;
function scIsSpell(a, q) {
  return !!(a && q && a.zone === 1 && q[1] === null && /[a-z]/i.test(q[2]) && (q[5] === 'spell' || (!q[5] && a.mode === 'spell')));
}
function scState(a) {
  if (!a.sc || a.sc.pos !== a.pos) a.sc = {pos:a.pos, step:0, hidden:false, lastMiss:null};
  return a.sc;
}
// 估計音節：手寫表優先，其他用簡單規則（子音夾在母音中間時切開）
function scSyllables(word) {
  const w = String(word);
  if (SC_SYLLABLES[w.toLowerCase()]) return SC_SYLLABLES[w.toLowerCase()].split('·');
  return w.split(/([ -])/).filter(Boolean).flatMap(part => /^[ -]$/.test(part) ? [] : scSplitPart(part));
}
function scSplitPart(p) {
  const s = p.toLowerCase(), isV = i => 'aeiou'.includes(s[i]) || (s[i] === 'y' && i > 0);
  const groups = []; let i = 0;
  while (i < s.length) { if (isV(i)) { let j = i; while (j < s.length && isV(j)) j++; groups.push([i, j]); i = j; } else i++; }
  // 字尾不發音的 e（不是 -le）不算一個音節
  if (groups.length > 1 && s.endsWith('e') && groups.at(-1)[0] === s.length - 1 && !/[^aeiou]le$/.test(s)) groups.pop();
  if (groups.length < 2) return [p];
  const cuts = [];
  for (let g = 0; g < groups.length - 1; g++) {
    const a = groups[g][1], b = groups[g + 1][0], n = b - a;
    if (g === groups.length - 2 && /[^aeiou]le$/.test(s) && b === s.length - 1) { cuts.push(b - 2); continue; }
    if (n <= 1) cuts.push(a);
    else if (['ch','sh','th','ph','wh','ck','ng','gh'].includes(s.slice(a, a + 2)) && n === 2) cuts.push(s.slice(a, a + 2) === 'ck' || s.slice(a, a + 2) === 'ng' ? b : a);
    else cuts.push(a + 1);
  }
  const out = []; let from = 0;
  for (const c of cuts) { if (c > from && c < p.length) { out.push(p.slice(from, c)); from = c; } }
  out.push(p.slice(from));
  return out;
}
// 比對：拼對的字母（最長共同子序列）在正確位置鎖住
function scAlign(typed, right) {
  const t = String(typed).toLowerCase(), r = String(right).toLowerCase();
  const m = t.length, n = r.length, d = Array.from({length:m + 1}, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) d[i][j] = t[i] === r[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const keep = new Array(n).fill(false); let i = 0, j = 0;
  while (i < m && j < n) { if (t[i] === r[j]) { keep[j] = true; i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  for (let k = 0; k < n; k++) if (!/[a-z]/i.test(r[k])) keep[k] = true;
  return keep;
}
function scLetters(word) { return String(word).replace(/[^a-z]/gi, '').length; }
function scBlanks(word) { return String(word).split('').map(ch => /[a-z]/i.test(ch) ? '_' : ch === ' ' ? '&nbsp;&nbsp;' : E(ch)).join(' '); }
function scPartial(word, step) {
  if (step === 1) return E(word[0]) + ' ' + scBlanks(word.slice(1));
  const syl = scSyllables(word);
  if (syl.length < 2) return E(word[0]) + ' ' + scBlanks(word.slice(1, -1)) + ' ' + E(word.at(-1));
  return syl.map((s, i) => i === 0 ? E(s) : E(s[0]) + ' ' + scBlanks(s.slice(1))).join(' <b>·</b> ');
}
const SC_CSS = '<style id="sc-style">.sc-box{margin:12px 0;padding:12px;border-radius:12px;background:#f4f8ee}.sc-msg{font-size:17px;margin:0 0 8px}.sc-slots{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}.sc-ok{display:inline-flex;align-items:center;justify-content:center;width:34px;height:42px;border-radius:8px;background:#cfe9c1;color:#1f5a12;font-size:22px;font-weight:700}.sc-gap{width:14px}.sc-slot{width:34px;height:42px;text-align:center;font-size:22px;border:2px solid #d9a441;border-radius:8px;padding:0}.sc-word{font-size:30px;letter-spacing:2px;margin:6px 0}.sc-hint{font-size:22px;letter-spacing:2px;margin:6px 0}.sc-tag{display:inline-block;font-size:13px;padding:1px 8px;margin-right:6px;border-radius:10px;background:#d7ecd0;color:#245c1c}</style>';
function scSlotsHtml(word, keep) {
  let k = 0;
  return '<div class="sc-slots">' + String(word).split('').map((ch, i) => {
    if (ch === ' ') return '<span class="sc-gap"></span>';
    if (keep[i]) return '<span class="sc-ok">' + E(ch) + '</span>';
    return '<input class="sc-slot" data-i="' + i + '" data-k="' + (k++) + '" maxlength="1" autocomplete="off" spellcheck="false" autocapitalize="off" oninput="scSlotInput(this)" onkeydown="scSlotKey(event,this)">';
  }).join('') + '</div>';
}
function scSlotInput(el) {
  if (el.value) { const nx = document.querySelector('.sc-slot[data-k="' + (Number(el.dataset.k) + 1) + '"]'); if (nx) nx.focus(); }
}
function scSlotKey(ev, el) {
  if (ev.key === 'Enter') { ev.preventDefault(); scSubmit(); }
  else if (ev.key === 'Backspace' && !el.value) { const pv = document.querySelector('.sc-slot[data-k="' + (Number(el.dataset.k) - 1) + '"]'); if (pv) pv.focus(); }
}
function scSubmit() {
  const a = S.active; if (!a) return;
  const q = questions(a)[a.pos], chars = String(q[2]).split('');
  let empty = false;
  document.querySelectorAll('.sc-slot').forEach(el => { const v = el.value.trim(); if (!v) empty = true; chars[Number(el.dataset.i)] = v; });
  if (empty) { note('還有空格沒填喔'); return; }
  a.waiting = false;
  const input = document.querySelector('#ans');
  if (!input) { render(); return; }
  input.disabled = false; input.value = chars.join('');
  answer();
}
function scHint() {
  const a = S.active; if (!a) return;
  const q = questions(a)[a.pos], sc = scState(a);
  if (sc.step === 0) addCard(q[4]);
  a.hint = true;
  sc.step = Math.min(3, sc.step + 1);
  if (sc.step === 3) sc.showWord = true;
  render();
}
function scHide() {
  const a = S.active; if (!a) return;
  const sc = scState(a);
  a.revealed = true; a.waiting = false; sc.hidden = true; sc.showWord = false; sc.step = 3;
  render();
  setTimeout(() => document.querySelector('#ans')?.focus(), 0);
}
function scWarmCandidates(a) {
  const inSet = new Set(questions(a).map(q => String(q[4] || '').toLowerCase())), seen = new Map();
  for (const s of S.sessions) {
    if (s.zone !== 1 || s.date >= a.date) continue;
    const qs = questions(s);
    for (const r of s.rows) {
      const q = qs[r.q];
      if (!scIsSpell(s, q)) continue;
      const w = String(q[4] || q[2]).toLowerCase();
      if (inSet.has(w)) continue;
      const okFirst = r.attempt === 1 && r.correct && r.help === 'none';
      if (r.attempt === 1) seen.set(w, okFirst ? {q, date:s.date} : null);
      else if (!r.correct) seen.set(w, null);
    }
  }
  return [...seen.values()].filter(Boolean).sort((x, y) => y.date.localeCompare(x.date)).map(x => x.q);
}
function scMaybeWarm(a) {
  if ((a.scWarm || 0) >= SC_MAX_WARM || (a.scRun || 0) < 3) return;
  const set = questions(a);
  if (set !== a.questionSet) return;
  const pick = scWarmCandidates(a).slice(0, Math.min(2, SC_MAX_WARM - (a.scWarm || 0), 80 - set.length));
  if (!pick.length) return;
  const warm = pick.map(q => { const c = q.slice(); c[6] = 'warm'; c[8] = {selectedAt:new Date().toISOString(), reason:'連錯 3 個字，插入會拼的舊字暖身'}; return c; });
  set.splice(a.pos + 1, 0, ...warm);
  a.scWarm = (a.scWarm || 0) + warm.length;
  a.scRun = 0;
}
const scAnswerBase = answer;
answer = function (i) {
  const a = S.active;
  const q = a && !a.waiting ? questions(a)[a.pos] : null;
  if (!scIsSpell(a, q)) return scAnswerBase(i);
  const before = a.rows.length, wasRevealed = a.revealed, sc = scState(a);
  const prior = a.rows.filter(r => r.q === a.pos).length;
  scAnswerBase(i);
  if (a.rows.length === before) return;
  const last = a.rows.at(-1);
  if (q[6] !== 'warm' && prior === 0) { a.scRun = last.correct ? 0 : (a.scRun || 0) + 1; if (!last.correct) scMaybeWarm(a); }
  if (last.correct) return;
  const wrong = a.rows.filter(r => r.q === a.pos && !r.correct).length;
  if (wrong < 3 && !sc.hidden && sc.step < 3) {
    // 不直接秀答案：改成補字母，紀錄算「提示」
    a.revealed = wasRevealed; a.hint = true;
    const keep = scAlign(last.answer, q[2]);
    sc.prevMiss = sc.lastMiss; sc.lastMiss = keep.filter(k => !k).length; sc.typed = last.answer;
  } else { sc.showWord = true; }
  render();
};
const scQuestBase = quest;
quest = function () {
  scQuestBase();
  try {
    const a = S.active; if (!a) return;
    const q = questions(a)[a.pos]; if (!scIsSpell(a, q)) return;
    const sc = scState(a), panel = document.querySelector('#app .quest .panel'); if (!panel) return;
    if (!document.getElementById('sc-style')) document.head.insertAdjacentHTML('beforeend', SC_CSS);
    const last = a.rows.at(-1), form = panel.querySelector('form');
    if (q[6] === 'warm') { const el = panel.querySelector('.question'); if (el && !el.querySelector('.sc-tag')) { el.querySelector('.rt-tag')?.remove(); el.insertAdjacentHTML('afterbegin', '<span class="sc-tag">💪 暖身</span>'); } }
    const word = String(q[2]);
    const clear = () => {
      panel.querySelectorAll('.feedback, .teach-word').forEach(el => el.remove());
      panel.querySelectorAll('.actions').forEach(el => { if (el.querySelector('[onclick="retry()"]')) el.remove(); });
    };
    const hintBtn = panel.querySelector('[onclick="hint()"]');
    const wrongCount = a.rows.filter(r => r.q === a.pos && !r.correct).length;
    let html;
    if (sc.showWord) {
      clear(); if (hintBtn) hintBtn.remove();
      if (form) form.style.display = 'none';
      html = '<p class="sc-msg">' + (wrongCount >= 3 ? '沒關係，先看清楚這個字：' : '看清楚這個字：') + '</p><div class="sc-word">' + scSyllables(word).map(E).join(' · ') + '</div><div class="actions">' + btn('🔊 聽一次', 'speakAnswer()') + btn('看好了，我自己拼 →', 'scHide()', 'primary') + '</div>';
    } else if (!a.waiting) {
      // 一般作答：提示改三步
      if (hintBtn) {
        if (sc.hidden || sc.step >= 3) hintBtn.remove();
        else { hintBtn.setAttribute('onclick', 'scHint()'); hintBtn.textContent = ['💡 提示', '💡 再多一點', '👀 看整個字'][sc.step]; }
      }
      if (!a.hint && !sc.hidden) return;
      panel.querySelectorAll('.feedback').forEach(el => el.remove());
      if (sc.hidden) html = '<p class="sc-msg">剛剛看過了，現在自己拼一次 💪</p>';
      else if (sc.step >= 1) html = '<p class="sc-msg">' + (sc.step === 1 ? '第一個字母是 <b>' + E(word[0]) + '</b>，一共 ' + scLetters(word) + ' 個字母' : '照音節拼拼看') + '</p><div class="sc-hint">' + scPartial(word, sc.step) + '</div>';
      else return;
      (form || panel.querySelector('.question')).insertAdjacentHTML('afterend', '<div class="sc-box">' + html + '</div>');
      return;
    } else {
      if (!last || last.correct || last.q !== a.pos) return;
      clear();
      if (form) form.style.display = 'none';
      const keep = scAlign(sc.typed ?? last.answer ?? '', word), miss = keep.filter(k => !k).length;
      const msg = sc.prevMiss != null && miss < sc.prevMiss ? '比剛剛更接近了！再補 ' + miss + ' 個' : miss <= 3 ? '差 ' + miss + ' 個字母，快對了！' : '綠色是拼對的，補上空格就好';
      html = '<p class="sc-msg">' + msg + '</p>' + scSlotsHtml(word, keep) + '<div class="actions">' + btn('確認 →', 'scSubmit()', 'primary') + (sc.step < 3 ? btn(['💡 提示', '💡 再多一點', '👀 看整個字'][sc.step], 'scHint()') : '') + btn('🔊 聽答案示範', 'speakAnswer()') + '</div>' + (sc.step >= 1 ? '<div class="sc-hint">' + scPartial(word, sc.step) + '</div>' : '');
    }
    const anchor = form || panel.querySelector('.question');
    anchor.insertAdjacentHTML('afterend', '<div class="sc-box" role="status">' + html + '</div>');
    if (!sc.showWord) setTimeout(() => document.querySelector('.sc-slot')?.focus(), 0);
  } catch (error) { console.warn('拼字小幫手失敗', error); }
};
// 回合結束：今天多拼對幾個字
function scRoundStats(a) {
  const qs = questions(a), by = new Map();
  for (const r of a.rows) { if (!scIsSpell(a, qs[r.q])) continue; const o = by.get(r.q) || {first:null, ok:false}; if (r.attempt === 1) o.first = r.correct && r.help === 'none'; if (r.correct) o.ok = true; by.set(r.q, o); }
  const v = [...by.values()];
  return {n:v.length, first:v.filter(o => o.first).length, final:v.filter(o => o.ok).length};
}
const scResultBase = result;
result = function () {
  scResultBase();
  try {
    const a = S.sessions.find(s => s.id === selected); if (!a || a.zone !== 1) return;
    const st = scRoundStats(a); if (!st.n) return;
    const more = st.final - st.first;
    const msg = more > 0 ? '✏️ 拼字：一開始拼對 ' + st.first + ' 個，改到最後拼對 ' + st.final + ' 個，今天多拼對 ' + more + ' 個字！' : st.first === st.n ? '✏️ 拼字 ' + st.n + ' 個全部一次就對！' : '✏️ 拼字一次就對 ' + st.first + ' 個，明天再一起練剩下的。';
    const box = document.querySelector('#app .reward');
    if (box) box.insertAdjacentHTML('afterend', '<p class="sc-msg" style="font-size:18px;margin:10px 0">' + msg + '</p>');
  } catch (error) { console.warn('拼字鼓勵失敗', error); }
};
