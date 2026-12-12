'use strict';
// 回合接續（家長 2026-12-12 決定）：
// 1. 單一項目做完一回（含訂正），結果頁直接出現「開始第 N 回」，不用回首頁找。
// 2. 回合沒做完可以隨時離開：每答一題就自動儲存，下次從同一題接著做（作答畫面上寫清楚）。
//    當天沒補完的回合，家長分析依實際作答的題數記錄與分析（見 all-practice-report.js）。

const ROUND_FLOW_TITLES = {grammar: '文法', words: '單字', read: '閱讀'};

function roundFlowPanel(task, lap) {
  const round = poolRound(missionDate());
  if (!round?.chineseItems || lap === undefined || !ROUND_FLOW_TITLES[task]) return '';
  let notes = [];
  try { notes = itemSettle(); } catch (error) { console.warn('下一回產生失敗', error); }
  const title = ROUND_FLOW_TITLES[task], now = round.laps?.[task] || 0;
  if (now <= lap && !round.exhausted?.[task]) return '';
  const reward = notes.some(n => n.includes('「' + title + '」完成')) ? ' +' + ITEM_COINS + '金幣 +' + ITEM_GEMS + '寶石' : '';
  if (round.exhausted?.[task] && now <= lap) {
    return '<section class="panel round-next" aria-label="下一回"><h2>✓ ' + title + '第 ' + (lap + 1) + ' 回完成！' + reward + '</h2>' +
      '<p>今天的新題目用完了，明天再來。</p>' + btn('回今天的英文冒險', "page('daily')") + '</section>';
  }
  return '<section class="panel round-next" aria-label="下一回"><h2>✓ ' + title + '第 ' + (lap + 1) + ' 回完成！' + reward + '</h2>' +
    '<p>' + title + '第 ' + (now + 1) + ' 回已經準備好了。可以接著做，也可以先休息。</p>' +
    '<div class="actions">' + btn('開始' + title + '第 ' + (now + 1) + ' 回 →', "startTask('" + task + "')", 'primary') +
    btn('回今天的英文冒險', "page('daily')") + '</div></section>';
}

const roundFlowResultBase = result;
result = function () {
  roundFlowResultBase();
  const a = S.sessions.find(s => s.id === selected);
  if (!a?.complete || !['grammar', 'words'].includes(a.task) || a.mission !== missionDate()) return;
  const html = roundFlowPanel(a.task, a.lap);
  if (html) $('#app').insertAdjacentHTML('afterbegin', html);
};

const roundFlowReadingResultBase = readingResult;
readingResult = function () {
  roundFlowReadingResultBase();
  const r = initCampaign().reading;
  if (!r?.complete || r.mission !== missionDate()) return;
  const html = roundFlowPanel('read', r.lap);
  if (html) $('#app').insertAdjacentHTML('afterbegin', html);
};

// 作答畫面：寫清楚已經自動儲存、可以隨時離開。
const roundFlowQuestBase = quest;
quest = function (...args) {
  const out = roundFlowQuestBase(...args), a = S.active;
  if (!a || view !== 'quest') return out;
  const keep = [...document.querySelectorAll('#app .quest .actions button')].find(b => (b.getAttribute('onclick') || '').includes("page('map')"));
  if (keep && !document.querySelector('#app .autosave-note')) {
    const done = new Set(a.rows.map(r => r.q)).size, total = questions(a).length;
    keep.closest('.actions').insertAdjacentHTML('afterend', '<p class="autosave-note muted" role="status">✓ 每答一題就自動儲存（已做 ' +
      done + '／' + total + ' 題）。可以隨時離開，下次從這一題接著做；沒做完的部分，家長分析會照實際作答的題數記錄。</p>');
  }
  return out;
};
