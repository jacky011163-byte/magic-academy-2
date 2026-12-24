'use strict';
// 英文情境對話（家長 2026-12-22：「我需要畫面上有情境跟ai人物」「可以，開始第一步」）。
// 第一步：寫好的對話＋規則判斷。不呼叫任何 AI、不付費、不把孩子說的話送到任何地方。場景資料在 english-scene-data.js。
// 說話輸入只用「確定在這台裝置上辨識」的功能（processLocally）；不支援就只留打字，不會改用雲端辨識。
// 之後如果家長同意接 AI：只要換掉 sceneJudge（輸入：這一題、她說的話；輸出：同樣的結果格式），畫面和紀錄都不用改。

let scn = null;                                  // 正在玩的這一次（只在記憶體，重新整理就重新開始）
let sceneMic = {state: 'none', note: ''};        // none 用打字｜download 可開啟｜loading 下載中｜stuck 等太久或沒裝好｜ready 可說｜on 聽她說
let sceneFaceTimer = 0, sceneRec = null, sceneTalkToken = 0;

function sceneStore() { return S.sceneTalk || (S.sceneTalk = {version: 1, runs: [], review: {}}); }
function sceneGet(id) { return SCENES.find(s => s.id === id) || SCENES[0]; }
function sceneVal(v, ...args) { return typeof v === 'function' ? v(...args) : v || ''; }
function sceneSrc(file) {
  const t = typeof window !== 'undefined' && window.TZ_TRIAL;
  return (t?.sha ? 'https://cdn.jsdelivr.net/gh/jacky011163-byte/magic-academy-2@' + t.sha + '/' : '') + file;
}

