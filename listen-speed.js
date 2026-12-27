// 聽力播放速度（家長 12/27：「聽力給撥放速度調整紐 正常 0.75倍 0.5倍」）。
// 「正常」＝各聽力原本的語速；0.75／0.5 倍是原本語速再乘上倍數。聲音仍用裝置本來的語音。
const LISTEN_SPEEDS = [[1, '正常'], [0.75, '0.75倍'], [0.5, '0.5倍']];
let listenSpeedValue = null;
function listenSpeed() {
  if (listenSpeedValue === null) {
    let v = 1;
    try { v = Number(localStorage.getItem('listenSpeed')) || 1; } catch {}
    listenSpeedValue = LISTEN_SPEEDS.some(s => s[0] === v) ? v : 1;
  }
  return listenSpeedValue;
}
function setListenSpeed(v) {
  if (!LISTEN_SPEEDS.some(s => s[0] === v)) return;
  listenSpeedValue = v;
  try { localStorage.setItem('listenSpeed', String(v)); } catch {}
  render();
}
function listenSpeedBar() {
  return '<span class="listen-speed" role="group" aria-label="播放速度">速度：' + LISTEN_SPEEDS.map(([v, label]) =>
    '<button type="button" aria-pressed="' + (v === listenSpeed()) + '" style="' + (v === listenSpeed() ? 'outline:3px solid #3a9d5d;font-weight:700' : 'opacity:.75') +
    '" onclick="setListenSpeed(' + v + ')">' + label + '</button>').join(' ') + '</span>';
}
