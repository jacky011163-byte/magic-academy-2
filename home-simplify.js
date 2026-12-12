'use strict';
// 2026-12-02 首頁簡化（家長要求）：
// 1. 首頁底部不再放「探索森林、我的生字本、掌握獎勵、地獄谷」。資料都保留：
//    查字照樣進生字本並出進單字練習；地獄谷、生字本仍可從「冒險地圖」「古籍空間」進入；
//    掌握獎勵改成達標自動領取（不用再進頁面按）。
// 2. 2026-12-10（家長要求）取消英文與國文「單獨練習」：首頁只留今天的英文冒險／國文冒險、寵物與月光圖；
//    每個項目完成後自動產生下一回合（見 item-rounds.js）。舊單獨練習的作答紀錄與存檔欄位都保留，不刪除。

// ---- 掌握獎勵：達標自動領取（原本要進「掌握獎勵」頁按鈕）。
function soloAutoClaimMastery() {
  if (typeof masteryRewardReady !== 'function' || !window.DurableStore?.status?.().active) return;
  let gained = 0;
  for (const k of ['words', 'grammar']) {
    for (let guard = 0; guard < 20; guard++) {
      const items = masteryRewardReady(k);
      if (items.length < (k === 'words' ? 10 : 1)) break;
      journalAction('跨天掌握獎勵：' + (k === 'words' ? '10個新熟悉單字' : '1個文法考點') + '（自動領取）', () => {
        const gems = boostedGems(5);
        masteryRewards().claims.push({id: crypto.randomUUID(), kind: k, items, gems, time: new Date().toISOString(), auto: true});
        S.gems += gems;
        gained += gems;
      });
    }
  }
  if (gained) note('掌握獎勵自動領取：寶石 +' + gained);
}

// ---- 2026-12-02 第二輪（家長要求）：上方只留魔法學院、中土世界、家長管理；刪裝備工坊等其他頁；
// 兩個首頁下方的按鈕都拿掉；家長管理只顯示每日練習與完整存檔。
// 只拿掉畫面，存檔資料、生字本、作答回傳與證據規則都不動。

// 舊「國文綜合練習」已取消入口；這裡只保留區域登記與選題，讓過去的作答紀錄與存檔仍能通過驗證。
CN_MIXED_ROUTES.combo = {n: 30, name: '國文綜合'};
// 存檔驗證只接受 CNP_AREAS 裡的區域，過去的綜合練習紀錄要靠這裡登記（不動 CN_AREAS）。
if (!CNP_AREAS.some(a => a[0] === 'combo')) CNP_AREAS.push(['combo', '✨', '國文綜合練習', '形音義、成語應用、改錯字綜合30題；可暫停接續', ['字音', '字形', '字義', '成語實用', '成語用法', '詞義理解', '題辭', '改錯字']]);
const SOLO_CN_COMBO = [['forest', 15], ['words', 10], ['correction', 5]];
const soloBeforeCnMixedSelect = cnMixedSelect;
cnMixedSelect = function (area) {
  if (area !== 'combo') return soloBeforeCnMixedSelect(area);
  const lists = SOLO_CN_COMBO.map(([a, n]) => [soloBeforeCnMixedSelect(a), n]);
  const used = new Set(), out = [];
  const take = q => { const f = cn40Family(q); if (used.has(f)) return false; used.add(f); out.push(q); return true; };
  for (const [list, n] of lists) { let k = 0; for (const q of list) { if (k >= n) break; if (take(q)) k++; } }
  for (const [list] of lists) for (const q of list) { if (out.length >= 30) break; take(q); }
  return shuffled(out).slice(0, 30);
};
focusedChineseBonus = function () { return '<section class="panel focus-bonus" data-solo-placeholder></section>'; };
cn40Buddy = function () { return ''; };

// ---- 首頁版面：只留每日任務、寵物、月光圖（不放按鈕）。
function soloArrangeHome(chinese) {
  // 首頁可能有好幾格（定位測驗、單字定位、今天的冒險），每一格都要留下（12/12 修正：原本只留第一格）。
  const root = $('#app'), dailies = root?.querySelectorAll ? [...root.querySelectorAll(':scope > .focus-daily')] : [], daily = dailies.at(-1);
  if (!daily) return;
  const statuses = [...root.querySelectorAll(':scope > p[role="status"]')];
  const pet = root.querySelector(':scope > .academy-pet');
  const scene = root.querySelector(':scope > .moonlight-scene');
  if (scene) scene.querySelectorAll('.moonlight-routes, p').forEach(el => el.remove());
  const keep = [...dailies, ...statuses].filter(Boolean);
  [...root.children].forEach(el => { if (!keep.includes(el) && el !== pet && el !== scene && el.id !== 'walletBalance') el.remove(); });
  let anchor = daily;
  statuses.forEach(el => { anchor.after(el); anchor = el; });
  if (pet) anchor.after(pet);
  if (scene) root.appendChild(scene);
}

