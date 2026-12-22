'use strict';
// 生活聽力（分級外部短篇）。家長 12/23：「內容可以，難易度需要由你依目前學習程度安排」。
// 只放連結與自己寫的中文篇名：聲音、原文、題目都在 Thomas's Classroom 的網頁上，不下載、不內嵌、不抄進本倉庫。
// 每篇固定 1 題大意＋4 題細節，網頁上按 Check answers 就對答案；語速可選 Slower／A bit slower／Normal speed／Faster。
// path＝主線順序（由短到長、由易到難）；easy＝主線某篇聽不好時，先插進來的簡單篇。
const LIFE_LISTEN_SITE = 'https://thomasclassroom.com/listening/';
const LIFE_LISTEN = [
  {id: 'lake', icon: '🏞️', zh: '湖邊週末', en: 'A weekend at the lake', sec: 35, use: 'path', at: 'a1/a-weekend-at-the-lake/'},
  {id: 'snow', icon: '❄️', zh: '雪中等車', en: 'Waiting in the snow', sec: 40, use: 'path', at: 'a2/waiting-in-the-snow/'},
  {id: 'phone', icon: '📱', zh: '手機沒電', en: 'The day my phone died', sec: 45, use: 'path', at: 'a2/the-day-my-phone-died/'},
  {id: 'city', icon: '🏙️', zh: '新城市的第一週', en: 'My first week in a new city', sec: 50, use: 'path', at: 'a2/my-first-week-in-a-new-city/'},
  {id: 'dark', icon: '🕯️', zh: '停電的晚上', en: 'The night the lights went out', sec: 55, use: 'path', at: 'b1/the-night-the-lights-went-out/'},
  {id: 'dinner', icon: '🍝', zh: '來我家吃晚餐', en: 'Dinner at my place', sec: 30, use: 'easy', at: 'a1/dinner-at-my-place/'},
  {id: 'laundry', icon: '🧺', zh: '洗衣間', en: 'The laundry room', sec: 35, use: 'easy', at: 'a1/the-laundry-room/'}
];
