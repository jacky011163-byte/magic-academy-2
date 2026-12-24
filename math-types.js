'use strict';
// 研究院：12/24 加的題型（家長同意「換數字、換情境」）。圖形 9 種（多數附圖）＋計算 7 種，再加考卷錯題 8 種，格式同 math-gen.js 的 MATH_GEN。
// 每種題型自己一個觀念，家長提醒才指得準。tryTag：geo＝圖形、new2＝這一批全部（試做網址 &mathtry=geo 或 &mathtry=new2）。
// fig：圖的規格，數字跟題目用同一組變數，畫面用 mathFig() 畫成 SVG；存檔只存規格，不存圖。
(function () {
  const F = (n, d) => frM(n, d), sum = a => a.reduce((x, y) => x + y, 0);
  // 選擇題照大小排好（不打亂），回傳選項文字和正解位置。
  const sorted = (vals, right, text) => { const v = [...new Set(vals)].sort((a, b) => a - b); return {opts: v.map(text), ans: v.indexOf(right), vals: v}; };
  const GEO = ['geo', 'new2'], CAL = ['new2'], SHEET = ['new3'], mix = (R, a) => mathShuffle(R, a).opts;
  const fact = n => n < 2 ? 1 : n * fact(n - 1), down = (n, k) => { const o = []; for (let i = 0; i < k; i++) o.push(n - i); return o.join('×'); };
  const cn = d => '零一二三四五六七八九'[d], fold = y => y % 10 ? cn(Math.floor(y / 10)) + cn(y % 10) : cn(y / 10); // 75 → 七五（折）

  MATH_GEN.push(
  // 考卷錯題（12/24）：加入一個數後平均改變，求那個數。
  {unit: 'U30 平均 加入一個數', concept: '加入一個數的平均', tryTag: SHEET, skill: '平均先換回總分，兩個總分相減', make(R) {
    const h = R.next() < 0.5, u = h ? '公分' : '分', w = h ? '身高' : '分數'; let n, A, d, x; do { n = R.int(4, 9); A = h ? R.int(138, 152) : R.int(72, 88); d = R.pick([-3, -2, -1, 1, 2, 3]); x = (n + 1) * (A + d) - n * A; } while (h ? x < 125 || x > 170 : x < 50 || x > 100);
    const B = A + d, T1 = n * A, T2 = (n + 1) * B;
    return {stem: `${n} 位同學的平均${w}是 ${A} ${u}。小華加入後，${n + 1} 位同學的平均${w}變成 ${B} ${u}。小華的${w}是幾${u}？`, parts: [{label: '小華', answer: x, unit: u}],
      tip: `平均不能直接相減。先把兩個平均都換回總和，注意小華加入後是 ${n + 1} 個人。`,
      steps: [`原來 ${n} 人的總和：${A}×${n}＝${T1} ${u}。`, `加入後 ${n + 1} 人的總和：${B}×${n + 1}＝${T2} ${u}。`, `多出來的就是小華：${T2}−${T1}＝${x} ${u}。`, `檢查：(${T1}＋${x})÷${n + 1}＝${B} ✓。`],
      read: {ask: [`小華的${w}`, `${n + 1} 位同學的${w}總和`, `平均${d > 0 ? '增加' : '減少'}了多少`], key: ['兩個平均都先換回總和再相減', '兩個平均直接相減就是小華', `加入後還是 ${n} 個人`]}};
  }},
  {unit: '圖形 剪掉再算面積', concept: '剪掉後的面積', tryTag: GEO, skill: '先算小正方形的邊長，再算面積', make(R) {
    const [n1, d1, n2, d2] = R.pick([[1, 4, 1, 2], [1, 3, 1, 2], [1, 5, 2, 5], [1, 3, 2, 3], [2, 5, 1, 2], [1, 5, 3, 5], [1, 6, 1, 2]]);
    const L = d1 * d2 / gcdM(d1, d2), S = L * R.int(Math.ceil(12 / L), Math.floor(60 / L)), a = S * n1 / d1, b = S * n2 / d2, ans = S * S - a * a - b * b;
    const thing = R.pick(['色紙', '布', '木板', '厚紙板']);
    return {stem: `一塊正方形${thing}，邊長 ${S} 公分。從兩個角各剪掉一個小正方形，小正方形的邊長分別是大正方形**邊長**的 ${n1}/${d1} 和 ${n2}/${d2}。剩下的面積是幾平方公分？`, parts: [{label: '剩下的面積', answer: ans, unit: '平方公分'}],
      fig: {k: 'corners', a: `${S} 公分`, f1: n1 / d1, f2: n2 / d2, t1: `${n1}/${d1}`, t2: `${n2}/${d2}`},
      tip: `${n1}/${d1} 和 ${n2}/${d2} 是「邊長」的幾分之幾，不是面積的。先算出兩個小正方形的邊長，再各自算面積。`,
      steps: [`大正方形面積：${S}×${S}＝${S * S} 平方公分。`, `小正方形邊長：${S}×${n1}/${d1}＝${a} 公分，${S}×${n2}/${d2}＝${b} 公分。`, `小正方形面積：${a}×${a}＝${a * a}，${b}×${b}＝${b * b}。`, `剩下：${S * S}−${a * a}−${b * b}＝${ans} 平方公分。`],
      read: {ask: ['剪掉兩塊後，剩下的面積', '剪掉的面積一共多少', '小正方形的邊長是多少'], key: [`${n1}/${d1}、${n2}/${d2} 是邊長的幾分之幾`, `${n1}/${d1}、${n2}/${d2} 是面積的幾分之幾`, '兩個小正方形一樣大']}};
  }},
  {unit: '圖形 放大縮小', concept: '放大縮小圖', tryTag: GEO, skill: '對應邊相除：誰是誰的幾倍', make(R) {
    const [p, q] = R.pick([[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [3, 2], [5, 2]]), u = R.int(1, 4), w = q * R.int(2, 4) * u, h = q * R.int(1, 2) * u, W = w * p / q, H = h * p / q;
    const swap = R.next() < 0.5, s = swap ? '乙' : '甲', L = swap ? '甲' : '乙', big = F(p, q), small = F(q, p);
    return {stem: `甲、乙兩張長方形圖形狀相同（如圖），${s}圖的長是 ${w} 公分，${L}圖的長是 ${W} 公分。${s}圖是${L}圖的**幾倍縮圖**？${L}圖是${s}圖的**幾倍放大圖**？`,
      parts: [{label: `${s}是${L}的`, answer: q / p, show: small, unit: '倍縮圖', hint: `「${s}是${L}的幾倍」：用${s}的長去除以${L}的長，縮圖的倍數比 1 小。`}, {label: `${L}是${s}的`, answer: p / q, show: big, unit: '倍放大圖', hint: `「${L}是${s}的幾倍」：用${L}的長去除以${s}的長，放大圖的倍數比 1 大。`}],
      fig: {k: 'rects', small: s, w, h, W, H},
      tip: '「甲是乙的幾倍」就用甲÷乙，看「的」前面是誰，誰就當除數。',
      steps: [`${s}圖是${L}圖的幾倍：${w}÷${W}＝${small} 倍（比 1 小，是縮圖）。`, `${L}圖是${s}圖的幾倍：${W}÷${w}＝${big} 倍（比 1 大，是放大圖）。`, `兩個倍數互為倒數：${small} 和 ${big} 相乘＝1。`],
      read: {ask: ['兩張圖互相是幾倍', '兩張圖的面積各是多少', '兩張圖的長一共幾公分'], key: ['「的」前面的圖當除數', '都用大的除以小的', '兩個答案一樣大']}};
  }},
  {unit: '圖形 比例尺比大小', concept: '比例尺大小', tryTag: GEO, skill: '同一個地方：分母越小，圖畫得越大', make(R) {
    const pool = [500, 1000, 2000, 5000, 10000, 20000], o0 = mathShuffle(R, pool).opts.slice(0, 4), big = R.next() < 0.5, right = big ? Math.min(...o0) : Math.max(...o0);
    const o = mathShuffle(R, [right, ...o0.filter(x => x !== right)]), place = R.pick(['學校操場', '圖書館', '森林公園', '游泳池', '車站']);
    const cm = N => 10000 / N;
    return {stem: `同一座${place}，畫在下面四張不同比例尺的地圖上。哪一張地圖上的${place}畫得**最${big ? '大' : '小'}**？`, opts: o.opts.map(x => `1/${x}`), ans: o.ans,
      tip: '想一想：實際 100 公尺，在每張圖上會畫成幾公分？把其中兩張算出來比比看。',
      steps: [`實際 100 公尺＝10000 公分。`, ...o0.slice().sort((a, b) => a - b).map(N => `比例尺 1/${N}：10000÷${N}＝${cm(N)} 公分。`), `分母越小，圖上畫得越大；所以最${big ? '大' : '小'}的是 1/${right}。`],
      read: {ask: [`哪一張圖畫得最${big ? '大' : '小'}`, `哪一張圖畫得最${big ? '小' : '大'}`, `${place}實際有多大`], key: ['實際大小一樣，看縮小了幾倍', '分母越大，圖畫得越大', '四張圖畫得一樣大']}};
  }},
  {unit: '圖形 切正方體', concept: '切正方體', tryTag: GEO, skill: '每邊切幾段，要乘 3 次', make(R) {
    const m = R.int(3, 6), b = R.pick([2, 3, 4, 5, 10]), A = m * b, T = m ** 3, ds = []; for (let i = 2; i <= 30; i++) if (T % i === 0 && T / i > 1) ds.push(i);
    const n = R.pick(ds), what = R.pick(['黏土', '木頭', '豆腐', '起司']);
    return {stem: `一塊正方體${what}，邊長 ${A} 公分，全部切成邊長 ${b} 公分的小正方體，再平分給 ${n} 人。每人分到**幾個**小正方體？`, parts: [{label: '每人', answer: T / n, unit: '個'}],
      fig: {k: 'cube', m, a: `${A} 公分`, b: `小的邊長 ${b} 公分`},
      tip: `先想大正方體的一條邊可以切成幾段。長、寬、高三個方向都要切。`,
      steps: [`一條邊切成 ${A}÷${b}＝${m} 段。`, `長、寬、高都是 ${m} 段，一共 ${m}×${m}×${m}＝${T} 個。`, `平分給 ${n} 人：${T}÷${n}＝${T / n} 個。`, `用體積檢查：${A}×${A}×${A}÷(${b}×${b}×${b})＝${A ** 3}÷${b ** 3}＝${T} 個 ✓。`],
      read: {ask: ['每人分到幾個小正方體', '一共切成幾個小正方體', '小正方體的體積'], key: ['長、寬、高三個方向都要切', '只有長的方向要切', '切成幾段就是切成幾個']}};
  }},
  {unit: '圖形 折無蓋盒子', concept: '無蓋盒子容積', tryTag: GEO, skill: '底面邊長要扣掉兩個高，四個選項都算', make(R) {
    const L = R.pick([12, 18, 24, 36, 42, 48, 60]), best = L / 6, c = []; for (let x = 1; x <= L / 2; x++) if (x !== best && (L < 30 || x % (L / 12 | 0) === 0)) c.push(x);
    const o3 = mathShuffle(R, c.filter(x => x < L / 2)).opts.slice(0, 2), S = sorted([best, L / 2, ...o3], best, x => `${x} 公分`), V = x => (L - 2 * x) ** 2 * x;
    return {stem: `一張正方形紙板，邊長 ${L} 公分。四個角各剪掉一樣大的正方形，再把四邊折起來，做成沒有蓋子的盒子（如圖）。折起的高是多少，盒子的**容積最大**？`, opts: S.opts, ans: S.ans,
      fig: {k: 'box', a: `${L} 公分`},
      tip: `兩邊都折起來，底面的邊長要從 ${L} 扣掉「兩個」高。把四個選項一個一個代進去，算出容積再比。`,
      steps: [`底面邊長＝${L}−高×2，容積＝底面邊長×底面邊長×高。`, ...S.vals.map(x => x * 2 === L ? `高 ${x}：底面邊長 ${L}−${2 * x}＝0，折不成盒子，容積 0。` : `高 ${x}：底面邊長 ${L}−${2 * x}＝${L - 2 * x}，容積 ${L - 2 * x}×${L - 2 * x}×${x}＝${V(x)}。`), `比一比，最大的是 ${V(best)}，所以高是 ${best} 公分。`],
      read: {ask: ['高是多少時容積最大', '紙板的面積是多少', '剪掉的四個角一共多大'], key: ['底面邊長＝紙板邊長−兩個高', '底面邊長＝紙板邊長−一個高', '高越高，容積一定越大']}};
  }},
  {unit: '圖形 斜的有多長', concept: '斜邊估算', tryTag: GEO, skill: '斜的比直角的兩邊都長，又比兩邊相加短', make(R) {
    let a, b, c; do { a = R.int(8, 24); b = R.int(8, 24); c = Math.round(Math.hypot(a, b)); } while (c - Math.max(a, b) < 2 || a + b - c < 3 || a === 10 && b === 10);
    const M = Math.max(a, b), S = sorted([M, c, a + b, Math.min(a, b) - R.int(1, 3)], c, x => `${x} 公尺`), what = R.pick(['燈塔', '瞭望台', '旗桿', '大樓']);
    return {stem: `一座${what}高 ${a} 公尺，影子長 ${b} 公尺。從${what}頂端拉一條直直的繩子到影子的最末端（如圖），繩子**大約**長幾公尺？`, opts: S.opts, ans: S.ans,
      fig: {k: 'slant', a, b},
      tip: `不用算出剛好的長度，用比的。想兩件事：斜的繩子跟 ${a} 公尺、${b} 公尺比，哪個長？直直拉過去，跟先往下再往旁邊走比，哪個短？`,
      steps: [`直角三角形裡，斜邊最長，所以比 ${M} 公尺還長。`, `兩點之間直線最短，所以比 ${a}＋${b}＝${a + b} 公尺短。`, `在 ${M} 和 ${a + b} 中間的選項，只有 ${c} 公尺。`],
      read: {ask: ['斜的繩子大約多長', '影子有多長', `${what}有多高`], key: ['斜的比兩邊都長，但比兩邊相加短', '斜的剛好等於兩邊相加', '斜的跟比較長的那邊一樣長']}};
  }},
  {unit: '圖形 公畝和公分', concept: '面積單位換算', tryTag: GEO, skill: '面積→邊長→周長→換單位，不夠要進位', make(R) {
    const [t, m] = R.pick([['1 公畝', 10], ['4 公畝', 20], ['9 公畝', 30], ['16 公畝', 40], ['25 公畝', 50], ['1 公頃', 100]]);
    let c, P = m * 4 * 100; do { c = R.pick([90, 110, 120, 130, 140, 150, 170, 180, 210, 220, 240, 250, 260, 270, 280, 350]); } while (P % c === 0 || m === 10 && c === 150);
    const n = Math.ceil(P / c), full = Math.floor(P / c), sq = m * m, u = R.pick([['繩子', '條'], ['竹竿', '根'], ['緞帶', '條']]);
    return {stem: `用每${u[1]}長 ${c} 公分的${u[0]}，圍出一塊面積 ${t}的正方形，**至少**需要幾${u[1]}${u[0]}？`, parts: [{label: '至少', answer: n, unit: u[1]}],
      fig: {k: 'square', t, a: '邊長？'},
      tip: `1 公畝＝100 平方公尺，1 公頃＝100 公畝。先找出正方形的邊長，再算繞一圈有多長，記得換成公分。`,
      steps: [`${t}＝${sq} 平方公尺，${m}×${m}＝${sq}，邊長 ${m} 公尺。`, `周長：${m}×4＝${m * 4} 公尺＝${P} 公分。`, `${P}÷${c}＝${full}……${P - full * c}，${full} ${u[1]}還不夠。`, `「至少」要圍滿，所以要 ${full}＋1＝${n} ${u[1]}。`],
      read: {ask: [`至少要幾${u[1]}${u[0]}`, '正方形的面積是多少', '剩下幾公分'], key: [`先由面積 ${t}找出邊長`, `直接用 ${t}除以 ${c}`, '1 公畝＝10 平方公尺']}};
  }},
  {unit: '圖形 邊長比和面積比', concept: '邊長比和面積比', tryTag: GEO, skill: '長度變 k 倍，面積變 k×k 倍', make(R) {
    const [p, q] = R.pick([[2, 1], [3, 1], [3, 2], [5, 2], [5, 3], [5, 4], [4, 1]]), k = R.int(2, 12), circ = R.next() < 0.5, toBig = R.next() < 0.6;
    const len = circ ? '半徑' : '邊長', sh = circ ? '圓' : '正方形', G = p * p * k, s = q * q * k;
    return {stem: `大、小兩個${sh}的${len}比是 ${p}：${q}。${toBig ? `小${sh}的面積是 ${s} 平方公分，**大${sh}**` : `大${sh}的面積是 ${G} 平方公分，**小${sh}**`}的面積是幾平方公分？`, parts: [{label: `${toBig ? '大' : '小'}${sh}`, answer: toBig ? G : s, unit: '平方公分'}],
      fig: {k: 'pair', circ, p, q, t: len},
      tip: `${circ ? '圓面積＝半徑×半徑×圓周率' : '正方形面積＝邊長×邊長'}，${len}用了「兩次」，所以面積比不是 ${p}：${q}。`,
      steps: [`${len}比 ${p}：${q}，面積比＝(${p}×${p})：(${q}×${q})＝${p * p}：${q * q}。`, toBig ? `小${sh} ${s} 平方公分是 ${q * q} 份，1 份＝${s}÷${q * q}＝${k}。` : `大${sh} ${G} 平方公分是 ${p * p} 份，1 份＝${G}÷${p * p}＝${k}。`, toBig ? `大${sh}：${k}×${p * p}＝${G} 平方公分。` : `小${sh}：${k}×${q * q}＝${s} 平方公分。`],
      read: {ask: [`${toBig ? '大' : '小'}${sh}的面積`, `${toBig ? '大' : '小'}${sh}的${len}`, '兩個面積相差多少'], key: [`面積比要把${len}比的兩個數各自乘自己`, `面積比和${len}比一樣`, `面積比要把${len}比的兩個數各乘以 2`]}};
  }},
  {unit: '圖形 排成三角形', concept: '三角形數', tryTag: GEO, skill: '頭尾配對：(1＋最後)×排數÷2', make(R) {
    const n = R.int(9, 30), T = n * (n + 1) / 2, [w, c, a] = R.pick([['罐頭', '個', '排'], ['棋子', '顆', '排'], ['積木', '塊', '排'], ['座位', '個', '排']]);
    return {stem: `${w}排成三角形（如圖）：第 1 ${a} 1 ${c}，第 2 ${a} 2 ${c}，第 3 ${a} 3 ${c}……每${a}多 1 ${c}，一共排了 ${n} ${a}。${w}一共有**幾${c}**？`, parts: [{label: '一共', answer: T, unit: c}],
      fig: {k: 'tri', n},
      tip: `要加的是 1＋2＋3＋……＋${n}。把第一個和最後一個配成一對，每一對的和都一樣。`,
      steps: [`一共＝1＋2＋3＋……＋${n}。`, `拿一樣的一堆倒過來拼，每${a}都是 1＋${n}＝${n + 1} ${c}，有 ${n} ${a}。`, `兩堆：${n + 1}×${n}＝${n * (n + 1)} ${c}。`, `一堆：${n * (n + 1)}÷2＝${T} ${c}。`],
      read: {ask: [`一共有幾${c}`, `第 ${n} ${a}有幾${c}`, `第 ${n} ${a}比第 1 ${a}多幾${c}`], key: [`從 1 一直加到 ${n}`, `每${a}都是 ${n} ${c}`, `只看最後一${a}`]}};
  }},

  {unit: '計算 分數除法', concept: '分數除法', tryTag: CAL, skill: '除以分數＝乘倒數；相同的數相除是 1', make(R) {
    const fr = () => { let d, n; do { d = R.int(3, 12); n = R.int(1, d - 1); } while (gcdM(n, d) !== 1); return [n, d]; }, kind = R.int(0, 2);
    let a, b, stem, what, st;
    if (kind === 0) { a = b = fr(); }
    else if (kind === 1) { const d = R.pick([5, 7, 9, 11, 13]); do { a = [R.int(2, d - 1), d]; b = [R.int(1, d - 1), d]; } while (a[0] === b[0] || gcdM(a[0], d) > 1 || gcdM(b[0], d) > 1); }
    else do { a = fr(); b = fr(); } while (a[1] === b[1] || a[0] * b[1] === a[1] * b[0]);
    const N = a[0] * b[1], D = a[1] * b[0], ans = F(N, D);
    st = kind === 0 ? [`除數和被除數一樣大，裡面剛好有 1 個自己。`, `用倒數檢查：${a[0]}/${a[1]}×${b[1]}/${b[0]}＝1 ✓。答案是 1，不是 0。`]
      : kind === 1 ? [`分母一樣，都是「${a[1]} 分之一」當一份：${a[0]} 份÷${b[0]} 份。`, `${a[0]}÷${b[0]}＝${ans}。`, `用倒數檢查：${a[0]}/${a[1]}×${b[1]}/${b[0]}＝${ans} ✓。`]
      : [`除以 ${b[0]}/${b[1]}＝乘它的倒數 ${F(b[1], b[0])}。`, `${a[0]}/${a[1]}×${b[1]}/${b[0]}＝${N}/${D}。`, gcdM(N, D) > 1 ? `約分：${ans}。` : `已經是最簡分數：${ans}。`];
    return {stem: `計算：${a[0]}/${a[1]} ÷ ${b[0]}/${b[1]}＝？（可以寫分數，例如 3/4）`, parts: [{label: '答案', answer: N / D, show: ans}],
      tip: kind === 0 ? '除法是在問：前面的數裡面，有「幾個」後面的數？' : kind === 1 ? '分母一樣時，每一份一樣大，看有幾份就好。' : '除以一個分數，等於乘它的倒數。只有「除數」要顛倒。', steps: st,
      read: {ask: ['前面的數裡有幾個後面的數', '兩個數相差多少', '兩個數相乘是多少'], key: ['只把後面的除數顛倒，改成乘', '兩個分數都要顛倒', '只把前面的數顛倒']}};
  }},
  {unit: '計算 分數連除', concept: '分數連除', tryTag: CAL, skill: '每一個除數都要顛倒', make(R) {
    const fr = () => { let d, n; do { d = R.int(2, 9); n = R.int(1, d + 2); } while (gcdM(n, d) !== 1 || d === 1 || n === d); return [n, d]; };
    let a, b, c, N, D; do { a = fr(); b = fr(); c = fr(); N = a[0] * b[1] * c[1]; D = a[1] * b[0] * c[0]; } while (D / gcdM(N, D) > 30 || N / gcdM(N, D) > 60 || a[0] === 1 && b[0] === 1 && c[0] === 1);
    const t = x => `${x[0]}/${x[1]}`, r = x => x[0] === 1 ? String(x[1]) : `${x[1]}/${x[0]}`, ans = F(N, D);
    return {stem: `計算：${t(a)} ÷ ${t(b)} ÷ ${t(c)}＝？（可以寫分數，例如 3/4）`, parts: [{label: '答案', answer: N / D, show: ans}],
      tip: '連續除兩次，每個「÷」後面的分數都要顛倒，改成乘。第一個數不用動。', steps: [`${t(b)} 顛倒是 ${r(b)}，${t(c)} 顛倒是 ${r(c)}。`, `${t(a)}×${r(b)}×${r(c)}＝${N}/${D}。`, gcdM(N, D) > 1 ? `約分：${ans}。` : `已經是最簡分數：${ans}。`],
      read: {ask: ['從左到右連除，結果是多少', '先算後面兩個相除', '三個數相乘是多少'], key: ['後面兩個除數都要顛倒', '只有第一個除數要顛倒', '三個分數都要顛倒']}};
  }},
  {unit: '計算 分數小數比大小', concept: '分數小數比大小', tryTag: CAL, skill: '全部化成小數再比', make(R) {
    let xs; do {
      const t = R.int(30, 75) / 100; xs = [];
      while (xs.length < 2) { const d = R.pick([3, 5, 6, 7, 8, 9, 12, 16]), n = R.int(1, d - 1); if (gcdM(n, d) === 1 && Math.abs(n / d - t) < 0.09) xs.push([n / d, `${n}/${d}`]); else if (R.next() < 0.02) break; }
      while (xs.length < 4 && xs.length >= 2) xs.push([Math.round((t + R.int(-6, 6) / 100) * 100) / 100, '']);
      xs = xs.map(x => [x[0], x[1] || String(x[0])]);
    } while (xs.length < 4 || xs.some((x, i) => xs.some((y, j) => i < j && Math.abs(x[0] - y[0]) < 0.004)));
    const big = R.next() < 0.5, s = xs.slice().sort((a, b) => a[0] - b[0]), right = big ? s[3] : s[0], o = mathShuffle(R, [right[1], ...xs.filter(x => x !== right).map(x => x[1])]);
    return {stem: `下面四個數，哪一個**最${big ? '大' : '小'}**？`, opts: o.opts, ans: o.ans,
      tip: '有分數也有小數，不能只看分子或分母。把分數用「分子÷分母」化成小數，算到第三位再比。',
      steps: [...xs.filter(x => x[1].includes('/')).map(x => { const e = Math.abs(x[0] * 1000 - Math.round(x[0] * 1000)) < 1e-9; return `${x[1]}＝${x[1].replace('/', '÷')}${e ? '＝' : '，約 '}${e ? +x[0].toFixed(3) : x[0].toFixed(3)}。`; }), `從小到大：${s.map(x => x[1]).join('＜')}。`, `最${big ? '大' : '小'}的是 ${right[1]}。`],
      read: {ask: [`哪一個最${big ? '大' : '小'}`, `哪一個最${big ? '小' : '大'}`, '四個數一共多少'], key: ['都化成小數再比', '分母越大，數就越大', '只比小數點後第一位']}};
  }},
  {unit: '計算 百分率和個數', concept: '百分率和個數', tryTag: CAL, skill: '個數一定是整數，所以總數是分母的倍數', make(R) {
    let p, g, B; do { p = R.int(3, 97); g = gcdM(p, 100); B = 100 / g; } while (B < 20);
    const T = B + R.int(Math.ceil(B * 0.15), B - 3), [A, C, kid, act, u, st] = R.pick([['甲社團', '乙社團', '人', '戴眼鏡', '人', '兩個社團'], ['東邊果園', '西邊果園', '棵樹', '是蘋果樹', '棵', '兩座果園'], ['大魚池', '小魚池', '條魚', '是金魚', '條', '兩個魚池']]);
    return {stem: `${A}和${C}一共有 ${T} ${kid}，其中${A}**恰好**有 ${p}% ${act}（沒有四捨五入）。**${C}**有幾${kid}？`, parts: [{label: C, answer: T - B, unit: u}],
      tip: `${kid === '人' ? '人數' : '數量'}一定是整數。把 ${p}% 寫成最簡分數，想想${A}的數量要是誰的倍數，才不會出現小數。`,
      steps: [`${p}%＝${p}/100${g > 1 ? `＝${p / g}/${B}` : '，已經不能約分'}。`, `${act.replace(/^是/, '')}的數量＝${A}的數量×${p / g}/${B}，要是整數，分母 ${B} 就要能約掉。`, `${p / g} 和 ${B} 沒有共同的因數，只能靠${A}的數量來約，所以${A}一定是 ${B} 的倍數。`, `一共只有 ${T}，比 ${B}×2＝${B * 2} 少，所以${A}只能是 ${B} ${u}。`, `${C}：${T}−${B}＝${T - B} ${u}。`],
      read: {ask: [`${C}有幾${kid}`, `${A}有幾${kid}${act}`, `${A}有幾${kid}`], key: [`${act.replace(/^是/, '')}的數量一定是整數，不能有小數`, `${A}有 ${p} ${u}`, `${C}也有 ${p}% ${act}`]}};
  }},
  {unit: '計算 連乘裡有幾個質數', concept: '連乘的質因數', tryTag: CAL, skill: '數出有幾個倍數，平方的倍數多算一次', make(R) {
    let p, n; do { p = R.pick([5, 7, 11, 13, 17, 19]); n = R.int(4, 10) * 10; } while (n < p * 3 || p === 13 && n === 80);
    const m = []; for (let i = p; i <= n; i += p) m.push(i); const sq = m.filter(x => x % (p * p) === 0), k = m.length + sq.length;
    return {stem: `1×2×3×4×……×${n} 的積，一直除以 ${p}，最多可以連續整除**幾次**？`, parts: [{label: '最多', answer: k, unit: '次'}],
      tip: `不用真的乘出來。${p} 是質數，只有 ${p} 的倍數裡面才有 ${p}。${sq.length ? `小心 ${sq[0]}＝${p}×${p * (sq[0] / p / p)}，裡面不只 1 個 ${p}。` : `把 1 到 ${n} 裡 ${p} 的倍數找出來。`}`,
      steps: [`1 到 ${n} 裡 ${p} 的倍數：${m.length > 9 ? m.slice(0, 4).join('、') + `……${m[m.length - 1]}` : m.join('、')}，有 ${n}÷${p}＝${m.length}${n % p ? `……${n % p}` : ''}，共 ${m.length} 個。`, sq.length ? `其中 ${sq.join('、')} 是 ${p}×${p} 的倍數，裡面有 2 個 ${p}，各多算 1 次，多 ${sq.length} 次。` : `${p}×${p}＝${p * p}，比 ${n} 大，所以每個倍數裡只有 1 個 ${p}。`, `一共 ${sq.length ? `${m.length}＋${sq.length}＝` : ''}${k} 個 ${p}，最多可以整除 ${k} 次。`],
      read: {ask: [`最多可以被 ${p} 整除幾次`, `積是多少`, `${n} 裡面有幾個質數`], key: [`數 1 到 ${n} 裡一共藏了幾個 ${p}`, `只看 ${n} 能不能被 ${p} 整除`, `${p} 只會出現 1 次`]}};
  }},
  {unit: '計算 分數巧算', concept: '分數巧算', tryTag: CAL, skill: '把整數拆成「分母＋1」或「分母−1」', make(R) {
    let n; do { n = R.int(50, 2999); } while (n > 2000 && n < 2030); const d = n + 1, up = R.next() < 0.6;
    const mx = (w, a) => `${w}又${a}/${d}`, o = up ? mathShuffle(R, [mx(n, n), mx(n + 1, 1), mx(n + 1, n), mx(n - 1, n)]) : mathShuffle(R, [mx(n - 1, 1), mx(n - 1, n), mx(n, 1), mx(n, n)]);
    return {stem: `計算：${n}/${d} × ${up ? d + 1 : n}＝？`, opts: o.opts, ans: o.ans,
      tip: `不要硬乘。${up ? d + 1 : n} 和分母 ${d} 只差 1，把它拆成「${d}${up ? '＋' : '−'}1」，再分開乘。`,
      steps: up ? [`${d + 1}＝${d}＋1。`, `${n}/${d}×${d}＝${n}，${n}/${d}×1＝${n}/${d}。`, `合起來：${mx(n, n)}。`] : [`${n}＝${d}−1。`, `${n}/${d}×${d}＝${n}，${n}/${d}×1＝${n}/${d}。`, `${n}−${n}/${d}＝${mx(n - 1, 1)}。`],
      read: {ask: ['算出乘積', '算出兩個數的和', '把分數約分'], key: ['把一個數拆成「和分母有關的數」加減 1', `把 ${n}/${d} 當成 1`, '分子、分母都乘']}};
  }},
  {unit: '計算 合買再分攤', concept: '合買分攤', tryTag: CAL, skill: '多拿的一半，才是多拿別人的', make(R) {
    const price = R.int(4, 25), n = R.int(5, 20) * 2, k = R.int(1, Math.min(8, n / 2 - 1)) * 2, M = price * n / 2, [w, c] = R.pick([['鉛筆', '枝'], ['餅乾', '包'], ['貼紙', '張'], ['果凍', '個']]), [a, b] = R.pick([['小安', '小寧'], ['姊姊', '弟弟'], ['小楷', '小晴']]);
    return {stem: `${a}和${b}各出 ${M} 元，合買 ${n} ${c}${w}。分的時候，${a}比${b}**多拿 ${k} ${c}**。${a}要付給${b}多少元才公平？`, parts: [{label: `${a}付`, answer: price * k / 2, unit: '元'}],
      tip: `兩人出的錢一樣，本來應該一人一半。${a}比${b}多 ${k} ${c}，是「比一半多」${k} ${c}嗎？畫圖看看。`,
      steps: [`每${c}：${M}×2÷${n}＝${price} 元。`, `一人一半是 ${n / 2} ${c}；${a}拿 ${(n + k) / 2} ${c}，${b}拿 ${(n - k) / 2} ${c}，相差 ${k} ${c}。`, `${a}只比自己該拿的多 ${k}÷2＝${k / 2} ${c}。`, `要付：${price}×${k / 2}＝${price * k / 2} 元。`],
      read: {ask: [`${a}要付給${b}多少元`, `一${c}${w}多少元`, `${a}拿了幾${c}`], key: ['兩人相差的一半，才是比平分多拿的', '兩人相差多少，就是多拿別人多少', '兩人拿的一樣多']}};
  }},
  // 考卷錯題（12/24，家長「先做這 7 種嗎？對」）：排列 3 種、輪流做工程、賺賠 3 種。試做網址 &mathtry=new3。
  {unit: '計算 排成一列', concept: '排成一列', tryTag: SHEET, skill: '一個位置一個位置想：還剩幾個人可以選', make(R) {
    const v = R.pick(['all', 'fix', 'fix', 'ends']), who = R.pick(['小安', '小寧', '小楷', '小晴']), n = R.int(4, v === 'all' ? 7 : 6), spot = R.pick(n % 2 ? ['最左邊', '最右邊', '正中間'] : ['最左邊', '最右邊']);
    const ans = v === 'all' ? fact(n) : v === 'fix' ? fact(n - 1) : 2 * fact(n - 1), rule = v === 'all' ? '' : v === 'fix' ? `其中${who}**一定要站${spot}**。` : `其中${who}**一定要站在兩端**（最左邊或最右邊）。`;
    return {stem: `${v === 'all' ? '' : `包含${who}，`}一共 ${n} 位同學排成一列拍照。${rule}一共有幾種排法？`, parts: [{label: '', answer: ans, unit: '種'}],
      tip: v === 'all' ? '第一個位置有幾個人可以選？選走一個人後，第二個位置還剩幾個人可以選？' : `先把${who}站的位置決定好，再看其他位置各剩幾個人可以選。`,
      steps: v === 'all' ? [`第 1 個位置有 ${n} 人可選，選走一人後，第 2 個位置剩 ${n - 1} 人可選，再來 ${n - 2} 人……`, `每個位置都要選，所以用乘的：${down(n, n)}＝${ans} 種。`]
        : v === 'fix' ? [`${who}的位置固定，只有 1 種站法。`, `剩下 ${n - 1} 個人排 ${n - 1} 個位置：${down(n - 1, n - 1)}＝${ans} 種。`]
        : [`${who}可以站最左邊或最右邊，有 2 種站法。`, `剩下 ${n - 1} 個人排 ${n - 1} 個位置：${down(n - 1, n - 1)}＝${fact(n - 1)} 種。`, `一共：2×${fact(n - 1)}＝${ans} 種。`],
      read: {ask: ['一共有幾種不同的排法', '一共有幾位同學', '每個人站在第幾個位置'], key: v === 'all' ? ['選走一個人，下一個位置就少一個人可選', '每個位置都有一樣多的人可選', '每個位置可選的人數要相加'] : [`先排${who}，再排其他人`, `${who}可以站任何位置`, '全部的人一起排，不用管條件']}};
  }},
  {unit: '計算 相鄰和不相鄰', concept: '相鄰和不相鄰', tryTag: SHEET, skill: '相鄰：綁在一起；不相鄰：先排別人再插空格', make(R) {
    const v = R.pick(['near', 'near', 'apart', 'apart', 'both']), names = mix(R, ['小安', '小寧', '小楷', '小晴', '小宇']), ask = ['一共有幾種排法', '一共有幾位同學', '相鄰的人有幾位'];
    if (v === 'both') {
      const n = R.int(5, 6), [a, b, c, d] = names, m = n - 3, base = fact(m), gap = m + 1, ans = base * 2 * gap * (gap - 1);
      return {stem: `包含${a}、${b}、${c}、${d}，一共 ${n} 位同學排成一列。${a}和${b}**要相鄰**，${c}和${d}**不能相鄰**。一共有幾種排法？`, parts: [{label: '', answer: ans, unit: '種'}],
        tip: `兩個條件分開處理：要相鄰的先綁成一組，不能相鄰的最後再插進空格。`,
        steps: [`${a}、${b}綁成一組，和其他 ${n - 4} 人一共 ${m} 個單位，先排：${down(m, m)}＝${base} 種。`, `${a}、${b}在組裡可以左右交換：×2。`, `${m} 個單位排好後，中間和兩端一共有 ${gap} 個空格。${c}有 ${gap} 個空格可選，${d}剩 ${gap - 1} 個：${gap}×${gap - 1}＝${gap * (gap - 1)} 種。`, `一共：${base}×2×${gap * (gap - 1)}＝${ans} 種。`],
        read: {ask, key: ['相鄰的綁在一起，不相鄰的最後插空格', '四個人都綁在一起', '只要處理相鄰，另一個條件不用管']}};
    }
    const k = R.int(2, 3), n = v === 'near' ? R.int(k + 2, 6) : R.int(k + 2, k === 3 ? 7 : 6), g = names.slice(0, k), G = g.join('、');
    if (v === 'near') {
      const m = n - k + 1, ans = fact(m) * fact(k);
      return {stem: `包含${G}，一共 ${n} 位同學排成一列。${G}**${cn(k) === '二' ? '兩' : cn(k)}人要站在一起**。一共有幾種排法？`, parts: [{label: '', answer: ans, unit: '種'}],
        tip: `把${G}綁成一組，當成一個人來排。綁在一起以後，裡面的人還可以怎麼換位置？`,
        steps: [`${G}綁成一組，加上其他 ${n - k} 人，一共 ${m} 個單位：${down(m, m)}＝${fact(m)} 種。`, `組裡面的 ${k} 個人還可以換位置：${down(k, k)}＝${fact(k)} 種。`, `一共：${fact(m)}×${fact(k)}＝${ans} 種。`],
        read: {ask, key: ['綁成一組來排，組裡面也要排', '綁成一組來排，組裡面不用排', '站在一起的人一定在最左邊']}};
    }
    const m = n - k, gap = m + 1; let pick = 1; for (let i = 0; i < k; i++) pick *= gap - i; const ans = fact(m) * pick;
    return {stem: `包含${G}，一共 ${n} 位同學排成一列。${G}${k === 2 ? '兩人**不能相鄰**' : '三人當中，**任何兩人都不能相鄰**'}。一共有幾種排法？`, parts: [{label: '', answer: ans, unit: '種'}],
      tip: `先不管${G}，把其他 ${m} 個人排好。再想：這 ${m} 個人的中間和兩端，一共有幾個空格可以站？`,
      steps: [`先排其他 ${m} 人：${down(m, m)}＝${fact(m)} 種。`, `${m} 個人排好後，中間和兩端一共有 ${gap} 個空格。`, `${G}各站一個不同的空格：${down(gap, k)}＝${pick} 種。`, `一共：${fact(m)}×${pick}＝${ans} 種。`],
      read: {ask: ['一共有幾種排法', '一共有幾位同學', '不能相鄰的有幾位'], key: ['先排其他人，再把不相鄰的人插進空格', '把不相鄰的人綁在一起', '不相鄰的人一定站在兩端']}};
  }},
  {unit: '計算 分類搭配', concept: '分類搭配', tryTag: SHEET, skill: '兩種都會的人要分開討論，每一類相加', make(R) {
    const [who, X, Y, verb] = R.pick([['導覽員', '英語', '日語', '會說'], ['同學', '鋼琴', '小提琴', '會彈奏'], ['隊員', '投手', '捕手', '能當']]), a = R.int(2, 5), b = R.int(2, 5), c = R.int(1, 2), both = c * (c - 1), ans = a * b + a * c + c * b + both;
    const vb = verb === '會彈奏' ? '會' : verb;
    return {stem: `有一群${who}：只${vb}${X}的有 ${a} 人，只${vb}${Y}的有 ${b} 人，兩種都${vb}的有 ${c} 人。要選 2 個人，**一人負責${X}、另一人負責${Y}**，一共有幾種安排？`, parts: [{label: '', answer: ans, unit: '種'}],
      tip: `「兩種都${vb}」的人可以負責${X}，也可以負責${Y}。先分類：負責${X}的是「只${vb}${X}」的人，還是「兩種都${vb}」的人？`,
      steps: [`負責${X}的人只${vb}${X}（${a} 人）：${Y}可以找只${vb}${Y}的 ${b} 人或兩種都${vb}的 ${c} 人，${a}×(${b}＋${c})＝${a * (b + c)} 種。`, c === 1 ? `負責${X}的人兩種都${vb}（1 人）：${Y}只能找只${vb}${Y}的 ${b} 人，1×${b}＝${b} 種。` : `負責${X}的人兩種都${vb}（${c} 人）：${Y}可以找只${vb}${Y}的 ${b} 人或另外 1 個兩種都${vb}的人，${c}×(${b}＋1)＝${c * (b + 1)} 種。`, `兩類相加：${a * (b + c)}＋${c * b + both}＝${ans} 種。`],
      read: {ask: ['選兩人分別負責兩件事，有幾種安排', '一共有幾個人', `${vb}${X}的一共有幾人`], key: [`兩種都${vb}的人，兩邊都可以負責`, `兩種都${vb}的人不能選`, '同一個人可以負責兩件事']}};
  }},
  {unit: '計算 兩人輪流做', concept: '輪流做工程', tryTag: SHEET, skill: '兩天一輪，最後不滿一輪的要一天一天看', make(R) {
    let a, b, L, x, y, t, r; do { a = R.int(5, 24); b = R.int(5, 24); L = a * b / gcdM(a, b); x = L / a; y = L / b; t = Math.floor(L / (x + y)); r = L - t * (x + y); } while (a === b || L > 120 || r === 0 || t < 2 || t > 9);
    const [p, q] = R.pick([['甲', '乙'], ['哥哥', '姊姊'], ['小安', '小寧']]), job = R.pick(['一件工作', '一面牆的彩繪', '整理一間倉庫']), one = r <= x, days = 2 * t + (one ? 1 : 2);
    return {stem: `${job}，${p}單獨做要 ${a} 天，${q}單獨做要 ${b} 天。現在兩人**輪流做**，${p}先做一天，換${q}做一天，再換${p}……這樣輪下去，**第幾天**可以做完？`, parts: [{label: '第', answer: days, unit: '天'}],
      tip: `把工作量設成 ${a} 和 ${b} 的公倍數，算出兩人各做一天（一輪）做多少。最後剩下的不夠一輪，再一天一天看。`,
      steps: [`設工作量＝${L}。${p}一天做 ${L}÷${a}＝${x}，${q}一天做 ${L}÷${b}＝${y}。`, `兩天一輪，一輪做 ${x}＋${y}＝${x + y}。${L}÷${x + y}＝${t} 輪，剩 ${r}。`, `${t} 輪是 ${t}×2＝${2 * t} 天。`, one ? `第 ${2 * t + 1} 天輪到${p}，一天能做 ${x}，剩下的 ${r} 當天就做完。` : `第 ${2 * t + 1} 天${p}做 ${x}，還剩 ${r}−${x}＝${r - x}；第 ${2 * t + 2} 天${q}一天能做 ${y}，當天就做完。`, `所以第 ${days} 天做完。`],
      read: {ask: ['輪流做，第幾天做完', '兩人一起做，幾天做完', `${p}一共做了幾天`], key: ['每天只有一個人做，兩天算一輪', '每天兩個人一起做', '先讓一個人做完一半再換人']}};
  }},
  {unit: '計算 由賺賠反推成本', concept: '賺賠反推成本', tryTag: SHEET, skill: '賺賠的錢換成占成本的百分之幾', make(R) {
    const [item, c] = R.pick([['玩具', '個'], ['背包', '個'], ['外套', '件'], ['檯燈', '盞']]), lead = `一${c}${item}`;
    if (R.next() < 0.45) {
      const up = R.next() < 0.5, p = R.pick(up ? [10, 20, 25, 30, 40, 50] : [10, 15, 20, 25, 30, 40]), C = R.int(3, 40) * 100, pct = up ? 100 + p : 100 - p, S = C * pct / 100;
      return {stem: `${lead}賣 ${S} 元，${up ? '賺' : '賠'}了成本的 ${p}%。這${c}${item}的**成本**是多少元？`, parts: [{label: '成本', answer: C, unit: '元'}],
        tip: `${p}% 是「成本」的 ${p}%，不是售價的。把成本當 100%，售價是成本的百分之幾？`,
        steps: [`成本當 100%，${up ? '賺' : '賠'} ${p}%，售價是成本的 ${pct}%。`, `成本＝${S}÷${pct / 100}＝${C} 元。`, `檢查：${C}×${p / 100}＝${C * p / 100}，${C}${up ? '＋' : '−'}${C * p / 100}＝${S} ✓。`],
        read: {ask: ['成本是多少元', '售價是多少元', `${up ? '賺' : '賠'}了多少元`], key: ['百分之幾是跟成本比，成本是 100%', '百分之幾是跟售價比，售價是 100%', '售價和成本一樣多']}};
    }
    let x, y, C, rate; do { x = R.int(2, 6); y = R.pick([60, 70, 75, 80, 90]); rate = (100 + x * 10) * y / 100 - 100; C = R.int(3, 40) * 100; } while (Math.abs(rate) < 4 || !Number.isInteger(rate) || rate < -30);
    const up = rate > 0, r = Math.abs(rate), M = C * r / 100;
    return {stem: `${lead}照成本加${cn(x)}成當定價，再打${fold(y)}折賣出，結果**${up ? '賺' : '賠'} ${M} 元**。這${c}${item}的**成本**是多少元？`, parts: [{label: '成本', answer: C, unit: '元'}],
      tip: `先把成本當 1，算出打折後的售價是成本的幾倍，再看${up ? '多' : '少'}出來的部分占成本的百分之幾。`,
      steps: [`成本當 1，定價是 1＋0.${x}＝1.${x}。`, `售價是 1.${x}×${y / 100}＝${(100 + rate) / 100}，${up ? '比成本多' : '比成本少'} ${r / 100}，也就是成本的 ${r}%。`, `成本的 ${r}% 是 ${M} 元，成本＝${M}÷${r / 100}＝${C} 元。`],
      read: {ask: ['成本是多少元', '定價是多少元', '打折後賣多少元'], key: [`${up ? '賺' : '賠'}的錢占成本的幾分之幾，再反推成本`, `${up ? '賺' : '賠'}的錢就是定價和售價的差`, '加的成數減掉打折的成數，就是賺的']}};
  }},
  {unit: '計算 賺率和賠率', concept: '賺率和賠率', tryTag: SHEET, skill: '相差的錢÷成本', make(R) {
    if (R.next() < 0.5) {
      const up = R.next() < 0.5, r = R.pick(up ? [5, 12.5, 15, 20, 25, 30, 35, 40] : [5, 10, 12.5, 15, 20, 25, 30]), C = R.int(2, 30) * 80, S = C * (up ? 100 + r : 100 - r) / 100, D = Math.abs(S - C), item = R.pick(['一雙球鞋', '一台電風扇', '一組積木', '一個書架']);
      return {stem: `${item}的成本是 ${C} 元，賣 ${S} 元。這樣是${up ? '賺' : '賠'}了**成本的百分之幾**？`, parts: [{label: up ? '賺' : '賠', answer: r, unit: '%'}],
        tip: `先算${up ? '賺' : '賠'}了多少元，再想：「成本的百分之幾」，要除以成本還是售價？`,
        steps: [`${up ? '賺' : '賠'}：${up ? `${S}−${C}` : `${C}−${S}`}＝${D} 元。`, `和成本比：${D}÷${C}＝${r / 100}＝${r}%。`],
        read: {ask: [`${up ? '賺' : '賠'}的錢是成本的百分之幾`, `${up ? '賺' : '賠'}了多少元`, '售價是成本的幾倍'], key: ['相差的錢÷成本', '相差的錢÷售價', '售價÷成本就是答案']}};
    }
    let x, y, rate; do { x = R.int(2, 9); y = R.pick([60, 65, 70, 75, 80, 85, 90]); rate = (100 + x * 10) * y / 100 - 100; } while (Math.abs(rate) < 3 || !Number.isInteger(rate));
    const up = rate > 0, r = Math.abs(rate);
    return {stem: `老闆把商品照成本加${cn(x)}成當定價，再打${fold(y)}折賣出。這樣是${up ? '賺' : '賠'}了**成本的百分之幾**？`, parts: [{label: up ? '賺' : '賠', answer: r, unit: '%'}],
      tip: `沒有給成本，就把成本當 100 元。加${cn(x)}成以後，定價是多少元？不要忘了原本的成本。`,
      steps: [`成本當 100 元，加${cn(x)}成，定價是 100＋${x * 10}＝${100 + x * 10} 元。`, `打${fold(y)}折：${100 + x * 10}×${y / 100}＝${100 + rate} 元。`, `${up ? '賺' : '賠'} ${r} 元，${r}÷100＝${r}%。`],
      read: {ask: [`${up ? '賺' : '賠'}的錢是成本的百分之幾`, '定價是成本的幾倍', '打折少了多少元'], key: [`加${cn(x)}成，是在原本的成本上再加`, `加${cn(x)}成，定價就是成本的 0.${x} 倍`, '打折是從成本打折']}};
  }},
  {unit: '計算 同售價一賺一賠', concept: '同售價一賺一賠', tryTag: SHEET, skill: '兩件的成本不同，要各自反推', make(R) {
    let p, q, S, C1, C2; do { p = R.pick([10, 20, 25, 50, 60]); q = R.next() < 0.5 ? p : R.pick([10, 20, 25, 40, 50]); S = R.int(4, 60) * 60; C1 = S * 100 / (100 + p); C2 = S * 100 / (100 - q); } while (q > 50 || !Number.isInteger(C1) || !Number.isInteger(C2) || C1 + C2 === 2 * S);
    const d = 2 * S - C1 - C2, up = d > 0, D = Math.abs(d), item = R.pick(['花瓶', '背包', '玩具', '模型']), w = (u, m) => (u ? '賺 ' : '賠 ') + m + ' 元';
    const right = w(up, D), other = p === q ? w(false, D * 2) : w(p > q, Math.abs(p - q) * S / 100), o = mix(R, [...new Set([right, w(!up, D), '不賺也不賠', other === right || other === w(!up, D) ? w(up, D * 2) : other])]);
    return {stem: `老闆賣出兩個${item}，**售價都是 ${S} 元**。和各自的成本比，第一個賺 ${p}%，第二個賠 ${q}%。兩個合起來，老闆是賺還是賠？多少元？`, opts: o, ans: o.indexOf(right),
      tip: `賺 ${p}% 和賠 ${q}% 是跟「各自的成本」比。兩個的成本一樣嗎？先分別算出兩個成本。`,
      steps: [`第一個成本：${S}÷${(100 + p) / 100}＝${C1} 元。`, `第二個成本：${S}÷${(100 - q) / 100}＝${C2} 元。`, `成本一共 ${C1}＋${C2}＝${C1 + C2} 元，賣得 ${S}×2＝${2 * S} 元。`, `${up ? `${2 * S}−${C1 + C2}` : `${C1 + C2}−${2 * S}`}＝${D}，所以${up ? '賺' : '賠'} ${D} 元。`],
      read: {ask: ['兩個合起來賺或賠多少元', '兩個一共賣多少元', '第一個賺多少元'], key: ['售價一樣，但兩個的成本不一樣', '兩個的成本也一樣', '兩個百分比相減就是答案']}};
  }}
  );
})();

// 把 fig 規格畫成 SVG。看不懂的規格不畫，題目文字本身就完整。
function mathFig(f) {
  if (!f || !f.k) return '';
  const T = (x, y, t, a) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || 'middle') + '">' + E(t) + '</text>';
  const P = (d, c) => '<path d="' + d + '" class="' + (c || 'l') + '"/>', box = (x, y, w, h, c) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="' + c + '"/>';
  let w = 320, h = 210, s = '', alt = '題目附圖';
  if (f.k === 'corners') {
    const S = 160, x = 80, y = 12, a = S * f.f1, b = S * f.f2;
    s = box(x, y, S, S, 'f l') + box(x, y, a, a, 'cut') + box(x + S - b, y + S - b, b, b, 'cut') + T(x + a / 2, y + a / 2 + 6, f.t1) + T(x + S - b / 2, y + S - b / 2 + 6, f.t2) + T(x + S / 2, y + S + 24, f.a);
    alt = '正方形剪掉兩個角的小正方形，塗色是剩下的部分';
  } else if (f.k === 'rects') {
    const k = Math.min(130 / f.W, 110 / f.H), sw = f.w * k, sh = f.h * k, W = f.W * k, H = f.H * k, big = f.small === '甲' ? '乙' : '甲', by = 150;
    s = box(75 - sw / 2, by - sh, sw, sh, 'f l') + T(75, by + 20, f.w + ' 公分') + T(75, by + 44, f.small) + box(225 - W / 2, by - H, W, H, 'f l') + T(225, by + 20, f.W + ' 公分') + T(225, by + 44, big);
    alt = '兩張形狀相同、大小不同的長方形圖';
  } else if (f.k === 'cube') {
    const S = 120, x = 60, y = 62, d = 44, m = f.m, st = S / m, dt = d / m;
    s = P('M' + x + ' ' + y + 'h' + S + 'v' + S + 'h-' + S + 'z M' + x + ' ' + y + 'l' + d + ' -' + d + 'h' + S + 'l-' + d + ' ' + d + ' M' + (x + S + d) + ' ' + (y - d) + 'v' + S + 'l-' + d + ' ' + d, 'f l');
    let g = ''; for (let i = 1; i < m; i++) g += 'M' + (x + i * st) + ' ' + y + 'v' + S + 'M' + x + ' ' + (y + i * st) + 'h' + S + 'M' + (x + i * st) + ' ' + y + 'l' + d + ' -' + d + 'M' + (x + i * dt) + ' ' + (y - i * dt) + 'h' + S + 'M' + (x + S + i * dt) + ' ' + (y - i * dt) + 'v' + S + 'M' + (x + S) + ' ' + (y + i * st) + 'l' + d + ' -' + d;
    s += P(g, 'thin') + T(x + S / 2, y + S + 22, f.a) + T(x + S + d + 8, y + S - 6, f.b, 'start'); w = 380;
    alt = '大正方體切成許多小正方體';
  } else if (f.k === 'box') {
    const S = 130, x = 14, y = 24, c = 26;
    s = box(x, y, S, S, 'f l') + [[0, 0], [S - c, 0], [0, S - c], [S - c, S - c]].map(p => box(x + p[0], y + p[1], c, c, 'cut')).join('') + P('M' + (x + c) + ' ' + (y + c) + 'h' + (S - 2 * c) + 'v' + (S - 2 * c) + 'h-' + (S - 2 * c) + 'z', 'dash') + T(x + S / 2, y + S + 22, f.a) +
      T(172, 96, '➜') + P('M196 100h90v30h-90z M196 100l32 -26h90l-32 26 M318 74v30l-32 26 M228 74v26', 'f l') + T(192, 122, '高？', 'end'); w = 330;
    alt = '正方形紙板剪掉四個角，折成沒有蓋子的盒子';
  } else if (f.k === 'slant') {
    const k = 150 / Math.max(f.a, f.b), H = f.a * k, B = f.b * k, x = 100, y = 172;
    s = box(x - 26, y - H, 26, H, 'f l') + P('M' + x + ' ' + y + 'h' + B, 'shade') + P('M' + x + ' ' + (y - H) + 'L' + (x + B) + ' ' + y, 'rope') + T(x - 32, y - H / 2 + 6, f.a + ' 公尺', 'end') + T(x + B / 2, y + 26, f.b + ' 公尺（影子）') + T(x + B / 2 + 14, y - H / 2 - 6, '？', 'start');
    alt = '塔、影子和從塔頂拉到影子末端的繩子圍成直角三角形';
  } else if (f.k === 'square') {
    s = box(100, 12, 130, 130, 'f l') + T(165, 83, f.t) + T(165, 166, f.a); h = 180; alt = '正方形，標出面積，邊長未知';
  } else if (f.k === 'pair') {
    const k = 140 / f.p, A = f.p * k, b = f.q * k, by = 156, one = (cx, d, t) => (f.circ ? '<circle cx="' + cx + '" cy="' + (by - d / 2) + '" r="' + d / 2 + '" class="f l"/>' + P('M' + cx + ' ' + (by - d / 2) + 'h' + d / 2, 'l') : box(cx - d / 2, by - d, d, d, 'f l')) + T(cx, by + 24, f.t + ' ' + t + ' 份');
    s = one(90, A, f.p) + one(245, b, f.q); alt = '大小兩個相同形狀的圖形';
  } else if (f.k === 'tri') {
    for (let r = 1; r <= 5; r++) for (let i = 0; i < r; i++) s += '<circle cx="' + (150 + (i - (r - 1) / 2) * 26) + '" cy="' + (r * 26 - 8) + '" r="9" class="f l"/>';
    s += T(150, 160, '⋮') + T(150, 186, '第 ' + f.n + ' 排：' + f.n); h = 200; alt = '第 1 排 1 個，每排多 1 個，排成三角形';
  } else return '';
  return '<svg class="math-fig" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + alt + '">' + s + '</svg>';
}
