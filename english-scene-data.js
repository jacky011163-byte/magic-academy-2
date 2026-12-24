'use strict';
// 英文情境對話的場景資料（家長 2026-12-22 同意做第一步：畫面試做，用寫好的對話，不接 AI、不付費、不傳孩子的資料出去）。
// 一個場景＝背景、人物、菜單、三個任務、每一句對話。新增場景只要在 SCENES 加一筆，程式在 english-scene.js。
// 每一句對話（turn）：
//   mission 第幾個任務；en／zh 店員說的話；clue 線索（先給）；frame 句型；model 完整示範（後給）
//   asks 孩子反問或打招呼：店員回答後同一句再問一次，不算對錯
//   fixes 確定是錯的說法（re 對到才算錯），先給 clue、第二次才給示範
//   ok 說得通的答案；set 把答案記到 ctx
//   us 回答後的「美國人會這樣說」：由上往下比對她的句子，第一個對到的就用。
//      natural＝她已經說得很口語，只稱讚；en／zh＝教一句更口語的和一句短說明；沒有 re 的那一條是這一題的通用說法（不假裝分析過她的句子）；none＝這種回答不教。
//      說法來源（2026-12-22/23 查證）：VOA How to Order at an American Restaurant（Can I get／I'll have／I'll take＋please）、Speak Confident English 點咖啡（for here／to go／Just a tall）、
//      RealLife 點餐（With whipped cream／no whipped cream）、OUP blog 與 PhraseMix（I'm good／that's it）、The English Farm 與 FluentU（so good／too … for me）、Separated by a Common Language（美式 stay home）、
//      dictionary.com（hang out 口語）、englishteachermelanie（Yeah, I've been…／Nope…I've never been…）。文法正確只是比較正式的句子不算錯。
//      2026-12-23 加的說法：FluentU 點餐（this isn't what I ordered、Can we get … water）、Merriam-Webster（no problem 口語）、PhraseMix（I'd love to）。
//   asks／ok 的 re 可以是 (t, ctx) => 對不對；fixes 可加 when(ctx) 限定只在某種問法才檢查；asks／off／ok 的 en、zh 也可以是 (ctx) => 文字
//   open 開放式問題：網站看不出對錯的英文句子也收，標「網站不確定」留給家長看
// en／zh／model／clue 可以是文字或 (ctx) => 文字。比對用的句子已先轉小寫、去標點、把 I'd 展開成 i would。
// served：放在櫃台上的東西（id＋圖）；serveFace：露娜自己端著其中一份（id）。
// 圖片欄位（art、pic）是固定的檔名位置，之後換成正式圖只要換檔案或路徑。

const SCENE_NUM = {a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10};
const SCENE_NUM_RE = '(?:one|two|three|four|five|six|seven|eight|nine|ten|\\d{1,2})';
const SCENE_MANY_RE = '(?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|1\\d)';
const SCENE_GOOD = 'good|great|nice|delicious|yummy|tasty|sweet|amazing|wonderful|fantastic|perfect|excellent|awesome|fine|ok|okay|hot|warm|cold|cool|lovely';
const SCENE_BAD = 'bad|terrible|awful|bitter|sour|salty|strange|weird';
const SCENE_PAST = {go: 'went', play: 'played', watch: 'watched', eat: 'ate', visit: 'visited', do: 'did', see: 'saw', have: 'had', ride: 'rode', swim: 'swam',
  make: 'made', buy: 'bought', study: 'studied', stay: 'stayed', sleep: 'slept', clean: 'cleaned', help: 'helped', meet: 'met', take: 'took', draw: 'drew', sing: 'sang',
  run: 'ran', walk: 'walked', cook: 'cooked', listen: 'listened', write: 'wrote', drink: 'drank', get: 'got', dance: 'danced', practice: 'practiced', finish: 'finished',
  learn: 'learned', use: 'used', bake: 'baked', climb: 'climbed', paint: 'painted', wash: 'washed', am: 'was', is: 'was', are: 'were'};
const SCENE_BASE = Object.keys(SCENE_PAST).filter(v => !['am', 'is', 'are'].includes(v)).join('|');
const SCENE_PASTS = [...new Set(Object.values(SCENE_PAST))].join('|') + '|read|hung|put|felt|thought|came|left|told|won|lost|found|slept|kept|sat|did';

// 同一個意思，每次來換一種說法（第 1 次用第一句，輪流）。
const sceneTurnsBy = (ctx, list) => list[((ctx.visit || 1) - 1) % list.length];
const sceneLines = list => ({en: ctx => sceneTurnsBy(ctx, list)[0], zh: ctx => sceneTurnsBy(ctx, list)[1]});
const SCENE_YES = /^(?:yes|yeah|yep|sure|of course)\b/, SCENE_NO = /^(?:no|nope|never|not yet)\b/;
// 短答要跟著問句的第一個字（Do → do、Did → did、Have → have）。
const sceneShortFix = (id, wrong, clue, label, more) => ({id, re: new RegExp('^(?:yes|yeah|yep|no|nope) (?:i|it|they) (?:' + wrong + ')(?: not)?$'), clue, label, ...more});
const SCENE_FIX_VERY = {id: 'very-like', re: /\b(?:i|we) very (?:like|love|enjoy|want)\b/, clue: '「很喜歡」的「很」，不能把 very 直接放在動詞前面，要換一個字。', label: '很喜歡＝really like'};
const SCENE_FIX_READED = {id: 'readed', re: /\breaded\b/, clue: 'read 很特別，過去的樣子不加 ed。', label: 'read 的過去式還是 read'};
const SCENE_TIME_PAST = '(?:last (?:week|weekend|month|year|night|time|summer|winter|spring|fall|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|yesterday|ago)';
const SCENE_FIX_HAVE_PAST = {id: 'have-past-time', re: new RegExp('\\bi have (?:not |never )?\\w+\\b.*\\b' + SCENE_TIME_PAST + '\\b'), clue: '說出了過去的時間，就不用 have，動詞改成過去的樣子。', label: '有 last／ago／yesterday 用過去式'};

// ---- 魔法咖啡店
const CAFE_MENU = [
  {id: 'choc', en: 'Hot chocolate', zh: '熱巧克力', price: 60, icon: '☕', pic: 'assets/scenes/cafe/item-choc.webp', plain: 'assets/scenes/cafe/item-choc-plain.webp', re: /\b(?:hot )?(?:chocolates?|cocoas?)\b/, one: 'a hot chocolate', many: 'hot chocolates'},
  {id: 'tea', en: 'Moon tea', zh: '月光茶', price: 50, icon: '🍵', pic: 'assets/scenes/cafe/item-tea.webp', re: /\b(?:moon )?teas?\b/, one: 'a moon tea', many: 'moon teas'},
  {id: 'cookie', en: 'Star cookie', zh: '星星餅乾', price: 30, icon: '🍪', pic: 'assets/scenes/cafe/item-cookie.webp', re: /\b(?:star )?cookies?\b/, one: 'a star cookie', many: 'star cookies'}
];
const cafeItem = id => CAFE_MENU.find(m => m.id === id);
// 從句子讀出點了哪些東西、各幾份、有沒有先說大小或冷熱。
function cafeRead(t) {
  const out = [];
  for (const m of CAFE_MENU) {
    const hit = t.match(m.re);
    if (!hit) continue;
    const before = t.slice(0, hit.index).split(/\band\b/).pop();
    const n = before.match(new RegExp('\\b(a|an|' + SCENE_NUM_RE + ')\\b(?!.*\\b(?:a|an|' + SCENE_NUM_RE + ')\\b)'));
    const word = n?.[1], count = word ? SCENE_NUM[word] || Number(word) || 1 : 1;
    const said = !!word && !['a', 'an'].includes(word);
    out.push({id: m.id, count: Math.min(count, 20), said, size: /\b(small|large|big)\b/.test(before), temp: /\b(iced|cold)\b/.test(before) || (m.id === 'tea' && /\bhot\b/.test(before)), cold: /\b(iced|cold)\b/.test(before)});
  }
  return out;
}
function cafeAdd(ctx, t) {
  if (/\bcream\b/.test(t)) cafeCream(ctx, t);
  for (const o of cafeRead(t).filter(x => !(ctx.sold && x.id === 'cookie'))) {
    const same = (ctx.order || (ctx.order = [])).find(x => x.id === o.id);
    if (same) same.count += o.count; else ctx.order.push(o);
  }
}
// 說了不加鮮奶油，端出來的就是沒有鮮奶油的那杯（with／without 要看得出差別）。
const cafeCream = (ctx, t) => { ctx.plain = /\b(?:without|no|not)\b/.test(t); };
const cafeStay = (ctx, t) => { ctx.stay = !/\bto go\b|\btake ?(?:away|out)\b|\bhome\b/.test(t); };
const cafeSay = o => (o.count > 1 ? o.count + ' ' + cafeItem(o.id).many : cafeItem(o.id).one);
const cafeTotal = ctx => (ctx.order || []).reduce((n, o) => n + cafeItem(o.id).price * o.count, 0);
const cafeOrderModel = (ctx, t) => "I'd like " + (cafeRead(t || '').map(cafeSay).join(' and ') || 'a hot chocolate') + ', please.';
const cafeMain = ctx => (ctx.order || [])[0] || {id: 'choc', count: 1};
const cafeMany = ctx => (ctx.order || []).length === 1 && cafeMain(ctx).count > 1;

// 小狀況（家長 12/23 請 muse 寫、這裡改寫）：每次來遇到一種，輪流；這次遇不到的（例如沒點餅乾就不會賣完）換下一種。
const CAFE_EVENTS = {
  wait: () => true,
  wrong: ctx => new Set(ctx.order.map(o => o.id)).size < CAFE_MENU.length,
  recommend: ctx => !ctx.order.some(o => o.id === 'tea'),
  hot: ctx => ctx.order.some(o => o.id === 'choc' && !o.cold),
  seat: () => true,
  soldout: ctx => ctx.order.some(o => o.id === 'cookie')
};
function cafeEvent(ctx, pending) {
  const ids = Object.keys(CAFE_EVENTS), from = ((ctx.visit || 1) - 1) % ids.length, turn = [...ids.slice(from), ...ids.slice(0, from)];
  return turn.find(id => pending.includes(id) && CAFE_EVENTS[id](ctx)) || turn.find(id => CAFE_EVENTS[id](ctx));
}
const CAFE_CHATS = ['been', 'weekend', 'after', 'howlong', 'favorite', 'story'];
const CAFE_CHAT_OF = {when: 'been', every: 'howlong', tried: 'favorite', story2: 'story'};   // 追問沒說好，下次先聊同一個話題
const cafeWrong = ctx => cafeItem(ctx.wrong || 'cookie');
const cafeNew = ctx => cafeItem(['cookie', 'tea', 'choc'].find(id => id !== ctx.fav && !(ctx.order || []).some(o => o.id === id)) || 'cookie');
const cafeKind = {choc: 'hot chocolate', tea: 'moon tea', cookie: 'star cookies'};
const cafeMine = ctx => (ctx.order || []).map(o => (o.count > 1 ? sceneNumWord(o.count) + ' ' + cafeItem(o.id).many : cafeItem(o.id).one)).join(' and ') || 'a hot chocolate';

const SCENE_FIX_WOULD = {id: 'would-like', re: /\bi (?:really )?like (?:a|an|one|two|three|some|the|hot|iced|moon|star|small|large|tea|chocolate|cookies?|to have|to order)\b(?! (?:is|are)\b)/,
  clue: '「我想要」不是「我喜歡」。like 前面少了一個字，縮寫是 I’d。', label: '「我想要」用 I’d like'};
const CAFE_ORDER_FIXES = [
  SCENE_FIX_WOULD,
  {id: 'would-like-to', re: /\bwould like to (?:a|an|one|two|three|some|the|hot|moon|star)\b/, clue: 'I’d like 後面直接說東西，不用 to。', label: 'I’d like＋東西（不用 to）'},
  {id: 'would-like-ing', re: /\bwould (?:likes|liked|liking)\b/, clue: 'would 後面的 like 不用變化。', label: 'would＋原形 like'},
  {id: 'plural', re: new RegExp('\\b' + SCENE_MANY_RE + ' (?:star )?cookie\\b'), clue: '不只一片，cookie 的字尾要多一個字母。', label: '兩個以上，名詞加 s'},
  {id: 'article', re: /\b(?:would like|want|have|get|take) (?:star )?cookie\b/, clue: '一片餅乾，前面要先說「一」。', label: '一個東西，前面加 a'}
];
const CAFE_ORDER_OK = [
  {re: t => cafeRead(t).length && /\b(?:i want|give me)\b/.test(t), set: cafeAdd},
  {re: t => cafeRead(t).length && !/\b(?:would like|can i|could i|may i|i will|i want|please|let me)\b/.test(t), set: cafeAdd},
  {re: t => cafeRead(t).length > 0, set: cafeAdd}
];
const CAFE_ASKS = [
  {re: /\b(?:what do you have|what is on|the menu|what can i (?:have|get|order)|what are they)\b/, en: 'We have hot chocolate, moon tea, and star cookies.', zh: '我們有熱巧克力、月光茶和星星餅乾。'},
  {re: /\b(?:recommend|what is good|which (?:one )?is (?:good|the best|better)|your favorite)\b/, en: 'Moon tea is my favorite!', zh: '我最喜歡月光茶！'},
  {re: /\bhow much\b/, en: 'Please look at the menu. The price is there.', zh: '請看菜單，價錢寫在上面。'}
];
const CAFE_OFFMENU = {re: t => !cafeRead(t).length && /\b(?:would like|can i (?:have|get)|could i (?:have|get)|may i have|i want|i will (?:have|take)|give me)\b(?: to (?:have|drink|eat|order|get|try))?(?: (?:a|an|some|the|one|two))* (?!to$|please$|a$|an$|some$)[a-z]+/.test(t),
  en: "Sorry, we don't have that today. Please look at the menu.", zh: '抱歉，今天沒有賣。請看看菜單。'};

