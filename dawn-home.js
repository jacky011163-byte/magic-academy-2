// 「晨光森林」外觀（家長 2026-12-30：「就用這個風格」「一起換」；圖由家長請 GPT 繪製，見 assets/dawn/README.txt）。
// 用在英文首頁、中土世界（國文首頁）、研究院（含數學作答畫面）、家長管理。
// 只改外觀：不改題目、題量、獎勵和存檔，也不搬動或改寫原本的按鈕。
// 作法：#app 一出現這幾頁，就在 body 加 dawn-home 和該頁的類別（見 DAWN_PAGES），補上圖示、星星和背景；換到別的畫面就拿掉，其他頁面照舊。
// 任何一步出錯都退回原本的外觀。圖片全部放在 dawn-home.css，試做連結才讀得到。
const DAWN_ICONS = {'文法': 'grammar', '單字': 'vocabulary', '閱讀': 'reading', '聽力': 'listening', '跨句找證據': 'evidence',
  '文法弱點': 'grammar-weak', '單字弱點': 'vocabulary-weak', '文法卡': 'grammar-card',
  '形音義': 'evidence', '成語應用': 'grammar-card', '語文常識': 'vocabulary-weak', '白話文閱讀': 'reading', '文言文閱讀': 'grammar', '長篇閱讀賞析': 'reading',
  '強化挑戰': 'grammar-weak', '長篇挑戰': 'reading', '單元重點': 'grammar-card', '國文定位': 'grammar-weak', '文法定位': 'grammar', '單字定位': 'vocabulary'};
const dawnTitle = text => String(text || '').replace(/^[^\u4e00-\u9fffA-Za-z0-9]+/, '').trim();
const dawnEl = (tag, cls, text) => { const el = document.createElement(tag); el.className = cls; if (text != null) el.textContent = text; return el; };

// 今天領到的獎勵（只讀）。回傳 {id, title, coins, gems, task}
function dawnClaims(subject) {
  const round = poolRound(missionDate()), day = round ? poolDay(round.key) : missionDate();
  const names = subject === 'chinese' ? Object.fromEntries(ITEM_CN.map(([k, title]) => [k, title])) : {grammar: '文法', words: '單字', read: '閱讀', listen: '聽力'};
  const list = itemRewardStore().claims.filter(c => c.subject === subject && poolDay(c.round) === day)
    .map(c => ({id: c.id, title: names[c.task] || '練習', task: c.task, coins: c.coins, gems: c.gems, time: c.time}));
  const extra = (S.strengthen?.claims || []).filter(c => c.subject === subject && c.day === date())
    .map(c => ({id: c.id, title: '強化挑戰', coins: c.coins, gems: c.gems, time: c.time}));
  const pair = subject === 'english' && typeof pairRun === 'function' ? pairRun() : null;
  if (pair?.complete) list.push({id: 'pair:' + (pair.id || pair.day), title: '跨句找證據', task: 'pair', coins: pair.reward?.coins || 0, gems: pair.reward?.gems || 0, time: pair.ended});
  return [...list, ...extra];
}

function dawnPurse() {
  const header = document.querySelector('header');
  if (!header) return;
  let purse = header.querySelector('.dawn-purse');
  if (!purse) { purse = dawnEl('div', 'dawn-purse'); header.insertBefore(purse, header.querySelector('nav').nextSibling); }
  const rows = [['coin', '金幣', S.campaign?.coins || 0], ['gem', '寶石', S.gems || 0], ['twd', '', 'NT$ ' + (typeof expansionState === 'function' ? expansionState().twd : 0)]];
  const key = JSON.stringify(rows);
  if (purse.dataset.key === key) return;
  purse.dataset.key = key;
  purse.replaceChildren(...rows.map(([k, name, n]) => {
    const row = dawnEl('span', 'dawn-money dawn-money-' + k);
    if (name) { const pic = dawnEl('i', 'dawn-money-pic'); pic.setAttribute('aria-hidden', 'true'); row.append(pic); }
    row.append(dawnEl('b', '', String(n)));
    if (name) row.append(dawnEl('small', '', name));
    return row;
  }));
}

const dawnSeen = {};
function dawnCelebrate(claims, subject) {
  const seen = dawnSeen[subject], fresh = seen ? claims.filter(c => !seen.has(c.id) && Date.now() - Date.parse(c.time) < 6e5) : [];
  dawnSeen[subject] = new Set(claims.map(c => c.id));
  if (!fresh.length || typeof HTMLDialogElement === 'undefined' || document.querySelector('dialog[open]')) return;
  const sum = k => fresh.reduce((n, c) => n + (c[k] || 0), 0), box = dawnEl('dialog', 'dawn-party'), body = dawnEl('div', 'dawn-party-box');
  const pic = dawnEl('div', 'dawn-party-pic'), big = dawnEl('p', 'dawn-party-title', [...new Set(fresh.map(c => c.title))].join('、') + '完成了！'), win = dawnEl('div', 'dawn-party-win');
  pic.setAttribute('aria-hidden', 'true');
  for (const [k, name] of [['coins', '金幣'], ['gems', '寶石']]) if (sum(k)) {
    const row = dawnEl('span', 'dawn-money dawn-money-' + (k === 'coins' ? 'coin' : 'gem'));
    row.append(dawnEl('i', 'dawn-money-pic'), dawnEl('b', '', name + ' +' + sum(k))); win.append(row);
  }
  const ok = dawnEl('button', 'primary', '太棒了');
  ok.type = 'button'; ok.onclick = () => box.close();
  box.addEventListener('close', () => box.remove());
  box.setAttribute('aria-label', big.textContent);
  body.append(pic, big, win, ok); box.append(body); document.body.append(box);
  box.showModal();
}

