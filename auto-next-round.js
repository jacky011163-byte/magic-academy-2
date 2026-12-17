'use strict';
// 換日自動開新的一回（家長 12/4 決定）：開網站或回到分頁時，只要作答日期已經換天，就直接開今天的新回合，
// 不再停在舊日期的畫面。前一天沒做完的回合也一併換新：已作答的紀錄完全不動，沒作答的題目沒有作答證據，
// 之後會再回到題目池循環出題。今天已開始、尚未完成的作答不會被打斷。
function practiceSessionOpen() {
  try {
    if (S.active && !S.active.complete) {
      // 前一天遺留、沒做完的作答視為過期，不擋換日；今天的作答才擋。
      const day = S.active.mission || S.active.extraMission || '';
      if (!day || poolDay(day) >= date()) return true;
    }
    if (S.battle && S.battle.phase !== 'over') return true;
    if (typeof combatState === 'function' && combatState().active) return true;
    if (typeof expansionState === 'function' && expansionState().tower?.active) return true;
    if (typeof cnState === 'function' && cnState().active) return true;
  } catch { return true; }
  return false;
}

function autoStartTodayRound() {
  try {
    if (typeof DurableStore === 'undefined' || !DurableStore.status().active) return false;
    const current = initCampaign().activeMissionDay;
    if (!current || poolDay(current) >= date()) return false;
    if (practiceSessionOpen()) return false;
    const go = page, completeBase = poolCurrentComplete;
    let started = false;
    page = () => {};
    // 前一天沒做完時，也允許開新的一回（原本要求全部完成才會開）。
    poolCurrentComplete = () => true;
    try { started = startNextPracticeRound(); }
    finally { page = go; poolCurrentComplete = completeBase; }
    if (started) { render(); note('新的一天：已開好今天的練習。'); }
    return started;
  } catch (error) { console.warn('自動開今天的回合失敗', error); return false; }
}

// 換日時先顯示「正在準備今天的練習」，不讓舊日期的畫面停在螢幕上（家長 12/17 回報：開網站看到的還是 12/16）。
function dayChangePending() {
  try {
    if (typeof DurableStore === 'undefined' || !DurableStore.status().active) return false;
    const current = initCampaign().activeMissionDay;
    return !!current && poolDay(current) < date() && !practiceSessionOpen();
  } catch { return false; }
}
function startTodayWithNotice() {
  // 等其他「存檔就緒」的畫面更新跑完，再蓋上提示，然後留一點時間讓提示先顯示，再開今天的回合。
  setTimeout(() => {
    if (!dayChangePending()) return;
    const app = document.getElementById('app');
    if (app) app.innerHTML = '<section class="panel"><h2>正在準備今天的練習…</h2><p>' + E(date()) + '　請稍等，畫面會自動換成今天。</p></section>';
    setTimeout(() => { if (!autoStartTodayRound()) render(); }, 60);
  }, 0);
}
let lastSeenDay = '';
window.addEventListener('tingzhen-storage-ready', () => { lastSeenDay = date(); startTodayWithNotice(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') startTodayWithNotice(); });
// 網頁整晚開著、只是螢幕關掉再打開時，瀏覽器不一定會通知「回到分頁」；每分鐘看一次日期，換天就開今天的練習。
setInterval(() => {
  const today = date();
  if (!lastSeenDay || today === lastSeenDay) return;
  lastSeenDay = today;
  if (document.visibilityState !== 'hidden') startTodayWithNotice();
}, 60000);