// ---- 聽懂她說的話
function sceneNorm(text) {
  return String(text || '').toLowerCase().replace(/[’`‘]/g, "'").replace(/é/g, 'e')
    .replace(/\b(can|could|would|did|do|does|have|has|is|are|was|were)n'?t\b/g, '$1 not').replace(/\bcannot\b/g, 'can not').replace(/\bwon'?t\b/g, 'will not')
    .replace(/\bi'?d (?=like|love|rather|really)/g, 'i would ').replace(/\bi'?ll\b(?= )/g, 'i will').replace(/\bi'?m\b/g, 'i am').replace(/\bi'?ve\b/g, 'i have')
    .replace(/\b(they|we|you)'re\b/g, '$1 are').replace(/\b(they|we|you)'ve\b/g, '$1 have').replace(/\b(it|that|what|there|here|he|she)'s\b/g, '$1 is')
    .replace(/\bthats\b/g, 'that is').replace(/\bits (?=(?:very |so |really )*(?:good|great|nice|delicious|yummy|hot|sweet|tasty|amazing|bad|ok|my)\b)/g, 'it is ')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
}
function sceneDist(a, b) {
  const row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) { const keep = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1)); last = keep; }
  }
  return row[b.length];
}
function sceneKnown(word) {
  if (/^\d+$/.test(word) || Object.hasOwn(SCENE_GLOSS, word) || (scn?.scene.gloss && Object.hasOwn(scn.scene.gloss, word))) return true;
  try { return !!sceneGlossBase(word).meaning; } catch { return true; }
}
// 查不到、但很像這一題要用的字：當作拼字小錯，聽得懂，再提醒正確拼法。
function sceneSpell(scene, turn, t) {
  const want = [...new Set(sceneNorm([...scene.menu.map(m => m.en), ...Object.values(turn.words || {}), sceneVal(turn.en, scn?.ctx || {visit: 1, order: []}), scene.spell || ''].join(' ')).split(' '))].filter(w => w.length >= 4);
  const notes = [];
  const out = t.split(' ').map(w => {
    if (w.length < 4 || want.includes(w) || sceneKnown(w)) return w;
    const hit = want.map(x => [x, sceneDist(w, x)]).filter(([x, d]) => d <= (x.length >= 7 ? 2 : 1)).sort((a, b) => a[1] - b[1])[0];
    if (!hit) return w;
    notes.push(w + ' → ' + hit[0]);
    return hit[0];
  }).join(' ');
  return {text: out, notes};
}
function sceneHit(re, t, ctx) { return typeof re === 'function' ? re(t, ctx) : re.exec(t); }
function sceneSaid(said, ctx) { const say = sceneVal(said, ctx); return say && {en: sceneVal(say.en, ctx), zh: sceneVal(say.zh, ctx), care: !!sceneVal(say.care, ctx)}; }
// 結果 kind：ok 說得通｜fix 確定要改｜ask 她反問，店員回答後再問｜zh 有中文｜open 網站不確定｜unclear 沒聽懂｜empty 沒寫
function sceneJudge(scene, turn, text, ctx, input) {
  const zh = [...new Set(String(text).match(/[\u3400-\u9fff\uf900-\ufaff]+/g) || [])];
  if (zh.length) {
    const words = [];
    let all = zh.join('、');
    for (const [k, en] of Object.entries(turn.words || {}).sort((a, b) => b[0].length - a[0].length)) {
      if (all.includes(k)) { words.push([k, en]); all = all.split(k).join('、'); }
    }
    return {kind: 'zh', words, zh};
  }
  const spell = sceneSpell(scene, turn, sceneNorm(text)), t = spell.text;
  if (!t) return {kind: 'empty'};
  const base = {t, spell: input === 'voice' ? [] : spell.notes};
  for (const a of turn.asks || []) if (sceneHit(a.re, t, ctx)) return {...base, kind: 'ask', say: sceneSaid(a, ctx), set: a.set};
  const parts = String(text).split(/[.!?,;\n]+/).map(sceneNorm).filter(Boolean);
  for (const f of turn.fixes || []) {
    if (f.when && !f.when(ctx)) continue;                      // 只在某種問法才算錯
    if (f.typed && input === 'voice') continue;                // 聽寫常把 iced 寫成 ice，不算她錯
    const m = f.part ? parts.map(x => f.re.exec(x)).find(Boolean) : sceneHit(f.re, t, ctx);
    if (m) return {...base, kind: 'fix', fix: f, clue: sceneVal(f.clue, ctx, m), full: sceneVal(f.full, ctx, m), say: f.say && {en: sceneVal(f.say.en, ctx, m), zh: sceneVal(f.say.zh, ctx, m)}};
  }
  if (turn.off && turn.off.re(t, ctx)) return {...base, kind: 'ask', say: sceneSaid(turn.off, ctx)};
  for (const o of turn.ok || []) if (sceneHit(o.re, t, ctx)) return {...base, kind: 'ok', ok: o};
  const words = t.split(' ');
  if ((typeof turn.open === 'function' ? turn.open(t) : turn.open) && words.length >= 3 && words.filter(sceneKnown).length / words.length >= .7) return {...base, kind: 'open'};
  return {...base, kind: 'unclear'};
}

// ---- 進行
function sceneStart(id) {
  const scene = sceneGet(id), st = sceneStore(), visit = st.runs.filter(r => r.scene === scene.id && r.done).length + 1;
  const run = {id: crypto.randomUUID(), day: poolDay(missionDate()), scene: scene.id, visit, turns: [], done: false, started: new Date().toISOString(), ended: null};
  scn = {scene, run, ctx: {visit, order: []}, pending: Object.keys(st.review).filter(k => Object.hasOwn(scene.turns, k)), face: 'hello', served: [], draft: '', input: 'type', said: '', mission: 0, end: false};
  scn.poses = [...Object.values(scene.art), ...scene.menu.flatMap(m => [m.pic, m.plain])].filter(x => typeof x === 'string').map(x => Object.assign(new Image(), {src: sceneSrc(x)}));   // 先載好，換姿勢才不會閃
  sceneAsk(scene.first, null);
  page('scene');
  sceneMicCheck();
  sceneSay();
}
function sceneTurn() { return scn.scene.turns[scn.turn]; }
function sceneAsk(id, react) {
  const turn = scn.scene.turns[id];
  Object.assign(scn, {turn: id, tries: 0, attempts: [], fix: null, help: [], model: '', clue: '', coach: null, zh: false, draft: '', input: 'type', mission: turn.mission, retry: scn.pending.includes(id)});
  scn.hold = '';
  if (turn.serve) {
    scn.served = scn.scene.served(scn.ctx);
    const pose = scn.scene.serveFace?.(scn.ctx);
    if (pose) Object.assign(scn, {face: pose.face, hold: pose.id});
  }
  scn.q = sceneVal(turn.en, scn.ctx).match(/[^.!?]+\?/g)?.at(-1).trim() || '';
  scn.line = {en: [react?.en, sceneVal(turn.en, scn.ctx)].filter(Boolean).join(' '), zh: [react?.zh, sceneVal(turn.zh, scn.ctx)].filter(Boolean).join('')};
}
// 回答完她的反問，只把問句再問一次（不重複「歡迎光臨」）。
function sceneAgainLine(say) {
  const turn = sceneTurn(), last = (text, mark) => (text.match(mark) || [text]).at(-1).trim();
  const more = say === scn.scene.again.unclear || !/\?\s*$/.test(say.en);
  return {en: say.en + (more ? ' ' + last(sceneVal(turn.en, scn.ctx), /[^.!?]+\?/g) : ''), zh: say.zh + (more ? last(sceneVal(turn.zh, scn.ctx), /[^。！？]+？/g) : '')};
}
function sceneModel(text) { return sceneVal(sceneTurn().model, scn.ctx, text || ''); }
function sceneSend() {
  if (!scn || scn.end) return;
  if (sceneMic.state === 'on' && scn.input === 'voice') { sceneRec?.stop(); return; }   // 還在收音就按送出：先收好整句給她看
  if (scn.coach) { sceneCoachSend(); return; }
  sceneMicStop();
  const text = String(document.getElementById('sceneInput')?.value || '').trim().slice(0, 200);
  const turn = sceneTurn(), res = sceneJudge(scn.scene, turn, text, scn.ctx, scn.input);
  scn.draft = text; scn.clue = ''; scn.good = '';
  if (res.kind === 'empty') { scn.clue = '先說一句或打一句。'; sceneScreen(); return; }
  scn.attempts.push(text.slice(0, 120));
  scn.said = text;
  const spell = res.spell?.length ? '拼字：' + res.spell.join('、') : '';
  if (res.kind === 'zh') {
    sceneHelp('zh');
    scn.face = 'think';
    scn.clue = res.words.length ? res.words.map(([k, en]) => k + '＝' + en).join('，') + '　用英文再說一次。' : '「' + res.zh.join('、') + '」換成英文說說看。';
    sceneScreen(); return;
  }
  if (res.kind === 'ask') {
    res.set?.(scn.ctx, res.t);
    Object.assign(scn, {face: 'hello', line: sceneAgainLine(res.say), draft: '', zh: false, clue: spell});
    sceneScreen(); sceneSay(); return;
  }
  if (res.kind === 'ok' || res.kind === 'open') {
    res.ok?.set?.(scn.ctx, res.t);
    const react = res.kind === 'open' ? turn.openSay || {en: 'Oh, I see! Thank you for telling me.', zh: '喔，原來如此！謝謝你告訴我。'} : sceneSaid(res.ok.say, scn.ctx);
    const good = [res.kind === 'open' ? '這句網站不確定對不對，會留給大人看。' : '', spell].filter(Boolean);
    sceneDone(res.kind === 'open' ? 'open' : scn.model ? 'model' : scn.fix ? 'fixed' : 'ok', react, good.join('　'), {t: res.t, open: res.kind === 'open'});
    return;
  }
  // 要改或沒聽懂：第一次只給線索，第二次才給示範。
  scn.tries++;
  scn.face = 'think';
  if (res.kind === 'fix') scn.fix = {id: res.fix.id, label: res.fix.label};
  const say = scn.tries > 1 ? 'model' : res.kind;
  scn.line = say === 'model' ? scn.scene.again.model : sceneAgainLine(res.say || scn.scene.again[say]);
  scn.zh = false;
  if (scn.tries > 1) Object.assign(scn, {face: 'hello', model: sceneModel(res.t)});
  scn.clue = res.kind === 'fix' ? (scn.tries > 1 && res.full ? res.full : res.clue) : sceneVal(turn.clue, scn.ctx);
  if (spell) scn.clue += '　' + spell;
  sceneScreen();
  sceneSay();
}
// ---- 美國人會這樣說（家長 12/22：「在小孩回答後，針對美國口語化的回答給予建議」）
// 只比對事先寫好的說法：對到就針對她的句子教一句；沒對到（或網站不確定）就給這一題的通用說法，不假裝分析過。
function sceneUs(turn, t, open) {
  const list = turn.us || [], u = open ? list.find(x => x.general) : list.find(x => !x.re || sceneHit(x.re, t, scn.ctx));
  if (!u || u.none) return null;
  return {natural: !!u.natural, general: !!(u.general || open), en: u.natural ? '' : sceneVal(u.en, scn.ctx, t), zh: sceneVal(u.zh, scn.ctx, t)};
}
function sceneCoachWords(text) { return sceneNorm(text).split(' ').filter(Boolean).map(w => (Object.hasOwn(SCENE_NUM, w) && w.length > 2 ? String(SCENE_NUM[w]) : w)); }
// 跟著說一次：只比對文字（聽寫或打字）少了哪些字，不評發音，也不算對錯。
function sceneCoachSend() {
  sceneMicStop();
  const text = String(document.getElementById('sceneInput')?.value || '').trim().slice(0, 200), c = scn.coach;
  const got = sceneCoachWords(text);
  if (!got.length) { c.note = '跟著說或打一次，或按「下一句」。'; sceneScreen(); return; }
  const miss = [];
  for (const w of sceneCoachWords(c.en)) { const at = got.indexOf(w); if (at < 0) miss.push(w); else got.splice(at, 1); }
  const by = scn.input === 'voice' ? 'voice' : 'type';
  if (!miss.length) { c.log.repeat = by; sceneCoachNext('跟上了！'); return; }
  c.log.repeat = c.log.repeat || 'try';
  scn.draft = '';
  scn.input = 'type';
  c.note = (by === 'voice' ? '網站沒聽到：' : '還少了：') + miss.join('、') + '。再一次，或按「下一句」。';
  sceneScreen();
  sceneVoice([c.en]);
}
function sceneCoachNext(good) {
  if (!scn?.coach) return;
  sceneMicStop();
  const {en, next} = scn.coach;
  scn.coach = null;
  scn.said = good ? en : '';
  scn.good = good || '';
  sceneGo(next, null);
}
function sceneDone(result, react, good, heard) {
  const st = sceneStore(), id = scn.turn;
  const us = heard ? sceneUs(sceneTurn(), heard.t, heard.open) : null, log = {id, q: scn.q, result, tries: scn.tries, said: scn.attempts.slice(-5), fix: scn.fix?.label || '', help: scn.help.slice(), input: scn.input};
  if (us) log.us = us.natural ? {natural: true} : {en: us.en, repeat: ''};
  scn.run.turns.push(log);
  if (!st.runs.includes(scn.run)) { st.runs.push(scn.run); if (st.runs.length > 200) st.runs.splice(0, st.runs.length - 200); }
  // 沒有自己答對的句子，下一次先出；自己答對就拿掉。
  if (result === 'ok' && !scn.help.length) delete st.review[id];
  else if (result === 'fixed' || result === 'model' || (result === 'ok' && scn.help.includes('hint'))) st.review[id] = {day: scn.run.day, fix: scn.fix?.label || ''};
  scn.good = [good, us?.natural ? us.zh : ''].filter(Boolean).join('　');
  scn.care = !!react?.care;                                   // 她說了難過的事，露娜不笑
  scn.face = scn.care ? 'think' : 'happy';
  const next = scn.scene.next(id, scn.ctx, scn.pending);
  if (us && !us.natural) {
    const say = react || scn.scene.coachReact, lead = scn.scene.coach;
    Object.assign(scn, {coach: {...us, next, log: log.us, note: ''}, draft: '', input: 'type', clue: '', model: '', zh: false, line: {en: say.en + ' ' + lead.en, zh: say.zh + lead.zh}});
    save();
    sceneScreen();
    sceneSay();
    return;
  }
  sceneGo(next, react);
}
function sceneGo(next, react) {
  scn.face = scn.care ? 'think' : 'happy';
  if (next) sceneAsk(next, react);
  else {
    const end = scn.scene.end;
    Object.assign(scn, {end: true, face: scn.care ? 'hello' : 'happy', zh: false, line: {en: [react?.en, end.en].filter(Boolean).join(' '), zh: [react?.zh, end.zh].filter(Boolean).join('')}});
    scn.run.done = true;
    scn.run.ended = new Date().toISOString();
  }
  save();
  sceneScreen();
  sceneSay();
}
// 看過示範還是想先往下走：照示範的內容繼續，這句留到下一次。
function sceneSkip() {
  if (!scn?.model) return;
  const res = sceneJudge(scn.scene, sceneTurn(), scn.model, scn.ctx, 'type');
  res.ok?.set?.(scn.ctx, res.t);
  sceneDone('model', sceneSaid(res.ok?.say, scn.ctx), '');
}
function sceneHelp(kind) { if (!scn.help.includes(kind)) scn.help.push(kind); }
function sceneHint() { sceneKeep(); sceneHelp('hint'); scn.face = 'think'; scn.clue = sceneVal(sceneTurn().clue, scn.ctx); scn.frame = scn.turn; sceneScreen(); }
function sceneZh() { sceneKeep(); scn.zh = !scn.zh; if (scn.zh && !scn.end && !scn.coach) sceneHelp('zh'); sceneScreen(); }
function sceneRestart() { sceneStart(scn.scene.id); }
function sceneLeave() { sceneMicStop(); sceneQuiet(); scn = null; page('daily'); }
function sceneMenu(id) { sceneKeep(); scn.menuZh = scn.menuZh === id ? '' : id; sceneScreen(); sceneVoice([scn.scene.menu.find(m => m.id === id).en]); }
function sceneKeep() { const el = document.getElementById('sceneInput'); if (el && scn) scn.draft = el.value; }

// ---- 露娜的聲音：用裝置本來的語音（家長：先不改，維持 Chrome）
function sceneQuiet() { sceneTalkToken++; try { speechSynthesis.cancel(); } catch {} sceneTalking(false); }
// 姿勢：開心先停一下再回到平常；平常的樣子在說話時換成說話的圖。
function scenePose() {
  const el = document.getElementById('sceneLuna');
  if (!el || !scn) return;
  const art = scn.scene.art, src = sceneSrc(scn.talking && scn.face === 'hello' ? art.talk : art[scn.face] || art.hello);
  if (el.getAttribute('src') !== src) el.src = src;
  el.classList.toggle('talk', !!scn.talking);
}
function sceneTalking(on) { if (scn) scn.talking = on; scenePose(); }
function sceneSettle() {
  clearTimeout(sceneFaceTimer);
  if (scn?.face === 'happy' && !scn.end) sceneFaceTimer = setTimeout(() => { if (scn?.face === 'happy' && !scn.end) { scn.face = 'hello'; scenePose(); } }, 1600);
}
function sceneVoice(lines) {
  if (sceneMic.state === 'on') { sceneMicSay('先按「說完了」，再聽。'); return; }   // 收音時不放聲音，免得把喇叭的聲音聽進去
  if (typeof listenSpeechOK !== 'function' || !listenSpeechOK()) return;
  sceneQuiet();
  const pitch = scn?.scene.pitch || 1.15, token = sceneTalkToken, voice = listenVoices().W, luna = on => { if (token === sceneTalkToken) sceneTalking(on); };
  lines.filter(Boolean).forEach((text, i, all) => {
    const u = new SpeechSynthesisUtterance(text.replace(/café/gi, 'cafe'));
    u.lang = 'en-US'; u.rate = .85; u.pitch = pitch;
    if (voice) u.voice = voice;
    u.onstart = () => luna(true);
    u.onend = u.onerror = () => { if (i === all.length - 1) luna(false); };
    speechSynthesis.speak(u);
  });
}
function sceneSay() { if (scn) sceneVoice([scn.line.en, scn.end ? '' : scn.coach?.en || scn.model]); }

// ---- 說話輸入：只在裝置上辨識
function sceneSR() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
async function sceneMicCheck() {
  if (['ready', 'loading', 'on'].includes(sceneMic.state)) return;
  let state = 'none';
  try {
    const SR = sceneSR();
    if (SR && typeof SR.available === 'function' && 'processLocally' in new SR()) {
      const r = await SR.available({langs: ['en-US'], processLocally: true});
      state = r === 'available' ? 'ready' : ['downloadable', 'downloading'].includes(r) && typeof SR.install === 'function' ? 'download' : 'none';
    }
  } catch (error) { console.info('這台裝置不能在本機辨識語音，改用打字', error); }
  sceneMic = {state, note: ''};
  if (view === 'scene' && scn) { sceneKeep(); sceneScreen(); }
}
// 下載英文語音包會用到裝置空間，所以一定要大人按了才開始。
function sceneMicAsk() { sceneKeep(); sceneMic.ask = !sceneMic.ask; sceneScreen(); }
// 瀏覽器不會回報下載進度，有時也一直不回答：畫面顯示已等多久，每 5 秒自己查一次，等超過 SCENE_MIC_WAIT 秒就說清楚並讓大人再試。
const SCENE_MIC_WAIT = 90;
let sceneMicTimer = 0;
function sceneMicSet(next) {
  if (!['loading', 'stuck'].includes(sceneMic.state)) return;
  if (next.state !== 'loading') { clearInterval(sceneMicTimer); sceneMicTimer = 0; }
  sceneMic = {note: '', ...next};
  if (view === 'scene' && scn) { sceneKeep(); sceneScreen(); }
}
function sceneMicInstall() {
  sceneKeep();
  const since = Date.now(), options = {langs: ['en-US'], processLocally: true};
  sceneMic = {state: 'loading', note: '', since};
  sceneScreen();
  clearInterval(sceneMicTimer);
  let ticks = 0;
  sceneMicTimer = setInterval(() => {
    const el = document.getElementById('sceneMicTime');
    if (el) el.textContent = sceneMicTime();
    if (Date.now() - since >= SCENE_MIC_WAIT * 1000) return sceneMicSet({state: 'stuck'});
    if (++ticks % 5 === 0) Promise.resolve(sceneSR().available(options)).then(r => { if (r === 'available') sceneMicSet({state: 'ready'}); }, () => {});
  }, 1000);
  // 晚一點才裝好也算：不管還在等或已經提示過，裝好就直接打開「說」。
  return Promise.resolve().then(() => sceneSR().install(options)).then(ok => {
    if (ok) sceneMicSet({state: 'ready'}); else if (sceneMic.since === since) sceneMicSet({state: 'stuck'});
  }, error => { console.info('英文語音包沒有裝好', error); if (sceneMic.since === since) sceneMicSet({state: 'stuck'}); });
}
function sceneMicTime() { const s = Math.max(0, Math.round((Date.now() - (sceneMic.since || Date.now())) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
// 收音由孩子自己結束（家長 12/24：「說話按鈕自動停止太快，請讓小孩手動停止在停止收音」）：
// 停頓時瀏覽器會自己結束一段，就馬上接著聽下一段，前後的字接起來，按「說完了」才整理成一句。
const SCENE_MIC_MAX = 120;   // 忘了按時的保險：最多開 2 分鐘
function sceneMicStop() { if (sceneRec) { const r = sceneRec; sceneRec = null; r.abort(); } if (sceneMic.state === 'on') sceneMic = {state: 'ready', note: ''}; }
function sceneMicSay(note) { sceneMic.note = note; const el = document.getElementById('sceneMicNote'); if (el) el.textContent = note; }
function sceneMicStart() {
  if (sceneMic.state === 'on') { sceneRec?.stop(); return; }
  if (sceneMic.state !== 'ready') return;
  sceneKeep();
  sceneQuiet();
  let rec = null, before = '', heard = '', stopping = false, began = 0, quick = 0, late = 0;
  const me = {
    stop() {
      if (stopping) return;
      stopping = true;
      sceneMicSay('整理中…');
      late = setTimeout(() => finish(), 3000);
      try { rec.stop(); } catch { finish(); }
    },
    abort() { clearTimeout(late); clearTimeout(limit); try { rec?.abort(); } catch {} }
  };
  const limit = setTimeout(() => me.stop(), SCENE_MIC_MAX * 1000);
  const finish = (state = 'ready', note = '') => {
    if (sceneRec !== me) return;
    sceneRec = null;
    me.abort();
    sceneMic = {state, note: heard ? '我聽到這句，對的話按「送出」。' : note || '沒聽清楚，再說一次或用打字。'};
    if (view === 'scene' && scn) { sceneKeep(); sceneScreen(); }
  };
  const listen = () => {
    const r = new (sceneSR())();
    r.lang = 'en-US'; r.interimResults = false; r.continuous = true;
    r.processLocally = true;
    if (r.processLocally !== true) { finish('none', '這台裝置用打字回答。'); return; }
    rec = r;
    began = Date.now();
    let got = false;
    r.onresult = e => {
      if (sceneRec !== me || rec !== r) return;
      const now = [...e.results].map(x => x[0]?.transcript || '').join(' ');
      const text = (before + ' ' + now).replace(/\s+/g, ' ').trim();
      if (!text || text === heard) return;
      got = true;
      heard = text;
      if (scn) { scn.draft = heard; scn.input = 'voice'; const box = document.getElementById('sceneInput'); if (box) box.value = heard; }
    };
    r.onerror = e => {
      if (sceneRec !== me || rec !== r) return;
      if (e.error === 'not-allowed') finish('ready', '麥克風沒有打開，先用打字。');
      else if (e.error === 'audio-capture') finish('ready', '找不到麥克風，先用打字。');
      else if (/service-not-allowed|language-not-supported/.test(e.error)) finish('none', '這台裝置用打字回答。');
    };
    r.onend = () => {
      if (sceneRec !== me || rec !== r) return;
      quick = !got && Date.now() - began < 700 ? quick + 1 : 0;
      if (stopping || quick >= 4) { finish(); return; }
      before = heard;
      listen();
    };
    try { r.start(); } catch (error) { console.info('麥克風沒有開始', error); finish('ready', '麥克風沒有打開，先用打字。'); }
  };
  sceneRec = me;
  sceneMic = {state: 'on', note: '正在聽，說完請按「說完了」。'};
  sceneScreen();
  listen();
}

// ---- 畫面
const sceneGlossBase = tapWordGloss;
tapWordGloss = function (word) {
  const key = wordKey(word), own = scn?.scene.gloss || {};
  const hit = view === 'scene' && (Object.hasOwn(own, key) ? own[key] : Object.hasOwn(SCENE_GLOSS, key) && SCENE_GLOSS[key]);
  return hit ? {base: key, meaning: hit} : sceneGlossBase(word);
};
function sceneTapWord(el) {
  sceneQuiet();
  if (!scn.end && !scn.coach) sceneHelp('word');
  tapWord(el.dataset.word, {text: el.dataset.text, source: '情境對話'});
}
function sceneWords(text) {
  return String(text).split(/([A-Za-zé]+(?:['’][A-Za-z]+)?)/).map((w, i) => i % 2
    ? '<button type="button" class="scene-word" data-word="' + E(w) + '" data-text="' + E(text) + '" onclick="sceneTapWord(this)">' + E(w) + '</button>' : E(w)).join('');
}
function sceneMicHTML() {
  const m = sceneMic;
  if (m.state === 'ready' || m.state === 'on') return '<button type="button" class="' + (m.state === 'on' ? 'scene-on' : '') + '" onclick="sceneMicStart()">' + (m.state === 'on' ? '⏹ 說完了' : '🎤 說') + '</button>';
  return '';
}
function sceneMicNote() {
  const m = sceneMic;
  if (m.note) return '<p class="scene-small" role="status" id="sceneMicNote">' + E(m.note) + '</p>';
  if (m.state === 'loading') return '<p class="scene-small"><span class="scene-wait" aria-hidden="true"></span> <span role="status">英文語音包下載中，先用打字。</span> <span aria-hidden="true">已等 <span id="sceneMicTime">' + sceneMicTime() + '</span></span></p>';
  if (m.state === 'stuck') return '<p class="scene-small" role="status">語音包還沒裝好，先用打字。 ' + btn('再試一次', 'sceneMicInstall()') + '</p><details class="scene-small"><summary>大人看：怎麼裝</summary>用 Chrome 開啟：設定 → 無障礙設定 → 打開「即時字幕」。那裡會下載同一種英文語音檔，下載完回來按「再試一次」。</details>';
  if (m.state === 'download') return '<p class="scene-small">' + (m.ask
    ? '第一次要請大人按：會在這台電腦下載英文語音包，聲音只在電腦裡辨識。 ' + btn('大人按：下載', 'sceneMicInstall()') + ' ' + btn('先不要', 'sceneMicAsk()')
    : btn('🎤 開啟說話', 'sceneMicAsk()')) + '</p>';
  if (m.state === 'none') return '<p class="scene-small">這台裝置用打字回答。</p>';
  return '';
}
function sceneScreen() {
  if (!scn) { view = 'daily'; return sceneRenderBase(); }
  const sc = scn.scene, turn = sceneTurn(), art = sc.art, total = sc.missions.length, doneN = scn.end ? total : scn.mission;
  const menu = sc.board ? sc.board(scn) : '<div class="scene-menu"><b>MENU</b>' + sc.menu.map(m => '<button type="button" onclick="sceneMenu(\'' + m.id + '\')"><span>' + (m.pic ? '<img src="' + sceneSrc(m.pic) + '" alt="">' : m.icon + ' ') + E(m.en) + '</span><small>' +
    (scn.menuZh === m.id ? E(m.zh) : m.price + ' 元') + '</small></button>').join('') + '</div>';
  const held = scn.hold ? scn.served.findIndex(x => x.id === scn.hold) : -1;
  const onCounter = scn.served.filter((x, i) => i !== held).map(x => '<img src="' + sceneSrc(x.pic) + '" alt="">').join('');
  const stage = '<div class="scene-stage' + (sc.look ? ' scene-' + sc.look : '') + '" style="--bg:url(\'' + sceneSrc(art.bg) + '\');--part:' + art.counter + '">' +
    '<div class="scene-bubble"><b>' + E(sc.name) + '</b><p lang="en">' + sceneWords(scn.line.en) + '</p>' + (scn.zh ? '<p class="scene-zh">' + E(scn.line.zh) + '</p>' : '') + '</div>' +
    '<div class="scene-room">' + menu + '<img id="sceneLuna" class="scene-luna" src="' + sceneSrc(art.hello) + '" alt="' + E(sc.nameZh) + '"></div>' +
    '<div class="scene-counter"><span aria-hidden="true">' + onCounter + '</span></div></div>';
  const top = '<div class="scene-top"><b>' + sc.icon + ' ' + E(sc.title) + '</b><span>任務 ' + doneN + ' / ' + total + (scn.end ? '' : '：' + E(sc.missions[scn.mission])) + '</span></div>';
  const tools = '<p class="scene-tools">' + btn('🔊 再聽一次', 'sceneSay()') + btn(scn.zh ? '收起中文' : '看中文', 'sceneZh()') +
    (scn.end ? '' : (scn.coach ? '' : btn('💡 提示', 'sceneHint()')) + btn('重來', 'sceneRestart()') + btn('離開', 'sceneLeave()')) + '</p>';
  const good = scn.good || scn.coach ? '<p class="scene-good" role="status">✓ ' + E(scn.said) + (scn.good ? '<br><small>' + E(scn.good) + '</small>' : '') + '</p>' : '';
  let below;
  if (scn.end) {
    const turns = scn.run.turns, own = turns.filter(t => t.result === 'ok').length;
    const again = [...new Set(turns.filter(t => ['fixed', 'model'].includes(t.result)).map(t => t.fix || sceneVal(sc.turns[t.id].model, scn.ctx, '')))];
    below = good + '<div class="scene-note"><p>今天說了 ' + turns.length + ' 句，第一次就說好 ' + own + ' 句。</p>' + (again.length ? '<p>下次再練：' + again.map(E).join('；') + '</p>' : '') + '</div>' +
      '<p class="scene-tools">' + btn('再玩一次', 'sceneRestart()', 'primary') + btn('回首頁', 'sceneLeave()') + '</p>';
  } else {
    const frame = scn.frame === scn.turn && !scn.model ? '<p lang="en">' + E(sceneVal(turn.frame, scn.ctx)) + '</p>' : '';
    const note = scn.clue || scn.model ? '<div class="scene-note" role="status">' + (scn.clue ? '<p>💡 ' + E(scn.clue) + '</p>' : '') + frame +
      (scn.model ? '<p lang="en"><b>' + sceneWords(scn.model) + '</b> ' + btn('🔊', 'sceneVoice([scn.model])') + '</p><p class="scene-tools">跟著說一次，或 ' + btn('下一句', 'sceneSkip()') + '</p>' : '') + '</div>' : '';
    const c = scn.coach;
    const coach = c ? '<div class="scene-note scene-us" role="status"><p class="scene-us-top">💬 ' + (c.general ? '這一題，美國人也常說' : '美國人會這樣說') + '</p><p class="scene-us-line" lang="en"><b>' + sceneWords(c.en) + '</b> ' + btn('🔊', 'sceneVoice([scn.coach.en])') + '</p><p>' + E(c.zh) + '</p>' +
      (c.note ? '<p>' + E(c.note) + '</p>' : '') + '<p class="scene-tools">跟著說一次，或 ' + btn('下一句', 'sceneCoachNext()') + '</p></div>' : '';
    below = good + (c ? coach : note) + (scn.retry && !c ? '<p class="scene-small">🔁 上次練過</p>' : '') +
      '<form class="scene-answer" onsubmit="event.preventDefault();sceneSend()">' + sceneMicHTML() +
      '<input id="sceneInput" type="text" lang="en" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + (c ? '跟著說一次' : '用英文回答') + '" placeholder="' + (c ? '跟著說或打一次' : '用英文回答') + '" value="' + E(scn.draft) + '">' +
      '<button type="submit" class="primary">送出</button></form>' + sceneMicNote();
  }
  const luna = document.getElementById('sceneLuna');
  $('#app').innerHTML = '<section class="panel scene-talk">' + top + stage + below + tools + '</section>';
  if (luna) document.getElementById('sceneLuna').replaceWith(luna);   // 沿用同一張圖，畫面更新時人物不會閃
  scenePose();
  sceneSettle();
  const box = document.getElementById('sceneInput');
  if (box) {
    box.oninput = () => { if (scn) scn.input = 'type'; };
    if (window.matchMedia?.('(hover:hover) and (pointer:fine)').matches) { box.focus({preventScroll: true}); box.setSelectionRange(box.value.length, box.value.length); }
  }
  // 換到「美國人會這樣說」或下一句時，把該看的地方捲進畫面；其他更新不動捲軸
  const at = scn.turn + (scn.coach ? '+' : '');
  if (box && scn.at !== at) {
    const first = !scn.at;
    scn.at = at;
    if (!first) (scn.coach ? box.form : document.querySelector('.scene-stage')).scrollIntoView?.({block: 'nearest'});
  }
}
const sceneRenderBase = render;
render = function () {
  if (view !== 'scene') { if (scn) { sceneMicStop(); sceneQuiet(); scn = null; } return sceneRenderBase(); }
  sceneScreen();
};
(function sceneStyle() {
  if (document.getElementById('sceneStyle')) return;
  const s = document.createElement('style');
  s.id = 'sceneStyle';
  s.textContent = '.scene-talk{max-width:860px;margin-inline:auto}.scene-top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.3em 1em;margin-bottom:.6em}' +
    '.scene-answer{scroll-margin-bottom:12px}.scene-stage{scroll-margin-top:52px}' +
    '.scene-stage{position:relative;overflow:hidden;border-radius:16px;--size:600px;--down:72px;background:var(--bg) left bottom calc(-1*var(--down))/auto var(--size) no-repeat,linear-gradient(90deg,#96562f calc(var(--size)*.415),#5a2a10 calc(var(--size)*.42));display:flex;flex-direction:column}' +
    '.scene-bubble{position:relative;z-index:3;margin:14px 14px 0;padding:10px 16px;background:#fffdf6;color:#2c2340;border-radius:16px;box-shadow:0 3px 10px #0005}' +
    '.scene-bubble:after{content:"";position:absolute;right:22%;bottom:-13px;border:7px solid transparent;border-top-color:#fffdf6}' +
    '.scene-bubble b{font-size:.8em;color:#7a4a9a}.scene-bubble p{margin:.15em 0;font-size:1.3em;line-height:1.5}.scene-bubble .scene-zh{font-size:1em;color:#5b5470}' +
    '.scene-talk .scene-word{all:unset;cursor:pointer;border-bottom:1px dotted currentColor}.scene-talk .scene-word:hover,.scene-talk .scene-word:focus-visible{background:#ffe9a8;color:#2c2340}' +
    '.scene-room{position:relative;display:flex;justify-content:space-between;align-items:flex-end;height:390px;padding:0 9% 0 2.5%}' +
    '.scene-menu{align-self:center;width:min(46%,250px);background:#2d3b35;border:5px solid #9a6b3f;border-radius:10px;padding:8px;color:#fdf6e3;display:grid;gap:4px;text-align:center;margin-bottom:96px}' +
    '.scene-talk .scene-menu button{all:unset;cursor:pointer;display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 .6em;text-align:left;padding:6px 8px;border-radius:6px;background:#ffffff14}' +
    '.scene-talk .scene-menu button:focus-visible{outline:2px solid #ffe08a}.scene-menu small{color:#ffe08a}' +
    '.scene-luna{height:calc(100% - var(--size)*var(--part) + var(--down) + 34px);margin-bottom:calc(var(--size)*var(--part) - var(--down) - 34px);max-width:54%;object-fit:contain;object-position:bottom;transform-origin:bottom;animation:sceneIdle 4s ease-in-out infinite}.scene-luna.talk{animation:sceneTalk .5s ease-in-out infinite}' +
    '@keyframes sceneIdle{50%{transform:translateY(3px)}}@keyframes sceneTalk{50%{transform:translateY(-4px) rotate(.6deg)}}@media(prefers-reduced-motion:reduce){.scene-luna,.scene-luna.talk{animation:none}}' +
    '.scene-counter{position:absolute;z-index:2;left:0;right:0;bottom:0;height:calc(var(--size)*var(--part) - var(--down));background:var(--bg) left bottom calc(-1*var(--down))/auto var(--size) no-repeat}.scene-counter span{position:absolute;left:4%;right:42%;bottom:18px;display:flex;justify-content:center;align-items:flex-end;gap:10px}.scene-counter img{flex:0 1 74px;min-width:0;width:74px;height:auto;filter:drop-shadow(0 5px 4px #0006)}.scene-menu span{display:flex;align-items:center;gap:.4em}.scene-menu img{width:34px;height:34px;object-fit:contain}' +
    '.scene-town{background:var(--bg) left bottom calc(-1*var(--down))/auto var(--size) no-repeat,linear-gradient(#a5d3ec,#cfc2ac)}.scene-talk .town-map{background:#f3ead2;color:#4a3a26;width:min(50%,330px);margin-bottom:84px}.town-grid{position:relative;height:236px;border-radius:6px;background:#cfe3bd;overflow:hidden}.town-grid svg{position:absolute;inset:0;width:100%;height:100%}.town-road{stroke:#fffaf0;stroke-width:20;fill:none}.town-line{stroke:#d9c9a8;stroke-width:1.5;stroke-dasharray:6 5;fill:none}.town-route{stroke:#d2452f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;fill:none}.scene-talk .town-map .town-grid button{position:absolute;width:42%;height:12.5%;box-sizing:border-box;padding:0 2px;display:flex;flex-wrap:nowrap;align-items:center;justify-content:center;gap:3px;background:#fffdf6;border:1px solid #b9a57e;font-size:.82em;line-height:1.05;text-align:center}.town-grid i{font-style:normal}.scene-talk .town-map .town-left{left:2%}.scene-talk .town-map .town-right{right:2%}.scene-talk .town-map .town-r1{top:3%}.scene-talk .town-map .town-r2{top:32%}.scene-talk .town-map .town-r3{top:47%}.scene-talk .town-map .town-r4{top:72%}.scene-talk .town-map .town-grid .town-goal{background:#ffe08a;border:2px solid #d2452f;font-weight:700}.town-start{position:absolute;left:50%;bottom:0;transform:translateX(-50%);color:#d2452f;font-size:1.25em;line-height:1}' +
    '.scene-answer{display:flex;gap:.5em;margin-top:.8em}.scene-answer input{flex:1;min-width:0;box-sizing:border-box;font-size:1.15em;padding:.5em .7em;border-radius:10px}.scene-answer button{white-space:nowrap}.scene-on{background:#c0392b!important;color:#fff!important}' +
    '.scene-note,.scene-good{margin:.7em 0 0;padding:.4em .8em;border-left:4px solid #e0a030;background:rgba(224,160,48,.1);border-radius:6px}.scene-good{border-color:#4a9a5a;background:rgba(74,154,90,.1)}.scene-note p{margin:.3em 0}.scene-us{border-color:#4a7ab8;background:rgba(74,122,184,.12)}.scene-us-line{font-size:1.25em}.scene-us-top{font-weight:700;color:#2f5f9e}.scene-talk .scene-good small{color:inherit;opacity:1;font-size:.95em}' +
    '.scene-wait{display:inline-block;width:1em;height:1em;border:.18em solid currentColor;border-right-color:transparent;border-radius:50%;vertical-align:-.15em;animation:sceneSpin 1s linear infinite}@keyframes sceneSpin{to{transform:rotate(1turn)}}' +
    '.scene-tools{display:flex;flex-wrap:wrap;gap:.5em;align-items:center;margin:.8em 0 0}.scene-small{font-size:.9em;opacity:.85;margin:.5em 0 0}' +
    '@media(max-width:560px){.scene-stage{--size:460px;--down:64px}.scene-room{height:320px;padding:0 0 0 8px}.scene-bubble{margin:10px 10px 0}.scene-bubble p{font-size:1.15em}.scene-menu{width:50%;font-size:.8em;margin-bottom:80px;padding:5px;gap:3px;border-width:4px}.scene-talk .scene-menu button{padding:3px 6px}.scene-luna{max-width:52%}.scene-counter span{bottom:12px;gap:6px}.scene-counter img{width:52px;flex-basis:52px}.scene-menu img{width:24px;height:24px}.scene-talk .town-map{width:64%;margin-bottom:70px;padding:6px}.town-grid i{display:none}.town-grid{height:196px}.scene-town .scene-luna{max-width:38%}.scene-talk .town-map .town-grid button{padding:0;width:44.5%;font-size:.92em;letter-spacing:-.02em}.scene-talk .town-map .town-grid .town-goal{font-weight:400}}';
  document.head.appendChild(s);
})();

// ---- 首頁：英文那一頁的「情境對話」一格，放最下面（家長 12/23；不算進每日完成、不給獎勵）
function scenePanel() {
  const played = id => sceneStore().runs.filter(r => r.done && r.scene === id && r.day === poolDay(missionDate())).length;
  return '<section class="panel focus-daily" aria-label="情境對話"><div class="focus-task-grid"><h2 class="uf-title">💬 情境對話</h2>' +
    SCENES.map(sc => [sc, played(sc.id)]).map(([sc, today]) => '<article class="focus-task" data-task-state="waiting"><div class="focus-task-info"><div class="focus-task-title"><h2>' + sc.icon + ' ' + E(sc.title) + '</h2></div><p class="focus-quiet">約 ' + sc.minutes + ' 分鐘' +
      (today ? ' · 今天玩了 ' + today + ' 次' : '') + '</p></div><div class="focus-task-actions">' + focusButton(today ? '再玩一次' : '開始', "sceneStart('" + sc.id + "')") + '</div></article>').join('') + '</div></section>';
}
const sceneBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = sceneBeforeEnglishHub(...args);
  let panel;
  try { panel = scenePanel(); } catch (error) { console.warn('情境對話卡片失敗', error); return html; }
  return html + panel;
};

// ---- 家長每日分析
const sceneParentReport = parentReport;
parentReport = function (d = date()) {
  const r = sceneParentReport(d), runs = sceneStore().runs.filter(x => x.day === (r.date || d) && x.turns.length);
  if (!runs.length) return r;
  const name = {ok: '第一次就說好', fixed: '看線索後改對', model: '看示範', open: '網站不確定，請看一下'}, help = {hint: '按提示', zh: '看中文', word: '點單字'};
  const lines = ['\n【情境對話】'];
  for (const run of runs) {
    const sc = sceneGet(run.scene);
    lines.push(sc.title + '（第 ' + run.visit + ' 次' + (run.done ? '' : '，沒有玩完') + '）');
    for (const t of run.turns) lines.push('・' + (t.q ? t.q : sc.turns[t.id] ? sceneVal(sc.turns[t.id].en, {visit: 1, order: [{id: 'choc', count: 1}]}).split(/(?<=[.!]) /).at(-1) : t.id) + ' → ' + (t.said.join(' ／ ') || '（跳過）') + '｜' + (name[t.result] || t.result) +
      (t.fix ? '（' + t.fix + '）' : '') + (t.help.length ? '｜' + t.help.map(h => help[h] || h).join('、') : '') + (t.input === 'voice' ? '｜用說的' : '') +
      (t.us?.natural ? '｜說法很口語' : t.us ? '｜教了：' + t.us.en + ({voice: '（跟著說了）', type: '（跟著打了）', try: '（試過，沒完全一樣）'}[t.us.repeat] || '（沒有跟著說）') : ''));
  }
  lines.push('對錯由網站規則判斷，不算進每日完成；沒有自己說好的句子下次先出。');
  r.text += lines.join('\n');
  return r;
};
