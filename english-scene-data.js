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
    out.push({id: m.id, count: Math.min(count, 20), said, size: /\b(small|large|big)\b/.test(before), temp: /\b(iced|cold)\b/.test(before) || (m.id === 'tea' && /\bhot\b/.test(before))});
  }
  return out;
}
function cafeAdd(ctx, t) {
  if (/\bcream\b/.test(t)) cafeCream(ctx, t);
  for (const o of cafeRead(t)) {
    const same = (ctx.order || (ctx.order = [])).find(x => x.id === o.id);
    if (same) same.count += o.count; else ctx.order.push(o);
  }
}
// 說了不加鮮奶油，端出來的就是沒有鮮奶油的那杯（with／without 要看得出差別）。
const cafeCream = (ctx, t) => { ctx.plain = /\b(?:without|no|not)\b/.test(t); };
const cafeSay = o => (o.count > 1 ? o.count + ' ' + cafeItem(o.id).many : cafeItem(o.id).one);
const cafeTotal = ctx => (ctx.order || []).reduce((n, o) => n + cafeItem(o.id).price * o.count, 0);
const cafeOrderModel = (ctx, t) => "I'd like " + (cafeRead(t || '').map(cafeSay).join(' and ') || 'a hot chocolate') + ', please.';
const cafeMain = ctx => (ctx.order || [])[0] || {id: 'choc', count: 1};
const cafeMany = ctx => (ctx.order || []).length === 1 && cafeMain(ctx).count > 1;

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

// ---- 美國人會這樣說（點餐用的共用規則）
const scenePlease = t => /\bplease\b|\bthanks?\b/.test(t);
const sceneNumWord = w => Object.keys(SCENE_NUM).find(k => k.length > 2 && SCENE_NUM[k] === (SCENE_NUM[w] || Number(w))) || w;
const cafeWant = t => cafeRead(t || '').map(o => (o.count > 1 ? sceneNumWord(o.count) + ' ' + cafeItem(o.id).many :
  !o.said && /\bcookies\b/.test(t) && o.id === 'cookie' ? 'some star cookies' : cafeItem(o.id).one)).join(' and ') || 'a hot chocolate';
