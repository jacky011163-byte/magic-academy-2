#!/usr/bin/env node
// 取出題目池中「新增或修改」的題目，供答案唯一性審查使用（只讀）。
// 用法：
//   node .claude/scripts/extract-pool-items.mjs [基準，預設 origin/main]           盲審用：不含答案與解析
//   node .claude/scripts/extract-pool-items.mjs [基準] --key                         答案對照：只含答案、解析、例句
//   node .claude/scripts/extract-pool-items.mjs [基準] --all                         不比對基準，取全部題目
//   node .claude/scripts/extract-pool-items.mjs [基準] --ids id1,id2                 只取指定題目
// 輸出為 JSON；統計訊息輸出到 stderr。
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const idsArg = (args.find(a => a.startsWith('--ids=')) || '').slice(6) || (args.includes('--ids') ? args[args.indexOf('--ids') + 1] : '');
const base = args.find(a => !a.startsWith('--') && a !== idsArg) || 'origin/main';
const wantKey = flag('--key');
const wantIds = idsArg ? new Set(idsArg.split(',').map(s => s.trim()).filter(Boolean)) : null;

const parse = text => {
  const m = text.match(/BUILTIN_PRACTICE_POOL\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  if (!m) throw new Error('找不到 BUILTIN_PRACTICE_POOL');
  return JSON.parse(m[1]);
};
const collect = pool => {
  const map = new Map();
  (function walk(o, path, retired) {
    if (Array.isArray(o)) return o.forEach(x => walk(x, path, retired));
    if (!o || typeof o !== 'object') return;
    if (typeof o.itemId === 'string' && !retired) { map.set(o.itemId, { item: o, section: path.join('.') }); return; }
    for (const [k, v] of Object.entries(o)) walk(v, path.concat(k), retired || k === 'retired');
  })(pool, [], false);
  return map;
};

const cur = collect(parse(readFileSync('practice-pool-data.js', 'utf8')));
let old = new Map();
if (!flag('--all')) {
  try { old = collect(parse(execFileSync('git', ['show', `${base}:practice-pool-data.js`], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }))); }
  catch { console.error(`⚠ 讀不到基準 ${base} 的題目池，改取全部題目`); }
}

const out = [];
let skippedBank = 0, unchanged = 0;
for (const [id, { item, section }] of cur) {
  if (wantIds && !wantIds.has(id)) continue;
  if (!wantIds && old.has(id) && JSON.stringify(old.get(id).item) === JSON.stringify(item)) { unchanged++; continue; }
  const isPassage = Array.isArray(item.questions);
  if (!isPassage && item.bankRef && !item.stem) { skippedBank++; continue; }   // 題庫參照題：內容不在這個檔案
  if (isPassage) {
    out.push(wantKey
      ? { itemId: id, section, questions: item.questions.map((q, i) => ({ no: i + 1, answerIndex: q.answer, answerText: (q.options || [])[q.answer], explain: q.explain, evidenceLine: q.evidenceLine })) }
      : { itemId: id, section, kind: item.kind, title: item.title, text: item.text, vocabulary: item.vocabulary, questions: item.questions.map((q, i) => ({ no: i + 1, stem: q.stem, options: q.options, skill: q.skill })) });
  } else {
    out.push(wantKey
      ? { itemId: id, section, answer: item.answer, acceptable: item.acceptable, explain: item.explain, helper: item.helper }
      : { itemId: id, section, concept: item.concept, stem: item.stem, options: item.options });
  }
}
console.error(`相對 ${flag('--all') ? '（全部）' : base}：取出 ${out.length} 題；未變更 ${unchanged} 題；題庫參照題（內容不在此檔）${skippedBank} 題未取${wantKey ? '；【含答案，請在自己解完之後再看】' : '；【不含答案與解析】'}`);
console.log(JSON.stringify(out, null, 1));
