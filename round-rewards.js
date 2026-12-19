// 每完成一回合就給獎勵（家長 12/18：「每完成一回合就給獎勵」）。
// 每天的項目（item-rounds.js）、聽力、強化挑戰、研究院本來就有獎勵；
// 這裡補上原本不給獎勵的兩種回合：📗 新單元（unit-focus.js）、📝 考試題型（exam-focus.js）。
// 每完成一回（含訂正）領 5 金幣＋5 寶石，和每天的項目一樣；每一回只領一次。
// 紀錄存在 S.roundRewards（新欄位，退回舊版時舊版會忽略它）。
const ROUND_COINS = 5, ROUND_GEMS = 5;
function roundRewardStore() { return S.roundRewards || (S.roundRewards = {version: 1, claims: []}); }
function roundRewardKind(a) { return a?.unitFocus ? 'unitFocus' : a?.examFocus ? 'examFocus' : ''; }
function roundRewardTitle(a) {
  if (a?.unitFocus) return '📗 Unit ' + a.unitFocus.unit + (a.unitFocus.kind === 'g' ? ' 文法' : ' 單字');
  if (a?.examFocus) return '📝 ' + (typeof EF_ITEMS !== 'undefined' && EF_ITEMS[a.examFocus.kind]?.name || '考試題型');
  return '';
}
function roundRewardClaimed(a) { return !!a?.id && roundRewardStore().claims.some(c => c.id === a.id); }
function roundRewardGrant(a) {
  const kind = roundRewardKind(a);
  if (!kind || !a.complete || !a.id || roundRewardClaimed(a) || !saving || loadValidationFailed) return false;
  journalAction('完成「' + roundRewardTitle(a) + '」一回：' + ROUND_COINS + '金幣＋' + ROUND_GEMS + '寶石', () => {
    initCampaign().coins += ROUND_COINS;
    S.gems += ROUND_GEMS;
    roundRewardStore().claims.push({id: a.id, kind, time: new Date().toISOString(), coins: ROUND_COINS, gems: ROUND_GEMS});
  });
  return true;
}

// 回合結束：原本的 finish 會記錄並打開結果頁；完成了就領獎，再重畫結果頁讓孩子看到獎勵。
const roundRewardBeforeFinish = finish;
finish = function (complete) {
  const a = S.active;
  roundRewardBeforeFinish(complete);
  try {
    if (roundRewardKind(a) && roundRewardGrant(a)) page('result');
  } catch (error) { console.warn('回合獎勵', error); }
};

// 結果頁：「完成」標題後面加上這一回的獎勵。
const roundRewardBeforeResult = result;
result = function () {
  roundRewardBeforeResult();
  try {
    const a = S.sessions.find(s => s.id === selected);
    if (!roundRewardKind(a) || !a.complete || !roundRewardClaimed(a)) return;
    const h = document.querySelector('#app .panel h2');
    if (h && !h.querySelector('.round-reward')) h.insertAdjacentHTML('beforeend', ' <span class="round-reward">+' + ROUND_COINS + '金幣 +' + ROUND_GEMS + '寶石</span>');
    // 原本的結果卡寫「森林寶石 +0」（新單元、考試題型本來不給獎勵），改成這一回實際拿到的。
    const line = [...document.querySelectorAll('#app .panel .reward p')].find(p => /^森林寶石 \+/.test(p.textContent));
    if (line) line.textContent = '森林寶石 +' + ROUND_GEMS + '　金幣 +' + ROUND_COINS;
    // 開寶箱後頁面停在原本的捲動位置，獎勵在最上面看不到，捲回頂端。
    try { scrollTo(0, 0); } catch {}
  } catch (error) { console.warn('回合獎勵顯示', error); }
};

// 首頁「📗 新單元」「📝 考試題型」卡片：標題下一行寫獎勵。
const roundRewardBeforeHub = focusedEnglishHub;
focusedEnglishHub = function (...args) {
  const html = roundRewardBeforeHub(...args);
  const line = '<p class="focus-quiet uf-title">每完成一回：' + ROUND_COINS + '金幣＋' + ROUND_GEMS + '寶石</p>';
  return html.replace(/(aria-label="(?:新單元練習|考試題型練習)"><div class="focus-task-grid"><h2 class="uf-title">.*?<\/h2>)/g, '$1' + line);
};

// 存檔驗證：回合獎勵紀錄
const roundRewardValidBase = valid;
valid = function (s) {
  if (!roundRewardValidBase(s)) return false;
  const x = s.roundRewards;
  if (!x) return true;
  return x.version === 1 && Array.isArray(x.claims) && new Set(x.claims.map(c => c?.id)).size === x.claims.length &&
    x.claims.every(c => c && typeof c.id === 'string' && ['unitFocus', 'examFocus'].includes(c.kind) &&
      typeof c.time === 'string' && c.coins === ROUND_COINS && c.gems === ROUND_GEMS);
};
