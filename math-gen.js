'use strict';
// 研究院：舊單元換數字出題（家長 12/15：每天以舊單元為主、每題標觀念、讀題先做一步、錯題 3／14 天換數字回測）。
// 每個樣板＝一個觀念；同一天同一個種子出同一題。read：先選「題目問什麼」「關鍵條件」，第一個是正確答案（畫面上會打亂）。
function mathRng(seed) {
  let a = seed >>> 0;
  const next = () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return {next, int: (lo, hi, step = 1) => lo + step * Math.floor(next() * (Math.floor((hi - lo) / step) + 1)), pick: arr => arr[Math.floor(next() * arr.length)]};
}
function mathSeed(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
const mathR2 = x => Math.round(x * 100) / 100;

const MATH_GEN = [
  {unit: 'U19-20 比與比例', concept: '比與比例', skill: '給來給去總數不變', make(R) {
    const [p, q] = R.pick([[3, 2], [5, 3], [4, 3], [7, 5], [5, 4]]), u = R.int(8, 30) * 10, x = R.int(2, Math.min(9, q * u / 10 - 1)) * 10;
    const A = p * u + x, B = q * u - x, T = A + B;
    return {stem: `哥哥有 ${A} 元，弟弟有 ${B} 元。哥哥要給弟弟**多少元**，兩人的錢才會變成 ${p}：${q}？`, parts: [{label: '哥哥給弟弟', answer: x, unit: '元'}],
      tip: '給來給去，兩人的錢「總數」不變。', steps: [`總數：${A}＋${B}＝${T} 元，給完還是 ${T} 元。`, `變成 ${p}：${q}，總數分成 ${p + q} 份，1 份＝${T}÷${p + q}＝${u} 元。`, `哥哥最後有 ${p}×${u}＝${p * u} 元。`, `要給 ${A}−${p * u}＝${x} 元。`],
      read: {ask: ['哥哥要給弟弟多少元', '哥哥最後有多少元', '兩人一共有多少元'], key: ['兩人錢的總數不變', '兩人相差的錢不變', '弟弟的錢不變']}};
  }},
  {unit: 'U20 比例尺', concept: '比例尺', skill: '圖上長度換實際長度', make(R) {
    const N = R.pick([500, 1000, 2000, 5000, 20000, 50000]), a = R.int(2, 15), km = N >= 20000;
    const ans = km ? mathR2(a * N / 100000) : a * N / 100, u = km ? '公里' : '公尺';
    return {stem: `一張地圖的比例尺是 1/${N}，圖上 ${a} 公分代表實際幾**${u}**？`, parts: [{label: '實際長度', answer: ans, unit: u}],
      tip: '比例尺 1/N：圖上 1 公分＝實際 N 公分；最後換成題目要的單位。', steps: [`實際長度＝${a}×${N}＝${a * N} 公分。`, km ? `1 公里＝100000 公分，${a * N}÷100000＝${ans} 公里。` : `1 公尺＝100 公分，${a * N}÷100＝${ans} 公尺。`],
      read: {ask: [`實際長度是幾${u}`, '圖上長度是幾公分', '比例尺是多少'], key: [`圖上 1 公分代表實際 ${N} 公分`, `圖上 1 公分代表實際 ${N} 公尺`, '實際長度＝圖上長度÷比例尺分母']}};
  }},
  {unit: 'U20 反比', concept: '反比', skill: '工作總量（人×天）不變', make(R) {
    let N, D, k, M; do { N = R.int(6, 30); D = R.int(10, 40); k = R.int(2, 8); M = N * D / (D - k); } while (!Number.isInteger(M) || M <= N);
    return {stem: `一項工程原本 ${N} 人做 ${D} 天可以完成。如果要**提前 ${k} 天**完成，需要**增加幾人**？（每人每天工作量相同）`, parts: [{label: '增加', answer: M - N, unit: '人'}],
      tip: '人數×天數＝工作總量，總量不變。', steps: [`工作總量＝${N}×${D}＝${N * D}（人天）。`, `提前 ${k} 天＝${D - k} 天做完，要 ${N * D}÷${D - k}＝${M} 人。`, `增加 ${M}−${N}＝${M - N} 人。`],
      read: {ask: ['要增加幾人', '一共要幾人', '要做幾天'], key: ['人數×天數（工作總量）不變', '人數和天數成正比', '每人每天做得更多']}};
  }},
  {unit: 'U20 正比', concept: '正比', skill: '影長和物高成正比（單位統一）', make(R) {
    const [p, q] = R.pick([[5, 3], [4, 3], [5, 2], [2, 1], [3, 2]]), m = R.int(3, 10), k = R.int(2, 5);
    const H = p * m, Sh = q * m, h = p * k * 10, ans = q * k * 10;
    return {stem: `同一時間，一棟 ${H} 公尺高的大樓影子長 ${Sh} 公尺。旁邊一根 ${h} 公分高的竿子，影子長幾**公分**？`, parts: [{label: '竿子影長', answer: ans, unit: '公分'}],
      tip: '同一時間，影長÷物高都一樣（成正比）。', steps: [`大樓：影長÷高＝${Sh}÷${H}＝${q}/${p}。`, `竿子也一樣：${h}×${q}/${p}＝${ans} 公分。`],
      read: {ask: ['竿子的影子長幾公分', '大樓的影子長幾公尺', '竿子高幾公分'], key: ['同一時間，影長÷物高都一樣', '影子長＝物高', '越高的東西影子越短']}};
  }},
  {unit: 'U22 相遇追及', concept: '相遇追及', skill: '追及：先求要追的距離', make(R) {
    let v1, d, t, T; do { v1 = R.int(50, 80, 10); d = R.pick([10, 20, 30, 40]); t = R.int(4, 15); T = v1 * t / d; } while (!Number.isInteger(T));
    const v2 = v1 + d;
    return {stem: `弟弟每分鐘走 ${v1} 公尺，先出發 ${t} 分鐘後，哥哥從同一地點以每分鐘 ${v2} 公尺去追。哥哥出發後**幾分鐘**追上弟弟？追上時離出發點幾**公尺**？`,
      parts: [{label: '追上要', answer: T, unit: '分鐘'}, {label: '離出發點', answer: v2 * T, unit: '公尺'}],
      tip: '弟弟先走的路＝要追的距離；每分鐘縮短「速度差」。', steps: [`弟弟先走 ${v1}×${t}＝${v1 * t} 公尺（要追的距離）。`, `每分鐘哥哥多走 ${v2}−${v1}＝${d} 公尺。`, `追上要 ${v1 * t}÷${d}＝${T} 分鐘。`, `離出發點：${v2}×${T}＝${v2 * T} 公尺。`],
      read: {ask: ['哥哥幾分鐘追上、離出發點多遠', '弟弟一共走了幾分鐘', '兩人一共走多遠'], key: ['弟弟先走的路＝要追的距離', '追及要把兩人速度相加', '哥哥要走跟弟弟一樣久']}};
  }},
  {unit: 'U23 時間', concept: '時間', skill: '時鐘夾角：時針也會走', make(R) {
    const h = R.int(1, 11), m = R.int(10, 50, 10), A = 6 * m, B = 30 * h + m / 2;
    let c = Math.abs(A - B); if (c > 180) c = 360 - c;
    return {stem: `時鐘在 ${h} 點 ${m} 分時，時針與分針的夾角（比較小的那個角）是幾度？`, parts: [{label: '夾角', answer: c, unit: '度'}],
      tip: '分針每分鐘 6 度；時針每小時 30 度、每分鐘還會走 0.5 度。', steps: [`分針在 6×${m}＝${A} 度（從 12 開始算）。`, `時針在 30×${h}＋0.5×${m}＝${B} 度。`, `相差 ${Math.abs(A - B)} 度${Math.abs(A - B) > 180 ? `，大於 180，取 360−${Math.abs(A - B)}＝${c} 度` : ''}。`],
      read: {ask: ['兩針夾角（較小的角）幾度', '分針走了幾格', '現在是幾點幾分'], key: [`時針不是停在 ${h}，也往前走了`, '時針停在整點上', '分針每分鐘走 1 度']}};
  }},
  {unit: 'U26 分數和差', concept: '分數和差', skill: '和與比：求較大數', make(R) {
    const [p, q] = R.pick([[2, 3], [3, 4], [3, 5], [4, 5], [5, 7], [2, 5]]), u = R.int(10, 40), S = (p + q) * u;
    return {stem: `兩個數的和是 ${S}，較小數除以較大數，化簡後是 ${p}/${q}。請問**較大數**是多少？`, parts: [{label: '較大數', answer: q * u}],
      tip: '小÷大＝p/q：小的占 p 份、大的占 q 份。', steps: [`小的 ${p} 份、大的 ${q} 份，共 ${p + q} 份。`, `1 份＝${S}÷${p + q}＝${u}。`, `較大數＝${q}×${u}＝${q * u}。`],
      read: {ask: ['較大的數是多少', '較小的數是多少', '兩數相差多少'], key: [`小的占 ${p} 份、大的占 ${q} 份`, `大的占 ${p} 份、小的占 ${q} 份`, `兩數相差 ${p} 份`]}};
  }},
  {unit: 'U28 相對速度', concept: '相對速度', skill: '流水：看清楚問船速還是水速', make(R) {
    const b = R.int(12, 30), w = R.int(2, 6), boat = R.next() < 0.5, ask = boat ? '船速' : '水速';
    return {stem: `一艘船順流每小時行 ${b + w} 公里，逆流每小時行 ${b - w} 公里。請問${boat ? '這艘船在靜水中的**船速**' : '**水流的速度**'}是每小時幾公里？`, parts: [{label: ask, answer: boat ? b : w, unit: '公里'}],
      tip: '順流＝船速＋水速，逆流＝船速−水速。', steps: ['順流＝船速＋水速；逆流＝船速−水速。', boat ? `船速＝(${b + w}＋${b - w})÷2＝${b} 公里。` : `水速＝(${b + w}−${b - w})÷2＝${w} 公里。`],
      read: {ask: [boat ? '船在靜水中的速度' : '水流的速度', boat ? '水流的速度' : '船在靜水中的速度', '順流要開幾小時'], key: ['順流＝船速＋水速、逆流＝船速−水速', '順流速度就是船速', '船速＝順流＋逆流']}};
  }},
  {unit: 'U28 相對速度', concept: '相對速度', skill: '火車過隧道：路程＝車長＋隧道長', make(R) {
    let L, T, v; do { L = R.int(100, 300, 20); T = R.int(400, 1500, 100); v = R.int(10, 30); } while ((L + T) % v);
    return {stem: `一列火車長 ${L} 公尺，每秒行駛 ${v} 公尺。這列火車**完全通過**一條長 ${T} 公尺的隧道，要幾秒？`, parts: [{label: '要', answer: (L + T) / v, unit: '秒'}],
      tip: '從車頭進隧道到車尾出隧道，火車走了「隧道長＋車長」。', steps: [`路程＝${T}＋${L}＝${L + T} 公尺。`, `時間＝${L + T}÷${v}＝${(L + T) / v} 秒。`],
      read: {ask: ['火車完全通過隧道要幾秒', '車頭走到出口要幾秒', '隧道有多長'], key: ['完全通過：路程＝隧道長＋車長', '路程只算隧道長', '路程＝隧道長−車長']}};
  }},
  {unit: 'U29 柱體體積', concept: '柱體體積', skill: '放入物體：上升的水＝物體體積', make(R) {
    let a, b, r, V; do { a = R.int(20, 40, 5); b = R.int(10, 30, 5); r = R.pick([1, 1.5, 2, 2.5, 3, 4]); V = a * b * r; } while (!Number.isInteger(V));
    return {stem: `一個長方體水槽，底面長 ${a} 公分、寬 ${b} 公分，裡面裝了一些水。放入一塊體積 ${V} 立方公分的石頭，石頭完全沉入水中，水沒有溢出。水面**上升**幾公分？`, parts: [{label: '上升', answer: r, unit: '公分'}],
      tip: '上升那一層水的體積＝石頭的體積。', steps: [`上升那層水＝石頭體積＝${V} 立方公分。`, `底面積＝${a}×${b}＝${a * b} 平方公分。`, `上升高度＝${V}÷${a * b}＝${r} 公分。`],
      read: {ask: ['水面上升幾公分', '現在水深幾公分', '石頭的體積'], key: ['上升那層水的體積＝石頭體積', '水變多了', '水面上升＝石頭的高']}};
  }},
  {unit: 'U30 平均', concept: '平均', skill: '目標平均倒推', make(R) {
    let n, k, A, B, x; do { n = R.int(3, 5); k = R.int(1, 2); A = R.int(76, 88); B = A + R.int(1, 4); x = ((n + k) * B - n * A) / k; } while (!Number.isInteger(x) || x > 100);
    const last = k === 1 ? `第 ${n + 1} 次至少要考幾分` : `第 ${n + 1}、${n + 2} 次的**平均**至少要考幾分`;
    return {stem: `小安前 ${n} 次小考平均 ${A} 分。他希望 ${n + k} 次的平均達到 ${B} 分，${last}？`, parts: [{label: k === 1 ? '至少' : '平均至少', answer: x, unit: '分'}],
      tip: '平均不能直接相減，要先換成總分。', steps: [`目標總分＝${n + k}×${B}＝${(n + k) * B} 分。`, `已有總分＝${n}×${A}＝${n * A} 分。`, k === 1 ? `第 ${n + 1} 次要 ${(n + k) * B}−${n * A}＝${x} 分。` : `後兩次共要 ${(n + k) * B - n * A} 分，平均 ${(n + k) * B - n * A}÷2＝${x} 分。`],
      read: {ask: [k === 1 ? '最後一次至少考幾分' : '最後兩次平均至少考幾分', `全部 ${n + k} 次的總分`, `前 ${n} 次的平均`], key: ['先換成總分：目標總分−已有總分', '平均可以直接相減', '只要比原來平均多一點就好']}};
  }},
  {unit: 'U31 雞兔', concept: '雞兔', skill: '假設法：兩問都要答、回頭檢查', make(R) {
    const x = R.int(5, 20), y = R.int(5, 20), N = x + y, W = 3 * x + 2 * y;
    return {stem: `三輪車和腳踏車共 ${N} 輛，一共有 ${W} 個輪子。三輪車和腳踏車**各有幾輛**？`, parts: [{label: '三輪車', answer: x, unit: '輛'}, {label: '腳踏車', answer: y, unit: '輛'}],
      tip: '先假設全部是腳踏車，再看少了幾個輪子。', steps: [`假設 ${N} 輛都是腳踏車：${N}×2＝${2 * N} 個輪子。`, `少了 ${W}−${2 * N}＝${x} 個；每換一輛三輪車多 1 個輪子。`, `三輪車 ${x} 輛，腳踏車 ${N}−${x}＝${y} 輛。`, `檢查：3×${x}＋2×${y}＝${W} ✔`],
      read: {ask: ['三輪車和腳踏車各有幾輛', '一共有幾輛車', '一共有幾個輪子'], key: ['先假設全是腳踏車，再看差幾個輪子', '輪子數÷2 就是車數', '兩種車一樣多']}};
  }},
  {unit: 'U32 年齡', concept: '年齡', skill: '年齡差不變，求幾年前', make(R) {
    let x, c, k, F, D; do { x = R.int(2, 8); c = R.int(3, 10); k = R.int(3, 6); F = k * c + x; D = c + x; } while (F < 30 || F > 55);
    const G = F - D;
    return {stem: `爸爸今年 ${F} 歲，女兒今年 ${D} 歲。**幾年前**，爸爸的年齡是女兒的 ${k} 倍？`, parts: [{label: '', answer: x, unit: '年前'}],
      tip: '兩人的年齡差永遠不變。', steps: [`年齡差＝${F}−${D}＝${G} 歲，永遠不變。`, `那時爸爸是女兒的 ${k} 倍，差 ${G} 歲就是女兒的 ${k - 1} 倍。`, `那時女兒 ${G}÷${k - 1}＝${c} 歲。`, `${D}−${c}＝${x}，所以是 ${x} 年前。`],
      read: {ask: [`幾年前爸爸是女兒的 ${k} 倍`, '爸爸那時幾歲', '女兒今年幾歲'], key: ['兩人的年齡差不變', `兩人一直都差 ${k} 倍`, '兩人年齡和不變']}};
  }},
  {unit: 'U33 方陣', concept: '方陣', skill: '實心方陣：最外層→每邊→總數', make(R) {
    const n = R.int(6, 15), P = 4 * n - 4;
    return {stem: `一個實心正方陣，最外層一圈共有 ${P} 個棋子。這個方陣**一共**有幾個棋子？`, parts: [{label: '一共', answer: n * n, unit: '個'}],
      tip: '最外層＝每邊個數×4−4（四個角各多算一次）。', steps: [`每邊個數×4−4＝${P}，每邊＝(${P}＋4)÷4＝${n} 個。`, `實心方陣＝${n}×${n}＝${n * n} 個。`],
      read: {ask: ['方陣一共有幾個棋子', '每邊有幾個棋子', '最外層有幾個'], key: ['最外層＝每邊×4−4（角重複）', '最外層＝每邊×4', '總數＝最外層×4']}};
  }},
  {unit: 'U34 工程', concept: '工程', skill: '合作：每天的工作量相加', make(R) {
    const [a, b] = R.pick([[6, 12], [10, 15], [12, 24], [20, 30], [12, 36], [15, 30], [12, 18], [24, 40]]);
    const L = a * b / gcdM(a, b), T = L / (L / a + L / b);
    return {stem: `一項工作，甲單獨做要 ${a} 天完成，乙單獨做要 ${b} 天完成。兩人**合作**，幾天可以完成？`, parts: [{label: '合作', answer: T, unit: '天'}],
      tip: '把工作總量設成兩個天數的公倍數，每天做的量相加。', steps: [`設工作總量＝${L}（${a} 和 ${b} 的最小公倍數）。`, `甲每天 ${L}÷${a}＝${L / a}，乙每天 ${L}÷${b}＝${L / b}，合作每天 ${L / a + L / b}。`, `${L}÷${L / a + L / b}＝${T} 天。`],
      read: {ask: ['兩人合作幾天完成', '甲單獨做幾天', '乙每天做多少'], key: ['合作：每天的工作量相加', '合作天數＝兩人天數相加', '合作天數＝兩人天數的平均']}};
  }},
  {unit: 'U34 工程', concept: '工程', skill: '進水管與排水管同開', make(R) {
    const [a, c] = R.pick([[12, 20], [10, 15], [12, 30], [15, 20], [6, 10], [20, 30]]);
    const L = a * c / gcdM(a, c), T = L / (L / a - L / c);
    return {stem: `一個空水槽，甲管單獨開 ${a} 分鐘可注滿；乙管單獨開 ${c} 分鐘可把一整槽水排空。兩管同時打開，幾分鐘可以把空水槽注滿？`, parts: [{label: '注滿要', answer: T, unit: '分鐘'}],
      tip: '排水管是在「扣掉」水：每分鐘進水量要減去排水量。', steps: [`設一槽＝${L}（${a} 和 ${c} 的最小公倍數）。`, `甲每分鐘進 ${L / a}，乙每分鐘排 ${L / c}，每分鐘實際多 ${L / a}−${L / c}＝${L / a - L / c}。`, `${L}÷${L / a - L / c}＝${T} 分鐘。`],
      read: {ask: ['兩管同開幾分鐘注滿', '乙管排空要幾分鐘', '甲管每分鐘進多少'], key: ['排水管要減掉', '兩管的量相加', '兩管時間相減']}};
  }},
  {unit: 'U36 過與不足', concept: '過與不足', skill: '一多一少：差的總數＝多的＋少的', make(R) {
    let n, a, b, p, q; do { n = R.int(6, 20); a = R.int(3, 6); b = a + R.int(1, 3); p = R.int(3, 20); q = n * (b - a) - p; } while (q < 2);
    return {stem: `老師分糖果給學生。如果每人分 ${a} 顆，會多 ${p} 顆；如果每人分 ${b} 顆，會少 ${q} 顆。請問有幾個學生？共有幾顆糖果？`,
      parts: [{label: '學生', answer: n, unit: '人'}, {label: '糖果', answer: a * n + p, unit: '顆'}],
      tip: '一多一少：全部差「多的＋少的」，每人差「兩種分法的差」。', steps: [`每人差 ${b}−${a}＝${b - a} 顆。`, `一多一少，全部差 ${p}＋${q}＝${p + q} 顆。`, `學生＝${p + q}÷${b - a}＝${n} 人。`, `糖果＝${a}×${n}＋${p}＝${a * n + p} 顆。`],
      read: {ask: ['有幾個學生、幾顆糖果', '每人分幾顆剛好', '多了幾顆'], key: ['一多一少：全部差＝多的＋少的', '一多一少：全部差＝多的−少的', '每人多分 1 顆就剛好']}};
  }},
  {unit: 'U37 賺賠', concept: '賺賠', skill: '兩種折扣一賺一賠求成本', make(R) {
    let d1, d2, P, C; do { [d1, d2] = R.pick([[9, 7], [8, 6], [9, 8], [8, 7], [9, 6]]); P = R.int(5, 30) * 100; C = R.int(P * d2 / 100 + 1, P * d1 / 100 - 1) * 10; } while (C <= P * d2 / 10 || C >= P * d1 / 10);
    const x = P * d1 / 10 - C, y = C - P * d2 / 10, cn = d => '零一二三四五六七八九'[d];
    return {stem: `一件商品照定價打${cn(d1)}折賣出，可以賺 ${x} 元；打${cn(d2)}折賣出，會賠 ${y} 元。這件商品的**成本**是多少元？`, parts: [{label: '成本', answer: C, unit: '元'}],
      tip: '一賺一賠：兩種售價相差＝賺的＋賠的。', steps: [`${cn(d1)}折和${cn(d2)}折差 ${d1 - d2} 成，售價差＝${x}＋${y}＝${x + y} 元。`, `定價的 ${d1 - d2} 成是 ${x + y} 元，定價＝${x + y}÷0.${d1 - d2}＝${P} 元。`, `成本＝${P}×0.${d1}−${x}＝${C} 元。`],
      read: {ask: ['成本是多少元', '定價是多少元', '打折後賣多少元'], key: ['一賺一賠：售價差＝賺的＋賠的', '售價差＝賺的−賠的', '成本＝定價']}};
  }},
  {unit: 'U37 賺賠', concept: '賺賠', skill: '加成後打折：先求售價，再減成本', make(R) {
    let C, p, k, sell; do { C = R.int(2, 20) * 100; p = R.pick([2, 3, 4, 5]); k = R.pick([7, 8, 9]); sell = mathR2(C * (10 + p) / 10 * k / 10); } while (sell <= C);
    const cn = d => '零一二三四五六七八九'[d], P = C * (10 + p) / 10;
    return {stem: `一件衣服成本 ${C} 元，老闆加${cn(p)}成作為定價，再打${cn(k)}折賣出。老闆**賺了多少元**？`, parts: [{label: '賺', answer: mathR2(sell - C), unit: '元'}],
      tip: '先求定價，再打折得售價，最後和成本比。', steps: [`定價＝${C}×(1＋0.${p})＝${P} 元。`, `售價＝${P}×0.${k}＝${sell} 元。`, `賺＝${sell}−${C}＝${mathR2(sell - C)} 元。`],
      read: {ask: ['老闆賺了多少元', '定價是多少元', '成本是多少元'], key: ['先加成求定價，再打折，最後和成本比', `加${cn(p)}成再打${cn(k)}折可以直接相減成數`, '打折是從成本打']}};
  }},
  {unit: 'U38 聯立方程式', concept: '聯立方程式', skill: '相減消去：兩次一樣多的先消掉', make(R) {
    const [n1, n2] = R.pick([['布丁', '棒棒糖'], ['鉛筆', '橡皮擦'], ['蘋果', '橘子'], ['筆記本', '原子筆']]);
    let a, c, b, pa, pb; do { a = R.int(3, 7); c = R.int(1, a - 1); b = R.int(2, 6); pa = R.int(10, 40, 5); pb = R.int(5, 30, 5); } while (pa === pb);
    const X = a * pa + b * pb, Y = c * pa + b * pb;
    return {stem: `買 ${a} 個${n1}和 ${b} 個${n2}共 ${X} 元；買 ${c} 個${n1}和 ${b} 個${n2}共 ${Y} 元。${n1}和${n2}**一個各多少元**？`,
      parts: [{label: n1, answer: pa, unit: '元'}, {label: n2, answer: pb, unit: '元'}],
      tip: `兩次的${n2}一樣多，相減就把${n2}消掉。`, steps: [`兩次都買 ${b} 個${n2}，相減消掉${n2}。`, `多買 ${a}−${c}＝${a - c} 個${n1}，多 ${X}−${Y}＝${X - Y} 元，${n1}一個 ${X - Y}÷${a - c}＝${pa} 元。`, `代回：${b} 個${n2}＝${Y}−${c}×${pa}＝${Y - c * pa} 元，一個 ${pb} 元。`],
      read: {ask: [`${n1}和${n2}一個各多少元`, '兩次一共花多少元', '兩次相差幾個'], key: [`兩次的${n2}一樣多，相減可以消掉`, `兩次的${n1}一樣多`, '把兩次的錢相加']}};
  }}
];
function gcdM(a, b) { return b ? gcdM(b, a % b) : a; }
// 舊題的單元名換成觀念（樣板的 concept 用同一套名字）。
const MATH_CONCEPT_ALIAS = {'比與比例式': '比與比例', '比的應用': '比與比例', '比例': '正比', '正反比': '反比', '表面積': '柱體體積', '容積': '柱體體積', '母子和差': '分數和差', '看錯數字': '分數和差'};
function mathConceptOf(q) {
  if (q.concept) return q.concept;
  const t = String(q.unit || '').replace(/^U[\d\-]+\s*/, '').trim();
  return MATH_CONCEPT_ALIAS[t] || t;
}
function mathTemplatesFor(concept, unit) {
  const byUnit = MATH_GEN.filter(t => t.unit === unit);
  return byUnit.length ? byUnit : MATH_GEN.filter(t => t.concept === concept);
}
// 出一題：樣板＋種子＋題號 → 題目物件（跟 math-daily-data.js 同欄位，多 concept、read）。
function mathMakeQ(tpl, seed, id, extra) {
  const o = tpl.make(mathRng(seed));
  return Object.assign({id, unit: tpl.unit, concept: tpl.concept, skill: tpl.skill, level: '標準', type: 'fill',
    stem: o.stem, parts: o.parts, tip: o.tip, steps: o.steps, read: o.read, source: '自編（換數字）'}, extra || {});
}
