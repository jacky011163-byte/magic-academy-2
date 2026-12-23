'use strict';
// 單元重點（家長 12/14 決定）：國文首頁最後一格「📒 單元重點」，打開是最新單元的關鍵要點，可看前幾個單元。
// 家長 12/23「取消單元35重點」：英文首頁不再放這一格，畫面上也不再切換到英文；英文內容留在資料檔。只讀，不記作答證據。內容在 unit-notes-data.js。
let unitNotesSubject = 'chinese', unitNotesId = null, unitNotesBack = 'daily';
function unitNotesList(subject) { return (UNIT_NOTES[subject] || []).filter(n => !n.from || n.from <= date()); }
function openUnitNotes(subject, id) {
  if (view !== 'unitNotes') unitNotesBack = view || 'daily';
  unitNotesSubject = subject === 'chinese' ? 'chinese' : 'english';
  unitNotesId = id || unitNotesList(unitNotesSubject)[0]?.id || null;
  page('unitNotes');
  try { scrollTo(0, 0); } catch {}
}
function unitNotesLeave() { page(unitNotesBack === 'unitNotes' ? 'daily' : unitNotesBack); }
function unitNotesScreen() {
  const list = unitNotesList(unitNotesSubject);
  const n = list.find(x => x.id === unitNotesId) || list[0];
  if (!n) {
    $('#app').innerHTML = '<section class="panel grammar-card"><div class="tag">單元重點</div><p>還沒有單元重點。</p>' +
      '<div class="actions">' + btn('回上一頁', 'unitNotesLeave()') + '</div></section>';
    return;
  }
  const older = list.filter(x => x.id !== n.id);
  const cards = (n.cards || []).filter(c => typeof grammarCardFind === 'function' && grammarCardFind(c));
  $('#app').innerHTML = '<section class="panel grammar-card unit-notes"><div class="tag">單元重點 · ' + E(n.unit) + '</div>' +
    '<h1>' + E(n.unit + ' ' + n.title) + '</h1><div class="grammar-card-body">' +
    n.sections.map(s => '<h2>' + E(s.h) + '</h2>' + gcBlocks(s.blocks)).join('') + '</div>' +
    (cards.length ? '<h2>想看更多</h2><div class="gc-links">' + cards.map(c => btn('📘 文法卡 ' + c + '：' + grammarCardFind(c).title, 'openGrammarCard(' + c + ')')).join('') + '</div>' : '') +
    (older.length ? '<h2>之前的單元</h2><div class="gc-links">' + older.map(x => btn(x.unit + ' ' + x.title, "openUnitNotes('" + unitNotesSubject + "','" + x.id + "')")).join('') + '</div>' : '') +
    '<div class="actions">' + btn('回上一頁', 'unitNotesLeave()') + '</div></section>';
}
const unitNotesRenderBase = render;
render = function () {
  if (view !== 'unitNotes') return unitNotesRenderBase();
  save();
  unitNotesScreen();
  try { decorateNotebook(); } catch (error) { console.warn('單元重點點字失敗', error); }
};
function unitNotesHomePanel(subject) {
  const n = unitNotesList(subject)[0];
  if (!n) return '';
  return '<section class="panel focus-daily" aria-label="單元重點">' +
    '<div class="focus-task-grid"><article class="focus-task" data-task-state="waiting">' +
    '<div class="focus-task-info"><div class="focus-task-title"><h2>📒 單元重點</h2></div>' +
    '<p class="focus-quiet">' + E(n.unit + ' ' + n.title) + '</p></div>' +
    '<div class="focus-task-actions">' + focusButton('打開', "openUnitNotes('" + subject + "')") + '</div></article></div></section>';
}
const unitNotesBeforeChineseHub = focusedChineseHub;
focusedChineseHub = function (...args) { return unitNotesBeforeChineseHub(...args) + unitNotesHomePanel('chinese'); };