// ---- 家長管理：每日練習（逐日摘要＋逐回紀錄）與完整存檔。
function soloFirstStats(rows) {
  const first = rows.filter(r => (r.attempt ?? 1) === 1 && typeof r.correct === 'boolean');
  return [first.filter(r => r.correct).length, first.length];
}
function soloDailyRows() {
  const days = new Map(), get = d => days.get(d) || days.set(d, {en: [0, 0, 0], cn: [0, 0, 0], solo: 0}).get(d);
  for (const a of allReportSessions()) {
    const d = String(a.date || '').slice(0, 10); if (!d) continue;
    const [c, n] = soloFirstStats(a.rows || []); const x = get(d); x.en[0] += c; x.en[1] += n; x.en[2]++;
  }
  for (const r of initCampaign().readings || []) {
    const d = String(r.date || '').slice(0, 10); if (!d) continue;
    const first = (r.rows || []).filter(x => typeof x.correct === 'boolean'); const x = get(d);
    x.en[0] += first.filter(y => y.correct).length; x.en[1] += first.length; x.en[2]++;
  }
  for (const r of cn40Runs()) {
    const d = String(r.date || '').slice(0, 10); if (!d) continue;
    const [c, n] = soloFirstStats(r.rows || []); const x = get(d); x.cn[0] += c; x.cn[1] += n; x.cn[2]++;
  }
  return [...days.entries()].filter(([, x]) => x.en[1] || x.cn[1]).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14);
}
function soloDailyTable() {
  const pct = ([c, n]) => n ? c + '/' + n + '（' + Math.round(c / n * 100) + '%）' : '—';
  return '<section class="panel solo-daily"><h2>每日練習</h2><p class="muted">最近 14 天，首次作答答對數（不含訂正）。</p>' +
    '<div style="overflow-x:auto"><table><tr><th>日期</th><th>英文</th><th>國文</th></tr>' +
    soloDailyRows().map(([d, x]) => '<tr><td>' + E(d) + '</td><td>' + pct(x.en) + '</td><td>' + pct(x.cn) + '</td></tr>').join('') +
    '</table></div></section>';
}
function soloArrangeArchive() {
  const root = $('#app');
  if (!root) return;
  const panels = [...root.children];
  const find = text => panels.find(el => (el.querySelector('h1,h2,summary')?.textContent || '').includes(text));
  const save = find('冒險存檔'), list = find('已結束練習'), sync = find('自動回傳');
  root.innerHTML = '';
  root.insertAdjacentHTML('beforeend', '<section class="panel"><h1>家長管理</h1><p>作答會自動回傳給 Claude 分析，平常不用在這裡操作。</p></section>' + soloDailyTable());
  if (list) {
    const h = list.querySelector('h2'), title = h ? h.textContent : '';
    const details = document.createElement('details');
    details.className = 'panel';
    details.innerHTML = '<summary>逐回紀錄（' + E(title.replace(/^已結束練習\s*·\s*/, '')) + '，可查看／下載）</summary>';
    h?.remove(); list.classList.remove('panel');
    details.appendChild(list);
    root.appendChild(details);
  }
  if (save) {
    const h = save.querySelector('h2'); if (h) h.textContent = '完整存檔';
    root.appendChild(save);
    if (sync) {
      const d = document.createElement('details');
      d.innerHTML = '<summary>自動回傳設定（換電腦時才需要）</summary>';
      sync.classList.remove('panel');
      d.appendChild(sync);
      save.appendChild(d);
    }
  }
}

// ---- 上方按鈕：只留三個；其他頁面不再開放（直接回首頁），資料都保留。
const SOLO_TOP_NAV = [['魔法學院', "page('daily')", ['daily', 'quest', 'result', 'reading', 'readingResult', 'notebook']],
  ['中土世界', "page('middleEarth')", ['middleEarth', 'cnDaily', 'cnQuiz']], ['家長管理', "page('archive')", ['archive']]];
const SOLO_RETIRED_VIEWS = new Set(['map', 'gear', 'shop', 'gems', 'tower', 'towerQuiz', 'towerResult', 'curriculum', 'bosses', 'inferno',
  'infernoResult', 'battle', 'cards', 'learnedGrammar', 'vocabularyLibrary', 'gateReading', 'wordWeeks', 'weeklyBonus', 'mastery', 'rewards',
  'englishGuide', 'focusReport', 'materials', 'parentReport', 'videoFollowup']);
const SOLO_RETIRED_CN_VIEWS = new Set(['cnPracticeMenu', 'chineseGuide', 'chineseHistory', 'cnMaterials']);
function soloTopNav() {
  const nav = document.querySelector('header nav');
  if (!nav) return;
  nav.innerHTML = SOLO_TOP_NAV.map(([t, a, vs]) => '<button onclick="' + a + '"' + (vs.includes(view) ? ' aria-current="page"' : '') + '>' + t + '</button>').join('') +
    '<span id="dailyNav" hidden></span><span id="gemNav" hidden></span>';
}

const soloDailyBase = dailyScreen;
dailyScreen = function () {
  try { soloAutoClaimMastery(); } catch (e) { console.warn('掌握獎勵自動領取失敗', e); }
  soloDailyBase();
  soloArrangeHome(false);
};
const soloCnHomeBase = cnHome;
cnHome = function () { soloCnHomeBase(); soloArrangeHome(true); };
const soloRenderBase = render;
render = function () {
  if (SOLO_RETIRED_VIEWS.has(view)) view = 'daily';
  if (SOLO_RETIRED_CN_VIEWS.has(view) && !cnState().active) view = 'middleEarth';
  soloRenderBase();
  if (view === 'daily') soloArrangeHome(false);
  if (view === 'middleEarth') soloArrangeHome(true);
  if (view === 'archive') soloArrangeArchive();
  soloTopNav();
};
