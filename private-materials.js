'use strict';
// 私人教材（家長 12/16 決定）：有著作權或權利沒確認的國文文章，只存在家長裝置的瀏覽器（IndexedDB）。
// - 家長在「家長管理」匯入 .md／.txt（或本頁匯出的備份 .json），依文章編號和題庫配對。
// - 文章內容不寫進存檔（S）、不進作答紀錄同步、不上傳任何伺服器、不送任何 AI 服務；本檔沒有任何網路連線。
// - 題庫裡標 privateArticle 的篇章，這台裝置沒匯入就不出題；作答畫面出題時才把文章填進畫面。
const PRIVATE_DB_NAME = 'magic-academy-private-materials';
const PRIVATE_DB_STORE = 'articles';
const PRIVATE_BACKUP_FORMAT = 'magic-academy-private-articles';
const privateArticles = new Map();
let privateArticlesReady = false;

function privateDbOpen() {
  return new Promise((ok, fail) => {
    if (typeof indexedDB === 'undefined') { fail(Error('這個瀏覽器不支援 IndexedDB')); return; }
    const req = indexedDB.open(PRIVATE_DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(PRIVATE_DB_STORE)) req.result.createObjectStore(PRIVATE_DB_STORE, {keyPath: 'id'}); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
}
async function privateDbRun(mode, work) {
  const db = await privateDbOpen();
  try {
    return await new Promise((ok, fail) => {
      const tx = db.transaction(PRIVATE_DB_STORE, mode), store = tx.objectStore(PRIVATE_DB_STORE);
      let result;
      Promise.resolve(work(store, value => { result = value; })).catch(fail);
      tx.oncomplete = () => ok(result);
      tx.onerror = () => fail(tx.error);
      tx.onabort = () => fail(tx.error || Error('寫入中斷'));
    });
  } finally { db.close(); }
}
async function privateArticlesLoad() {
  try {
    const rows = await privateDbRun('readonly', (store, done) => { const r = store.getAll(); r.onsuccess = () => done(r.result || []); });
    privateArticles.clear();
    for (const row of rows || []) if (row?.id && row.text) privateArticles.set(row.id, row);
  } catch (error) { console.warn('私人教材讀取失敗', error); }
  privateArticlesReady = true;
  return privateArticles;
}
function privateArticleHas(id) { return privateArticles.has(id); }
function privateArticleText(id) { return privateArticles.get(id)?.text || ''; }

// ---- 題庫裡等私人教材的篇章（依文章編號配對）
function privatePoolPassages() {
  const pool = (typeof S === 'object' && S?.practicePool) || (typeof BUILTIN_PRACTICE_POOL === 'object' ? BUILTIN_PRACTICE_POOL : null);
  return (pool?.chinese?.passages || []).filter(p => p.privateArticle === true)
    .map(p => ({id: p.itemId, title: p.title, questions: (p.questions || []).length, source: p.source?.ref || ''}));
}

// ---- 匯入：.md／.txt 可以一檔一篇，也可以一檔多篇（每篇前面一段 --- 包住的 id、title）
function privateParseFile(name, content) {
  const text = String(content || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  if (/\.json$/i.test(name)) {
    const data = JSON.parse(text);
    if (data?.format !== PRIVATE_BACKUP_FORMAT || !Array.isArray(data.articles)) throw Error('不是私人教材的備份檔');
    return data.articles.map(a => ({id: a.id, title: a.title, source: a.source || '', text: a.text}));
  }
  const blocks = [], re = /(^|\n)---\n([\s\S]*?)\n---\n/g;
  const heads = [...text.matchAll(re)];
  if (!heads.length) {
    const stem = name.replace(/\.[^.]+$/, '');
    const title = (text.match(/^#\s+(.+)$/m) || [])[1] || stem;
    blocks.push({id: stem, title, source: '', text: text.replace(/^#\s+.+\n+/, '')});
    return blocks;
  }
  heads.forEach((m, i) => {
    const meta = {};
    for (const line of m[2].split('\n')) { const kv = line.match(/^\s*([a-zA-Z]+)\s*:\s*(.*)$/); if (kv) meta[kv[1].toLowerCase()] = kv[2].trim(); }
    const start = m.index + m[0].length, end = i + 1 < heads.length ? heads[i + 1].index : text.length;
    let body = text.slice(start, end).replace(/^\s*#\s+.+\n+/, '');
    blocks.push({id: meta.id, title: meta.title || '', source: meta.source || '', text: body});
  });
  return blocks;
}
function privateCleanArticle(a) {
  const id = String(a?.id || '').trim(), body = String(a?.text || '').replace(/\n{3,}/g, '\n\n').trim();
  if (!/^[a-z0-9][a-z0-9:_-]{0,120}$/i.test(id)) return {error: '文章編號「' + (id || '空白') + '」格式不對'};
  if (!body) return {error: id + '：沒有文章內容'};
  if (body.length > 30000) return {error: id + '：文章太長（超過 3 萬字）'};
  return {article: {id, title: String(a.title || '').trim().slice(0, 120), source: String(a.source || '').trim().slice(0, 300),
    text: body, imported: new Date().toISOString()}};
}
async function privateImportFiles(fileList) {
  const files = [...(fileList || [])], ok = [], bad = [];
  for (const f of files) {
    if (!/\.(md|txt|json)$/i.test(f.name)) { bad.push(f.name + '：只收 .md、.txt 或備份 .json'); continue; }
    try {
      for (const raw of privateParseFile(f.name, await f.text())) {
        const {article, error} = privateCleanArticle(raw);
        if (error) bad.push(f.name + '：' + error); else ok.push(article);
      }
    } catch (error) { bad.push(f.name + '：' + (error.message || '讀不到')); }
  }
  if (ok.length) await privateDbRun('readwrite', store => { for (const a of ok) store.put(a); });
  await privateArticlesLoad();
  return {ok, bad};
}
async function privateDelete(ids) {
  await privateDbRun('readwrite', store => { if (ids === 'all') store.clear(); else for (const id of ids) store.delete(id); });
  await privateArticlesLoad();
}
function privateBackup() {
  const articles = [...privateArticles.values()].map(({id, title, source, text, imported}) => ({id, title, source, text, imported}));
  if (!articles.length) { alert('這台裝置還沒有私人教材。'); return; }
  const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10).replaceAll('-', '');
  download('私人教材備份-' + day + '.json', JSON.stringify({format: PRIVATE_BACKUP_FORMAT, version: 1, exported: new Date().toISOString(), articles}, null, 1),
    'application/json');
}

// ---- 家長管理：私人教材區塊
let privateNotice = '';
function privatePanel() {
  const waiting = privatePoolPassages(), have = [...privateArticles.values()];
  const matched = new Map(waiting.map(p => [p.id, p]));
  const missing = waiting.filter(p => !privateArticles.has(p.id));
  const row = a => {
    const m = matched.get(a.id);
    return '<li><b>' + E(a.title || a.id) + '</b> <small>' + E(a.id) + '</small> · ' +
      (m ? '配對題庫 ' + m.questions + ' 題' : '<span class="muted">題庫沒有這個編號</span>') +
      ' <button class="mini" onclick="privateDeleteOne(\'' + E(a.id) + '\')">刪除</button></li>';
  };
  return '<section class="panel" id="private-materials-panel" aria-label="私人教材"><h2>📁 私人教材（只存在這台裝置）</h2>' +
    '<p class="muted">有著作權的文章只放在這個瀏覽器，不會進存檔、不會回傳、不會上傳。匯入一次就好；換裝置或清除瀏覽器資料前先備份。</p>' +
    (privateNotice ? '<p><b>' + E(privateNotice) + '</b></p>' : '') +
    '<p>已匯入 ' + have.length + ' 篇；題庫有 ' + waiting.length + ' 篇等私人教材，還缺 ' + missing.length + ' 篇（缺的篇章暫停出題）。</p>' +
    '<p><label class="btn">匯入 .md／.txt／備份檔<input type="file" accept=".md,.txt,.json,text/markdown,text/plain,application/json" multiple hidden onchange="privateImportPicked(this)"></label> ' +
    '<button onclick="privateBackup()">匯出備份</button> <button onclick="privateDeleteAll()">全部刪除</button></p>' +
    (have.length ? '<details><summary>已匯入的文章（' + have.length + '）</summary><ul>' + have.sort((a, b) => a.id.localeCompare(b.id)).map(row).join('') + '</ul></details>' : '') +
    (missing.length ? '<details><summary>還沒匯入的篇章（' + missing.length + '）</summary><ul>' + missing.map(p => '<li>' + E(p.title) + ' <small>' + E(p.id) + '</small></li>').join('') + '</ul></details>' : '') +
    privateReviewList() + '</section>';
}
function privateReviewList() {
  const list = typeof ARTICLE_RIGHTS === 'object' ? ARTICLE_RIGHTS.review || [] : [];
  if (!list.length) return '';
  return '<details><summary>著作權重新審核清單（' + list.length + '）</summary><ul>' +
    list.map(r => '<li>' + E(r.publicFrom) + '　' + E(r.author) + '〈' + E(r.title) + '〉：' + E(r.action) + '</li>').join('') + '</ul></details>';
}
function privateRefreshPanel() {
  const old = document.getElementById('private-materials-panel');
  if (old) old.outerHTML = privatePanel();
}
async function privateImportPicked(input) {
  try {
    const {ok, bad} = await privateImportFiles(input.files);
    privateNotice = '匯入 ' + ok.length + ' 篇' + (bad.length ? '；有 ' + bad.length + ' 個問題：' + bad.slice(0, 3).join('；') : '');
  } catch (error) { privateNotice = '匯入失敗：' + (error.message || error); }
  input.value = '';
  privateRefreshPanel();
}
async function privateDeleteOne(id) {
  if (!confirm('刪除這台裝置上的「' + id + '」？刪除後這篇的題目會暫停，要再匯入才會出。')) return;
  await privateDelete([id]); privateNotice = '已刪除 ' + id; privateRefreshPanel();
}
async function privateDeleteAll() {
  if (!privateArticles.size || !confirm('刪除這台裝置上全部 ' + privateArticles.size + ' 篇私人教材？建議先匯出備份。')) return;
  await privateDelete('all'); privateNotice = '已全部刪除'; privateRefreshPanel();
}

const privateBeforeRender = render;
render = function (...args) {
  privateBeforeRender(...args);
  if (view !== 'archive' || document.getElementById('private-materials-panel')) return;
  const head = document.querySelector('#app')?.firstElementChild;
  if (head) head.insertAdjacentHTML('afterend', privatePanel());
};

// ---- 作答畫面：私人篇章的文章內容在出題時才填進畫面（題目快照裡沒有全文）
const privateBeforeQuiz = cnQuiz;
cnQuiz = function (...args) {
  privateBeforeQuiz(...args);
  const r = cnState().active, q = r?.questions?.[r.pos];
  if (!q?.passageId || String(q.passageText || '').trim()) return;
  const box = document.querySelector('#app .cn-passage > p');
  if (!box) return;
  if (!privateArticlesReady) {
    box.textContent = '文章讀取中…';
    privateArticlesLoad().then(() => { if (cnState().active === r && r.questions[r.pos] === q) cnQuiz(...args); });
    return;
  }
  const text = privateArticleText(q.passageId);
  if (text) box.innerHTML = E(text).replaceAll('\n', '<br>');
  else box.innerHTML = '<b>這篇文章在這台裝置找不到。</b>請家長到「家長管理 › 私人教材」匯入文章編號 ' + E(q.passageId) + '。';
};

privateArticlesLoad().then(() => { if (view === 'archive') privateRefreshPanel(); });
