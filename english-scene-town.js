'use strict';
// 英文情境對話第二個場景「問路」（家長 2026-12-24：「開始」，先做試做版；對話底稿 muse 006 情境3，逐句核對過再改寫）。
// 欄位說明在 english-scene-data.js 開頭；這裡只多幾樣：
//   board(scn) 自己畫左邊那一塊（地圖）；gloss 這個場景自己的字義（right 在這裡是「右邊」，不是「對的」）；spell 拼字小錯要認得的字
//   fixes 的 say：說錯時人物先回一句接得上的話（例如「那條路是去公園喔」）；asks 的 set：把她已經說對的一半記下來
// 地圖：從★往上走。第一、第二個路口各有左右兩邊，每一邊隔著馬路有兩個地方互相對面（across from）。
// 「美國人會這樣說」來源（2026-12-24 查證）：FluentU 問路（How do I get to、Is it a long walk、You can't miss it）、VOA Turn or Make a Turn（make a left）、
//   PhraseMix（No, I'm good）；其他是正確的一般口語，只寫「也可以這樣說」，不說成美國特有。

const TOWN_PLACES = [
  {id: 'library', en: 'Library', zh: '圖書館', icon: '📚', n: 2, side: 'left', row: 1, re: /\blibrar(?:y|ies)\b/},
  {id: 'station', en: 'Train station', zh: '火車站', icon: '🚉', n: 2, side: 'right', row: 1, re: /\b(?:train |railway )?station\b/},
  {id: 'bank', en: 'Bank', zh: '銀行', icon: '🏦', n: 2, side: 'left', row: 2, re: /\bbank\b/},
  {id: 'museum', en: 'Museum', zh: '博物館', icon: '🏛️', n: 2, side: 'right', row: 2, re: /\bmuseum\b/},
  {id: 'post', en: 'Post office', zh: '郵局', icon: '📮', n: 1, side: 'left', row: 3, re: /\bpost ?office\b/},
  {id: 'park', en: 'Park', zh: '公園', icon: '🌳', n: 1, side: 'right', row: 3, re: /\bpark\b/},
  {id: 'school', en: 'School', zh: '學校', icon: '🏫', n: 1, side: 'left', row: 4, re: /\bschool\b/},
  {id: 'market', en: 'Supermarket', zh: '超市', icon: '🛒', n: 1, side: 'right', row: 4, re: /\b(?:super ?)?market\b/}
];
const TOWN_ANY = '(?:library|train station|railway station|station|bank|museum|post ?office|park|school|super ?market|market)';
const townGet = id => TOWN_PLACES.find(p => p.id === id) || TOWN_PLACES[0];
const townName = p => p.en.toLowerCase();
const townOf = t => TOWN_PLACES.find(p => p.re.test(t) && !(p.id === 'station' && /\b(?:bus|police|gas|fire) station\b/.test(t)));
const townGoal = ctx => townGet(ctx.place);                              // 她要去的地方
const townHelp = ctx => townGet(ctx.help || 'post');                     // 換她幫忙指的地方
const townPair = p => TOWN_PLACES.find(x => x !== p && x.n === p.n && x.side === p.side);   // 隔著馬路的對面
const townWay = p => (p.n === 2 ? 'Go straight for two blocks' : 'Go straight for one block') + ', then turn ' + p.side + ' at the corner.';
const townSide = {left: '左', right: '右'};
const townWayZh = p => '直走' + (p.n === 2 ? '兩' : '一') + '個街區，然後在轉角' + townSide[p.side] + '轉。';
const townWalk = p => (p.n === 2 ? 'five' : 'three');
const townWalkZh = p => (p.n === 2 ? '五' : '三');

// 從句子讀出「走幾個街區、往哪邊轉」。她先說轉彎再說直走、只說一半，都要分得出來。
function townRead(t) {
  let x = t.replace(/\b(?:is that|that is|am i|you are|all) right\b|\bright (?:here|there|now|away|across|next)\b|\bis it right\b/g, ' ').replace(/(\b(?:left|right)\b.*) right$/, '$1');
  const near = x.match(/\b(?:on|to) (?:the|your|my) (left|right)(?: side)?\b(?! at)/g) || [];
  const turnToThe = /\bturn(?:ing)? to the (?:left|right)\b/.test(x);
  const rest = turnToThe ? x : near.reduce((s, m) => s.replace(m, ' '), x);
  const sides = [...new Set((rest.match(/\b(?:left|right)\b/g) || (x.match(/\b(?:left|right)\b/g) || [])))];
  const num = {one: 1, a: 1, two: 2, three: 3, four: 4, five: 5, 1: 1, 2: 2, 3: 3, 4: 4};
  const blocks = x.match(/\b(one|a|two|three|four|five|[1-5]) (?:blocks?|streets?|corners?|roads?)\b/), pass = /\b(?:pass|past|straight at|through) the first\b/.test(x);
  const ord = [...x.matchAll(/\b(first|second|third|next)\b(?= (?:corner|street|block|road|one|left|right|light|crossing|intersection))/g)].map(m => ({first: 1, next: 1, second: 2, third: 3}[m[1]]));
  const corner = ord.length ? (pass ? Math.max(...ord) : ord.at(-1)) : 0;
  const walk = blocks ? num[blocks[1]] : 0;
  const go = x.search(/\bstraight\b|\bblocks?\b|\bahead\b/), turn = x.search(/\b(?:left|right)\b/);
  return {n: corner || walk, clash: !!(corner && walk && corner !== walk && !pass), side: sides.length === 1 ? sides[0] : '', both: sides.length > 1,
    straight: go >= 0, early: turn >= 0 && go > turn && !corner};
}
// 對照地圖：ok 說對｜wrong 走錯（bad 說錯哪裡）｜half 還少一半｜none 沒說到路
function townCheck(t, p, ctx) {
  const r = townRead(t), had = ctx.heard || {};
  if (!r.n && !r.side && !r.both && !r.straight) return {kind: 'none', r};
  const n = r.n || had.n || 0, side = r.side || had.side || '';
  const bad = r.both ? 'both' : side && side !== p.side ? 'side' : r.clash || (n && n !== p.n) ? 'n' : r.early ? 'order' : '';
  if (bad) return {kind: 'wrong', bad, r, n, side};
  if (!side) return {kind: 'half', need: 'side', r, n};
  if (!n && !((r.straight || had.straight) && (p.n === 1 || ctx.told))) return {kind: 'half', need: 'n', r, side};
  return {kind: 'ok', r, n: n || p.n, side, short: !n};
}
const townKeep = (ctx, t) => { const r = townRead(t); ctx.heard = {...ctx.heard, ...(r.n && {n: r.n}), ...(r.side && {side: r.side}), ...(r.straight && {straight: true})}; };

