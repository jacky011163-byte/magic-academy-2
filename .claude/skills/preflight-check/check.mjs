#!/usr/bin/env node
// preflight-check：開 PR 前的自我檢查（只讀，不修改任何檔案）。
// 用法：node .claude/skills/preflight-check/check.mjs [基準分支，預設 origin/main]
// 結束碼：有 ✗ 錯誤 → 1；只有 ⚠ 警告或全部通過 → 0。
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: here, encoding: 'utf8' }).trim();
process.chdir(root);

const errors = [];
const warns = [];
const infos = [];
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const tryGit = (...a) => { try { return git(...a); } catch { return null; } };

// ── 1. index.html：登記的檔案都存在、沒有重複 ─────────────────────────────
function checkIndex() {
  const html = readFileSync('index.html', 'utf8');
  const refs = [];
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) refs.push({ kind: 'script', file: m[1] });
  for (const m of html.matchAll(/<link\b[^>]*\bhref="([^"]+)"/g)) refs.push({ kind: 'css', file: m[1] });
  const seen = new Map();
  for (const r of refs) {
    const name = r.file.split('?')[0];
    if (/^https?:/.test(name)) { warns.push(`index.html 引用外部資源：${name}（本專案以離線靜態檔為主，請確認必要）`); continue; }
    if (!existsSync(name)) errors.push(`index.html 登記的檔案不存在：${name}`);
    if (r.kind === 'script') seen.set(name, (seen.get(name) || 0) + 1);
  }
  for (const [name, n] of seen) if (n > 1) errors.push(`index.html 重複登記：${name}（${n} 次）`);
  const registered = new Set(refs.map(r => r.file.split('?')[0]));
  const orphans = git('ls-files', '*.js').split('\n').filter(f => f && !f.includes('/') && !registered.has(f));
  if (orphans.length) infos.push(`根目錄有 ${orphans.length} 支 .js 沒登記在 index.html：${orphans.join('、')}（若是新增檔案請確認是否漏登記；已知待盤點的舊檔不用處理）`);
  infos.push(`index.html 共登記 ${seen.size} 支程式`);
}

// ── 2. 題目池：驗證欄位、重複編號、答案在選項內 ───────────────────────────
function loadPool() {
  const s = readFileSync('practice-pool-data.js', 'utf8');
  const m = s.match(/BUILTIN_PRACTICE_POOL\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  if (!m) throw new Error('找不到 BUILTIN_PRACTICE_POOL');
  return JSON.parse(m[1]);
}
function checkPool() {
  let pool;
  try { pool = loadPool(); } catch (e) { errors.push(`practice-pool-data.js 無法解析：${e.message}`); return; }
  const items = [];
  (function walk(o, inRetired) {
    if (Array.isArray(o)) o.forEach(x => walk(x, inRetired));
    else if (o && typeof o === 'object') {
      if (o.itemId && !inRetired) items.push(o);
      else for (const [k, v] of Object.entries(o)) walk(v, inRetired || k === 'retired');
    }
  })(pool, false);

  const ids = new Map();
  let noVerify = 0, legacy = 0, ok = 0;
  for (const it of items) {
    ids.set(it.itemId, (ids.get(it.itemId) || 0) + 1);
    const v = it.verify || {};
    if (v.check) ok++;
    else if (v.gpt) legacy++;          // 舊格式 verify.gpt 仍相容
    else { noVerify++; errors.push(`題目缺少 verify.check：${it.itemId}`); }
    if (Array.isArray(it.options) && it.options.length) {
      if (!it.options.includes(it.answer)) errors.push(`答案不在選項內：${it.itemId}`);
      if (new Set(it.options).size !== it.options.length) errors.push(`選項有重複：${it.itemId}`);
    }
  }
  for (const [id, n] of ids) if (n > 1) errors.push(`題目編號重複：${id}（${n} 次）`);
  infos.push(`題目池共 ${items.length} 題：verify.check ${ok}、舊格式 verify.gpt ${legacy}、缺驗證 ${noVerify}`);
}

// ── 3. 變更內容：語法、檔名、疑似個資 ─────────────────────────────────────
function changedFiles(base) {
  const names = new Set();
  const diff = tryGit('diff', '--name-only', '--diff-filter=ACMR', base);
  (diff || '').split('\n').filter(Boolean).forEach(f => names.add(f));
  git('ls-files', '-o', '--exclude-standard').split('\n').filter(Boolean).forEach(f => names.add(f));
  return [...names];
}
function addedLines(base, files) {
  const out = [];
  const diff = tryGit('diff', '-U0', '--diff-filter=ACMR', base) || '';
  let cur = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ b/')) cur = line.slice(6);
    else if (line.startsWith('+') && !line.startsWith('+++') && cur) out.push({ file: cur, text: line.slice(1) });
  }
  const tracked = new Set(git('ls-files').split('\n'));
  for (const f of files) {
    if (tracked.has(f) || !existsSync(f)) continue;     // 未追蹤的新檔：整檔視為新增
    try { readFileSync(f, 'utf8').split('\n').forEach(t => out.push({ file: f, text: t })); } catch {}
  }
  return out;
}

