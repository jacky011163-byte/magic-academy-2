#!/usr/bin/env node
// 國文閱讀文章著作權檢查（家長 12/16 決定）：權利沒確認的文章不得放進公開倉庫。
// 用法：node .claude/scripts/check-article-rights.mjs [今天日期 YYYY-MM-DD]
// 有 ✗ 就不可合併；⚠ 要人工確認。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TODAY = process.argv[2] || new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const errors = [], warns = [];

// 只取出 `const 名稱 = 字面值` 的字面值來算，不執行檔案裡其他程式。
function literal(src, name) {
  const m = new RegExp('(?:const|let|var)\\s+' + name + '\\s*=\\s*').exec(src);
  if (!m) return undefined;
  let i = m.index + m[0].length, start = i, depth = 0, q = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if ('[{('.includes(c)) depth++;
    else if (']})'.includes(c) && --depth === 0) { i++; break; }
  }
  const scope = new Proxy({}, {has: (t, k) => !(k in globalThis), get: () => ''});
  return new Function('scope', 'with(scope){return (' + src.slice(start, i) + ');}')(scope);
}
const lit = (file, name) => fs.existsSync(path.join(ROOT, file)) ? literal(read(file), name) : undefined;

const AR = lit('article-rights-data.js', 'ARTICLE_RIGHTS');
if (!AR?.items) { console.log('✗ 找不到 article-rights-data.js 的 ARTICLE_RIGHTS'); process.exit(1); }
const LICENSES = ['公有領域', '自編', '家長同意公開', '政府開放資料', '私人教材', '待審核'];
const FIELDS = ['title', 'author', 'url', 'edition', 'license', 'publicFrom'];

// 1. 每筆權利紀錄的欄位
for (const [id, r] of Object.entries(AR.items)) {
  for (const f of FIELDS) if (!(f in r)) errors.push(id + '：缺少欄位 ' + f);
  if (!LICENSES.includes(r.license)) errors.push(id + '：授權類型「' + r.license + '」不在 ' + LICENSES.join('／'));
  if (r.license === '公有領域' && r.publicFrom !== '古籍') {
    if (!Number.isInteger(r.died)) errors.push(id + '：公有領域的近代作品要寫作者卒年');
    else if (r.publicFrom !== (r.died + 51) + '-01-01') errors.push(id + '：可公開日期應為 ' + (r.died + 51) + '-01-01（作者過世後第 50 年年底屆滿）');
    if (!r.url) warns.push(id + '：沒有來源網址（依通行版本打字），之後補上可核對的原文網址');
  }
  if (r.license === '政府開放資料' && (!r.url || !/政府網站資料開放宣告/.test(r.note || '') || !/出處/.test(r.note || ''))) errors.push(id + '：政府開放資料要有原文網址，note 寫明依政府網站資料開放宣告與出處');
  if (r.license === '自編' && !r.url && /政府|國家公園|研究/.test(r.edition) && !(r.sources || []).length) errors.push(id + '：依公開資料自編的文章要列資料來源');
}

// 2. 網站上每一篇國文文章都要有權利紀錄，而且只有可公開的才可以有全文
const passages = [];
const pool = (() => { try { return new Function(read('practice-pool-data.js') + ';return BUILTIN_PRACTICE_POOL')(); } catch (e) { errors.push('題目池無法讀取：' + e.message); return null; } })();
for (const p of pool?.chinese?.passages || []) passages.push({id: p.itemId, title: p.title, text: p.text, priv: p.privateArticle === true, file: 'practice-pool-data.js'});
for (const [name, pre] of [['CNMIX_APPS', 'cnmix-app:'], ['CNMIX_APPS_CHALLENGE', 'cnmix-appx:'], ['CNMIX_CLS', 'cnmix-cls:']])
  for (const p of lit('chinese-mix-data.js', name) || []) passages.push({id: pre + p.title, title: p.title, text: (p.paras || []).join(''), file: 'chinese-mix-data.js'});
for (const p of lit('chinese-daily-60.js', 'cn60Passages') || []) passages.push({id: p.id, title: p.title, text: p.text, file: 'chinese-daily-60.js'});
for (const p of lit('chinese-daily-data.js', 'CN40_PASSAGES') || []) passages.push({id: p.id, title: p.title, text: p.text, file: 'chinese-daily-data.js'});
for (const p of lit('chinese-practice-data.js', 'CN_PRACTICE_PASSAGES') || []) passages.push({id: p.id, title: p.title, text: p.text, file: 'chinese-practice-data.js'});
for (const [k, p] of Object.entries(lit('chinese-placement.js', 'CN_PLACEMENT_PASSAGES') || {})) passages.push({id: 'cn-place:' + k, title: p.title, text: p.text, file: 'chinese-placement.js'});

const seen = new Set();
for (const p of passages) {
  const r = AR.items[p.id], where = p.file + ' ' + p.id + '〈' + p.title + '〉';
  if (seen.has(p.id)) errors.push(where + '：文章編號重複'); seen.add(p.id);
  if (!r) { errors.push(where + '：沒有著作權紀錄（先在 article-rights-data.js 補作者、來源、版本、授權、可公開日期）'); continue; }
  const open = r.license === '自編' || (r.license === '政府開放資料' && !!r.url) || (r.license === '家長同意公開' && /家長 \d+\/\d+ 決定/.test(r.note || '')) || (r.license === '公有領域' && (r.publicFrom === '古籍' || r.publicFrom <= TODAY));
  const hasText = !!String(p.text || '').trim();
  if (!open && hasText) errors.push(where + '：授權「' + r.license + '」' + (r.publicFrom ? '（可公開日期 ' + r.publicFrom + '）' : '') + '，不得放全文，改成私人教材');
  if (!open && !p.priv) errors.push(where + '：不可公開的文章要標 privateArticle: true，題目才會等家長匯入');
  if (open && p.priv) warns.push(where + '：已確認可公開，卻標成私人教材');
  if (open && !hasText && !p.priv) errors.push(where + '：沒有文章內容');
}
for (const id of Object.keys(AR.items)) if (!seen.has(id)) warns.push(id + '：有權利紀錄，但網站上找不到這篇（已撤下的可刪紀錄）');

// 3. 重新審核清單
for (const r of AR.review || []) if (r.publicFrom && r.publicFrom <= TODAY) warns.push('重新審核：〈' + r.title + '〉可公開日期 ' + r.publicFrom + ' 已到，' + r.action);

const priv = passages.filter(p => p.priv).length;
console.log((errors.length ? '✗ 未通過' : '✓ 通過') + '：國文文章 ' + passages.length + ' 篇（私人教材 ' + priv + ' 篇），權利紀錄 ' + Object.keys(AR.items).length + ' 筆，日期 ' + TODAY);
for (const e of errors) console.log('✗ ' + e);
for (const w of warns) console.log('⚠ ' + w);
process.exit(errors.length ? 1 : 0);