// 幫每張任務卡加圖示，回傳 [卡片, 標題]
function dawnCards(root) {
  return [...root.querySelectorAll('.focus-task')].map(card => {
    const h = card.querySelector('h2'), name = dawnTitle(h?.textContent), icon = DAWN_ICONS[name];
    if (!icon) return null;
    if (h.textContent !== name) h.textContent = name;
    if (!card.querySelector('.dawn-pic')) {
      const pic = dawnEl('span', 'dawn-pic dawn-pic-' + icon); pic.setAttribute('aria-hidden', 'true');
      card.classList.add('dawn-card'); card.prepend(pic);
    }
    return [card, name];
  }).filter(Boolean);
}

function dawnTasks(root, main, page) {
  const subject = page === 'world' ? 'chinese' : 'english', claims = dawnClaims(subject), done = new Set(claims.map(c => c.task).filter(Boolean));
  const titles = [];
  main.classList.add('dawn-main');
  if (page === 'today') main.classList.add('dawn-big');
  dawnCards(root).forEach(([card, name]) => { if (card.closest('section') === main) titles.push(name); });
  root.querySelectorAll('h2.uf-title').forEach(h => {
    const name = dawnTitle(h.textContent);
    if (name === '強化挑戰') { h.textContent = name; h.closest('section').classList.add('dawn-extra'); }
  });
  if (page === 'world') root.querySelectorAll(':scope > .focus-daily').forEach(el => { if (!el.querySelector('h1')) el.classList.add('dawn-extra'); });
  const heading = main.querySelector('.focus-heading'), total = main.querySelector('.focus-total');
  if (heading && titles.length && !heading.querySelector('.dawn-stars')) {
    const keys = subject === 'chinese' ? Object.fromEntries(ITEM_CN.map(([k, title]) => [title, k])) : {'文法': 'grammar', '單字': 'words', '閱讀': 'read', '聽力': 'listen', '跨句找證據': 'pair'};
    const lit = titles.filter(t => done.has(keys[t])).length, stars = dawnEl('div', 'dawn-stars');
    stars.setAttribute('role', 'img'); stars.setAttribute('aria-label', '今天 ' + titles.length + ' 項，做完 ' + lit + ' 項');
    titles.forEach((t, i) => stars.append(dawnEl('i', i < lit ? 'on' : '', '★')));
    heading.insertBefore(stars, total);
    // 星星和「N 項完成」數字一樣時只留星星；多做幾回時兩個都顯示。
    total?.classList.toggle('dawn-same', parseInt(total.textContent, 10) <= lit);
  }
  dawnCelebrate(claims, subject);
}

function dawnScene(root) {
  const art = dawnEl('div', 'dawn-art'); art.setAttribute('aria-hidden', 'true');
  art.append(dawnEl('i', 'dawn-back'), dawnEl('i', 'dawn-girl'), dawnEl('i', 'dawn-dragon'));
  const foot = dawnEl('div', 'dawn-foot'); foot.setAttribute('aria-hidden', 'true');
  root.append(art, foot);
}

// 現在是哪一頁：today 英文首頁、world 中土世界、lab 研究院、solve 數學作答／解說、parent 家長管理
const DAWN_PAGES = ['today', 'world', 'lab', 'solve', 'parent'];
function dawnPage(root) {
  const section = name => root?.querySelector(':scope > section[aria-label="' + name + '"]');
  if (view === 'daily') return section('今天的英文冒險') ? ['today', section('今天的英文冒險')] : null;
  if (view === 'middleEarth') return section('今天的國文冒險') ? ['world', section('今天的國文冒險')] : null;
  if (view === 'lab') return root?.querySelector(':scope > .math-lab-home') ? ['lab'] : root?.querySelector(':scope > .math-lab') ? ['solve'] : null;
  if (view === 'archive') return root?.querySelector(':scope > .panel') ? ['parent'] : null;
  return null;
}
function dawnClass(page) {
  document.body.classList.toggle('dawn-home', !!page);
  DAWN_PAGES.forEach(x => document.body.classList.toggle('dawn-' + x, x === page));
}

function dawnSync() {
  const root = document.querySelector('#app');
  let page = null, main = null;
  try {
    [page, main] = dawnPage(root) || [];
    if (page && !root.querySelector(':scope > .dawn-art')) {
      if (main) dawnTasks(root, main, page); else dawnCards(root);
      if (page === 'lab') { const h = root.querySelector('.math-hero h1'); if (h) h.textContent = dawnTitle(h.textContent); }
      dawnScene(root);
      dawnPurse();
    }
  } catch (error) {
    console.warn('晨光森林外觀失敗，改用原本外觀', error);
    page = null;
  }
  dawnClass(page);
}
new MutationObserver(dawnSync).observe(document.querySelector('#app'), {childList: true});
const dawnWalletBase = walletDisplay;
walletDisplay = function (...args) {
  const out = dawnWalletBase(...args);
  try { if (document.body.classList.contains('dawn-home')) dawnPurse(); } catch (error) { console.warn('首頁金幣顯示失敗', error); }
  return out;
};
dawnSync();