// 週末過得怎樣：露娜的回應和追問都要接得上（生病不說「聽起來很好玩」，在家休息就問是不是常在家）。
const CAFE_WEEK = [
  ['loss', /\b(?:died|dead|die|funeral|passed away|hospital)\b|\b(?:my|his|her|our) (?:\w+ )?\w+ (?:was|got|felt|is|were) (?:so |very |really |a little )?(?:sick|ill|hurt)\b/, {en: "I'm sorry to hear that.", zh: '聽到這件事，我很難過。'}],
  ['ill', /\b(?:was|were|felt|got|feel)(?: \w+)? (?:sick|ill|sad|scared|unhappy)\b|^(?:sick|ill|sad)\b|\b(?:cried|hurt|a (?:bad |terrible )?cold|fever|flu|headache|stomachache|toothache|cough|threw up|doctor|dentist)\b/, {en: "Oh no! I'm sorry to hear that.", zh: '天啊！真為你難過。'}],
  ['bad', new RegExp('\\b(?:lost|boring|bored|' + SCENE_BAD + ')\\b'), {en: "Oh no! That's too bad.", zh: '天啊！真可惜。'}],
  ['busy', /\b(?:tired|busy|tests?|exams?)\b/, {en: 'You need some rest, too.', zh: '你也需要休息一下。'}],
  ['work', /\b(?:homework|studied|cleaned|helped|washed|practiced)\b/, {en: 'Good job! You worked hard.', zh: '做得好！你很努力。'}],
  ['home', /^(?:nothing|not much)\b|\bdid not \w+|\b(?:slept|rested|relaxed)\b|\b(?:stayed|was|were|just) (?:at )?(?:my )?home\b|\bstayed (?:in|inside)\b/, {en: 'A quiet weekend is nice, too.', zh: '安靜的週末也很棒。'}],
  ['fun', /./, {en: 'That sounds fun!', zh: '聽起來很好玩！'}]
];
const cafeWeekOf = t => {
  const said = t.replace(/\b(?:was|were|is|am) not (?:so |very |too |really )?(?:bad|sick|ill|sad|tired|busy|scared|boring|bored)\b/g, '');
  // 「沒做什麼」拿掉後看還說了什麼；什麼都沒剩就是安靜的週末。
  const x = said.replace(/\b(?:i |we )?did not \w+(?: (?:to|my|the|a|any|at|much))*(?: \w+)?/g, '').trim();
  if (x !== said.trim() && !new RegExp('\\b(?:' + SCENE_PASTS + '|was|were|\\w{2,}ed)\\b').test(x)) return 'home';
  const id = CAFE_WEEK.find(([, re]) => re.test(x))?.[0] || 'fun';
  // 有去玩就算開心，寫功課或睡飽只是順便提到。
  return ['work', 'home'].includes(id) && !/\bstayed\b/.test(x) && /\b(?:went to|played|swam|movies?|party|visited|hung out)\b/.test(x) ? 'fun' : id;
};
const CAFE_NOT_EVERY = {better: ['I hope you feel better soon.', '希望你快點好起來。'], rest: ["Try to rest a little this weekend.", '這個週末試著休息一下。'], home: ["It's fun to go out, too.", '出去走走也很好玩。']};
const cafeEverySay = (map, rest) => ({care: ctx => map === CAFE_NOT_EVERY && ctx.every === 'better', en: ctx => (map[ctx.every] || rest)[0], zh: ctx => (map[ctx.every] || rest)[1]});
const cafeWeek = {set: (ctx, t) => { ctx.week = cafeWeekOf(t); }, say: {care: ctx => ['loss', 'ill', 'bad'].includes(ctx.week),
  ...Object.fromEntries(['en', 'zh'].map(k => [k, ctx => CAFE_WEEK.find(([id]) => id === (ctx.week || 'fun'))[2][k]]))}};

// ---- 美國人會這樣說（點餐用的共用規則）
const scenePlease = t => /\bplease\b|\bthanks?\b/.test(t);
const sceneNumWord = w => Object.keys(SCENE_NUM).find(k => k.length > 2 && SCENE_NUM[k] === (SCENE_NUM[w] || Number(w))) || w;
const cafeWant = t => cafeRead(t || '').map(o => (o.count > 1 ? sceneNumWord(o.count) + ' ' + cafeItem(o.id).many :
  !o.said && /\bcookies\b/.test(t) && o.id === 'cookie' ? 'some star cookies' : cafeItem(o.id).one)).join(' and ') || 'a hot chocolate';
const cafeGet = (ctx, t) => (ctx.visit % 2 ? 'Can I get ' + cafeWant(t) + ', please?' : "I'll have " + cafeWant(t) + ', please.');
const cafeGetNote = ctx => (ctx.visit % 2 ? '點餐常用 Can I get 開頭。' : '點餐也常用 I’ll have 開頭。');
const cafeHas = re => t => cafeRead(t).length > 0 && re.test(t);
const CAFE_ORDER_US = [
  {re: cafeHas(/\bsounds? (?:good|great|nice)\b/), natural: true, zh: 'sounds good 很口語，美國人也這樣說。'},
  {re: t => cafeRead(t).length > 0 && scenePlease(t) && /\b(?:can|could) i (?:get|have)\b/.test(t), natural: true, zh: 'Can I get／have … please 很口語，美國店裡常用。'},
  {re: t => cafeRead(t).length > 0 && scenePlease(t) && /\bi will (?:have|take)\b/.test(t), natural: true, zh: 'I’ll have／take … please 很口語，美國店裡常用。'},
  {re: cafeHas(/\b(?:can|could) i (?:get|have)\b/), en: (ctx, t) => 'Can I get ' + cafeWant(t) + ', please?', zh: '開頭很口語。加上 please 更有禮貌。'},
  {re: cafeHas(/\bi will (?:have|take)\b/), en: (ctx, t) => "I'll have " + cafeWant(t) + ', please.', zh: '開頭很口語。加上 please 更有禮貌。'},
  {re: cafeHas(/\b(?:i want|give me)\b/), en: cafeGet, zh: (ctx, t) => (/\bgive me\b/.test(t) ? 'Give me' : 'I want') + ' 聽起來比較直接。' + cafeGetNote(ctx)},
  {re: cafeHas(/\b(?:would like|would love|may i)\b/), en: cafeGet, zh: ctx => '你說得正確又有禮貌。這句更口語，' + cafeGetNote(ctx)},
  {re: t => cafeRead(t).length > 0 && !/\bi\b/.test(t), en: cafeGet, zh: ctx => '只說品項也聽得懂。' + cafeGetNote(ctx)},
  {re: cafeHas(/./), en: cafeGet, general: true, zh: cafeGetNote}
];
// 二選一的題目：短短一句加 please 最自然。
const sceneShort = (pick, extra = []) => [
  {re: /\b(?:not|no)\b/, none: true}, ...extra,
  {re: t => scenePlease(t) && !/\bwould (?:like|love)\b|\bi want\b/.test(t), natural: true, zh: '短短一句加 please，很自然。'},
  {re: /\bi want\b/, en: pick, zh: '不用說 I want。短短一句加 please，更自然也更有禮貌。'},
  {re: /\bwould (?:like|love)\b/, en: pick, zh: '你說得很完整。平常短短一句就很自然。'},
  {en: pick, zh: '加上 please 更有禮貌。'}
];