// ---- 兩題指路（跟著說一次、換她指路）共用的文法提醒
const TOWN_WAY_FIXES = [
  {id: 'straightly', re: /\bstraight(?:ly|ed)\b/, clue: 'straight 本身就是「直直地」，字尾不用再加東西。', label: '直走＝go straight'},
  {id: 'go-to-straight', re: /\bgo to straight\b/, clue: 'go 後面直接接 straight，中間不用加字。', label: '直走＝go straight'},
  {id: 'turn-to', re: /\bturn(?:ing)? (?:to|the|on) (?:left|right)\b/, clue: 'turn 後面直接說左或右，中間不用加字。', label: '左轉＝turn left'},
  {id: 'corner-in', re: /\b(?:in|on) the (?:first |second |next )?corner\b/, clue: '在轉角「那個點」轉彎，前面的小字不是 in。', label: '在轉角＝at the corner'},
  {id: 'corner-the', re: /\bat (?:first |second )?corner\b/, clue: '是地圖上「那個」轉角，corner 前面少了一個字。', label: 'at the corner'},
  {id: 'blocks', re: new RegExp('\\b' + SCENE_MANY_RE + ' block\\b'), clue: '不只一個，block 的字尾要多一個字母。', label: '兩個以上，名詞加 s'},
  {id: 'block-one', re: /\b(?:one|1|a) blocks\b/, clue: '只有一個，block 不用加 s。', label: '一個東西，名詞不加 s'},
  {id: 'ordinal', re: /\b(?:two|2) corner\b|\bcorner (?:two|2)\b|\bthe two corner\b/, clue: '「第二個」不是 two，要換成排順序的字。', label: '第二個＝second'}
];
const townBadClue = {
  side: '看地圖，從★往上走：這個地方在你的左邊還是右邊？', n: '看地圖，數一數：走過幾個街區才轉彎？',
  both: '只要轉一次彎。看地圖，是左邊還是右邊？', order: '先直走，還是先轉彎？照走路的順序說。'
};
const townBadLabel = {side: '左邊 left／右邊 right', n: '走幾個街區：one block／two blocks', both: '只轉一次彎', order: '指路先說直走，再說轉彎'};
const townWrong = (goal, talk, zh) => ['side', 'n', 'both', 'order'].map(bad => ({
  id: 'map-' + bad, map: true, re: (t, ctx) => { const c = townCheck(t, goal(ctx), ctx); return c.kind === 'wrong' && c.bad === bad ? c : null; },
  clue: townBadClue[bad], label: townBadLabel[bad], say: {en: talk, zh}
}));
// 走錯時說出那條路會到哪裡，孩子自己看地圖改。
const townLead = (ctx, c) => {
  const p = townHelp(ctx), n = c?.n || p.n, side = c?.side || p.side;
  return ['side', 'n'].includes(c?.bad) && n <= 2 && !(n === p.n && side === p.side) ? TOWN_PLACES.find(x => x.n === n && x.side === side) : null;
};
const TOWN_LOST = /\b(?:do not|did not|not) (?:know|understand|sure|get it|remember|clear|catch)\b|\bno idea\b|\bi forgot\b|\bi forget\b/;
const TOWN_REPEAT = /\b(?:say (?:that|it) again|again please|repeat|pardon|slow(?:ly|er)|one more time|what did you say)\b|^(?:sorry|what|excuse me|again)$/;
const townPlease = t => /\bplease\b|\bexcuse me\b/.test(t);

// 中間問一個小問題，每次來輪流（上次沒說好的先出）。
const TOWN_EVENTS = ['dirCorner', 'dirHow', 'dirFirst'];

const townRoute = p => {                                                 // 地圖座標：寬 200、高 220
  const y = p.n === 2 ? 53 : 141, x = p.side === 'left' ? 34 : 166;
  return 'M100 204V' + y + 'H' + x;
};
function townBoard(s) {
  const ctx = s.ctx, goal = ctx.help || ctx.place, route = ctx.route;
  return '<div class="scene-menu town-map" role="group" aria-label="小鎮地圖"><b>MAP</b><div class="town-grid"><svg viewBox="0 0 200 220" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M100 220V8M0 53H200M0 141H200" class="town-road"/><path d="M100 220V8M0 53H200M0 141H200" class="town-line"/>' +
    (route ? '<path d="' + townRoute(townGet(route)) + '" class="town-route"/>' : '') + '</svg>' +
    TOWN_PLACES.map(p => '<button type="button" class="town-' + p.side + ' town-r' + p.row + (goal === p.id ? ' town-goal' : '') + '" onclick="sceneMenu(\'' + p.id + '\')"><i aria-hidden="true">' + p.icon + '</i>' +
      E(s.menuZh === p.id ? p.zh : p.en) + '</button>').join('') + '<span class="town-start" title="你在這裡">★</span></div></div>';
}

