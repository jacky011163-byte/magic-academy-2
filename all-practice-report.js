'use strict';
// Both report downloads use the same actual-date, all-activity evidence collector.
const allPracticeParentBase = parentReport;
parentReport = function(d = date()) {
  const evidenceBase = vocabularyEvidence, statusBase = vocabularyStatus;
  const evidence = evidenceBase(), statuses = new Map();
  let r;
  try {
    vocabularyEvidence = () => evidence;
    vocabularyStatus = function(word, mode, events = evidence) {
      if (events !== evidence) return statusBase(word, mode, events);
      const key = JSON.stringify([word, mode]);
      if (!statuses.has(key)) statuses.set(key, statusBase(word, mode, evidence));
      return statuses.get(key);
    };
    r = allPracticeParentBase(d);
  } finally {
    vocabularyEvidence = evidenceBase;
    vocabularyStatus = statusBase;
  }
  const groups = new Map();
  for (const row of r.items) {
    const key = row.subject + '｜' + row.source;
    if (!groups.has(key)) groups.set(key, {first:0, correct:0, unknown:0, retries:0});
    const g = groups.get(key); g.first++;
    if (row.correct === true) g.correct++;
    if (typeof row.correct !== 'boolean') g.unknown++;
  }
  for (const row of r.retries) {
    const key = row.subject + '｜' + row.source;
    if (!groups.has(key)) groups.set(key, {first:0, correct:0, unknown:0, retries:0});
    groups.get(key).retries++;
  }
  const activityLabels = new Map(allReportSessions().map(a => [a.id, a.lessonTitle || (freePracticeType(a) ? '自由' + freePracticeType(a) + '練習' : a.activityKey || a.id)]));
  const progress = allReportSessions().filter(a => a.rows?.some(row => localEventDate(row,a.date) === d)).map(a => {
    const first = new Map(a.rows.filter(row => (row.attempt ?? 1) === 1).map(row => [row.q, row]));
    const n = first.size, ok = [...first.values()].filter(row => row.correct === true).length;
    // 沒做完的回合（家長 12/12）：進度每答一題就自動儲存；當天沒補完，就依實際作答的題數分析，不把沒做的題算成錯。
    return activityLabels.get(a.id) + '：已答 ' + n + '/' + questions(a).length + '；' + (a.complete ? '完成' :
      '沒做完（進度已自動儲存）；依實際作答 ' + n + ' 題分析，首答正確 ' + ok + '/' + n);
  });
  const freeByRound = new Map();
  for (const row of r.items) {
    if (row.subject !== '英文' || !['自由練習','古籍'].includes(row.source)) continue;
    let g = freeByRound.get(row.session);
    if (!g) { g = { label: activityLabels.get(row.session) || row.source, correct: 0, graded: 0, total: 0 }; freeByRound.set(row.session, g); }
    g.total++;
    if (typeof row.correct === 'boolean') { g.graded++; if (row.correct) g.correct++; }
  }
  r.text = ['小紅豆｜全部練習日報', '實際日期（台北）：' + d,
    '每日任務、加碼、自選及進行中已保存作答分科列出；重試不增加題數。',
    ...[...groups].map(([key,g]) => key + '：首答 ' + g.first + '；正確 ' + g.correct + '/' + (g.first-g.unknown) + '；待核 ' + g.unknown + '；重試 ' + g.retries),
    '無當日可驗證紀錄的科目不記零分；未點提示不等於獨立，曝光未知維持未知。',
    ...(freeByRound.size ? ['【英文自由練習逐回合】', ...[...freeByRound.values()].map(g => g.label + '：首答 ' + g.total + ' 題，正確 ' + g.correct + '/' + g.graded + (g.total === g.graded ? '' : '，待核 ' + (g.total - g.graded) + ' 題'))] : []),
    '【回合進度；跨日回合以全回合累計表示】', ...progress, '', r.text].join('\n');
  return r;
};
dailyTXT = function() {
  const r = parentReport(date());
  download('Hongdou_All_Practice_' + r.date + '.txt', r.text);
};
selectedReport = function() {
  return parentReport($('#parentDate')?.value || date());
};
downloadParentReport = function() {
  const r = selectedReport();
  download('Hongdou_Parent_Report_' + r.date + '.txt', r.text);
};