const SCENES = [{
  id: 'cafe', title: '魔法咖啡店', en: 'Moon Café', icon: '☕', name: 'Luna', nameZh: '露娜', minutes: 5,
  coach: {en: 'We also say:', zh: '我們也會這樣說：'}, coachReact: {en: 'Good!', zh: '很好！'},
  // talk：露娜說話時；happy：答對；serve：端出加鮮奶油的熱巧克力；counter：背景圖裡櫃台佔的高度比例。
  art: {
    bg: 'assets/scenes/cafe/background.webp', counter: .293,
    hello: 'assets/scenes/cafe/luna-hello.webp', talk: 'assets/scenes/cafe/luna-talk.webp', think: 'assets/scenes/cafe/luna-think.webp',
    happy: 'assets/scenes/cafe/luna-happy.webp', serve: 'assets/scenes/cafe/luna-serve.webp'
  },
  menu: CAFE_MENU,
  spell: 'would please thank large small strawberry chocolate cream taste tastes delicious cookies',
  missions: ['點一份你想要的', '回答露娜的問題', '說感想，聊一句'],
  again: {fix: {en: 'Almost! Try again.', zh: '差一點！再試一次。'}, unclear: {en: 'Sorry, could you say that again?', zh: '不好意思，可以再說一次嗎？'},
    model: {en: 'Say it with me.', zh: '跟我一起說。'}},
  end: {en: 'You did it! See you next time.', zh: '你做到了！下次見。'},
  serveFace: ctx => !ctx.wrong && (ctx.order || []).some(o => o.id === 'choc') && !ctx.plain ? {face: 'serve', id: 'choc'} : null,
  served: ctx => ctx.wrong ? [{id: ctx.wrong, pic: cafeItem(ctx.wrong).pic}] : (ctx.order || []).flatMap(o => Array(Math.min(o.count, 3)).fill({id: o.id, pic: (ctx.plain && cafeItem(o.id).plain) || cafeItem(o.id).pic})),
  first: 'order',
  // 下一句：點完先問一個細節（跳過她已經說過的），再加點、內用外帶、感想，最後聊一題並追問一句（輪流，上次沒說好的先出）。
  // 中間會遇到一種小狀況（ctx.event）。
  next(turn, ctx, pending) {
    const detail = () => {
      const o = cafeMain(ctx);
      const list = o.id === 'choc' ? [!o.size && 'size', 'cream'] : o.id === 'tea' ? [!o.temp && 'temp', !o.size && 'size'] : [!o.said && 'count', 'flavor'];
      const can = list.filter(Boolean);
      return can.find(id => pending.includes(id)) || can[(Math.ceil(ctx.visit / 2) - 1) % can.length] || more();
    };
    const more = () => (ctx.event === 'recommend' && !pending.includes('else') ? 'recommend' : 'else');
    if (turn === 'order') {
      ctx.event = cafeEvent(ctx, pending);
      if (ctx.event !== 'soldout') return detail();
      ctx.sold = true;
      ctx.order = ctx.order.filter(o => o.id !== 'cookie');
      return 'soldout';
    }
    if (turn === 'soldout') return detail();
    if (['size', 'cream', 'temp', 'count', 'flavor'].includes(turn)) return more();
    if (turn === 'else' || turn === 'recommend') return 'here';
    if (turn === 'here') {
      let id = ctx.event;
      if (id === 'soldout' || id === 'recommend') return 'taste';
      if ((id === 'seat' && !ctx.stay) || !CAFE_EVENTS[id]?.(ctx)) id = 'wait';
      if (id === 'wrong') ctx.wrong = CAFE_MENU.map(m => m.id).reverse().find(x => !ctx.order.some(o => o.id === x));
      return id;
    }
    if (turn === 'hot') ctx.given = true;
    ctx.wrong = '';
    if (['wait', 'seat', 'wrong', 'hot'].includes(turn)) return 'taste';
    if (turn === 'taste') return CAFE_CHATS.find(id => pending.some(p => (CAFE_CHAT_OF[p] || p) === id)) || CAFE_CHATS[(ctx.visit - 1) % CAFE_CHATS.length];
    if (turn === 'been') return ctx.went ? 'when' : 'nexttime';
    // 難過的事、看不懂的回答不追問「每個週末都這樣嗎」。
    if (turn === 'weekend' && [undefined, 'loss', 'bad'].includes(ctx.week)) { ctx.change = ctx.week ? 'nice' : 'here'; return 'nexttime'; }
    if (turn === 'weekend') { ctx.every = {ill: 'better', busy: 'rest', home: 'home'}[ctx.week] || 'weekend'; return 'every'; }
    if (['after', 'howlong'].includes(turn)) { ctx.every = turn; return 'every'; }
    return {favorite: 'tried', story: 'story2'}[turn] || null;
  },
  turns: {
    order: {
      mission: 0,
      ...sceneLines([['Welcome! What would you like?', '歡迎光臨！你想要什麼？'], ['Hi there! What can I get for you today?', '嗨！今天想點什麼呢？'],
        ['Hello again! Are you ready to order?', '又見面了！你準備好點餐了嗎？'], ['Welcome back! What sounds good to you today?', '歡迎回來！今天想吃點什麼？']]),
      clue: '看菜單選一樣。「我想要」用 I’d like 開頭。', frame: 'I’d like a ______, please.', model: cafeOrderModel,
      words: {熱巧克力: 'hot chocolate', 巧克力: 'chocolate', 月光茶: 'moon tea', 茶: 'tea', 星星餅乾: 'star cookie', 餅乾: 'cookie', 我想要: 'I’d like', 我要: 'I’d like', 請: 'please', 謝謝: 'thank you'},
      asks: [...CAFE_ASKS,
        {re: (t, ctx) => ctx.visit % 4 === 3 && /^(?:yes|yeah|yep|sure|ok|okay)(?: i am)?(?: ready)?(?: to order)?(?: please)?$|^i am ready(?: to order)?$/.test(t), en: 'Great! What would you like?', zh: '太好了！你想要什麼？'},
        {re: (t, ctx) => ctx.visit % 4 === 3 && /^(?:no|not yet|no not yet|no i am not)$/.test(t), en: 'Take your time. What would you like?', zh: '慢慢來。你想要什麼？'},
        {re: /^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: luna| there)?$/, en: 'Hello! Nice to see you.', zh: '你好！很高興見到你。'}],
      fixes: CAFE_ORDER_FIXES, off: CAFE_OFFMENU, ok: CAFE_ORDER_OK,
      us: CAFE_ORDER_US
    },
    temp: {
      mission: 0, ...sceneLines([['Great! Hot or iced?', '好的！要熱的還是冰的？'], ['Great! Would you like it hot or iced?', '好的！你想要熱的還是冰的？']]),
      clue: '選一個就好，後面加 please。', frame: '______, please.', model: (ctx, t) => (/\b(?:ice|iced|cold)\b/.test(t || '') ? 'Iced, please.' : 'Hot, please.'),
      words: {熱的: 'hot', 熱: 'hot', 冰的: 'iced', 冰: 'iced', 冷的: 'iced', 請: 'please'},
      fixes: [
        {id: 'no-is', re: /^(?:yes |no |um )?is (?:hot|iced|cold)\b/, clue: '直接說選哪一個就好，前面不用 is。', label: '直接回答選項，不用 is'},
        {id: 'would-like', re: /\bi like (?:hot|iced|cold)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label},
        {id: 'iced', typed: true, re: /(?<!with |no |some |more )\bice\b(?! cream)/, clue: '「冰的」是形容詞，ice 的字尾還要加一個字母。', label: '冰的＝iced'}
      ],
      ok: [{re: /\bcold\b/}, {re: /\b(?:hot|warm|iced|ice)\b/}],
      us: sceneShort((ctx, t) => (/\b(?:iced?|cold)\b/.test(t) ? 'Iced, please.' : 'Hot, please.'), [{re: /\bcold\b/, en: 'Iced, please.', zh: '店裡的冰飲常說 iced。'}])
    },
    size: {
      mission: 0, ...sceneLines([['Great! Small or large?', '好的！要小杯還是大杯？'], ['Great! What size would you like, small or large?', '好的！你想要什麼大小，小杯還是大杯？']]),
      clue: '選一個就好，後面加 please。', frame: '______, please.', model: (ctx, t) => (/\bsmall\b/.test(t || '') ? 'Small, please.' : 'Large, please.'),
      words: {小杯: 'small', 小的: 'small', 小: 'small', 大杯: 'large', 大的: 'large', 大: 'large', 請: 'please'},
      fixes: [
        {id: 'no-is', re: /^(?:yes |no |um )?is (?:small|large|big)\b/, clue: '直接說選哪一個就好，前面不用 is。', label: '直接回答選項，不用 is'},
        {id: 'would-like', re: /\bi like (?:a |the )?(?:small|large|big)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label}
      ],
      ok: [{re: /\bbig\b/}, {re: /\b(?:small|large|medium)\b/}],
      us: sceneShort((ctx, t) => (/\b(?:large|big)\b/.test(t) ? 'A large, please.' : /\bmedium\b/.test(t) ? 'A medium, please.' : 'A small, please.'), [{re: /\bbig\b/, en: 'A large, please.', zh: '店裡的大杯常說 large。'}])
    },
    cream: {
      mission: 0, ...sceneLines([['Great! With or without cream?', '好的！要不要加鮮奶油？'], ['Great! Would you like whipped cream on top?', '好的！上面要加鮮奶油嗎？']]),
      clue: ctx => (ctx.visit % 2 ? '要加用 with，不加用 without。' : '要：Yes 加「請」。不要：No 加「謝謝」。'), frame: ctx => (ctx.visit % 2 ? '______ cream, please.' : 'Yes, ______ .／No, ______ you.'),
      model: (ctx, t) => (/\b(?:without|no|not)\b/.test(t || '') ? (ctx.visit % 2 ? 'Without cream, please.' : 'No, thank you.') : ctx.visit % 2 ? 'With cream, please.' : 'Yes, please.'),
      words: {要: 'with cream', 不要: 'without cream', 鮮奶油: 'cream', 奶油: 'cream', 請: 'please'},
      asks: [{re: (t, ctx) => ctx.visit % 2 === 1 && /^(?:yes|yeah|yes please|ok|okay)$/.test(t), en: 'With cream? Please say it.', zh: '要加嗎？請說出來。'}],
      fixes: [{id: 'no-is', re: /^is with/, clue: '直接從 with 開始說，前面不用 is。', label: '直接回答選項，不用 is'},
        sceneShortFix('answer-would', 'do|am|have', '露娜問 Would you…？，回答也用 would。', 'Would you…？ 用 would 回答', {when: ctx => ctx.visit % 2 === 0})],
      ok: [{re: (t, ctx) => ctx.visit % 2 === 0 && /^(?:yes|yeah|yep|sure|ok|okay|no|nope)\b/.test(t), set: cafeCream}, {re: /\b(?:with|without)\b/, set: cafeCream}, {re: /\bno (?:cream|thank)/, set: cafeCream}, {re: /\bcream\b/, set: cafeCream}],
      us: [
        {re: /\bno thank/, natural: true, zh: '說 No, thanks 就很自然。'},
        {re: /^(?:yes|yeah|sure) please$/, natural: true, zh: '回答 Would you like…？，說 Yes, please 就很自然。'},
        {re: /^(?:no|nope)(?: i would not)?$/, en: 'No, thanks.', zh: '只說 No 有點直接，加上 thanks 更有禮貌。'},
        {re: /^(?:yes|yeah|yep|sure|ok|okay)(?: i would)?$/, en: 'Yes, please.', zh: '加上 please 更有禮貌。'},
        {re: t => /\bwhipped\b/.test(t) && scenePlease(t), natural: true, zh: 'whipped cream 就是店裡的說法。'},
        {re: /\b(?:without|no|not)\b/, en: 'No whipped cream, please.', zh: '飲料上的鮮奶油叫 whipped cream。'},
        {en: 'With whipped cream, please.', zh: '飲料上的鮮奶油叫 whipped cream。'}
      ]
    },
    count: {
      mission: 0, ...sceneLines([['Sure! How many would you like?', '沒問題！你想要幾片？'], ['Sure! How many star cookies would you like?', '沒問題！你想要幾片星星餅乾？']]),
      clue: '先說數字。兩片以上，cookie 要加 s。', frame: '______ cookies, please.', model: 'Two cookies, please.',
      words: {一: 'one', 兩: 'two', 二: 'two', 三: 'three', 四: 'four', 片: 'cookie', 個: 'cookie', 請: 'please'},
      fixes: [CAFE_ORDER_FIXES[3],
        {id: 'plural-one', re: /\b(?:one|1|a) (?:star )?cookies\b/, clue: '只有一片，cookie 不用加 s。', label: '一個東西，名詞不加 s'},
        {id: 'would-like', re: /\bi like (?:one|two|three|four|five|\d)/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label}],
      ok: [{re: new RegExp('\\b(?:a|' + SCENE_NUM_RE + ')\\b'), set: (ctx, t) => {
        const w = t.match(new RegExp('\\b(' + SCENE_NUM_RE + ')\\b'))?.[1] || 'a', o = cafeMain(ctx);
        o.count = Math.max(1, Math.min(SCENE_NUM[w] || Number(w) || 1, 20));
      }}],
      us: [
        {re: t => scenePlease(t) && !/\bwould (?:like|love)\b|\bi want\b/.test(t), natural: true, zh: '短短一句加 please，很自然。'},
        {re: /\bwould (?:like|love)\b|\bi want\b/, en: (ctx, t) => "I'll take " + sceneNumWord(cafeMain(ctx).count) + ', please.', zh: '前面說過餅乾了，可以直接說 I’ll take＋數字。'},
        {en: (ctx, t) => (cafeMain(ctx).count === 1 ? 'Just one, please.' : "I'll take " + sceneNumWord(cafeMain(ctx).count) + ', please.'), zh: '加上 please 更有禮貌。'}
      ]
    },
    flavor: {
      mission: 0, ...sceneLines([['Great! Chocolate or strawberry?', '好的！要巧克力還是草莓口味？'], ['Which flavor sounds best to you, chocolate or strawberry?', '你覺得哪個口味最好，巧克力還是草莓？']]),
      clue: '選一個口味，後面加 please。', frame: '______, please.', model: (ctx, t) => (/\bstrawberry\b/.test(t || '') ? 'Strawberry, please.' : 'Chocolate, please.'),
      words: {巧克力: 'chocolate', 草莓: 'strawberry', 請: 'please'},
      fixes: [{id: 'no-is', re: /^is (?:chocolate|strawberry)/, clue: '直接說選哪一個就好，前面不用 is。', label: '直接回答選項，不用 is'},
        {id: 'would-like', re: /\bi like (?:chocolate|strawberry)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label}],
      ok: [{re: /\b(?:chocolate|strawberry|strawberries)\b/}],
      us: sceneShort((ctx, t) => (/\bstrawberr/.test(t) ? 'Strawberry, please.' : 'Chocolate, please.'))
    },
    else: {
      mission: 1, ...sceneLines([['Got it! Anything else?', '好的！還要別的嗎？'], ['Got it! Would you like anything else with that?', '好的！還要搭配別的嗎？'], ['Got it! Can I get you anything else?', '好的！還需要別的嗎？']]),
      clue: '不用了：先說 No，再說謝謝。還想要：用 I’d like 再點一樣。', frame: 'No, ______ .／I’d like a ______, please.', model: (ctx, t) => (cafeRead(t || '').length ? cafeOrderModel(ctx, t) : 'No, thank you.'),
      words: {不用了: 'No, thank you.', 不用: 'No, thank you.', 沒有了: 'That’s all.', 沒有: 'No, thank you.', 謝謝: 'thank you', 還要: 'I’d like', 餅乾: 'cookie', 茶: 'tea'},
      asks: [{re: (t, ctx) => ctx.sold && cafeRead(t).length > 0 && cafeRead(t).every(o => o.id === 'cookie'), en: 'Sorry, the cookies are sold out today.', zh: '抱歉，今天餅乾賣完了。'},
        ...CAFE_ASKS, {re: /^(?:yes|yeah|yep|sure|yes please|yes i (?:do|would))$/, en: 'Sure! What else would you like?', zh: '沒問題！你還想要什麼？'}],
      fixes: [...CAFE_ORDER_FIXES,
        {id: 'no-thanks', re: /\bno thank$|\bno thank please\b|\bnot thank/, clue: '「謝謝」是 thank you 或 thanks，不能只說 thank。', label: 'No, thank you.／No, thanks.'}],
      off: CAFE_OFFMENU,
      ok: [...CAFE_ORDER_OK,
        {re: /^(?:no|nope)\b.*\b(?:thanks?|all|it|fine|good)\b|\b(?:that is (?:all|it)|nothing else|i am (?:good|fine|ok|okay))\b/},
        {re: /^(?:no|nope|nothing)\b/}],
      us: [...CAFE_ORDER_US,
        {re: t => /\b(?:that is (?:it|all)|i am (?:good|fine|ok|okay))\b/.test(t) && /\bthank/.test(t), natural: true, zh: '這樣說很口語，美國人也這樣說。'},
        {re: /\bthat is (?:it|all)\b/, en: "That's it, thanks.", zh: '很口語。加上 thanks 更有禮貌。'},
        {re: /\bi am (?:good|fine|ok|okay)\b/, en: "I'm good, thanks.", zh: '很口語。加上 thanks 更有禮貌。'},
        {re: /\bthank/, en: ctx => (ctx.visit % 2 ? "I'm good, thanks." : "That's it, thanks."), zh: ctx => '你說得很有禮貌。' + (ctx.visit % 2 ? '這句更口語，在這裡是「不用了」。' : '這句更口語，意思是「這樣就好」。')},
        {en: ctx => (ctx.visit % 2 ? "I'm good, thanks." : "That's it, thanks."), zh: ctx => '只說 No 有點直接。' + (ctx.visit % 2 ? '這句在這裡是「不用了，謝謝」。' : '這句是「這樣就好，謝謝」。')}
      ]
    },
    here: {
      mission: 1, en: ctx => "That's " + cafeTotal(ctx) + ' dollars. ' + sceneTurnsBy(ctx, ['For here or to go?', 'Is that for here or to go?', 'Will you have it here or take it to go?']),
      zh: ctx => '總共 ' + cafeTotal(ctx) + ' 元。' + sceneTurnsBy(ctx, ['這裡吃還是帶走？', '這是要這裡吃還是帶走？', '你要在這裡吃，還是帶走？']),
      clue: '這裡吃用 for，帶走用 to。', frame: '______ here, please.／______ go, please.', model: (ctx, t) => (/\bgo\b|\baway\b/.test(t || '') ? 'To go, please.' : 'For here, please.'),
      words: {這裡吃: 'for here', 內用: 'for here', 這裡: 'for here', 帶走: 'to go', 外帶: 'to go', 請: 'please'},
      fixes: [
        {id: 'for-here', re: /\b(?:to|at) here\b/, clue: 'here 前面換一個字，看看露娜怎麼問。', label: '內用＝For here'},
        {id: 'to-go', re: /\bfor (?:to )?go\b|^(?:is |i )?go(?: please)?$/, clue: 'go 前面要用哪個字？看看露娜怎麼問。', label: '外帶＝To go'},
        {id: 'want-to', re: /\bwant (?:eat|drink|go|stay|take)\b/, clue: 'want 和動詞中間少了一個字。', label: 'want to＋原形動詞'},
        {id: 'no-is', re: /^is (?:for here|to go)/, clue: '直接回答就好，前面不用 is。', label: '直接回答選項，不用 is'}
      ],
      ok: [{re: /\bfor here\b|\bto go\b(?! (?:to|home)\b)|\btake ?(?:away|out)\b/, set: cafeStay}, {re: /\b(?:eat|drink|stay|have it|sit)(?: \w+)? here\b/, set: cafeStay}, {re: /\bhere\b/, set: cafeStay}, {re: /\b(?:go|take \w+) home\b/}],
      us: [
        {re: /\btake ?away\b/, en: 'To go, please.', zh: '帶走，美國說 to go；take away 是英國說法。'},
        {re: t => /\bfor here\b|\bto go\b/.test(t) && scenePlease(t), natural: true, zh: '這就是美國店裡的說法。'},
        {re: /\bto go\b/, en: 'To go, please.', zh: '加上 please 更有禮貌。'},
        {re: /\bfor here\b/, en: 'For here, please.', zh: '加上 please 更有禮貌。'},
        {re: /\bhome\b|\btake ?out\b/, en: 'To go, please.', zh: '帶走，短短說 to go 就好。'},
        {re: /\bhere\b/, en: 'For here, please.', zh: '這裡吃，短短說 for here 就好。'}
      ]
    },
    taste: {
      mission: 2, serve: true,
      en: ctx => {
        const many = cafeMany(ctx), two = (ctx.order || []).length > 1, it = two ? 'the ' + cafeItem(cafeMain(ctx).id).en.toLowerCase() : many ? 'they' : 'it';
        return (ctx.given ? '' : sceneTurnsBy(ctx, ['Here you are. ', 'Here you go. ' + (two || many ? 'They were' : 'It was') + ' just made. ', 'Here you are. '])) +
          sceneTurnsBy(ctx, ['How ' + (many ? 'are ' : 'is ') + it + '?', 'How do you like ' + (many && !two ? 'them' : it) + '?', (many ? 'Do ' : 'Does ') + it + ' taste good?']);
      },
      zh: ctx => {
        const it = (ctx.order || []).length > 1 ? cafeItem(cafeMain(ctx).id).zh : '';
        return (ctx.given ? '' : '來，請用。' + sceneTurnsBy(ctx, ['', '剛做好的。', ''])) + sceneTurnsBy(ctx, [it + '味道怎麼樣？', '你覺得' + it + '怎麼樣？', it + '好吃嗎？']);
      },
      clue: '說說味道，動詞用 taste。', frame: ctx => (cafeMany(ctx) ? 'They ______ good. Thank you!' : 'It ______ good. Thank you!'),
      model: ctx => (cafeMany(ctx) ? 'They taste good. Thank you!' : 'It tastes good. Thank you!'),
      words: {好吃: 'It tastes good.', 好喝: 'It tastes good.', 很好: 'It’s great.', 甜: 'sweet', 謝謝: 'thank you', 難吃: 'It tastes bad.'},
      asks: [{re: /^(?:oh |wow )?(?:thank you|thanks)(?: (?:so|very) much)?(?: luna)?$/, en: ctx => "You're welcome! " + (ctx.visit % 3 ? (cafeMany(ctx) ? 'Are they good?' : 'Is it good?') : cafeMany(ctx) ? 'Do they taste good?' : 'Does it taste good?'), zh: '不客氣！好吃嗎？'}],
      fixes: [
        SCENE_FIX_VERY,
        sceneShortFix('answer-does', 'am|is|are|have', '露娜問 Does／Do…？，回答也用同一個字。', 'Does it…？ 用 does 回答', {when: ctx => ctx.visit % 3 === 0}),
        {id: 'is-taste', re: /\b(?:is|are) tastes?\b/, clue: 'is 和 taste 都是動詞，只能留一個。', label: '一句話只留一個動詞'},
        {id: 'verb-s', re: /(?<!make |makes |made |does |did )\b(?:it|this|that|(?:the|this|my) (?:moon tea|tea|star cookie|cookie|hot chocolate|chocolate|drink)) (?:really |also )?(?:taste|smell|look)\b/, clue: '主詞是「一個東西」，動詞的字尾要多一個字母。', label: '主詞是 it，動詞加 s'},
        {id: 'verb-no-s', re: /\b(?:they|these|the (?:star )?cookies) (?:really )?(?:tastes|smells|looks)\b/, clue: '主詞是「很多個」，動詞的字尾不用變。', label: '主詞是 they，動詞不加 s'},
        {id: 'need-be', part: true, re: new RegExp('(?<!\\b(?:like|love|enjoy|is|was|want|have|with|for|of|about) )\\b(?:it|this|they) (?:very |so |really |too )*(?:' + SCENE_GOOD + '|' + SCENE_BAD + ')\\b(?! (?:chocolate|cocoa|tea|cookies?|drink|one|cake)\\b)'), clue: '這句少了動詞。可以加 is，也可以用 taste。', label: '句子要有動詞'},
        {id: 'taste-adj', re: /\btastes? (?:very )?well\b/, clue: 'taste 後面接「好的」，不是「好好地」。', label: 'taste＋形容詞 good'}
      ],
      ok: [
        {re: new RegExp('^(?:no|nope)(?: it (?:is|does) not| they (?:are|do) not)?$|\\b(?:not (?:very |so )?(?:good|nice|great|sweet)|do(?:es)? not (?:like|taste)|too \\w+|' + SCENE_BAD + ')\\b'), say: {en: "Oh, I'm sorry! I'll make it better next time.", zh: '哎呀，抱歉！下次我會做得更好。'}},
        {re: /^(?:yes|yeah|yep)(?: (?:it|they) (?:is|are|does|do))?$|^(?:yes )?(?:i like (?:it|them) )?(?:very much|a lot)$/, say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}},
        {re: new RegExp('\\btastes? (?:\\w+ )?(?:' + SCENE_GOOD + '|like)\\b'), say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}},
        {re: new RegExp('\\b(?:is|are|was|smells?|looks?) (?:\\w+ )?(?:\\w+ )?(?:' + SCENE_GOOD + ')\\b|\\b(?:like|love|enjoy) (?:it|them|this|the)\\b'), say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}},
        {re: new RegExp('\\b(?:' + SCENE_GOOD + ')\\b'), say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}}
      ],
      us: [
        {re: /\bnot too\b/, none: true},
        {re: /\ba little too \w+ for me\b/, natural: true, zh: '這樣說很客氣，美國人也這樣說。'},
        {re: /\btoo (?:sweet|hot|cold|bitter|sour|salty)\b/, en: (ctx, t) => (cafeMany(ctx) ? "They're" : "It's") + ' a little too ' + t.match(/\btoo (sweet|hot|cold|bitter|sour|salty)\b/)[1] + ' for me.', zh: '加上 a little 和 for me，聽起來比較客氣。'},
        {re: new RegExp('\\b(?:not|no|nope|too|' + SCENE_BAD + ')\\b'), en: ctx => (cafeMany(ctx) ? "They're" : "It's") + ' a little too sweet for me.', general: true, zh: '不合口味可以這樣說，sweet 可以換成別的味道。'},
        {re: new RegExp('\\b(?:so|really|super) (?:' + SCENE_GOOD + ')\\b|\\blove (?:it|them|this)\\b'), natural: true, zh: '這樣說很口語，美國人也這樣說。'},
        {re: /\bdelicious\b/, en: ctx => (cafeMany(ctx) ? "They're so good!" : "It's so good!"), zh: 'delicious 沒有錯。平常聊天更常說 so good。'},
        {re: /\btastes?\b/, en: ctx => (cafeMany(ctx) ? "They're so good!" : "It's so good!"), zh: '你說得很完整。這句更口語，so 是「好…喔」。'},
        {re: t => !/\b(?:is|are|was|like|enjoy)\b/.test(t), en: ctx => (cafeMany(ctx) ? "They're so good!" : "It's so good!"), zh: '說成一句更自然，so 是「好…喔」。'},
        {en: ctx => (cafeMany(ctx) ? "They're so good!" : "It's so good!"), general: true, zh: 'so 是「好…喔」，聽起來更開心。'}
      ]
    },
    been: {
      mission: 2, en: 'Have you ever been to a magic café before?', zh: '你以前去過魔法咖啡店嗎？',
      clue: '問 Have you…？，回答也用 have。', frame: 'Yes, I ______ .／No, I ______ .', model: (ctx, t) => (/\byes\b/.test(t || '') ? 'Yes, I have.' : 'No, I haven’t.'),
      words: {有: 'Yes, I have.', 沒有: 'No, I haven’t.', 第一次: 'This is my first time.', 去過: 'have been to'},
      fixes: [
        {id: 'answer-have', re: /^(?:yes|no) i (?:do|did|am|was|can|will|would)(?: not)?$/, clue: '露娜問 Have you…？，回答要用同一個字。', label: 'Have you…？ 用 have 回答'},
        {id: 'have-been', re: /\bi (?:never|not) (?:been|go|be)\b|\bi (?:have|has) (?:not |never )?(?:go|went|be)\b|\bi has\b|\bi did not (?:go|been)\b/, clue: '「去過」是 have ＋ been。', label: '去過＝have been to'}
      ],
      ok: [
        {re: /^(?:no|nope|never|not yet)\b|\bhave (?:not|never)\b|\bfirst time\b/, say: {en: "Then I'm happy to be your first one!", zh: '那我很開心是你的第一間！'}},
        {re: /^(?:yes|yeah|yep|sure)\b|\bi have been\b|\bi have$|\bi went\b|\b(?:once|twice|many times)\b/, set: ctx => { ctx.went = true; }, say: {en: 'Wow! You know a lot about magic.', zh: '哇！你很懂魔法呢。'}}
      ],
      us: [
        {re: /\bnever been\b|\bfirst time\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:yeah|yep)\b.*\bbeen\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:yes|yeah|yep|sure)\b(?!.*\b(?:not|never)\b)|\bi have (?:been|$)|\bi went\b|\b(?:once|twice|many times)\b/, en: "Yeah, I've been to one before.", zh: 'Yeah 是 Yes 的口語，聊天可以用。'},
        {en: "Nope, I've never been to one.", zh: 'Nope 是 No 的口語，聊天可以用。'}
      ]
    },
    weekend: {
      mission: 2, open: true, en: 'What did you do last weekend?', zh: '你上個週末做了什麼？',
      clue: 'last weekend 是過去的事，動詞要用過去的樣子。', frame: 'I ______ last weekend.',
      model: (ctx, t) => {
        const v = String(t || '').match(new RegExp('\\b(?:i|we) (?:am |was |did )?(' + SCENE_BASE + ')\\b'))?.[1];
        return {eat: 'I ate noodles with my family.', play: 'I played with my friends.', watch: 'I watched a movie.', read: 'I read a book.', do: 'I did my homework.', stay: 'I stayed at home.',
          study: 'I studied English.', sleep: 'I slept a lot.'}[v] || 'I went to the park.';
      },
      words: {公園: 'park', 去: 'went', 玩: 'played', 看電影: 'watched a movie', 看書: 'read a book', 寫功課: 'did my homework', 在家: 'stayed at home', 家人: 'family', 朋友: 'friends', 吃: 'ate', 睡覺: 'slept'},
      fixes: [
        {id: 'be-past', re: new RegExp('\\b(?:i am|i was|we are|we were) (?:' + SCENE_BASE + '|went|ate|saw|had|did|played|watched|stayed)\\b'), clue: '兩個動詞擠在一起了，只留「做了什麼」那一個。', label: '一句話只留一個動詞'},
        {id: 'past-be', re: /\b(?:i am|we are) (?:at|in|very|so|sick|busy|tired|happy|home)\b/, clue: 'last weekend 是過去的事，am／are 要換成過去的樣子。', label: '過去的事用過去式', full: 'am 的過去式是 was，are 是 were。'},
        {id: 'did-base', re: /\bdid not (?:went|ate|saw|had|did|played|watched|stayed|bought|made)\b/, clue: 'did 已經是過去了，後面的動詞用原來的樣子。', label: 'didn’t＋原形動詞'},
        {id: 'past', re: new RegExp('\\b(?:i|we)(?: and \\w+)? (?:just |also |only )?(' + SCENE_BASE + ')\\b'), clue: (ctx, m) => 'last weekend 是過去的事，' + m[1] + ' 要改成過去的樣子。',
          label: '過去的事用過去式', full: (ctx, m) => m[1] + ' 的過去式是 ' + SCENE_PAST[m[1]] + '。'}
      ],
      ok: [{re: new RegExp('\\b(?:i|we|my \\w+)\\b.*\\b(?:' + SCENE_PASTS + '|\\w{2,}ed)\\b|\\bdid not \\w+'), ...cafeWeek},
        {re: new RegExp('^(?:' + SCENE_PASTS + '|\\w{2,}ed)\\b'), ...cafeWeek},
        {re: /^(?:nothing|not much)\b/, ...cafeWeek}],
      us: [
        {re: /\bhung out\b|\bstayed home\b|\bit was (?:so |really |very |super )?(?:fun|great|awesome|good|nice)\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /\b(?:stayed|was|were) at home\b/, en: 'I just stayed home.', zh: '美國人常省略 at。just 是「就只是」。'},
        {re: /^nothing\b|\bdid not do (?:anything|much)\b/, en: 'Not much. I just stayed home.', zh: '沒做什麼特別的，可以這樣說。'},
        {re: t => /\bwith (?:my |a |some )?friends?\b/.test(t) && !/\bnot\b/.test(t), en: 'I hung out with my friends.', zh: 'hang out 是「一起玩」，過去式是 hung out。'},
        {re: t => cafeWeekOf(t) === 'loss', none: true},
        {re: t => cafeWeekOf(t) !== 'fun', en: 'How about you?', general: true, zh: '說完可以反問對方，聊天就能接下去。'},
        {re: /\b(?:went|played|watched|visited|swam|rode|ate|saw|baked|made|danced|sang|climbed|painted|drew)\b/, en: 'It was really fun!', general: true, zh: '說完做了什麼，再加一句感想，更像聊天。'},
        {en: 'How about you?', general: true, zh: '說完可以反問對方，聊天就能接下去。'}
      ]
    },
    after: {
      mission: 2, open: true, en: 'What do you like to do after school?', zh: '你放學後喜歡做什麼？',
      clue: 'like 後面：to＋動詞，或動詞加 ing。', frame: 'I like to ______ after school.', model: 'I like to read after school.',
      words: {看書: 'read', 畫畫: 'draw', 打球: 'play ball', 玩: 'play', 看電視: 'watch TV', 聽音樂: 'listen to music', 睡覺: 'sleep', 喜歡: 'like', 運動: 'exercise'},
      fixes: [
        SCENE_FIX_VERY,
        {id: 'be-like', re: /\bi am (?:like|love|enjoy)\b/, clue: 'am 和 like 都是動詞，只能留一個。', label: '一句話只留一個動詞'},
        {id: 'like-to', re: /\b(?:like|love) (?:go|play|read|watch|eat|draw|sing|swim|ride|listen|write|cook|run|sleep|study|take|do|make|have)\b/, clue: 'like 和後面的動詞中間少了一個字，或後面的動詞要加 ing。', label: 'like to＋動詞／like＋V-ing'},
        {id: 'like-to-ing', re: /\b(?:like|love) to \w+ing\b(?<!sing|bring)/, clue: 'to 後面的動詞用原來的樣子。', label: 'like to＋原形動詞'},
        {id: 'enjoy-ing', re: /\benjoy (?:to )?(?:go|play|read|watch|eat|draw|sing|swim|ride|listen|write|cook|run|sleep|study|take|do|make)\b/, clue: 'enjoy 後面的動詞要加 ing。', label: 'enjoy＋V-ing'},
        {id: 'need-like', re: /\bi (?:playing|reading|watching|going|drawing|singing|swimming|listening|eating|sleeping|studying)\b/, clue: 'I 後面少了動詞，加上 like。', label: '句子要有動詞'}
      ],
      ok: [{re: /\bi (?:really |also |usually |often |always |sometimes )*(?:like|love|enjoy|want|go|play|read|watch|eat|draw|sing|swim|ride|listen|write|cook|run|sleep|study|take|do|make|have|practice|talk|exercise|walk|stay)\b/, say: {en: 'Me, too! That sounds fun.', zh: '我也是！聽起來很好玩。'}},
        {re: /^(?:to )?(?:play|read|watch|draw|sing|swim|ride|listen|sleep|study|cook|run|danc|writ|eat|go)\w*\b/, say: {en: 'Me, too! That sounds fun.', zh: '我也是！聽起來很好玩。'}}],
      us: [
        {re: /\bhang(?:ing)? out\b/, natural: true, zh: 'hang out 很口語，美國人也這樣說。'},
        {re: t => /\bfriends?\b/.test(t) && !/\bnot\b/.test(t), en: 'I like to hang out with my friends.', zh: 'hang out 是「一起玩」，美國人聊天常用。'},
        {en: 'How about you?', general: true, zh: '說完可以反問對方，聊天就能接下去。'}
      ]
    },
    howlong: {
      mission: 2, en: 'Your English is good! How long have you studied English?', zh: '你的英文很好！你學英文多久了？',
      clue: '「多久」用 for，「從什麼時候」用 since。', frame: 'For ______ years.', model: 'For five years.',
      words: {年: 'years', 五年: 'five years', 三年: 'three years', 六年: 'six years', 兩年: 'two years', 四年: 'four years', 從: 'since'},
      fixes: [
        {id: 'since-for', re: new RegExp('\\bsince (?:about )?' + SCENE_NUM_RE + ' (?:years?|months?)\\b(?! ago)'), clue: '「幾年」是一段時間，前面換成 for。', label: 'for＋一段時間'},
        {id: 'for-since', re: /\bfor (?:19|20)\d\d\b|\bfor (?:last|grade|i was)\b/, clue: '這是「開始的時間」，前面換成 since。', label: 'since＋開始的時間'},
        {id: 'years-s', re: new RegExp('\\b' + SCENE_MANY_RE + ' (?:year|month)\\b(?! old)'), clue: '不只一年，字尾要多一個字母。', label: '兩個以上，名詞加 s'},
        {id: 'have-studied', re: /\bi (?:study|learn) english (?:for|since)\b|\bi have (?:study|learn)\b|\bi am (?:study|learn|studying|learning)\b.*\b(?:for|since)\b/, clue: '從以前到現在：have＋過去分詞。', label: 'have＋過去分詞'}
      ],
      ok: [{re: /\b(?:studied|learned|been (?:studying|learning))\b.*\b(?:for|since)\b/, say: {en: "That's great! I have worked here since 2020.", zh: '太棒了！我從 2020 年就在這裡工作了。'}},
        {re: /\b(?:for|since)\b.+/, say: {en: "That's great! I have worked here since 2020.", zh: '太棒了！我從 2020 年就在這裡工作了。'}},
        {re: new RegExp('\\b(?:a|many|' + SCENE_NUM_RE + ') (?:years?|months?)\\b|\\ba long time\\b'), say: {en: "That's great! I have worked here since 2020.", zh: '太棒了！我從 2020 年就在這裡工作了。'}}],
      us: [
        {re: /\babout\b|\ba long time\b|\bsince\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: new RegExp('\\b(?:a|' + SCENE_NUM_RE + ') (?:year|month)s?\\b'), en: (ctx, t) => {
          const m = t.match(new RegExp('\\b(a|' + SCENE_NUM_RE + ') (year|month)s?\\b')), one = (SCENE_NUM[m[1]] || Number(m[1])) === 1;
          return 'For about ' + (one ? 'a ' + m[2] : sceneNumWord(m[1]) + ' ' + m[2] + 's') + '.';
        }, zh: (ctx, t) => (/\b(?:studied|learned|studying|learning)\b/.test(t) ? '你說得很完整。平常短短說就好，about 是「大約」。' : '加上 about（大約），更像平常說話。')},
        {en: 'For about five years.', general: true, zh: '說多久，常用 For about … 。'}
      ]
    },
    // ---- 小狀況：每次來遇到一種
    soldout: {
      mission: 0, en: "I'm sorry, the star cookies are sold out. Would you like something else?", zh: '不好意思，星星餅乾賣完了。你想換別的嗎？',
      clue: '換一樣飲料。可以用 Can I have 開頭。', frame: 'Can I have a ______ instead?',
      model: (ctx, t) => 'Can I have ' + (cafeRead(t || '').filter(o => o.id !== 'cookie').map(cafeSay).join(' and ') || 'a moon tea') + ' instead?',
      words: {熱巧克力: 'hot chocolate', 巧克力: 'chocolate', 月光茶: 'moon tea', 茶: 'tea', 改成: 'instead', 換: 'instead', 不用了: 'No, thank you.', 什麼時候: 'when', 賣完: 'sold out'},
      asks: [
        {re: /\bwhen\b|\b(?:have|make|get|bake) more\b|\btomorrow\b|\bwhy\b/, en: 'The cookies are baked every morning.', zh: '餅乾是每天早上烤的。'},
        ...CAFE_ASKS,
        {re: t => cafeRead(t).length > 0 && cafeRead(t).every(o => o.id === 'cookie'), en: 'Sorry, there are no more cookies today. How about a drink?', zh: '抱歉，今天沒有餅乾了。要不要喝點什麼？'},
        {re: /^(?:yes|yeah|yep|sure|ok|okay|oh no|yes please|yes i would|that is (?:ok|okay|fine))$/, en: 'Thank you! What would you like?', zh: '謝謝！你想要什麼？'},
        {re: (t, ctx) => !(ctx.order || []).length && !cafeRead(t).length && /^(?:no|nope|nothing)\b/.test(t), en: 'How about a moon tea or a hot chocolate?', zh: '要不要月光茶或熱巧克力？'}
      ],
      fixes: [...CAFE_ORDER_FIXES.slice(0, 3), {id: 'instead-of', re: /\binstead of$/, clue: 'instead 放在句尾就好，後面不用再加字。', label: '句尾用 instead'}],
      off: CAFE_OFFMENU,
      ok: [{re: t => cafeRead(t).some(o => o.id !== 'cookie'), set: cafeAdd}, {re: /^(?:no|nope)\b|\bthat is (?:all|it)\b|\bi am (?:good|fine|ok|okay)\b/}],
      us: [
        {re: t => cafeRead(t).length > 0 && /\binstead\b/.test(t), natural: true, zh: 'instead 用得很好，美國人換東西也這樣說。'},
        {re: t => cafeRead(t).length > 0, en: (ctx, t) => 'Can I get ' + (cafeRead(t).filter(o => o.id !== 'cookie').map(o => (o.count > 1 ? sceneNumWord(o.count) + ' ' + cafeItem(o.id).many : cafeItem(o.id).one)).join(' and ')) + ' instead?', zh: '換東西時，句尾加 instead，意思是「改成這個」。'},
        {re: /\bi am good\b.*\bthank/, natural: true, zh: '這樣說很口語，美國人也這樣說。'},
        {en: "No, I'm good, thanks.", zh: 'I’m good 在這裡是「不用了」。'}
      ]
    },
    recommend: {
      mission: 1, en: 'Got it! Would you like to try our new moon tea?', zh: '好的！要不要試試我們新的月光茶？',
      clue: '想試：Yes 加「請」。不想：No 加「謝謝」。', frame: 'Yes, ______ .／No, ______ you.', model: (ctx, t) => (/\b(?:no|not)\b/.test(t || '') ? 'No, thank you.' : 'Yes, please.'),
      words: {好: 'Yes, please.', 要: 'Yes, please.', 想: 'I’d like to', 不用了: 'No, thank you.', 不用: 'No, thank you.', 不要: 'No, thank you.', 試試: 'try', 試: 'try', 甜: 'sweet'},
      asks: [{re: /^is it\b|\bwhat (?:is|does|kind)\b|\bhow (?:is|does)\b/, en: 'It is a little sweet. Every cup is made with honey.', zh: '有一點甜。每一杯都是用蜂蜜做的。'}, CAFE_ASKS[2]],
      fixes: [
        SCENE_FIX_WOULD,
        {id: 'would-like', re: /\bi like to try\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label},
        {id: 'like-try', re: /\b(?:like|love|want) try\b/, clue: 'try 前面少了一個字，看看露娜怎麼問。', label: 'would like to＋動詞'},
        sceneShortFix('answer-would', 'do|am|have|did', '露娜問 Would you…？，回答也用 would。', 'Would you…？ 用 would 回答')
      ],
      ok: [
        {re: t => /^(?:no|nope)\b/.test(t) && cafeRead(t).some(o => o.id !== 'tea') && /\b(?:would like|can i|i will|i want|please)\b/.test(t), set: cafeAdd},
        {re: /^(?:no|nope|not)\b|\bno thank|\bnot (?:today|now|really)\b|\bdo not (?:like|want)\b|\bi am (?:good|fine|ok|okay)\b/, say: {en: 'No problem!', zh: '沒問題！'}},
        {re: t => /^(?:yes|yeah|yep|sure|ok|okay|please)\b|\b(?:would (?:like|love)|i will (?:try|have|take)|i want|can i|sounds (?:good|great|nice)|try)\b/.test(t) || cafeRead(t).length > 0,
          set: (ctx, t) => cafeAdd(ctx, cafeRead(t).length ? t : 'a moon tea'), say: {en: 'Great choice!', zh: '選得好！'}}
      ],
      us: [
        {re: t => /\bi am good\b/.test(t) && /\bthank/.test(t), natural: true, zh: '這樣說很口語，美國人也這樣說。'},
        {re: t => /^(?:no|nope)\b/.test(t) && cafeRead(t).some(o => o.id !== 'tea') && !/\bnot like\b/.test(t), none: true},
        {re: /^(?:no|nope|not)\b|\bnot\b/, en: "No, I'm good, thanks.", zh: 'I’m good 在這裡是「不用了」。'},
        {re: /\bwould love\b|\bsounds (?:good|great)\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {en: "Sure, I'd love to!", zh: 'I’d love to 是「我很想」，比 Yes 更熱情。'}
      ]
    },
    wait: {
      mission: 1, en: 'Your order will take about five minutes. Is that okay?', zh: '你的餐點大約要五分鐘。可以嗎？',
      clue: '可以等：說「沒問題」，或 I can＋「等」。', frame: 'That’s ______ . I can ______ .', model: 'That’s fine. I can wait.',
      words: {沒問題: 'No problem.', 可以: 'That’s fine.', 好: 'OK.', 等: 'wait', 我會等: 'I can wait.', 沒關係: 'That’s okay.', 太久: 'too long', 趕時間: 'in a hurry'},
      fixes: [
        {id: 'modal-base', re: /\bi (?:can|will|would) (?:not )?(?:waits|waiting|waited|to wait)\b/, clue: 'can／will 後面的動詞用原來的樣子。', label: 'can／will＋原形動詞'},
        {id: 'am-wait', re: /\bi am wait\b/, clue: 'am 和 wait 不能這樣放在一起，把 am 換成 can 或 will。', label: 'can／will＋原形動詞'},
        {id: 'wait-for', re: /\bwait (?:my|the|it|your)\b/, clue: 'wait 和東西的中間少了一個字。', label: 'wait for＋東西'},
        {id: 'need-is', re: /^(?:yes |ok |okay |sure )?(?:that|it) (?:fine|ok|okay|good|great)\b/, clue: '這句少了動詞。', label: '句子要有動詞：That’s fine.'},
        sceneShortFix('answer-is', 'do|am|does|have', '露娜問 Is that…？，回答用 it is。', 'Is that…？ 用 is 回答')
      ],
      ok: [
        {re: /\bhurry\b|\btoo long\b|\bcan not wait\b|\bnot (?:ok|okay|fine)\b|^(?:no|nope)$|^(?:no|nope) (?:it|that|sorry|thank|i)\b/, say: {en: "Oh, I'm sorry! I'll be quick.", zh: '哎呀，抱歉！我會快一點。'}},
        {re: /^(?:yes|yeah|yep|sure|ok|okay|fine|of course)\b|\bno (?:problem|worries)\b|\b(?:is|sounds) (?:\w+ )?(?:fine|ok|okay|good|great|all right|alright)\b|\bi (?:can|will) (?:\w+ )?(?:wait|sit)\b|\btake your time\b/, say: {en: 'Thank you for waiting!', zh: '謝謝你等我！'}}
      ],
      us: [
        {re: /\bhurry\b|\btoo long\b|\bnot\b|^(?:no|nope)(?! (?:problem|worries))\b/, none: true},
        {re: /\bno (?:problem|worries)\b|\btake your time\b/, natural: true, zh: '這樣說很口語，美國人也這樣說。'},
        {en: 'Sure, no problem.', zh: '答應別人時，no problem 很口語，意思是「沒問題」。'}
      ]
    },
    seat: {
      mission: 1, en: 'The table by the window is free. Where would you like to sit?', zh: '窗邊那張桌子是空的。你想坐哪裡？',
      clue: '「在窗邊」怎麼說？看看露娜的第一句。', frame: '______ the ______ , please.', model: 'By the window, please.',
      words: {窗戶: 'window', 窗邊: 'by the window', 窗戶旁邊: 'by the window', 旁邊: 'by', 門: 'door', 這裡: 'here', 那裡: 'there', 坐: 'sit', 桌子: 'table'},
      fixes: [
        {id: 'like-sit', re: /\b(?:like|want|love) (?:sit|sitting)\b/, clue: 'sit 前面少了一個字，看看露娜怎麼問。', label: 'would like to＋動詞'},
        {id: 'would-like', re: /\bi like to sit\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label},
        {id: 'by', re: /\bsit (?:the |a )?(?:window|door)\b|\b(?:in|on) the window\b/, clue: '「在…旁邊」要用哪個字？看看露娜的第一句。', label: '在窗邊＝by the window'},
        {id: 'the', re: /\b(?:by|near|next to) (?:window|door)\b/, clue: 'window 前面少了一個小字。', label: 'by the window'}
      ],
      ok: [{re: /\b(?:window|door|here|there|that|this|inside|outside|anywhere|corner|counter|table|you)\b|^(?:yes|ok|okay|sure)\b/, say: {en: "Sure! I'll bring your order to you.", zh: '沒問題！我會把餐點送過去給你。'}}],
      us: [
        {re: t => /\bby the window\b/.test(t) && scenePlease(t) && !/\bwould (?:like|love)\b|\bi want\b/.test(t), natural: true, zh: '短短一句加 please，很自然。'},
        {re: /\bcan i sit\b/, natural: true, zh: 'Can I sit…？很自然，美國人也這樣說。'},
        {re: /\bwindow\b/, en: 'By the window, please.', zh: '短短一句加 please，就很自然。'},
        {en: 'Can I sit by the window?', general: true, zh: '想坐哪裡，可以用 Can I sit 開頭。'}
      ]
    },
    wrong: {
      mission: 1, serve: true, en: ctx => 'Here you are. One ' + cafeWrong(ctx).en.toLowerCase() + '. Is that right?', zh: ctx => '來，請用。一份' + cafeWrong(ctx).zh + '。對嗎？',
      clue: '東西送錯了！告訴露娜你點了什麼。「點了」是剛才的事，用 order 的過去式。', frame: 'No, I ______ a ______ .', model: ctx => 'No, I ordered ' + cafeMine(ctx) + '.',
      words: {不是: 'No, it isn’t.', 不對: 'No, it isn’t.', 錯了: 'It’s wrong.', 點了: 'ordered', 點: 'ordered', 我點: 'I ordered', 熱巧克力: 'hot chocolate', 月光茶: 'moon tea', 茶: 'tea', 星星餅乾: 'star cookie', 餅乾: 'cookie', 不好意思: 'Excuse me'},
      asks: [
        {re: /^(?:yes|yeah|yep|ok|okay|sure|right)?(?: ?(?:it is|that is right|thank you|thanks|please))?$/, en: 'Are you sure? Please look at it again.', zh: '你確定嗎？請再看一次。'},
        {re: /^(?:no|nope|sorry no)(?: (?:it|this|that) is (?:not|wrong|not right))?$/, en: 'Oh no! What did you order?', zh: '哎呀！你點了什麼？'}
      ],
      fixes: [
        {id: 'be-order', re: /\bi (?:am|was) order(?:ed|ing)?\b/, clue: 'order 前面不用 am／was。', label: '點了＝I ordered'},
        {id: 'did-base', re: /\bdid not ordered\b/, clue: 'did 已經是過去了，後面的動詞用原來的樣子。', label: 'didn’t＋原形動詞'},
        {id: 'order-past', re: /\bi (?:just |already )?order\b/, clue: '點餐是剛才做的事，order 要改成過去的樣子。', label: '過去的事用過去式', full: 'order 的過去式是 ordered。'},
        {id: 'not-mine', re: /\bnot my$/, clue: 'my 後面要有東西。只說「我的」，要換一個字。', label: '不是我的＝not mine'}
      ],
      ok: [
        {re: /\bnot (?:what i|mine|my \w+|order|right|the right)\b|\bwrong\b|\bmistake\b/, say: {en: "I'm so sorry! The wrong one was made.", zh: '真對不起！做錯了。'}},
        {re: (t, ctx) => cafeRead(t).some(x => (ctx.order || []).some(o => o.id === x.id)), say: {en: "I'm so sorry! The wrong one was made.", zh: '真對不起！做錯了。'}}
      ],
      us: [
        {re: /\bexcuse me\b|\bsorry\b/, natural: true, zh: '先說 Excuse me 或 Sorry，很客氣。'},
        {re: /\bordered\b/, en: ctx => 'Excuse me, I ordered ' + cafeMine(ctx) + '.', zh: '你說得很清楚。前面加 Excuse me 更客氣。'},
        {en: "Excuse me, this isn't what I ordered.", zh: '東西送錯時常用這句：「這不是我點的」。'}
      ]
    },
    hot: {
      mission: 1, serve: true, en: 'Here you are. Be careful, it was just made. Is it too hot?', zh: '來，請用。小心，剛做好的。會太燙嗎？',
      clue: '露娜問 Is it…？，用 Yes, it is. 或 No, it isn’t. 回答。', frame: 'Yes, it ______ .／No, it ______ .', model: (ctx, t) => (/\b(?:no|not|fine|ok|okay)\b/.test(t || '') ? 'No, it isn’t.' : 'Yes, it is.'),
      words: {太燙: 'too hot', 燙: 'hot', 很燙: 'very hot', 不會: 'No, it isn’t.', 會: 'Yes, it is.', 剛好: 'just right', 水: 'water', 冷水: 'cold water', 小心: 'careful'},
      fixes: [
        {id: 'too', typed: true, re: /\bto hot\b/, clue: '「太」燙的「太」，比 to 多一個字母。', label: '太＝too'},
        {id: 'too-very', re: /\b(?:very too|too very|too much hot)\b/, clue: 'too 就是「太」，後面直接接 hot。', label: 'too＋形容詞'},
        {id: 'need-is', part: true, re: /^(?:yes |no |oh |ouch )?it (?:very |too |so |not )*(?:hot|warm|fine|ok|okay|good)\b/, clue: '這句少了動詞。', label: '句子要有動詞：It is hot.'},
        {id: 'water', re: /\bwaters\b/, clue: '水不能一個一個數，字尾不用變。', label: 'water 不加 s'},
        sceneShortFix('answer-is', 'do|am|does|have|can', '露娜問 Is it…？，回答用 is。', 'Is it…？ 用 is 回答')
      ],
      ok: [
        {re: /\bwater\b|\bice\b/, say: {en: 'Sure! Here is some cold water.', zh: '沒問題！這是冷水。'}},
        {re: t => /^(?:no|nope)\b|\bnot (?:too |very |so |that )?hot\b|\b(?:fine|ok|okay|good|great|perfect|just right|warm)\b/.test(t) && !/\bis (?:a little |very |so )?too hot\b/.test(t), say: {en: 'Great! Every cup is made fresh.', zh: '太好了！每一杯都是現做的。'}},
        {re: /^(?:yes|yeah|yep|ouch|sure)\b|\bhot\b|\ba little\b|\bwait\b|\bblow\b/, say: {en: 'Oh! Let it cool for a minute.', zh: '喔！讓它放涼一分鐘。'}}
      ],
      us: [
        {re: t => /\bcan i (?:have|get)\b.*\bwater\b/.test(t) && scenePlease(t), natural: true, zh: '這樣要水很自然，也很有禮貌。'},
        {re: /\bwater\b|\bice\b/, en: 'Can I get some water, please?', zh: '跟店員要東西，也可以用 Can I get。'},
        {re: /\ba little (?:too )?hot\b|\bjust right\b|\bperfect\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:no|nope)\b|\bnot\b|\b(?:fine|ok|okay|good|great|warm)\b/, en: "No, it's just right.", zh: 'just right 是「剛剛好」。'},
        {en: "Yeah, it's a little too hot.", zh: '加上 a little，聽起來比較客氣。'}
      ]
    },
    // ---- 聊天話題的追問：同一件事換一種時態或問法
    when: {
      mission: 2, en: 'When did you go?', zh: '你是什麼時候去的？',
      clue: '用過去的時間回答：last＋…，或 … ago。', frame: 'I ______ last ______ .', model: 'I went last weekend.',
      words: {去: 'went', 去了: 'went', 上週末: 'last weekend', 上週: 'last week', 上星期: 'last week', 上個月: 'last month', 去年: 'last year', 昨天: 'yesterday', 兩週前: 'two weeks ago', 以前: 'ago', 前: 'ago'},
      fixes: [
        SCENE_FIX_HAVE_PAST,
        {id: 'past', re: /\b(?:i|we) (go|visit|come)\b/, clue: (ctx, m) => '是過去的事，' + m[1] + ' 要改成過去的樣子。', label: '過去的事用過去式', full: (ctx, m) => m[1] + ' 的過去式是 ' + {go: 'went', visit: 'visited', come: 'came'}[m[1]] + '。'},
        {id: 'ago', re: new RegExp('\\bbefore (?:a|' + SCENE_NUM_RE + ') (?:day|week|month|year)s?\\b|\\b(?:a|' + SCENE_NUM_RE + ') (?:day|week|month|year)s? before\\b'), clue: '從現在算「…前」，把一個字放在時間的後面，不是 before。', label: '…前＝時間＋ago'},
        {id: 'last-ago', re: /\blast \w+ ago\b/, clue: 'last 和 ago 只能選一個。', label: 'last week／a week ago'},
        {id: 'in-last', re: /\b(?:in|on|at) (?:the )?last (?:week|weekend|month|year|night|summer|winter|\w+day)\b/, clue: 'last 前面不用再加 in／on。', label: 'last week 前面不加 in'},
        {id: 'plural-ago', re: new RegExp('\\b' + SCENE_MANY_RE + ' (?:day|week|month|year) ago\\b'), clue: '不只一個，字尾要多一個字母。', label: '兩個以上，名詞加 s'}
      ],
      ok: [{re: new RegExp('\\b' + SCENE_TIME_PAST + '\\b|\\bwhen i was\\b|\\b(?:in|on|this) (?:\\d{4}|january|february|march|april|may|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)day|summer|winter|spring|fall|morning|week|month|year)\\b|\\ba long time\\b|\\btoday\\b'), say: {en: 'That sounds like a lot of fun!', zh: '聽起來很好玩！'}}],
      us: [
        {re: /\bjust\b|\babout\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: new RegExp('\\blast (?:week|weekend|month|year|night|summer|winter|spring|fall|\\w+day)\\b|\\byesterday\\b'), en: (ctx, t) => 'Just ' + t.match(/\blast \w+|\byesterday/)[0].replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day/, d => d[0].toUpperCase() + d.slice(1)) + '.', zh: '短短說就好。just 是「才、就在」。'},
        {re: new RegExp('\\b(?:a|' + SCENE_NUM_RE + ') (?:day|week|month|year)s? ago\\b'), en: (ctx, t) => 'About ' + t.match(new RegExp('\\b(?:a|' + SCENE_NUM_RE + ') (?:day|week|month|year)s? ago\\b'))[0].replace(/^\d+/, sceneNumWord) + '.', zh: '短短說就好。about 是「大約」。'},
        {none: true}
      ]
    },
    nexttime: {
      mission: 2, en: ctx => ({nice: "Let's talk about something nice. What would you like to try next time?", here: 'Next time you come here, what would you like to try?'}[ctx.change] || 'What would you like to try next time?'),
      zh: ctx => ({nice: '我們聊點開心的。你下次想試什麼？', here: '下次你來這裡，想試什麼？'}[ctx.change] || '你下次想試什麼？'),
      clue: '用 I’d like to 開頭，後面接 try。', frame: 'I’d like to ______ the ______ .',
      model: (ctx, t) => 'I’d like to try the ' + (cafeRead(t || '')[0] ? cafeItem(cafeRead(t)[0].id).en.toLowerCase() : 'moon tea') + '.',
      words: {想試: 'I’d like to try', 試: 'try', 熱巧克力: 'hot chocolate', 月光茶: 'moon tea', 茶: 'tea', 星星餅乾: 'star cookie', 餅乾: 'cookie', 不知道: 'I don’t know.', 蛋糕: 'cake'},
      fixes: [
        {id: 'would-like', re: /\bi like (?:to (?:try|have|drink|eat)|try|a|the|moon|star|hot)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label},
        CAFE_ORDER_FIXES[1], CAFE_ORDER_FIXES[3],
        {id: 'like-try', re: /\b(?:like|love|want) (?:try|drink|eat)\b/, clue: '兩個動詞中間少了一個字，看看露娜怎麼問。', label: 'would like to＋動詞'},
        {id: 'to-ing', re: /\bto (?:trying|tried|drinking|eating)\b/, clue: 'to 後面的動詞用原來的樣子。', label: 'to＋原形動詞'}
      ],
      ok: [{re: /\bnot (?:know|sure)\b|^(?:nothing|no idea)\b/, say: {en: "That's okay. Take your time.", zh: '沒關係，慢慢想。'}},
        {re: t => cafeRead(t).length > 0 || /\b(?:would (?:like|love)|i want|i will)\b(?: to)?(?: (?:try|have|drink|eat|get|make))?(?: (?:a|an|the|some|your))? (?!to$|try$|a$|the$|like$)\w+/.test(t), say: {en: "Good idea! I'll remember that.", zh: '好主意！我會記住的。'}}],
      us: [
        {re: /\bnot (?:know|sure)\b|^(?:nothing|no idea)\b/, none: true},
        {re: /\bwould love\b/, natural: true, zh: 'I’d love to 很自然，美國人也這樣說。'},
        {re: t => cafeRead(t).length > 0, en: (ctx, t) => "I'd love to try the " + cafeKind[cafeRead(t)[0].id] + '.', zh: 'I’d love to 是「很想」，語氣比 I’d like to 更強。'},
        {en: "I'd love to try the moon tea.", general: true, zh: 'I’d love to 是「很想」，語氣比 I’d like to 更強。'}
      ]
    },
    every: {
      mission: 2, en: ctx => ({weekend: 'Do you do that every weekend?', better: 'Do you feel better now?', rest: 'Do you usually rest on weekends?', home: 'Do you usually stay home on weekends?', howlong: 'Do you practice English every day?'}[ctx.every] || 'Do you do that every day?'),
      zh: ctx => ({weekend: '你每個週末都這樣嗎？', better: '你現在好一點了嗎？', rest: '你週末通常會休息嗎？', home: '你週末通常都待在家嗎？', howlong: '你每天都練習英文嗎？'}[ctx.every] || '你每天都這樣嗎？'),
      clue: '露娜問 Do you…？，回答也用 do。', frame: 'Yes, I ______ .／No, I ______ .', model: (ctx, t) => (/\b(?:no|not)\b/.test(t || '') ? 'No, I don’t.' : 'Yes, I do.'),
      words: {每天: 'every day', 每個週末: 'every weekend', 有時候: 'sometimes', 有時: 'sometimes', 常常: 'often', 不是: 'No, I don’t.', 沒有: 'No, I don’t.', 是: 'Yes, I do.', 對: 'Yes, I do.', 練習: 'practice', 還沒: 'Not yet.', 好多了: 'much better', 好一點: 'a little better', 通常: 'usually', 休息: 'rest', 在家: 'stay home'},
      fixes: [
        sceneShortFix('answer-do', 'am|have|did|would|is|was', '露娜問 Do you…？，回答也用 do。', 'Do you…？ 用 do 回答'),
        {id: 'every-one', re: /\bevery (?:days|weekends|weeks|nights|mornings|\w+days)\b/, clue: 'every 是「每一個」，後面的名詞字尾不用變。', label: 'every＋單數名詞'},
        {id: 'everyday', typed: true, re: /\beveryday\b/, clue: '「每天」要分成兩個字。', label: '每天＝every day'},
        {id: 'i-verb', re: /\bi (?:does|practices|plays|reads|goes|watches|studies)\b/, clue: '主詞是 I，動詞的字尾不用變。', label: '主詞是 I，動詞不加 s'},
        {id: 'not-do', re: /\bi (?:not|no) (?:do|practice|play|read|go)\b/, clue: '「不」前面少了一個字，先說 do。', label: 'I don’t＋動詞'},
        {id: 'am-verb', re: /\bi am (?:do|practice|play|read|go)\b/, clue: '兩個動詞擠在一起了，拿掉 am。', label: '一句話只留一個動詞'}
      ],
      ok: [
        {re: /^(?:no|nope|not|sometimes|never)\b|\bdo not\b|\bnot every\b|\bsometimes\b|\bonly\b/, say: cafeEverySay(CAFE_NOT_EVERY, ["That's okay. Rest is good, too.", '沒關係，休息也很好。'])},
        {re: (t, ctx) => ctx.every === 'better' && /\b(?:better|fine|ok|okay|good|great|well)\b/.test(t), say: {en: "I'm glad to hear that!", zh: '聽你這樣說，我很高興！'}},
        {re: /^(?:yes|yeah|yep|sure|of course|almost)\b|\bi do\b|\bevery\b|\b(?:usually|often|always)\b/, say: cafeEverySay({better: ["I'm glad to hear that!", '聽你這樣說，我很高興！'], rest: ['Great! Rest is important.', '太好了！休息很重要。'], home: ['Home is a nice place to rest.', '家是休息的好地方。'], weekend: ['Great! Have a nice weekend!', '太棒了！祝你週末愉快！']}, ['Great! Every little bit helps.', '太棒了！每一點點都有幫助。'])}
      ],
      us: [
        {re: (t, ctx) => ctx.every === 'better' && /\b(?:much|a lot) better\b|\bnot yet\b/.test(t), natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: (t, ctx) => ctx.every === 'better' && /^(?:no|nope|not)\b|\bnot\b/.test(t), en: 'Not yet.', zh: '「還沒」，短短說就好。'},
        {re: (t, ctx) => ctx.every === 'better', en: 'Yeah, much better.', zh: 'much better 是「好多了」。'},
        {re: /\bevery\b|\bmost (?:days|weekends)\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:no|nope|not|sometimes|never)\b|\bnot\b|\bsometimes\b|\bonly\b/, en: ctx => 'Not every ' + (['weekend', 'rest', 'home'].includes(ctx.every) ? 'weekend' : 'day') + ', but sometimes.', general: true, zh: '「不是每次，但有時候會」。比只說 No 更好聊。'},
        {en: ctx => 'Yeah, almost every ' + (['weekend', 'rest', 'home'].includes(ctx.every) ? 'weekend' : 'day') + '.', general: true, zh: 'almost 是「幾乎」。every 後面用單數。'}
      ]
    },
    favorite: {
      mission: 2, en: 'Which is your favorite, moon tea or hot chocolate?', zh: '你最喜歡哪一個，月光茶還是熱巧克力？',
      clue: '選一個，用 is my favorite。', frame: '______ is my favorite.', model: (ctx, t) => ({tea: 'Moon tea', cookie: 'The star cookie'}[cafeRead(t || '')[0]?.id] || 'Hot chocolate') + ' is my favorite.',
      words: {最喜歡: 'favorite', 我最喜歡: 'my favorite', 熱巧克力: 'hot chocolate', 巧克力: 'chocolate', 月光茶: 'moon tea', 茶: 'tea', 餅乾: 'star cookie', 都喜歡: 'I like both.', 兩個: 'both'},
      fixes: [
        SCENE_FIX_VERY,
        {id: 'my', re: /\bi (?:am )?favorite\b/, clue: '「我的」最愛，不是 I。', label: '我最喜歡的＝my favorite'},
        {id: 'need-is', re: /\b(?:tea|chocolate|cookies?) my favorite\b|\bmy favorite (?:moon|tea|hot|chocolate|star)\b(?!.*\b(?:is|are)\b)/, clue: '這句少了動詞。', label: '句子要有動詞'},
        {id: 'favorite-s', re: /\bis my favorites\b/, clue: '只選一個，字尾不用變。', label: '一個東西，名詞不加 s'}
      ],
      ok: [
        {re: /\b(?:do not like|neither)\b/, say: {en: "That's okay. We are all different.", zh: '沒關係，每個人都不一樣。'}},
        {re: t => cafeRead(t).length > 0 || /\bboth\b/.test(t), set: (ctx, t) => { ctx.fav = cafeRead(t)[0]?.id; }, say: {en: 'Good choice! It is loved by many people.', zh: '選得好！很多人都喜歡它。'}}
      ],
      us: [
        {re: /\bnot\b|\bneither\b/, none: true},
        {re: /\blove\b/, natural: true, zh: 'love 很口語，美國人也常這樣說。'},
        {re: t => /\bboth\b/.test(t) || cafeRead(t).length > 1, en: 'I like them both!', zh: '兩個都喜歡，可以這樣說。'},
        {re: t => cafeRead(t).length > 0, en: (ctx, t) => 'I love ' + cafeKind[cafeRead(t)[0].id] + '!', zh: 'love 比 like 更強，喜歡吃的東西常用。'},
        {none: true}
      ]
    },
    tried: {
      mission: 2, en: ctx => 'Have you ever tried our ' + cafeKind[cafeNew(ctx).id] + '?', zh: ctx => '你' + (cafeNew(ctx).id === 'cookie' ? '吃' : '喝') + '過我們的' + cafeNew(ctx).zh + '嗎？',
      clue: '露娜問 Have you…？，回答也用 have。', frame: 'Yes, I ______ .／No, I ______ .', model: (ctx, t) => (/\byes\b/.test(t || '') ? 'Yes, I have.' : 'No, I haven’t.'),
      words: {有: 'Yes, I have.', 沒有: 'No, I haven’t.', 還沒: 'Not yet.', 吃過: 'have tried', 喝過: 'have tried', 試過: 'have tried'},
      fixes: [
        sceneShortFix('answer-have', 'do|did|am|was|would|can', '露娜問 Have you…？，回答要用同一個字。', 'Have you…？ 用 have 回答'),
        SCENE_FIX_HAVE_PAST,
        {id: 'have-tried', re: /\bi (?:have|has) (?:not |never |ever )?(?:try|tries|trying|eat|ate|drink|drank)\b|\bi never (?:try|eat|drink)\b|\bi has\b/, clue: 'have 後面的動詞，要用過去分詞。', label: 'have＋過去分詞', full: 'try 的過去分詞是 tried，eat 是 eaten，drink 是 drunk。'}
      ],
      ok: [
        {re: /^(?:no|nope|never|not)\b|\bhave (?:not|never)\b|\bnever\b|\bfirst time\b/, say: {en: 'You can try it next time!', zh: '下次可以試試看！'}},
        {re: /^(?:yes|yeah|yep|sure|of course)\b|\bi have$|\bi have (?:tried|eaten|drunk|had)\b|\bi (?:tried|ate|drank|had)\b|\b(?:once|twice|many times)\b/, say: {en: ctx => (cafeNew(ctx).id === 'cookie' ? 'Every cookie is baked by me!' : 'Every cup is made by me!'), zh: ctx => (cafeNew(ctx).id === 'cookie' ? '每一片餅乾都是我烤的！' : '每一杯都是我做的！')}}
      ],
      us: [
        {re: /\bnot yet\b|\bnever tried\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:no|nope|never|not)\b|\bnot\b|\bnever\b|\bfirst time\b/, en: "Not yet, but I'd love to.", zh: 'Not yet 是「還沒」。後面說「但我很想」，更友善。'},
        {re: /^(?:yeah|yep)\b.*\btried\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {en: ctx => "Yeah, I've tried " + (cafeNew(ctx).id === 'cookie' ? 'them' : 'it') + ' before.', zh: 'Yeah 是 Yes 的口語，聊天可以用。'}
      ]
    },
    story: {
      mission: 2, en: 'Did you read an English story this week?', zh: '你這週有讀英文故事嗎？',
      clue: '露娜問 Did you…？，回答也用 did。', frame: 'Yes, I ______ .／No, I ______ .', model: (ctx, t) => (/\b(?:no|not)\b/.test(t || '') ? 'No, I didn’t.' : 'Yes, I did.'),
      words: {有: 'Yes, I did.', 沒有: 'No, I didn’t.', 讀了: 'read', 看了: 'read', 故事: 'story', 昨天: 'yesterday', 一個: 'one'},
      fixes: [
        sceneShortFix('answer-did', 'do|am|have|was|would|can', '露娜問 Did you…？，回答也用 did。', 'Did you…？ 用 did 回答'),
        SCENE_FIX_READED, SCENE_FIX_HAVE_PAST,
        {id: 'an', re: /\ba english\b/, clue: 'English 開頭是母音，前面的 a 要多一個字母。', label: 'an English story'},
        {id: 'stories', re: new RegExp('\\b(?:' + SCENE_MANY_RE + '|many|some) (?:short |english )*story\\b'), clue: '不只一個，story 的字尾要變。', label: '兩個以上：stories'},
        {id: 'be-read', re: /\bi (?:am|was) read\b/, clue: '兩個動詞擠在一起了，拿掉 am／was。', label: '一句話只留一個動詞'}
      ],
      ok: [
        {re: /^(?:no|nope|not)\b|\b(?:did|have) not\b/, say: {en: "That's okay. You can start today.", zh: '沒關係，今天就可以開始。'}},
        {re: /^(?:yes|yeah|yep|sure|of course)\b|\bi did\b|\bi (?:just |also |have )?read\b|\bi (?:finished|started)\b/, say: {en: 'Great! I love stories.', zh: '太棒了！我最愛故事了。'}}
      ],
      us: [
        {re: /\bnot (?:this week|yet)\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:no|nope|not)\b|\bnot\b/, en: 'Not this week.', zh: '短短說「這週沒有」，很自然。'},
        {re: /\bread (?:one|two|three|a|an|it)\b/, natural: true, zh: '多說一句細節，聊天就能接下去。'},
        {en: 'Yeah, I read one yesterday.', general: true, zh: '多說一句「什麼時候讀的」更好聊。one 就是「一個故事」。'}
      ]
    },
    story2: {
      mission: 2, en: 'Have you read many English stories?', zh: '你讀過很多英文故事嗎？',
      clue: '這次問 Have you…？（到現在為止），回答用 have。', frame: 'Yes, I ______ .／No, I ______ .', model: (ctx, t) => (/\byes\b/.test(t || '') ? 'Yes, I have.' : 'No, I haven’t.'),
      words: {有: 'Yes, I have.', 沒有: 'No, I haven’t.', 很多: 'a lot', 幾個: 'a few', 故事: 'stories', 讀過: 'have read'},
      fixes: [
        sceneShortFix('answer-have', 'do|did|am|was|would|can', '這次露娜問 Have you…？，回答要用 have。', 'Have you…？ 用 have 回答'),
        SCENE_FIX_READED, SCENE_FIX_HAVE_PAST,
        {id: 'much', re: /\bmuch (?:english )?(?:story|stories)\b/, clue: '故事可以一個一個數，「很多」要換一個字。', label: '數得出來用 many'},
        {id: 'stories', re: new RegExp('\\b(?:' + SCENE_MANY_RE + '|many|some|few|lot of) (?:short |english )*story\\b'), clue: '不只一個，story 的字尾要變。', label: '兩個以上：stories'},
        {id: 'has', re: /\bi has\b/, clue: '主詞是 I，has 要換一個字。', label: 'I have'}
      ],
      ok: [
        {re: /^(?:no|nope|not|never|only|just)\b|\bhave (?:not|never)\b|\bnot (?:that |so |very )?many\b|\bonly\b/, say: {en: 'One story a week is a good start.', zh: '一週一個故事，就是好的開始。'}},
        {re: new RegExp('^(?:yes|yeah|yep|sure|of course)\\b|\\bi have$|\\bi have read\\b|\\b(?:many|a lot|lots|some|a few|' + SCENE_NUM_RE + ')\\b'), say: {en: 'Wow! Keep reading.', zh: '哇！繼續讀下去。'}}
      ],
      us: [
        {re: /\ba lot\b|\blots\b|\bnot (?:that |so |very )?many\b|\ba few\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /^(?:no|nope|not|never|only|just)\b|\bnot\b|\bnever\b|\bonly\b/, en: 'Not many, just a few.', general: true, zh: '「不多，只有幾個」。a few 是「幾個」。'},
        {en: "Yeah, I've read a lot.", zh: 'a lot 是「很多」，聊天很常用。'}
      ]
    }
  }
}];
// 點字查中文：情境裡意思不同，或原本字庫查不到的字。
const SCENE_GLOSS = {waiting: '等（wait）', "isn't": '不是（is not）', hi: '嗨', ready: '準備好的', order: '點餐；餐點', ordered: '點了（order 的過去式）', back: '回來；Welcome back＝歡迎回來', size: '大小、尺寸', on: '在…上面', top: '上面、頂部', sold: '賣（sell）；sold out＝賣完了', will: '會、將要', sweet: '甜的', was: '是（is 的過去式）；was made＝被做好', were: '是（are 的過去式）；were made＝被做好', made: '做（make）；was made＝被做好', does: '做；放句首問「…嗎」', worked: '工作（work 的過去式）', since: '從…到現在', something: '某樣東西；something else＝別的', instead: '改成（這個）', baked: '烤（bake）；are baked＝被烤', every: '每一個', new: '新的', more: '更多', drink: '喝；飲料', cup: '一杯、杯子', problem: '問題；No problem＝沒問題', minutes: '分鐘', minute: '分鐘', okay: '可以', fine: '可以的、很好', wait: '等', quick: '快的', now: '現在', table: '桌子', free: '空的、沒有人用的', bring: '拿來', right: '對的；just right＝剛剛好', excuse: 'Excuse me＝不好意思', wrong: '錯的', some: '一些', water: '水', cold: '冰的、冷的', fresh: '新鮮的；made fresh＝現做的', let: '讓', cool: '變涼', when: '什麼時候', ago: '…以前', of: '…的', remember: '記得', day: '天', but: '但是', sometimes: '有時候', bit: '一點點', helps: '有幫助（help）', practice: '練習', both: '兩個都', loved: '喜愛（love）；is loved＝受喜愛', people: '人們', tried: '試過（try）', yet: '還（沒）；Not yet＝還沒', an: '一個', story: '故事', stories: '故事（story 的複數）', yesterday: '昨天', start: '開始', few: 'a few＝幾個', reading: '閱讀', where: '哪裡', sit: '坐', window: '窗戶；by the window＝在窗邊', choice: '選擇', our: '我們的', which: '哪一個', teas: '茶（tea 的複數）', morning: '早上', honey: '蜂蜜', flavor: '口味', menu: '菜單', best: '最好', 
  get: '拿到；Can I get…＝我可以點…嗎', also: '也', nope: '不（No 的口語）', yeah: '是啊（Yes 的口語）', "i've": '我有（I have）', never: '從來沒有', hang: 'hang out＝一起玩', hung: 'hang 的過去式；hung out＝一起玩', out: '出去；hang out＝一起玩', just: '就只是', fun: '好玩的', really: '真的、非常', little: '小的；a little＝有一點', whipped: '打發的；whipped cream＝鮮奶油', take: '拿、要；I’ll take＝我要', "they're": '它們是（they are）', friends: '朋友', medium: '中杯', much: '很多；Not much＝沒做什麼', thanks: '謝謝', good: '好的', look: '看', watched: '看（watch 的過去式）', played: '玩（play 的過去式）', went: '去（go 的過去式）', ate: '吃（eat 的過去式）', slept: '睡（sleep 的過去式）', stayed: '待在（stay 的過去式）', lot: '很多；a lot＝很多', about: '關於', sorry: '抱歉的', first: '第一個', before: '以前', keep: '繼續；Keep going＝繼續加油', going: '去；Keep going＝繼續加油', sounds: '聽起來', try: '試試', again: '再一次', almost: '差一點', quiet: '安靜的', today: '今天', movie: '電影', star: '星星', moon: '月亮', tea: '茶', read: '讀、看（書）', know: '知道', happy: '開心的', better: '更好的', magic: '魔法', chocolate: '巧克力', home: '家', family: '家人', park: '公園', homework: '功課', weekend: '週末', telling: '告訴（tell）', idea: '主意',
  café: '咖啡店', cafe: '咖啡店', luna: '露娜（人名）', iced: '冰的', "i'd": '我想要（I would）', without: '沒有、不加', cream: '鮮奶油', "haven't": '還沒有（have not）',
  "that's": '那是（that is）', "you're": '你是（you are）；You’re welcome 不客氣', "i'm": '我是、我很（I am）', "i'll": '我會（I will）', "don't": '不（do not）', "didn't": '沒有（did not）', "it's": '它是（it is）',
  hot: '熱的', like: '喜歡；would like＝想要', for: '為了；for here＝內用、for＋一段時間', here: '這裡', go: '去；to go＝帶走', got: '拿到；Got it＝知道了', else: '其他的、另外的', anything: '任何東西',
  welcome: '歡迎', would: '想要、會', great: '太好了', sure: '沒問題', large: '大的', small: '小的', dollars: '元', price: '價錢', ever: '曾經', been: '去過、是（be）', studied: '學習（study）', taste: '嚐起來', tastes: '嚐起來（taste）',
  you: '你', are: '是', what: '什麼', how: '如何、多少', is: '是', it: '它', to: '去、到', or: '或者', a: '一個', the: '這個、那個', do: '做', did: '做（do 的過去式）', have: '有；Have you ever…＝你曾經…嗎', next: '下一個', time: '時間、次', see: '看見', last: '上一個', long: '長的；how long＝多久', at: '在', by: '被、在旁邊', in: '在…裡', my: '我的', me: '我', i: '我', they: '它們', them: '它們', one: '一', with: '有、加上', and: '和', your: '你的', we: '我們', that: '那個', no: '不', yes: '是', please: '請', thank: '謝謝', all: '全部', too: '也', so: '非常、所以', be: '是', make: '做', could: '可以', can: '可以', say: '說', there: '那裡', then: '那麼', not: '不', this: '這個', hello: '你好', oh: '喔', wow: '哇', nice: '很好的', school: '學校', after: '在…之後', years: '年', five: '五', two: '二', many: '很多'};
