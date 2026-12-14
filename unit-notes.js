'use strict';
// 單元重點（家長 12/14 決定）：英文、國文首頁最後各一格「📒 單元重點」，打開是最新單元的關鍵要點；
// 可切換英文／國文、看前幾個單元。只讀，不記作答證據。內容在 unit-notes-data.js。
let unitNotesSubject = 'english', unitNotesId = null, unitNotesBack = 'daily';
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
  const other = unitNotesSubject === 'english' ? 'chinese' : 'english';
  const tabs = '<div class="gc-links">' + [['english', '英文'], ['chinese', '國文']].map(([s, label]) =>
    '<button type="button"' + (s === unitNotesSubject ? ' class="primary"' : '') + ' onclick="openUnitNotes(\'' + s + '\')">' + label + '</button>').join('') + '</div>';
  if (!n) {
    $('#app').innerHTML = '<section class="panel grammar-card"><div class="tag">單元重點</div>' + tabs + '<p>還沒有單元重點。</p>' +
      '<div class="actions">' + btn('回上一頁', 'unitNotesLeave()') + '</div></section>';
    return;
  }
  const older = list.filter(x => x.id !== n.id);
  const cards = (n.cards || []).filter(c => typeof grammarCardFind === 'function' && grammarCardFind(c));
  $('#app').innerHTML = '<section class="panel grammar-card unit-notes"><div class="tag">單元重點 · ' + E(n.unit) + '</div>' + tabs +
    '<h1>' + E(n.unit + ' ' + n.title) + '</h1><div class="grammar-card-body">' +
    n.sections.map(s => '<h2>' + E(s.h) + '</h2>' + gcBlocks(s.blocks)).join('') + '</div>' +
    (cards.length ? '<h2>想看更多</h2><div class="gc-links">' + cards.map(c => btn('📘 文法卡 ' + c + '：' + grammarCardFind(c).title, 'openGrammarCard(' + c + ')')).join('') + '</div>' : '') +
    (older.length ? '<h2>之前的單元</h2><div class="gc-links">' + older.map(x => btn(x.unit + ' ' + x.title, "openUnitNotes('" + unitNotesSubject + "','" + x.id + "')")).join('') + '</div>' : '') +
    '<div class="actions">' + btn('回上一頁', 'unitNotesLeave()') + btn('看' + (other === 'english' ? '英文' : '國文'), "openUnitNotes('" + other + "')") + '</div></section>';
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
const unitNotesBeforeEnglishHub = focusedEnglishHub;
focusedEnglishHub = function (...args) { return unitNotesBeforeEnglishHub(...args) + unitNotesHomePanel('english'); };
const unitNotesBeforeChineseHub = focusedChineseHub;
focusedChineseHub = function (...args) { return unitNotesBeforeChineseHub(...args) + unitNotesHomePanel('chinese'); };