const SECRET_PATTERNS = [
  [/gh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub 金鑰'],
  [/github_pat_[A-Za-z0-9_]{30,}/, 'GitHub 金鑰'],
  [/sk-[A-Za-z0-9_-]{30,}/, 'API 金鑰'],
  [/AKIA[0-9A-Z]{16}/, 'AWS 金鑰'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, '私鑰'],
];
const PRIVATE_PATH = /(^|\/)(Hongdou_[^/]*|inbox\/.*|raw\/.*|coach\/.*|sync\/.*|[^/]*完整存檔[^/]*|[^/]*存檔[^/]*\.json|[^/]*_complete_[^/]*\.json|[^/]*-recent\.json\.gz)$/;
const SOFT_WORDS = /(成績|分數|模擬考|弱點|班級|座號|學校|本名|真實姓名|作答紀錄)/;

function localPatterns() {
  const f = join(here, 'local-patterns.txt');          // 家長本機專用，已加入 .gitignore，不會進 repo
  const list = [];
  if (existsSync(f)) readFileSync(f, 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')).forEach(s => list.push(s));
  (process.env.PREFLIGHT_EXTRA_PATTERNS || '').split('|').map(s => s.trim()).filter(Boolean).forEach(s => list.push(s));
  return list.map(s => new RegExp(s, 'i'));
}

function checkChanges(base) {
  const files = changedFiles(base);
  infos.push(`相對 ${base.slice(0, 8)} 的變更檔案：${files.length} 個`);
  if (!files.length) return;

  for (const f of files) {
    if (PRIVATE_PATH.test(f)) errors.push(`不應進公開倉庫的檔案路徑：${f}`);
    if (/\.js$/.test(f) && existsSync(f)) {
      try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); }
      catch (e) { errors.push(`語法錯誤：${f}\n    ${String(e.stderr || e.message).split('\n').slice(0, 3).join('\n    ')}`); }
    }
  }

  const lines = addedLines(base, files);
  const extra = localPatterns();
  if (!extra.length) infos.push('未設定本機專用的檢查字詞（local-patterns.txt），真實姓名、學校等請另外自行核對');
  const soft = new Map();
  for (const { file, text } of lines) {
    for (const [re, label] of SECRET_PATTERNS) if (re.test(text)) errors.push(`疑似${label}寫入：${file}`);
    for (const re of extra) if (re.test(text)) errors.push(`符合本機專用檢查字詞（${re.source}）：${file}`);
    if (SOFT_WORDS.test(text) && !/\.(md)$/.test(file) && !file.startsWith('.claude/')) soft.set(file, (soft.get(file) || 0) + 1);
  }
  for (const [file, n] of soft) warns.push(`新增內容含「成績／弱點／模擬考…」等字詞：${file}（${n} 行）。程式用語可能正常，請人工確認不是孩子的實際資料`);
}

// ── 執行 ───────────────────────────────────────────────────────────────────
const base0 = process.argv[2] || 'origin/main';
const baseExists = tryGit('rev-parse', '--verify', '-q', base0) !== null;
const base = baseExists ? (tryGit('merge-base', base0, 'HEAD') || base0).trim() : 'HEAD';
if (!baseExists) warns.push(`找不到基準 ${base0}，改與 HEAD 比較（只看尚未提交的變更）`);

// 文章著作權：每篇國文文章都要有權利紀錄，沒有確認可公開的文章不能附全文（.claude/scripts/check-article-rights.mjs）
function checkRights() {
  try {
    execFileSync(process.execPath, [join(root, '.claude/scripts/check-article-rights.mjs')], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
  } catch (e) {
    const lines = String(e.stdout || e.message).split('\n').filter(l => l.startsWith('✗'));
    errors.push('文章著作權檢查未通過：' + (lines.slice(0, 5).join('；') || e.message));
  }
}

for (const [name, fn] of [['index.html', checkIndex], ['題目池', checkPool], ['文章著作權', checkRights], ['變更內容', () => checkChanges(base)]]) {
  try { fn(); } catch (e) { errors.push(`${name}檢查失敗：${e.message}`); }
}

// 同一檔案、同一問題只報一次
const uniq = a => [...new Set(a)];
const E = uniq(errors), W = uniq(warns), I = uniq(infos);
console.log('── preflight-check 結果 ──');
I.forEach(s => console.log(`  ・${s}`));
W.forEach(s => console.log(`  ⚠ ${s}`));
E.forEach(s => console.log(`  ✗ ${s}`));
console.log(E.length ? `\n未通過：${E.length} 項錯誤、${W.length} 項警告` : `\n通過：0 項錯誤、${W.length} 項警告`);
console.log('提醒：PR 標題與說明也要自己看一遍，確認沒有成績、弱點、真實姓名等資料。');
process.exit(E.length ? 1 : 0);
