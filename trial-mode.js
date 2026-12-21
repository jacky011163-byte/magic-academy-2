'use strict';
// 試做模式（家長 12/17）：網址加上 ?trial=<40 碼 commit>，就用正式網站的版面，
// 從 jsDelivr 載入那個還沒發布的版本來試做。
// - 練習紀錄只放在這一頁的記憶體裡：可以讀一份這台裝置原本的存檔當起點，但絕不寫回。
// - 畫面上的「已保存」「自動儲存」字樣在試做時改成「只暫存在這個分頁」（家長 12/21：兩種提示要一致）。
// - localStorage 換成記憶體版本，所以不會讀到自動回傳的金鑰，也不會同步任何資料。
// - 沒有 ?trial=，或格式不對，這個檔案什麼都不做。
(function () {
  let sha = '';
  try { sha = new URLSearchParams(location.search).get('trial') || ''; } catch (e) { sha = ''; }
  if (!/^[0-9a-f]{40}$/.test(sha)) { window.TZ_TRIAL = null; return; }

  const memory = () => {
    const m = new Map();
    return {
      getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
      setItem: (k, v) => { m.set(String(k), String(v)); },
      removeItem: k => { m.delete(String(k)); },
      clear: () => m.clear(),
      key: i => [...m.keys()][i] ?? null,
      get length() { return m.size; }
    };
  };
  try { Object.defineProperty(window, 'localStorage', { value: memory(), configurable: true }); } catch (e) {}
  try { Object.defineProperty(window, 'sessionStorage', { value: memory(), configurable: true }); } catch (e) {}

  const base = 'https://cdn.jsdelivr.net/gh/jacky011163-byte/magic-academy-2@' + sha + '/';
  const strip = u => String(u || '').split('?')[0].split('#')[0];
  const safeFile = f => /^[A-Za-z0-9_\-./]+$/.test(f) && !f.includes('..') && !/^[a-z]+:/i.test(f) && !f.startsWith('/');

  window.TZ_TRIAL = {
    sha,
    // 讀那個版本的 index.html，照它的順序換上樣式表，回傳要載入的遊戲腳本。
    async scripts() {
      const res = await fetch(base + 'index.html', { cache: 'no-store' });
      if (!res.ok) throw Error('trial_index_' + res.status);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const css = [...doc.querySelectorAll('link[rel="stylesheet"]')].map(n => strip(n.getAttribute('href'))).filter(safeFile);
      const js = [...doc.querySelectorAll('script[type="text/tingzhen-game"]')].map(n => strip(n.getAttribute('src'))).filter(safeFile);
      if (!js.length) throw Error('trial_no_scripts');
      for (const old of document.querySelectorAll('link[rel="stylesheet"]')) old.remove();
      for (const f of css) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + f; document.head.append(l); }
      return js.map(f => base + f);
    },
    // 起點：這台裝置原本的存檔（只讀）；之後的變動只留在記憶體。
    backend(real) {
      let head, meta, loaded = false;
      const load = async () => {
        if (loaded) return; loaded = true;
        try { const r = await real.read(); if (r.head && typeof r.head.text === 'string') head = { revision: 1, text: r.head.text }; meta = r.meta; } catch (e) { head = undefined; }
      };
      return {
        async read() { await load(); return { head: head ? { revision: head.revision, text: head.text } : undefined, meta }; },
        async commit(expected, text) { await load(); if ((head?.revision || 0) !== expected) throw Error('local_revision_conflict'); head = { revision: expected + 1, text }; return head.revision; },
        async meta(v) { meta = v; }
      };
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.id = 'tzTrialBar'; bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:sticky;top:0;z-index:9999;background:#7a1f2b;color:#fff;padding:8px 12px;font-size:14px;line-height:1.45;text-align:center';
    bar.append('試做模式：還沒發布的版本（' + sha.slice(0, 7) + '）。作答只暫存在這個分頁，重新整理或關閉就清除；不會存進這台裝置、不會回傳，也不會改到孩子的正式紀錄。');
    const a = document.createElement('a'); a.href = location.pathname; a.textContent = '回到正式網站'; a.style.cssText = 'color:#fff;margin-left:8px;text-decoration:underline';
    bar.append(a);
    document.body.prepend(bar);
    // 正式版的畫面會寫「已保存於此裝置」「進度已自動儲存」等，試做時改成實際情形，避免和上面那行互相矛盾。
    const fixes = [
      [/●?\s*(?:已保存於此裝置|已存於此瀏覽器|正在保存本機完整紀錄|正在準備本機存檔)/, '● 試做：只暫存在這個分頁'],
      [/進度已自動儲存/g, '試做進度只暫存在這個分頁'],
      [/做到一半可以離開，會記住/g, '試做：離開或重新整理就清除']
    ];
    const fixText = node => {
      const t = node.nodeValue; let v = t;
      for (const [re, to] of fixes) v = v.replace(re, to);
      if (v !== t) node.nodeValue = v;
    };
    const sweep = root => {
      if (root.nodeType === 3) return fixText(root);
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) fixText(n);
    };
    sweep(document.body);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') fixText(m.target);
        else m.addedNodes.forEach(sweep);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();
