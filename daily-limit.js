'use strict';
// 每天作答總量上限 60 分鐘（家長 12/3 決定；數學另計，不算在內）。
// 以今天實際作答時間估算（相鄰兩題的時間差；超過 10 分鐘視為中斷不計），
// 再用孩子今天的作答速度預估下一回要多久。預估會超過上限時，不開新的一回，剩下的題目留到明天。
// 已開始的回合照常做完；不改任何作答紀錄或儲存格式。
const DAILY_LIMIT_MINUTES = 60;
const DAILY_LIMIT_GAP_SECONDS = 600;
const DAILY_LIMIT_ROUND_QUESTIONS = 121; // 英文 65（文法30＋單字30＋閱讀5）＋國文 56（形音義30＋成語20＋閱讀3＋文言3）
const DAILY_LIMIT_DEFAULT_SECONDS = 11;  // 今天作答太少時，用每題約 11 秒估算

function dailyLimitUsage(day = date()) {
  const times = poolHistory().evidence
    .filter(e => e.day === day && poolTime(e.time))
    .map(e => Date.parse(e.time)).sort((a, b) => a - b);
  let seconds = 0, counted = 0;
  for (let i = 1; i < times.length; i++) {
    const gap = (times[i] - times[i - 1]) / 1000;
    if (gap <= DAILY_LIMIT_GAP_SECONDS) { seconds += gap; counted++; }
  }
  const pace = counted >= 20 ? seconds / counted : DAILY_LIMIT_DEFAULT_SECONDS;
  return {minutes: seconds / 60, pace, nextRoundMinutes: DAILY_LIMIT_ROUND_QUESTIONS * pace / 60};
}

function dailyLimitReached(day = date()) {
  const u = dailyLimitUsage(day);
  return {...u, blocked: u.minutes + u.nextRoundMinutes > DAILY_LIMIT_MINUTES};
}

const dailyLimitStartBase = startNextPracticeRound;
startNextPracticeRound = function (...args) {
  try {
    const u = dailyLimitReached();
    if (u.blocked) {
      note('今天已練習約 ' + Math.round(u.minutes) + ' 分鐘；再做一回約需 ' + Math.round(u.nextRoundMinutes) +
        ' 分鐘，會超過每天 ' + DAILY_LIMIT_MINUTES + ' 分鐘。今天先到這裡，剩下的題目明天再練！數學 5 題不受影響。');
      return false;
    }
  } catch (error) { console.warn('每日時間估算失敗，照常開回合', error); }
  return dailyLimitStartBase.apply(this, args);
};