SCENES.push({
  id: 'town', title: '魔法小鎮問路', en: 'Asking the Way', icon: '🗺️', name: 'Mia', nameZh: '米亞', minutes: 5, pitch: 1.05, look: 'town',
  coach: {en: 'We also say:', zh: '我們也會這樣說：'}, coachReact: {en: 'Good!', zh: '很好！'},
  // 目前是自己畫的簡單圖；GPT 的寫實版回來後換檔案路徑就好。
  art: {
    bg: 'assets/scenes/town/background.svg', counter: .293,
    hello: 'assets/scenes/town/mia-hello.svg', talk: 'assets/scenes/town/mia-talk.svg', think: 'assets/scenes/town/mia-think.svg', happy: 'assets/scenes/town/mia-happy.svg'
  },
  menu: TOWN_PLACES, board: townBoard,
  spell: 'excuse please thank straight corner block blocks street across from second first library station museum supermarket school office minutes walk turn left right where looking does take long',
  missions: ['說你要去哪裡', '聽懂怎麼走，問遠不遠', '換你幫忙指路'],
  again: {fix: {en: 'Almost! Try again.', zh: '差一點！再試一次。'}, unclear: {en: 'Sorry, could you say that again?', zh: '不好意思，可以再說一次嗎？'},
    model: {en: 'Say it with me.', zh: '跟我一起說。'}},
  end: {en: 'You did it! See you next time.', zh: '你做到了！下次見。'},
  served: () => [],
  first: 'dirAsk',
  next(turn, ctx, pending) {
    ctx.heard = null;
    if (turn === 'dirAsk') return 'dirWay';
    if (turn === 'dirWay') { ctx.route = ctx.place; return TOWN_EVENTS.find(id => pending.includes(id)) || TOWN_EVENTS[(ctx.visit - 1) % TOWN_EVENTS.length]; }
    if (TOWN_EVENTS.includes(turn)) return 'dirSee';
    if (turn === 'dirSee') return 'dirThanks';
    if (turn === 'dirThanks') {                                          // 換一個方向不同的地方，才是真的自己看地圖
      const me = townGoal(ctx), all = TOWN_PLACES.filter(p => p.side !== me.side || p.n !== me.n), far = all.filter(p => p.side !== me.side);
      ctx.help = far[(ctx.visit - 1) % far.length].id;
      ctx.route = '';
      return 'dirHelp';
    }
    if (turn === 'dirHelp') { ctx.route = ctx.help; return 'dirLand'; }
    return {dirLand: 'dirBye'}[turn] || null;
  },
  turns: {
    dirAsk: {
      mission: 0,
      ...sceneLines([['Hi, can I help you?', '嗨，需要幫忙嗎？'], ['Hello! Are you looking for a place?', '你好！你在找什麼地方嗎？'], ['Hi there! Where would you like to go today?', '嗨！你今天想去哪裡？']]),
      clue: '看地圖選一個地方，問「我要怎麼去…？」', frame: 'How can I ______ to the ______ ?',
      model: (ctx, t) => 'Excuse me, how can I get to the ' + townName(townOf(t || '') || TOWN_PLACES[0]) + '?',
      words: {...Object.fromEntries(TOWN_PLACES.map(p => [p.zh, townName(p)])), 車站: 'train station', 書店: 'bookstore', 不好意思: 'excuse me', 請問: 'excuse me', 怎麼去: 'How can I get to…?', 怎麼走: 'How can I get to…?', 在哪裡: 'Where is…?', 哪裡: 'where', 我在找: 'I’m looking for', 找: 'look for', 我想去: 'I’d like to go to', 去: 'go to'},
      asks: [
        {re: t => !townOf(t) && /^(?:yes|yeah|yep|sure|ok|okay|yes please|yes you can|please|yes i (?:am|do)|can you help me|help me|please help me|i need (?:some |your )?help)(?: please)?$/.test(t), en: 'Sure! Where would you like to go?', zh: '沒問題！你想去哪裡？'},
        {re: t => !townOf(t) && /\blost\b/.test(t), en: "Don't worry. I can help. Where would you like to go?", zh: '別擔心，我可以幫忙。你想去哪裡？'},
        {re: t => !townOf(t) && TOWN_LOST.test(t), en: "That's okay. Pick a place on the map. Where would you like to go?", zh: '沒關係。在地圖上選一個地方。你想去哪裡？'},
        {re: t => !townOf(t) && /^(?:no|nope)\b/.test(t), en: "Let's look at the map together. Which place would you like to visit?", zh: '我們一起看地圖。你想去哪個地方？'},
        {re: t => /\b(?:restroom|bathroom|toilet|washroom)\b/.test(t), en: 'The restroom is right behind me. Where would you like to go next?', zh: '洗手間就在我後面。接下來你想去哪裡？'},
        {re: /^(?:hi|hello|hey|good (?:morning|afternoon|evening)|excuse me)(?: mia| there)?$/, en: 'Hello! Where would you like to go?', zh: '你好！你想去哪裡？'}],
      fixes: [
        {id: 'how-to', re: /^(?:hi |hello |excuse me |sorry |please )*how to (?:get|go|walk)\b/, clue: '「怎麼去」要說成完整的問句，how 後面加 can I。', label: '問路：How can I get to…？'},
        {id: 'how-i', re: /^(?:hi |hello |excuse me |sorry )*how i (?:can|could|do|should|get|go)\b/, clue: '這是問句，can 要放在 I 的前面。', label: '問句順序：How can I…'},
        {id: 'how-can-ing', re: /\bcan i (?:going|getting|went|got|to go|to get)\b/, clue: 'can 後面的動詞用原來的樣子。', label: 'can＋原形動詞'},
        {id: 'ask-order', re: new RegExp('\\b(?:tell me|know) where is (?:the )?' + TOWN_ANY), clue: '前面已經是問句了，後面的 is 要移到最後面。', label: '間接問句：where the … is'},
        {id: 'where-is', re: new RegExp('^(?:hi |hello |excuse me |sorry )*where (?:the )?' + TOWN_ANY + '\\b(?! (?:is|are)\\b.*\\w)'), clue: 'where 後面少了一個動詞。', label: 'Where is the…？'},
        {id: 'where-order', re: new RegExp('^(?:hi |hello |excuse me |sorry )*where (?:the )?' + TOWN_ANY + ' is$'), clue: '直接問的時候，is 要放在 where 後面。', label: 'Where is the…？'},
        {id: 'looking-am', re: /\bi looking\b/, clue: '「正在找」前面少了一個 be 動詞。', label: 'I am looking for…'},
        {id: 'looking-for', re: new RegExp('\\blooking (?:the |a |at the |to the )?' + TOWN_ANY), clue: '「找」是 look 加一個小字，不是只有 look。', label: '尋找＝look for'},
        {id: 'want-go', re: /\b(?:want|like|need) go\b/, clue: '兩個動詞中間少了一個字。', label: 'want to／would like to＋動詞'},
        {id: 'i-like-go', re: /\bi like (?:to )?(?:go|get|visit)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label},
        {id: 'go-to', re: new RegExp('\\b(?:go|get) (?:the |a )?' + TOWN_ANY), clue: '「去某個地方」，動詞和地方中間少了一個小字。', label: 'get to／go to＋地方'},
        {id: 'the', re: /\b(?:to|is|for|visit|find) (?:library|train station|station|bank|museum|post ?office|park|super ?market|market)\b/, clue: '是地圖上「那一間」，地方前面少了一個字。', label: 'the＋地方'}
      ],
      off: {re: t => !townOf(t) && /\b(?:how (?:can|do|could|should) i|where (?:is|are|can)|i am looking for|i (?:want|need|would like)|i am going|is there)\b/.test(t) && t.split(' ').length > 3,
        en: "Sorry, that's not on our map. Please pick a place on the map. Where would you like to go?", zh: '抱歉，地圖上沒有那裡。請在地圖上選一個地方。你想去哪裡？'},
      ok: [{re: t => !!townOf(t) && !/\bnot\b/.test(t), set: (ctx, t) => { ctx.place = townOf(t).id; }}],
      us: [
        {re: /\bhow do i get to\b/, natural: true, zh: 'How do I get to…？很口語，美國人問路常這樣說。'},
        {re: /\bhow (?:can|could|should) i (?:get|go)\b/, en: ctx => 'How do I get to the ' + townName(townGoal(ctx)) + '?', zh: '你說得正確。美國人問路也常用 How do I get to…？'},
        {re: /\bis there\b/, en: ctx => 'How do I get to the ' + townName(townGoal(ctx)) + '?', zh: 'Is there 是問「有沒有」。想問怎麼走，用這句。'},
        {re: /\bwhere\b/, en: ctx => 'How do I get to the ' + townName(townGoal(ctx)) + '?', zh: 'Where 是問「在哪裡」。想問「怎麼走」，用這句。'},
        {re: /\bi am looking for\b/, natural: true, zh: 'I’m looking for… 很自然，問路常用。'},
        {re: /\bi want\b/, en: ctx => "I'm trying to get to the " + townName(townGoal(ctx)) + '.', zh: '比 I want 客氣。trying to get to 是「想辦法要去」。'},
        {re: t => new RegExp('^(?:the |to the |a )?' + TOWN_ANY + '(?: please)?$').test(t), en: ctx => 'How do I get to the ' + townName(townGoal(ctx)) + ', please?', zh: '只說地方也聽得懂。說成完整問句更有禮貌。'},
        {en: ctx => 'How do I get to the ' + townName(townGoal(ctx)) + '?', general: true, zh: '美國人問路常用 How do I get to…？'}
      ]
    },
    dirWay: {
      mission: 1,
      en: ctx => sceneTurnsBy(ctx, [['Sure! ', ' Can you say it back to me?'], ['The ' + townName(townGoal(ctx)) + "? That's easy! ", ' Now, can you tell me the way?'], ['No problem! ', ' Can you say that again for me?']]).join(townWay(townGoal(ctx))),
      zh: ctx => sceneTurnsBy(ctx, [['沒問題！', '你可以跟我說一次嗎？'], [townGoal(ctx).zh + '嗎？很簡單！', '現在，你可以告訴我怎麼走嗎？'], ['沒問題！', '你可以再說一次給我聽嗎？']]).join(townWayZh(townGoal(ctx))),
      clue: '說兩件事：直走幾個街區、在轉角往哪邊轉。', frame: 'Go straight for ______ , then turn ______ at the corner.', model: ctx => townWay(townGoal(ctx)),
      words: {直走: 'go straight', 走: 'go', 街區: 'block', 兩個: 'two', 一個: 'one', 轉角: 'at the corner', 路口: 'corner', 左轉: 'turn left', 右轉: 'turn right', 左邊: 'left', 右邊: 'right', 左: 'left', 右: 'right', 然後: 'then', 不知道: 'I don’t know.', 聽不懂: 'Could you say that again?'},
      asks: [
        {re: t => TOWN_REPEAT.test(t) || TOWN_LOST.test(t), en: ctx => 'No problem. ' + townWay(townGoal(ctx)) + ' Can you say it back to me?', zh: ctx => '沒問題。' + townWayZh(townGoal(ctx)) + '你可以跟我說一次嗎？'},
        {re: /\b(?:far|how long|how many minutes|long walk)\b/, en: ctx => "It's about a " + townWalk(townGoal(ctx)) + '-minute walk. Now, can you say the way back to me?', zh: ctx => '走路大約' + townWalkZh(townGoal(ctx)) + '分鐘。現在，你可以跟我說一次怎麼走嗎？'},
        {re: /^(?:yes|yeah|yep|sure|ok|okay|yes i can|got it|i got it|i see|i understand|thank you(?: so much| very much)?|thanks)(?: thank you| thanks)?$/, en: 'Great! Then tell me. Which way do you go?', zh: '太好了！那跟我說說看。你要往哪邊走？'},
        {re: (t, ctx) => { const c = townCheck(t, townGoal(ctx), {...ctx, told: true}); return c.kind === 'half' && c.need === 'side'; }, set: townKeep, en: 'Yes, go straight first. And then, do you turn left or right?', zh: '對，先直走。然後呢，要左轉還是右轉？'},
        {re: (t, ctx) => { const c = townCheck(t, townGoal(ctx), {...ctx, told: true}); return c.kind === 'half' && c.need === 'n'; }, set: townKeep, en: ctx => 'Yes, turn ' + townGoal(ctx).side + '. But how many blocks do you go first?', zh: ctx => '對，' + townSide[townGoal(ctx).side] + '轉。但是要先走幾個街區？'}
      ],
      fixes: [...TOWN_WAY_FIXES, ...townWrong(townGoal, ctx => 'Not quite. Listen again. ' + townWay(townGoal(ctx)), ctx => '不太對，再聽一次。' + townWayZh(townGoal(ctx)))],
      ok: [{re: (t, ctx) => townCheck(t, townGoal(ctx), {...ctx, told: true}).kind === 'ok', say: {en: "That's right!", zh: '沒錯！'}}],
      us: [
        {re: /\b(?:make|take) a (?:left|right)\b/, natural: true, zh: 'make／take a left 很口語，美國人也這樣說。'},
        {re: /\bgot it\b|\bso i\b/, natural: true, zh: '重複一次確認，這樣說很自然。'},
        {re: (t, ctx) => ctx.visit % 2 === 0, en: ctx => 'Got it. ' + (townGoal(ctx).n === 2 ? 'Two blocks' : 'One block') + ', then ' + townGoal(ctx).side + '.', zh: 'Got it 是「知道了」。確認路線時，可以短短說重點。'},
        {en: ctx => (townGoal(ctx).n === 2 ? 'Go two blocks' : 'Go one block') + ' and make a ' + townGoal(ctx).side + '.', zh: ctx => 'turn ' + townGoal(ctx).side + ' 也可以說 make a ' + townGoal(ctx).side + '，美國人常用。'}
      ]
    },
    dirCorner: {
      mission: 1, en: 'So, do you turn at the first corner or the second corner?', zh: '那麼，你是在第一個轉角還是第二個轉角轉彎？',
      clue: '看地圖上的路線，數一數經過幾個轉角。', frame: 'At the ______ corner.', model: ctx => 'At the ' + (townGoal(ctx).n === 2 ? 'second' : 'first') + ' corner.',
      words: {第一個: 'the first', 第二個: 'the second', 轉角: 'corner', 路口: 'corner', 不知道: 'I don’t know.'},
      asks: [
        {re: t => TOWN_LOST.test(t) || TOWN_REPEAT.test(t), en: ctx => "That's okay. You go straight for " + (townGoal(ctx).n === 2 ? 'two blocks' : 'one block') + '. So, the first corner or the second corner?', zh: ctx => '沒關係。你要直走' + (townGoal(ctx).n === 2 ? '兩' : '一') + '個街區。那麼，是第一個轉角還是第二個？'},
        {re: /^(?:yes|yeah|yep|no|nope|ok|okay)$/, en: 'Which corner, the first or the second?', zh: '哪一個轉角，第一個還是第二個？'}],
      fixes: [TOWN_WAY_FIXES[3], {...TOWN_WAY_FIXES[7], re: /\b(?:one|two|1|2) corner\b|\bcorner (?:one|two|1|2)\b/, clue: '「第幾個」要用排順序的字，看看米亞怎麼問。', label: '第一個 first／第二個 second'}, {...TOWN_WAY_FIXES[4], re: /\bat (?:first|second) corner\b/},
        {id: 'map-corner', map: true, re: (t, ctx) => { const m = [...t.replace(/\b(first|second|third) one\b/g, '$1').matchAll(/\b(first|second|third|one|two|1|2)\b/g)].map(x => ({first: 1, one: 1, 1: 1, second: 2, two: 2, 2: 2, third: 3}[x[1]])); return m.length && m.at(-1) !== townGoal(ctx).n ? m : null; },
          clue: '看地圖上的路線，從★開始數：在第幾個轉角轉彎？', label: '第一個 first／第二個 second', say: {en: 'Hmm, look at the map again. Is it the first corner or the second corner?', zh: '嗯，再看一次地圖。是第一個轉角還是第二個？'}}],
      ok: [{re: (t, ctx) => (townGoal(ctx).n === 2 ? /\b(?:second|two|2)\b/ : /\b(?:first|one|1)\b/).test(t), say: {en: 'Yes! Good listening.', zh: '對！你聽得很仔細。'}}],
      us: [
        {re: /\b(?:first|second) one\b/, natural: true, zh: '用 one 代替 corner，很自然。'},
        {re: /\bcorner\b/, en: ctx => 'The ' + (townGoal(ctx).n === 2 ? 'second' : 'first') + ' one.', zh: '前面說過 corner 了，可以用 one 代替。'},
        {en: ctx => 'The ' + (townGoal(ctx).n === 2 ? 'second' : 'first') + ' one.', general: true, zh: 'one 在這裡代替 corner，不用重複說。'}
      ]
    },
    dirHow: {
      mission: 1, en: 'Would you like to walk or take the bus?', zh: '你想走路還是搭公車？',
      clue: '選一個，用 I’d like to 開頭。', frame: 'I’d like to ______ .', model: (ctx, t) => (/\bbus\b/.test(t || '') ? 'I’d like to take the bus.' : 'I’d like to walk.'),
      words: {走路: 'walk', 用走的: 'walk', 走: 'walk', 公車: 'the bus', 搭公車: 'take the bus', 坐公車: 'take the bus', 我想: 'I’d like to', 騎腳踏車: 'ride a bike', 腳踏車: 'bike', 不知道: 'I’m not sure.'},
      asks: [
        {re: /\b(?:far|how long|how many minutes|long walk)\b/, en: ctx => "It's only a " + townWalk(townGoal(ctx)) + '-minute walk. So, walk or take the bus?', zh: ctx => '走路只要' + townWalkZh(townGoal(ctx)) + '分鐘。那麼，走路還是搭公車？'},
        {re: /^(?:yes|yeah|yep|sure|ok|okay|yes please|no|nope|no thank you|no thanks)$/, en: 'Which one, walk or take the bus?', zh: '哪一個，走路還是搭公車？'},
        {re: t => TOWN_LOST.test(t), en: "It's not far, so walking is a good idea. What would you like to do?", zh: '不遠，走路是好主意。你想怎麼去？'}],
      fixes: [
        {id: 'by-walk', re: /\bby (?:walk|walking|foot|feet)\b/, clue: '走路不用 by，直接用動詞就好。', label: '走路去＝walk'},
        {id: 'by-the-bus', re: /\bby (?:the|a) bus\b/, clue: 'by 後面直接接交通工具，中間不用加字。', label: '搭公車＝by bus／take the bus'},
        {id: 'take-bus', re: /\btake bus\b/, clue: 'bus 前面少了一個字，看看米亞怎麼說。', label: 'take the bus'},
        {id: 'sit-bus', re: /\bsit (?:the |on the |in the )?bus\b/, clue: '「搭」公車不是 sit，看看米亞用哪個動詞。', label: '搭公車＝take the bus'},
        {id: 'would-like', re: /\bi like (?:to )?(?:walk|walking|take|go)\b/, clue: SCENE_FIX_WOULD.clue, label: SCENE_FIX_WOULD.label},
        {id: 'like-walk', re: /\b(?:like|want|love) (?:walk|take|go|ride)\b/, clue: '兩個動詞中間少了一個字，看看米亞怎麼問。', label: 'would like to＋動詞'},
        {id: 'to-ing', re: /\bto (?:walking|taking|going|riding)\b|\bwill (?:walking|taking|going)\b/, clue: '這裡的動詞用原來的樣子。', label: 'to／will＋原形動詞'},
        {id: 'am-verb', re: /\bi am (?:walk|take|go)\b/, clue: '兩個動詞擠在一起了，拿掉 am。', label: '一句話只留一個動詞'}
      ],
      ok: [
        {re: t => /\bbus\b/.test(t) && !/\b(?:walk|walking|not (?:want to )?take)\b/.test(t), say: {en: 'Okay! The bus stop is right over there.', zh: '好的！公車站牌就在那裡。'}},
        {re: /\b(?:bike|bicycle|taxi|car|run|scooter|mrt|train)\b/, say: {en: 'Okay! Please be safe.', zh: '好的！請注意安全。'}},
        {re: /\b(?:walk|walking|foot)\b/, say: {en: "Good idea! It's a nice day for a walk.", zh: '好主意！今天很適合走走。'}}
      ],
      us: [
        {re: /\bi (?:will|think i will) (?:just )?(?:walk|take)\b/, natural: true, zh: '當場決定用 I’ll，很自然。'},
        {re: /\b(?:bike|bicycle|taxi|car|run|scooter|mrt|train)\b/, none: true},
        {re: t => /\bbus\b/.test(t) && !/\bwalk/.test(t), en: "I'll take the bus.", zh: '當場決定要做什麼，常用 I’ll 開頭。'},
        {en: "I'll just walk, thanks.", zh: 'I’ll 是當場決定。just 在這裡是「就用走的」。'}
      ]
    },
    dirFirst: {
      mission: 1, en: 'By the way, is this your first time in our town?', zh: '對了，這是你第一次來我們小鎮嗎？',
      clue: '米亞問 Is this…？，回答用 it is。', frame: 'Yes, it ______ .／No, it ______ .', model: (ctx, t) => (/\b(?:no|not)\b/.test(t || '') ? 'No, it isn’t.' : 'Yes, it is.'),
      words: {是: 'Yes, it is.', 對: 'Yes, it is.', 不是: 'No, it isn’t.', 第一次: 'my first time', 來過: 'I have been here before.', 以前: 'before', 兩次: 'twice'},
      fixes: [
        sceneShortFix('answer-is', 'do|did|am|have|does|was|would|can', '米亞問 Is this…？，回答也用 is。', 'Is this…？ 用 it is 回答'),
        {id: 'this-is', re: /^(?:yes|yeah) this is$|^no this is not$/, clue: '短答不重複 this，換成另一個字。', label: 'Yes, it is.'},
        {id: 'one-time', re: /\b(?:first|one) times\b|\bmy one time\b/, clue: '「第一次」的 time 不用加 s，前面用排順序的字。', label: '第一次＝first time'},
        {id: 'been', re: /\bi have (?:be|come|go|went|came)\b/, clue: 'have 後面的動詞，要用過去分詞。', label: 'have＋過去分詞', full: '「來過」用 been：I have been here before.'},
        SCENE_FIX_HAVE_PAST
      ],
      ok: [
        {re: /\blive\b/, say: {en: "Oh, then we're neighbors!", zh: '喔，那我們是鄰居呢！'}},
        {re: /^(?:no|nope|not)\b|\bnot\b|\bbefore\b|\b(?:second|third|twice|many times|last (?:week|month|year|time))\b/, say: {en: 'Welcome back, then!', zh: '那歡迎你再來！'}},
        {re: /^(?:yes|yeah|yep|sure|of course)\b|\bit is\b|\bfirst time\b/, say: {en: 'Welcome! I hope you like it here.', zh: '歡迎！希望你喜歡這裡。'}}
      ],
      us: [
        {re: /\blive\b/, none: true},
        {re: /\bfirst time\b|\bbeen here\b/, natural: true, zh: '多說一點，聊天很自然。'},
        {re: /^(?:no|nope|not)\b|\bnot\b|\bbefore\b|\btwice\b/, en: "No, I've been here before.", zh: '「我以前來過」。比只說 No 更好聊。'},
        {en: "Yeah, it's my first time here.", zh: 'Yeah 是 Yes 的口語，再補一句更好聊。'}
      ]
    },
    dirSee: {
      mission: 1,
      en: ctx => sceneTurnsBy(ctx, ["You'll see the " + townName(townGoal(ctx)) + ' across from the ' + townName(townPair(townGoal(ctx))) + '. Do you have any questions?',
        'The ' + townName(townGoal(ctx)) + ' is across from the ' + townName(townPair(townGoal(ctx))) + '. Is there anything else you want to know?']),
      zh: ctx => sceneTurnsBy(ctx, ['你會看到' + townGoal(ctx).zh + '就在' + townPair(townGoal(ctx)).zh + '對面。你有問題要問嗎？', townGoal(ctx).zh + '在' + townPair(townGoal(ctx)).zh + '對面。你還有什麼想知道的嗎？']),
      clue: ctx => (ctx.visit % 2 ? '問問看：離這裡遠嗎？' : '問問看：走路要多久？'), frame: ctx => (ctx.visit % 2 ? 'Is it ______ from here?' : 'How long does it ______ to walk there?'), model: ctx => (ctx.visit % 2 ? 'Is it far from here?' : 'How long does it take to walk there?'),
      words: {遠嗎: 'Is it far?', 遠: 'far', 離這裡: 'from here', 多久: 'How long', 要多久: 'How long does it take', 走路: 'walk', 幾分鐘: 'How many minutes', 分鐘: 'minutes', 沒有: 'No, thank you.', 沒有問題: 'No, thank you.', 對面: 'across from', 知道了: 'Got it.'},
      asks: [
        {re: /^(?:yes|yeah|yep|sure|yes (?:i do|please|there is)|i have (?:a|one|some) questions?|yes i have (?:a|one|some) questions?)$/, en: 'Sure! What would you like to know?', zh: '沒問題！你想知道什麼？'},
        {re: t => TOWN_REPEAT.test(t), en: ctx => 'It is across from the ' + townName(townPair(townGoal(ctx))) + '. Do you have any questions?', zh: ctx => '它在' + townPair(townGoal(ctx)).zh + '對面。你有問題要問嗎？'},
        {re: t => TOWN_LOST.test(t) || /\bwhat (?:is|does) across\b/.test(t), en: 'Look at the map. They are on two sides of the same street. Do you have any questions?', zh: '看地圖，它們在同一條街的兩邊。你有問題要問嗎？'}],
      fixes: [
        {id: 'far-is', re: /^(?:excuse me )?(?:is|does it|it) far\b/, clue: '「它很遠嗎？」是問句，用 is 開頭，後面還要有 it。', label: 'Is it far…？'},
        {id: 'far-order', re: /\bhow far it is\b|^how long it (?:takes?|is)\b/, clue: '這是直接問句，be 動詞或助動詞要放在 it 前面。', label: '問句順序：How long does it take…'},
        {id: 'does-takes', re: /\bdoes it (?:takes|took|taking)\b|\bdo it take\b|\blong is it take\b/, clue: '用 does 來問，後面的動詞用原來的樣子。', label: 'does it＋原形動詞'},
        {id: 'long-time', re: /\bhow (?:much|many) time\b.*|\bhow many minute\b/, clue: '問「多久」，用 how long 開頭。', label: '多久＝how long'},
        {id: 'far-to', re: /\bfar (?:to|of|with) here\b|\bfar here\b/, clue: '「離」這裡，far 後面的小字要換一個。', label: 'far from…'},
        {id: 'question-s', re: /\b(?:any|some|two|three) question\b/, clue: '可能不只一個，question 的字尾要多一個字母。', label: 'any／some＋複數名詞'},
        {id: 'across', re: new RegExp('\\b(?:cross from|across (?:of|to|with|the)) (?:the )?' + TOWN_ANY), clue: '「在…對面」有兩個字，看看米亞怎麼說。', label: '在…對面＝across from'}
      ],
      ok: [
        {re: /\bhow far\b|\bhow many (?:blocks|streets)\b/, say: {en: ctx => 'About ' + (townGoal(ctx).n === 2 ? 'two blocks' : 'one block') + ". It's a " + townWalk(townGoal(ctx)) + '-minute walk.', zh: ctx => '大約' + (townGoal(ctx).n === 2 ? '兩' : '一') + '個街區，走路' + townWalkZh(townGoal(ctx)) + '分鐘。'}},
        {re: /\b(?:how long|how many minutes|long walk|long time)\b/, say: {en: ctx => 'It takes about ' + townWalk(townGoal(ctx)) + ' minutes to walk there.', zh: ctx => '走過去大約' + townWalkZh(townGoal(ctx)) + '分鐘。'}},
        {re: /\bis (?:it|the \w+(?: \w+)?) (?:very |too |so |really )?(?:near|close)\b/, say: {en: ctx => "Yes, it's about a " + townWalk(townGoal(ctx)) + '-minute walk.', zh: ctx => '對，走路大約' + townWalkZh(townGoal(ctx)) + '分鐘。'}},
        {re: /\bfar\b/, say: {en: ctx => "It's not far. It's about a " + townWalk(townGoal(ctx)) + '-minute walk.', zh: ctx => '不遠，走路大約' + townWalkZh(townGoal(ctx)) + '分鐘。'}},
        {re: /\bopen|\bclose[sd]?\b/, say: {en: "Yes, it's open now. It closes at five.", zh: '現在有開，五點關門。'}},
        {re: /\bbus\b/, say: {en: ctx => 'There is a bus, but it is only a ' + townWalk(townGoal(ctx)) + '-minute walk.', zh: ctx => '有公車，不過走路只要' + townWalkZh(townGoal(ctx)) + '分鐘。'}},
        {re: /^(?:no|nope|nothing|not really)\b|\b(?:got it|i see|i understand|thanks?|that is all|across from)\b|^(?:ok|okay)\b/, say: {en: ctx => "Good! It's not far, about a " + townWalk(townGoal(ctx)) + '-minute walk.', zh: ctx => '很好！不遠，走路大約' + townWalkZh(townGoal(ctx)) + '分鐘。'}}
      ],
      open: t => /^(?:what|where|when|who|which|why|how|is|are|can|could|do|does|should|may|will)\b/.test(t),
      openSay: {en: "Good question! I'm not sure, but they can help you there.", zh: '好問題！我不太確定，到那裡可以問他們。'},
      us: [
        {re: /\bhow long\b|\blong walk\b/, natural: true, zh: '這樣問很自然，美國人也這樣說。'},
        {re: /\bhow far\b/, natural: true, zh: 'How far is it？很自然，美國人也這樣說。'},
        {re: /\bfar\b|\bnear\b|\bclose\b/, en: 'Is it a long walk?', zh: '你問得正確。用走的時候，也可以問「要走很久嗎」。'},
        {re: /\bgot it\b|\bi am good\b/, natural: true, zh: '這樣說很口語，美國人也這樣說。'},
        {re: /^(?:no|nope|nothing|not really)\b/, en: "No, I'm good. Thanks!", zh: 'I’m good 在這裡是「不用了，沒問題」。'},
        {en: 'Is it a long walk?', general: true, zh: '想知道遠不遠，可以問「要走很久嗎」。'}
      ]
    },
    dirThanks: {
      mission: 1, ...sceneLines([['Is everything clear now?', '現在都清楚了嗎？'], ['Do you know the way now?', '現在你知道怎麼走了嗎？']]),
      clue: '回答清楚了，再謝謝米亞。', frame: 'Yes, ______ you so much.', model: 'Yes, thank you so much.',
      words: {清楚: 'clear', 知道了: 'Got it.', 知道: 'I know the way.', 謝謝: 'thank you', 非常謝謝: 'thank you so much', 幫忙: 'help', 是: 'yes', 對: 'yes', 還不清楚: 'Not really.', 不清楚: 'Not really.'},
      asks: [
        {re: t => TOWN_REPEAT.test(t) || TOWN_LOST.test(t) || /^(?:no|nope|not (?:really|yet|now))\b/.test(t), en: ctx => 'No problem. ' + townWay(townGoal(ctx)) + ' Is it clear now?', zh: ctx => '沒問題。' + townWayZh(townGoal(ctx)) + '現在清楚了嗎？'},
        {re: /\b(?:far|how long|how many minutes)\b/, en: ctx => "It's only a " + townWalk(townGoal(ctx)) + '-minute walk. Is everything clear now?', zh: ctx => '走路只要' + townWalkZh(townGoal(ctx)) + '分鐘。現在都清楚了嗎？'}],
      fixes: [
        {id: 'thanks-you', re: /\bthanks you\b(?! too)|\bthank(?: so much| very much)?$|\bthank for\b/, clue: '「謝謝」是 thank you 或 thanks，兩個不要混在一起。', label: 'thank you／thanks'},
        {id: 'for-help-me', re: /\bfor (?:help|helped) me\b|\bfor you help\b/, clue: 'for 後面接名詞，或動詞加 ing。', label: 'for your help／for helping me'},
        {id: 'answer-short', re: /^(?:yes|no) (?:it|everything) (?:does|do|has|was)(?: not)?$/, clue: '米亞用 is 問，回答也用 is。', label: '用 is 問，用 is 回答', when: ctx => ctx.visit % 2 === 1},
        {id: 'answer-do', re: /^(?:yes|no) i (?:am|have|did|can)(?: not)?$/, clue: '米亞問 Do you…？，回答也用 do。', label: 'Do you…？ 用 do 回答', when: ctx => ctx.visit % 2 === 0}
      ],
      ok: [
        {re: /\bthanks?\b/, say: {en: "You're welcome!", zh: '不客氣！'}},
        {re: /^(?:yes|yeah|yep|sure|ok|okay|of course)\b|\b(?:clear|got it|i know|i see|understand|great|perfect|close)\b/, say: {en: 'Great!', zh: '太好了！'}}
      ],
      us: [
        {re: /\bthank you so much\b|\bthanks so much\b|\bfor (?:your help|helping)\b|\bthanks a lot\b/, natural: true, zh: '這樣道謝很自然，美國人也這樣說。'},
        {re: /\bthanks?\b/, en: 'Thanks so much for your help!', zh: '加上 for your help，說出謝什麼，更有誠意。'},
        {en: 'Got it. Thanks for your help!', zh: 'Got it 是「知道了」。問完路，記得說謝謝。'}
      ]
    },
    dirHelp: {
      mission: 2,
      en: ctx => sceneTurnsBy(ctx, ["Now it's your turn to help! A woman is looking for the " + townName(townHelp(ctx)) + '. How can she get there?',
        'Can you help someone now? A boy wants to go to the ' + townName(townHelp(ctx)) + '. How can he get there?',
        'Oh, a family needs your help! They are looking for the ' + townName(townHelp(ctx)) + '. How can they get there?']),
      zh: ctx => sceneTurnsBy(ctx, ['現在換你幫忙了！有一位女士在找' + townHelp(ctx).zh + '。她要怎麼去？', '你現在可以幫忙別人嗎？有個男孩想去' + townHelp(ctx).zh + '。他要怎麼去？', '喔，有一家人需要你幫忙！他們在找' + townHelp(ctx).zh + '。他們要怎麼去？']),
      clue: ctx => '從★出發看地圖：直走幾個街區？在轉角往哪邊轉，才會到' + townHelp(ctx).zh + '？', frame: 'Go ______ for ______ , then turn ______ at the corner.', model: ctx => townWay(townHelp(ctx)),
      words: {直走: 'go straight', 走: 'go', 街區: 'block', 兩個: 'two', 一個: 'one', 轉角: 'at the corner', 路口: 'corner', 左轉: 'turn left', 右轉: 'turn right', 左邊: 'left', 右邊: 'right', 左: 'left', 右: 'right', 然後: 'then', 對面: 'across from', 第一個: 'the first', 第二個: 'the second', 不知道: 'I don’t know.'},
      asks: [
        {re: t => TOWN_LOST.test(t), en: "That's okay. Let's look at the map. Start at the star and go straight. How many blocks is it?", zh: '沒關係，我們一起看地圖。從星星出發直走。要走幾個街區？'},
        {re: t => TOWN_REPEAT.test(t), en: ctx => 'How can we get to the ' + townName(townHelp(ctx)) + '? Look at the map.', zh: ctx => '要怎麼去' + townHelp(ctx).zh + '？看看地圖。'},
        {re: /^(?:yes|yeah|yep|sure|ok|okay|yes i can|of course|no problem)$/, en: 'Thank you! Look at the map. Which way is it?', zh: '謝謝你！看看地圖。要往哪邊走？'},
        {re: (t, ctx) => townCheck(t, townHelp(ctx), ctx).kind === 'none' && /\b(?:walk|bus|taxi)\b/.test(t), en: 'Okay! But which way? Look at the map.', zh: '好！但是要往哪邊走？看看地圖。'},
        {re: (t, ctx) => { const c = townCheck(t, townHelp(ctx), ctx); return c.kind === 'half' && c.need === 'side'; }, set: townKeep, en: ctx => 'Okay, go straight first. And then, left or right?', zh: '好，先直走。然後呢，左邊還是右邊？'},
        {re: (t, ctx) => { const c = townCheck(t, townHelp(ctx), ctx); return c.kind === 'half' && c.need === 'n'; }, set: townKeep, en: ctx => 'Okay, turn ' + townHelp(ctx).side + '. But at which corner, the first or the second?', zh: ctx => '好，' + townSide[townHelp(ctx).side] + '轉。但是在哪個轉角，第一個還是第二個？'}
      ],
      fixes: [...TOWN_WAY_FIXES, ...townWrong(townHelp,
        (ctx, c) => { const p = townLead(ctx, c); return p ? 'Hmm, that way goes to the ' + townName(p) + '. Look at the map again.' : c?.bad === 'order' ? 'Wait, what comes first? Look at the map again.' : "Hmm, I don't think so. Look at the map again."; },
        (ctx, c) => { const p = townLead(ctx, c); return p ? '嗯，那條路是去' + p.zh + '喔。再看一次地圖。' : c?.bad === 'order' ? '等等，先做哪一個？再看一次地圖。' : '嗯，好像不對喔。再看一次地圖。'; })],
      ok: [{re: (t, ctx) => townCheck(t, townHelp(ctx), ctx).kind === 'ok', say: {en: 'Great directions!', zh: '你指路指得真好！'}}],
      us: [
        {re: /\b(?:make|take) a (?:left|right)\b|\bcan not miss it\b/, natural: true, zh: '指路這樣說很口語，美國人也這樣說。'},
        {re: (t, ctx) => ctx.visit % 2 === 1, en: ctx => 'Turn ' + townHelp(ctx).side + " at the corner. You can't miss it!", zh: 'You can’t miss it 是「一定看得到」，指路最後常加這句。'},
        {en: ctx => (townHelp(ctx).n === 2 ? 'Go two blocks' : 'Go one block') + ' and make a ' + townHelp(ctx).side + '.', zh: ctx => 'turn ' + townHelp(ctx).side + ' 也可以說 make a ' + townHelp(ctx).side + '，美國人常用。'}
      ]
    },
    dirLand: {
      mission: 2, ...sceneLines([['And what is it across from?', '那它在什麼地方的對面？'], ["And what's across the street from it?", '那它的對街是什麼？']]),
      clue: '看地圖，隔著馬路是哪裡？「在…對面」用 across from。', frame: 'It’s ______ ______ the ______ .', model: ctx => 'It’s across from the ' + townName(townPair(townHelp(ctx))) + '.',
      words: {...Object.fromEntries(TOWN_PLACES.map(p => [p.zh, townName(p)])), 車站: 'train station', 對面: 'across from', 在: 'It’s', 旁邊: 'next to', 附近: 'near', 不知道: 'I don’t know.'},
      asks: [
        {re: t => TOWN_LOST.test(t) || TOWN_REPEAT.test(t), en: ctx => 'Find the ' + townName(townHelp(ctx)) + ' on the map. What is on the other side of the street?', zh: ctx => '在地圖上找到' + townHelp(ctx).zh + '。馬路的另一邊是什麼？'},
        {re: /^(?:yes|yeah|yep|no|nope|ok|okay)$/, en: 'What place is it across from?', zh: '它在哪個地方的對面？'}],
      fixes: [
        {id: 'map-land', map: true, re: (t, ctx) => { const h = townHelp(ctx), all = TOWN_PLACES.filter(p => p !== h && p.re.test(t)); return all.length && !all.includes(townPair(h)) ? all : t && townOf(t) === h && !all.length ? [h] : null; },
          clue: '看地圖，找同一條街、隔著馬路的那一個。', label: '在…對面＝across from', say: {en: 'Hmm, look at the map again. What is on the other side of the street?', zh: '嗯，再看一次地圖。馬路的另一邊是什麼？'}},
        {id: 'cross-from', re: new RegExp('\\b(?:cross|acrosses|crossed) (?:from )?(?:the )?' + TOWN_ANY), clue: 'cross 是「穿越」。「在對面」前面要多一個字母。', label: '在…對面＝across from'},
        {id: 'across-of', re: new RegExp('\\bacross (?:of |to |with |at )?(?:the )?' + TOWN_ANY), clue: '「在…對面」是兩個字，看看米亞怎麼問，最後一個字是什麼？', label: '在…對面＝across from'},
        {id: 'next-to', re: /\b(?:next to|beside|behind)\b/, clue: '它們隔著一條馬路，不是在旁邊。', label: '在…對面＝across from'},
        {id: 'it-is', re: /^it across\b/, clue: '這句少了動詞。', label: 'It is across from…'},
        {id: 'the', re: /\bfrom (?:library|train station|station|bank|museum|post ?office|park|super ?market|market)\b/, clue: '是地圖上「那一間」，地方前面少了一個字。', label: 'the＋地方'}
      ],
      ok: [{re: (t, ctx) => townPair(townHelp(ctx)).re.test(t), say: ctx => ({1: {en: 'Perfect! They can find it now.', zh: '太好了！這樣就找得到了。'}, 0: {en: 'Yes! Now they know the way.', zh: '對！現在他們知道怎麼走了。'}}[ctx.visit % 2])}],
      us: [
        {re: /\bright across from\b|\bacross the street\b/, natural: true, zh: '這樣說很自然，美國人也這樣說。'},
        {re: /\bacross from\b/, en: ctx => "It's right across from the " + townName(townPair(townHelp(ctx))) + '.', zh: 'right 在這裡是「正好」，正對面的意思。'},
        {en: ctx => "It's right across from the " + townName(townPair(townHelp(ctx))) + '.', zh: '說出「在正對面」，別人更好找。right 在這裡是「正好」。'}
      ]
    },
    dirBye: {
      mission: 2, ...sceneLines([['Thank you for your help! Be careful when you cross the street. Have a nice day!', '謝謝你幫忙！過馬路要小心。祝你有美好的一天！'], ['You are a great helper! Be careful on your way. Have a good day!', '你真會幫忙！路上小心。祝你今天愉快！']]),
      clue: '謝謝她，也祝她今天愉快。', frame: 'Thank you. Have a ______ ______ !', model: 'Thank you. Have a nice day!',
      words: {謝謝: 'thank you', 再見: 'goodbye', 你也是: 'You too!', 我會: 'I will.', 小心: 'be careful', 不客氣: 'You’re welcome.', 祝你: 'Have a nice day!'},
      fixes: [
        {id: 'will-careful', re: /\bi (?:will|am) careful\b(?<!am careful)/, clue: 'careful 是形容詞，will 後面少了一個動詞。', label: 'I will be careful.'},
        {id: 'nice-day', re: /\bhave (?:nice|good|great) day\b/, clue: '「一天」，nice 前面少了一個字。', label: 'Have a nice day!'},
        {id: 'has', re: /\bhas a (?:nice|good|great) day\b/, clue: '祝福的話用動詞原來的樣子。', label: 'Have a nice day!'},
        {id: 'you-to', typed: true, re: /\byou to$/, clue: '「也」這個字，字尾還要多一個字母。', label: '你也是＝You too'},
        {id: 'thanks-you', re: /\bthanks you\b(?! too)|\bthank$/, clue: '「謝謝」是 thank you 或 thanks，兩個不要混在一起。', label: 'thank you／thanks'}
      ],
      ok: [{re: /\b(?:thanks?|too|bye|goodbye|see you|will|welcome|okay|ok|careful|have a|day|pleasure|no problem|yes)\b/}],
      us: [
        {re: /\byou too\b/, natural: true, zh: '聽到祝福回 You too，很自然。'},
        {re: /\bsee you\b/, natural: true, zh: 'See you 很口語，美國人也這樣說。'},
        {re: /\bhave a\b/, en: 'Thanks, you too!', zh: '對方先祝你了，回「你也是」就好，更口語。'},
        {en: 'Thanks, you too!', zh: '對方祝你有美好的一天，可以回「你也是」。'}
      ]
    }
  },
  // 這個場景自己的字義（先看這裡，再看共用的 SCENE_GLOSS）。
  gloss: {"let's": '我們來…吧（let us）', walking: '走路（walk）', there: '那裡；There is＝有', be: '是；be careful＝要小心', right: '右邊；正好、對的', left: '左邊', straight: '直直地；go straight＝直走', turn: '轉彎；your turn＝輪到你', block: '街區（兩個路口之間的一段路）', blocks: '街區（block 的複數）', corner: '轉角、路口', cross: '穿越；cross the street＝過馬路', across: '在對面；across from＝在…對面',
    from: '從；across from＝在…對面', street: '街道', way: '路、方向；by the way＝對了', by: 'by the way＝對了', back: '回來；say it back＝重複說一次', at: '在（某一點）', on: '在…上面', bank: '銀行', library: '圖書館', train: '火車', station: '車站', post: '郵政；post office＝郵局', office: '辦公室；post office＝郵局',
    museum: '博物館', park: '公園', supermarket: '超市', first: '第一', second: '第二', far: '遠的', long: '長的、久的；how long＝多久', walk: '走路；步行的路程', bus: '公車', take: '搭乘；花（時間）；take the bus＝搭公車', takes: '花（時間）（take）', get: '到達；get to＝到…去', stop: '站；bus stop＝公車站牌', clear: '清楚的', everything: '每件事',
    looking: '尋找；looking for＝正在找', pick: '選', map: '地圖', place: '地方', easy: '簡單的', woman: '女士', boy: '男孩', she: '她', he: '他', family: '一家人', needs: '需要（need）', wants: '想要（want）', someone: '某個人', directions: '指路的說明（direction）', careful: '小心的', helper: '幫手', town: '小鎮', perfect: '完美的', miss: '錯過；You can’t miss it＝一定看得到',
    "can't": '不能（can not）', "don't": '不（do not）', "you'll": '你會（you will）', "what's": '什麼是（what is）', "we're": '我們是（we are）', trying: '試著（try）', make: '做；make a left＝左轉', got: 'Got it＝知道了', way: '路、方向；by the way＝對了', quite: '相當；Not quite＝不太對', hope: '希望', neighbors: '鄰居', only: '只有', about: '大約', open: '開著的', closes: '關門（close）', sides: '邊（side）', side: '邊', other: '另一個', same: '同一個',
    behind: '在…後面', restroom: '洗手間', worry: '擔心', visit: '拜訪、參觀', together: '一起', which: '哪一個', where: '哪裡', listening: '聽（listen）', listen: '聽', idea: '主意', safe: '安全的', over: 'over there＝在那裡', hmm: '嗯…', think: '想、覺得', wait: '等一下', comes: '來（come）；comes first＝先做', start: '開始、出發', star: '星星（地圖上你的位置）', tell: '告訴', find: '找到', know: '知道', else: '其他的', question: '問題', questions: '問題', any: '任何', no: '不；No problem＝沒問題', good: '好的；I’m good＝不用了、沒問題', just: '就、只是', then: '然後', mia: '米亞（人名）', day: '天、日子', they: '他們', them: '他們', their: '他們的', our: '我們的', someone: '某個人', want: '想要', these: '這些', "isn't": '不是（is not）', "how's": '如何（how is）', much: '很多；so much＝非常', trip: '旅程', help: '幫忙', goes: '去、通往（go）', time: '次、時間；first time＝第一次', been: '去過、來過（be）', before: '以前', yeah: '是啊（Yes 的口語）', minute: '分鐘', minutes: '分鐘', three: '三', five: '五', problem: '問題；No problem＝沒問題', like: '喜歡；would like＝想要', now: '現在', so: '那麼、所以；so much＝非常', nice: '很好的、美好的', but: '但是', for: '為了；for two blocks＝走兩個街區', in: '在…裡', i: '我', one: '一；代替前面說過的東西', two: '二', go: '走、去', is: '是', are: '是', it: '它', to: '到、去', me: '我', my: '我的', you: '你', your: '你的'}
});