const cafeGet = (ctx, t) => (ctx.visit % 2 ? 'Can I get ' + cafeWant(t) + ', please?' : "I'll have " + cafeWant(t) + ', please.');
const cafeGetNote = ctx => (ctx.visit % 2 ? '點餐常用 Can I get 開頭。' : '點餐也常用 I’ll have 開頭。');
const cafeHas = re => t => cafeRead(t).length > 0 && re.test(t);
const CAFE_ORDER_US = [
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
  missions: ['點一份你想要的', '回答露娜的問題', '說感想，聊一句'],
  again: {fix: {en: 'Almost! Try again.', zh: '差一點！再試一次。'}, unclear: {en: 'Sorry, could you say that again?', zh: '不好意思，可以再說一次嗎？'},
    model: {en: 'Say it with me.', zh: '跟我一起說。'}},
  end: {en: 'You did it! See you next time.', zh: '你做到了！下次見。'},
  serveFace: ctx => (ctx.order || []).some(o => o.id === 'choc') && !ctx.plain ? {face: 'serve', id: 'choc'} : null,
  served: ctx => (ctx.order || []).flatMap(o => Array(Math.min(o.count, 3)).fill({id: o.id, pic: (ctx.plain && cafeItem(o.id).plain) || cafeItem(o.id).pic})),
  first: 'order',
  // 下一句：點完先問一個細節（跳過她已經說過的），再加點、內用外帶、感想，最後聊一題（輪流，上次沒說好的先出）。
  next(turn, ctx, pending) {
    if (turn === 'order') {
      const o = cafeMain(ctx);
      const list = o.id === 'choc' ? [!o.size && 'size', 'cream'] : o.id === 'tea' ? [!o.temp && 'temp', !o.size && 'size'] : [!o.said && 'count', 'flavor'];
      const can = list.filter(Boolean);
      return can.find(id => pending.includes(id)) || can[(Math.ceil(ctx.visit / 2) - 1) % can.length] || 'else';
    }
    if (['size', 'cream', 'temp', 'count', 'flavor'].includes(turn)) return 'else';
    if (turn === 'else') return 'here';
    if (turn === 'here') return 'taste';
    if (turn === 'taste') {
      const chat = ['been', 'weekend', 'after', 'howlong'];
      return chat.find(id => pending.includes(id)) || chat[(ctx.visit - 1) % chat.length];
    }
    return null;
  },
  turns: {
    order: {
      mission: 0,
      en: ctx => (ctx.visit % 2 ? 'Welcome! What would you like?' : 'Hello again! What would you like today?'),
      zh: ctx => (ctx.visit % 2 ? '歡迎光臨！你想要什麼？' : '又見面了！你今天想要什麼？'),
      clue: '看菜單選一樣。「我想要」用 I’d like 開頭。', frame: 'I’d like a ______, please.', model: cafeOrderModel,
      words: {熱巧克力: 'hot chocolate', 巧克力: 'chocolate', 月光茶: 'moon tea', 茶: 'tea', 星星餅乾: 'star cookie', 餅乾: 'cookie', 我想要: 'I’d like', 我要: 'I’d like', 請: 'please', 謝謝: 'thank you'},
      asks: [...CAFE_ASKS, {re: /^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: luna| there)?$/, en: 'Hello! Nice to see you.', zh: '你好！很高興見到你。'}],
      fixes: CAFE_ORDER_FIXES, off: CAFE_OFFMENU, ok: CAFE_ORDER_OK,
      us: CAFE_ORDER_US
    },
    temp: {
      mission: 0, en: 'Great! Hot or iced?', zh: '好的！要熱的還是冰的？',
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
      mission: 0, en: 'Great! Small or large?', zh: '好的！要小杯還是大杯？',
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
      mission: 0, en: 'Great! With or without cream?', zh: '好的！要不要加鮮奶油？',
      clue: '要加用 with，不加用 without。', frame: '______ cream, please.', model: (ctx, t) => (/\b(?:without|no|not)\b/.test(t || '') ? 'Without cream, please.' : 'With cream, please.'),
      words: {要: 'with cream', 不要: 'without cream', 鮮奶油: 'cream', 奶油: 'cream', 請: 'please'},
      asks: [{re: /^(?:yes|yeah|yes please|ok|okay)$/, en: 'With cream? Please say it.', zh: '要加嗎？請說出來。'}],
      fixes: [{id: 'no-is', re: /^is with/, clue: '直接從 with 開始說，前面不用 is。', label: '直接回答選項，不用 is'}],
      ok: [{re: /\b(?:with|without)\b/, set: cafeCream}, {re: /\bno (?:cream|thank)/, set: cafeCream}, {re: /\bcream\b/, set: cafeCream}],
      us: [
        {re: /\bno thank/, natural: true, zh: '說 No, thanks 就很自然。'},
        {re: t => /\bwhipped\b/.test(t) && scenePlease(t), natural: true, zh: 'whipped cream 就是店裡的說法。'},
        {re: /\b(?:without|no|not)\b/, en: 'No whipped cream, please.', zh: '飲料上的鮮奶油叫 whipped cream。'},
        {en: 'With whipped cream, please.', zh: '飲料上的鮮奶油叫 whipped cream。'}
      ]
    },
    count: {
      mission: 0, en: 'Sure! How many would you like?', zh: '沒問題！你想要幾片？',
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
      mission: 0, en: 'Great! Chocolate or strawberry?', zh: '好的！要巧克力還是草莓口味？',
      clue: '選一個口味，後面加 please。', frame: '______, please.', model: (ctx, t) => (/\bstrawberry\b/.test(t || '') ? 'Strawberry, please.' : 'Chocolate, please.'),
      words: {巧克力: 'chocolate', 草莓: 'strawberry', 請: 'please'},
      fixes: [{id: 'no-is', re: /^is (?:chocolate|strawberry)/, clue: '直接說選哪一個就好，前面不用 is。', label: '直接回答選項，不用 is'},
        {id: 'would-like', re: /\bi like (?:chocolate|strawberry)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label}],
      ok: [{re: /\b(?:chocolate|strawberry|strawberries)\b/}],
      us: sceneShort((ctx, t) => (/\bstrawberr/.test(t) ? 'Strawberry, please.' : 'Chocolate, please.'))
    },
    else: {
      mission: 1, en: 'Got it! Anything else?', zh: '好的！還要別的嗎？',
      clue: '不用了：先說 No，再說謝謝。還想要：用 I’d like 再點一樣。', frame: 'No, ______ .／I’d like a ______, please.', model: (ctx, t) => (cafeRead(t || '').length ? cafeOrderModel(ctx, t) : 'No, thank you.'),
      words: {不用了: 'No, thank you.', 不用: 'No, thank you.', 沒有了: 'That’s all.', 沒有: 'No, thank you.', 謝謝: 'thank you', 還要: 'I’d like', 餅乾: 'cookie', 茶: 'tea'},
      asks: [...CAFE_ASKS, {re: /^(?:yes|yeah|yep|sure|yes please|yes i (?:do|would))$/, en: 'Sure! What else would you like?', zh: '沒問題！你還想要什麼？'}],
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
      mission: 1, en: ctx => "That's " + cafeTotal(ctx) + ' dollars. For here or to go?', zh: ctx => '總共 ' + cafeTotal(ctx) + ' 元。這裡吃還是帶走？',
      clue: '這裡吃用 for，帶走用 to。', frame: '______ here, please.／______ go, please.', model: (ctx, t) => (/\bgo\b|\baway\b/.test(t || '') ? 'To go, please.' : 'For here, please.'),
      words: {這裡吃: 'for here', 內用: 'for here', 這裡: 'for here', 帶走: 'to go', 外帶: 'to go', 請: 'please'},
      fixes: [
        {id: 'for-here', re: /\b(?:to|at) here\b/, clue: 'here 前面換一個字，看看露娜怎麼問。', label: '內用＝For here'},
        {id: 'to-go', re: /\bfor (?:to )?go\b|^(?:is |i )?go(?: please)?$/, clue: 'go 前面要用哪個字？看看露娜怎麼問。', label: '外帶＝To go'},
        {id: 'want-to', re: /\bwant (?:eat|drink|go|stay|take)\b/, clue: 'want 和動詞中間少了一個字。', label: 'want to＋原形動詞'},
        {id: 'no-is', re: /^is (?:for here|to go)/, clue: '直接回答就好，前面不用 is。', label: '直接回答選項，不用 is'}
      ],
      ok: [{re: /\bfor here\b|\bto go\b(?! (?:to|home)\b)|\btake ?(?:away|out)\b/}, {re: /\b(?:eat|drink|stay|have it|sit)(?: \w+)? here\b/}, {re: /\bhere\b/}, {re: /\b(?:go|take \w+) home\b/}],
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
      en: ctx => (cafeMany(ctx) ? 'Here you are. How are they?' : (ctx.order || []).length > 1 ? 'Here you are. How is the ' + cafeItem(cafeMain(ctx).id).en.toLowerCase() + '?' : 'Here you are. How is it?'),
      zh: ctx => (cafeMany(ctx) ? '來，請用。好吃嗎？' : (ctx.order || []).length > 1 ? '來，請用。' + cafeItem(cafeMain(ctx).id).zh + '味道怎麼樣？' : '來，請用。味道怎麼樣？'),
      clue: '說說味道，動詞用 taste。', frame: ctx => (cafeMany(ctx) ? 'They ______ good. Thank you!' : 'It ______ good. Thank you!'),
      model: ctx => (cafeMany(ctx) ? 'They taste good. Thank you!' : 'It tastes good. Thank you!'),
      words: {好吃: 'It tastes good.', 好喝: 'It tastes good.', 很好: 'It’s great.', 甜: 'sweet', 謝謝: 'thank you', 難吃: 'It tastes bad.'},
      asks: [{re: /^(?:oh |wow )?(?:thank you|thanks)(?: (?:so|very) much)?(?: luna)?$/, en: "You're welcome! Is it good?", zh: '不客氣！好吃嗎？'}],
      fixes: [
        {id: 'is-taste', re: /\b(?:is|are) tastes?\b/, clue: 'is 和 taste 都是動詞，只能留一個。', label: '一句話只留一個動詞'},
        {id: 'verb-s', re: /(?<!make |makes |made |does |did )\b(?:it|this|that|(?:the|this|my) (?:moon tea|tea|star cookie|cookie|hot chocolate|chocolate|drink)) (?:really |also )?(?:taste|smell|look)\b/, clue: '主詞是「一個東西」，動詞的字尾要多一個字母。', label: '主詞是 it，動詞加 s'},
        {id: 'verb-no-s', re: /\b(?:they|these|the (?:star )?cookies) (?:really )?(?:tastes|smells|looks)\b/, clue: '主詞是「很多個」，動詞的字尾不用變。', label: '主詞是 they，動詞不加 s'},
        {id: 'need-be', part: true, re: new RegExp('(?<!\\b(?:like|love|enjoy|is|was|want|have|with|for|of|about) )\\b(?:it|this|they) (?:very |so |really |too )*(?:' + SCENE_GOOD + '|' + SCENE_BAD + ')\\b(?! (?:chocolate|cocoa|tea|cookies?|drink|one|cake)\\b)'), clue: '這句少了動詞。可以加 is，也可以用 taste。', label: '句子要有動詞'},
        {id: 'taste-adj', re: /\btastes? (?:very )?well\b/, clue: 'taste 後面接「好的」，不是「好好地」。', label: 'taste＋形容詞 good'}
      ],
      ok: [
        {re: new RegExp('\\b(?:not (?:very |so )?(?:good|nice|great|sweet)|do(?:es)? not (?:like|taste)|too \\w+|' + SCENE_BAD + ')\\b'), say: {en: "Oh, I'm sorry! I'll make it better next time.", zh: '哎呀，抱歉！下次我會做得更好。'}},
        {re: new RegExp('\\btastes? (?:\\w+ )?(?:' + SCENE_GOOD + '|like)\\b'), say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}},
        {re: new RegExp('\\b(?:is|are|was|smells?|looks?) (?:\\w+ )?(?:\\w+ )?(?:' + SCENE_GOOD + ')\\b|\\b(?:like|love|enjoy) (?:it|them|this|the)\\b'), say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}},
        {re: new RegExp('\\b(?:' + SCENE_GOOD + ')\\b'), say: {en: "Thank you! I'm so happy.", zh: '謝謝！我好開心。'}}
      ],
      us: [
        {re: /\bnot too\b/, none: true},
        {re: /\ba little too \w+ for me\b/, natural: true, zh: '這樣說很客氣，美國人也這樣說。'},
        {re: /\btoo (?:sweet|hot|cold|bitter|sour|salty)\b/, en: (ctx, t) => (cafeMany(ctx) ? "They're" : "It's") + ' a little too ' + t.match(/\btoo (sweet|hot|cold|bitter|sour|salty)\b/)[1] + ' for me.', zh: '加上 a little 和 for me，聽起來比較客氣。'},
        {re: new RegExp('\\b(?:not|too|' + SCENE_BAD + ')\\b'), en: ctx => (cafeMany(ctx) ? "They're" : "It's") + ' a little too sweet for me.', general: true, zh: '不合口味可以這樣說，sweet 可以換成別的味道。'},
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
        {re: /^(?:yes|yeah|yep|sure)\b|\bi have been\b|\bi have$|\bi went\b|\b(?:once|twice|many times)\b/, say: {en: 'Wow! You know a lot about magic.', zh: '哇！你很懂魔法呢。'}},
        {re: /^(?:no|nope|never|not yet)\b|\bhave (?:not|never)\b|\bfirst time\b/, say: {en: "Then I'm happy to be your first one!", zh: '那我很開心是你的第一間！'}}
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
      ok: [{re: new RegExp('\\b(?:i|we|my \\w+)\\b.*\\b(?:' + SCENE_PASTS + '|\\w{2,}ed)\\b|\\bdid not \\w+'), say: {en: 'That sounds fun!', zh: '聽起來很好玩！'}},
        {re: new RegExp('^(?:' + SCENE_PASTS + '|\\w{2,}ed)\\b'), say: {en: 'That sounds fun!', zh: '聽起來很好玩！'}},
        {re: /^nothing\b/, say: {en: 'A quiet weekend is nice, too.', zh: '安靜的週末也很棒。'}}],
      us: [
        {re: /\bhung out\b|\bstayed home\b|\bit was (?:so |really |very |super )?(?:fun|great|awesome|good|nice)\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /\b(?:stayed|was|were) at home\b/, en: 'I just stayed home.', zh: '美國人常省略 at。just 是「就只是」。'},
        {re: /^nothing\b|\bdid not do (?:anything|much)\b/, en: 'Not much. I just stayed home.', zh: '沒做什麼特別的，可以這樣說。'},
        {re: t => /\bwith (?:my |a |some )?friends?\b/.test(t) && !/\bnot\b/.test(t), en: 'I hung out with my friends.', zh: 'hang out 是「一起玩」，過去式是 hung out。'},
        {re: new RegExp('\\b(?:not|sick|ill|hospital|doctor|funeral|died|sad|tired|busy|tests?|exams?|homework|studied|cleaned|lost|cried|hurt|' + SCENE_BAD + ')\\b'), en: 'How about you?', general: true, zh: '說完可以反問對方，聊天就能接下去。'},
        {re: /\b(?:went|played|watched|visited|swam|rode|ate|saw|baked|made|danced|sang|climbed|painted|drew)\b/, en: 'It was really fun!', general: true, zh: '說完做了什麼，再加一句感想，更像聊天。'},
        {en: 'How about you?', general: true, zh: '說完可以反問對方，聊天就能接下去。'}
      ]
    },
    after: {
      mission: 2, open: true, en: 'What do you like to do after school?', zh: '你放學後喜歡做什麼？',
      clue: 'like 後面：to＋動詞，或動詞加 ing。', frame: 'I like to ______ after school.', model: 'I like to read after school.',
      words: {看書: 'read', 畫畫: 'draw', 打球: 'play ball', 玩: 'play', 看電視: 'watch TV', 聽音樂: 'listen to music', 睡覺: 'sleep', 喜歡: 'like', 運動: 'exercise'},
      fixes: [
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
      ok: [{re: /\b(?:studied|learned|been (?:studying|learning))\b.*\b(?:for|since)\b/, say: {en: "That's great! Keep going.", zh: '太棒了！繼續加油。'}},
        {re: /\b(?:for|since)\b.+/, say: {en: "That's great! Keep going.", zh: '太棒了！繼續加油。'}},
        {re: new RegExp('\\b(?:a|many|' + SCENE_NUM_RE + ') (?:years?|months?)\\b|\\ba long time\\b'), say: {en: "That's great! Keep going.", zh: '太棒了！繼續加油。'}}],
      us: [
        {re: /\babout\b|\ba long time\b|\bsince\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: new RegExp('\\b(?:a|' + SCENE_NUM_RE + ') (?:year|month)s?\\b'), en: (ctx, t) => {
          const m = t.match(new RegExp('\\b(a|' + SCENE_NUM_RE + ') (year|month)s?\\b')), one = (SCENE_NUM[m[1]] || Number(m[1])) === 1;
          return 'For about ' + (one ? 'a ' + m[2] : sceneNumWord(m[1]) + ' ' + m[2] + 's') + '.';
        }, zh: (ctx, t) => (/\b(?:studied|learned|studying|learning)\b/.test(t) ? '你說得很完整。平常短短說就好，about 是「大約」。' : '加上 about（大約），更像平常說話。')},
        {en: 'For about five years.', general: true, zh: '說多久，常用 For about … 。'}
      ]
    }
  }
}];
// 點字查中文：情境裡意思不同，或原本字庫查不到的字。
const SCENE_GLOSS = {get: '拿到；Can I get…＝我可以點…嗎', also: '也', nope: '不（No 的口語）', yeah: '是啊（Yes 的口語）', "i've": '我有（I have）', never: '從來沒有', hang: 'hang out＝一起玩', hung: 'hang 的過去式；hung out＝一起玩', out: '出去；hang out＝一起玩', just: '就只是', fun: '好玩的', really: '真的、非常', little: '小的；a little＝有一點', whipped: '打發的；whipped cream＝鮮奶油', take: '拿、要；I’ll take＝我要', "they're": '它們是（they are）', friends: '朋友', medium: '中杯', much: '很多；Not much＝沒做什麼', thanks: '謝謝', good: '好的', look: '看', watched: '看（watch 的過去式）', played: '玩（play 的過去式）', went: '去（go 的過去式）', ate: '吃（eat 的過去式）', slept: '睡（sleep 的過去式）', stayed: '待在（stay 的過去式）', lot: '很多；a lot＝很多', about: '關於', sorry: '抱歉的', first: '第一個', before: '以前', keep: '繼續；Keep going＝繼續加油', going: '去；Keep going＝繼續加油', sounds: '聽起來', try: '試試', again: '再一次', almost: '差一點', quiet: '安靜的', today: '今天', movie: '電影', star: '星星', moon: '月亮', tea: '茶', read: '讀、看（書）', know: '知道', happy: '開心的', better: '更好的', magic: '魔法', chocolate: '巧克力', home: '家', family: '家人', park: '公園', homework: '功課', weekend: '週末', telling: '告訴（tell）', idea: '主意',
  café: '咖啡店', cafe: '咖啡店', luna: '露娜（人名）', iced: '冰的', "i'd": '我想要（I would）', without: '沒有、不加', cream: '鮮奶油', "haven't": '還沒有（have not）',
  "that's": '那是（that is）', "you're": '你是（you are）；You’re welcome 不客氣', "i'm": '我是、我很（I am）', "i'll": '我會（I will）', "don't": '不（do not）', "didn't": '沒有（did not）', "it's": '它是（it is）',
  hot: '熱的', like: '喜歡；would like＝想要', for: '為了；for here＝內用、for＋一段時間', here: '這裡', go: '去；to go＝帶走', got: '拿到；Got it＝知道了', else: '其他的、另外的', anything: '任何東西',
  welcome: '歡迎', would: '想要、會', great: '太好了', sure: '沒問題', large: '大的', small: '小的', dollars: '元', price: '價錢', ever: '曾經', been: '去過、是（be）', studied: '學習（study）', taste: '嚐起來', tastes: '嚐起來（taste）',
  you: '你', are: '是', what: '什麼', how: '如何、多少', is: '是', it: '它', to: '去、到', or: '或者', a: '一個', the: '這個、那個', do: '做', did: '做（do 的過去式）', have: '有；Have you ever…＝你曾經…嗎', next: '下一個', time: '時間、次', see: '看見', last: '上一個', long: '長的；how long＝多久', at: '在', by: '被、在旁邊', in: '在…裡', my: '我的', me: '我', i: '我', they: '它們', them: '它們', one: '一', with: '有、加上', and: '和', your: '你的', we: '我們', that: '那個', no: '不', yes: '是', please: '請', thank: '謝謝', all: '全部', too: '也', so: '非常、所以', be: '是', make: '做', could: '可以', can: '可以', say: '說', there: '那裡', then: '那麼', not: '不', this: '這個', hello: '你好', oh: '喔', wow: '哇', nice: '很好的', school: '學校', after: '在…之後', years: '年', five: '五', two: '二', many: '很多'};
