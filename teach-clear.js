'use strict';
// 2026-12-02 答錯教學說明補強（家長要求「答錯後的教學說明要清楚」）。
// 原則：每題有「為什麼是這個答案」的一句話、一句容易記的口訣、一個短例句。
// 1. 原卷題原本只有「本題考點：…本題選「X」」的通用說明（87 題）與 Unit 30 三題，改成逐題說明。
// 2. 沒有老師卡的文法題：依題目內容對到既有老師卡；題目池題目用自己的 helper（口訣＋例句）。
// 3. 單字答錯：多給「你選的字是什麼意思」、拼字差在哪、拆音節與例句。
// 4. 閱讀答錯：依題型給解題方法（細節、主旨、推論、指涉…）。

// ---- 1. 逐題說明：[說明, 老師卡 key（空字串＝用下面的口訣／例句）, 口訣, 例句]
const TEACH_FIX_SOURCES = {
  S1: '1SMA2xG-aSmMdjFPwnpMqs8-s1776BqXf', S2: '1ypy8Lt_IjJ4J7JdRgeBFFY4E82hRhOZV',
  S3: '1CSj-GhHcfb5rdDXE9EQKgkoiec8pcygE', S4: '162UpWP_3wzHnr5AFemXMauTfsD2YJ77x'
};
const TF_IT = ['', 'It 先當替身站前面，真正的主詞是後面的 to＋原形。', 'It is important to drink water.'];
const TF_IMP = ['', '沒有主詞、叫人去做：原形動詞開頭。「…, and」＝就會；「…, or」＝否則。', 'Hurry up, or you will be late.'];
const TF_STOP = ['', 'stop＋V-ing＝停掉正在做的事；stop＋to＋原形＝停下來去做另一件事。', 'Stop talking! / He stopped to drink some water.'];
const TF_CAN_WAIT = ['', 'be good at（介系詞）＋V-ing；can’t wait to＋原形（等不及要…）。', 'I am good at singing. I can’t wait to see you.'];
const TF_PAST_PROG = ['', '過去某一刻「正在做」：was／were＋V-ing。', 'I was reading when Mom came home.'];
const TF_ASK_NOT = ['request'];
const TEACH_FIXES = {
  'S1:1': ['句首當主詞的是「玩水這件事」，動作要變成名詞，用 V-ing：Playing in the water。', 'learned-gerund'],
  'S1:2': ['It is＋（某人的）dream／important＋to＋原形：It 先代替後面的 to join the team。', ...TF_IT],
  'S1:3': ['enjoy 後面接 V-ing：Kevin enjoyed collecting toy cars。', 'learned-gerund'],
  'S1:4': ['about 是介系詞，介系詞後面的動作用 V-ing：thinking about taking a trip。', 'learned-gerund'],
  'S1:5': ['句意是「她需要少吃，不然瘦不下來」。need to＋原形；enjoy、keep、practice 後面要接 V-ing，不能接 to eat。', '', 'need／want／plan 接 to＋原形；enjoy／keep／practice 接 V-ing。', 'I need to sleep. / I enjoy sleeping.'],
  'S1:6': ['love to＋原形；and 後面的第二個動作和第一個對齊，to 可以省略：to do…and (to) listen。', '', 'and 前後的動作要長得一樣。', 'I like to read and (to) draw.'],
  'S1:7': ['getting up early 當主詞，是「一件事」，用 Is；have trouble＋V-ing＝做…有困難。', '', '動名詞當主詞算單數；have trouble＋V-ing。', 'Swimming is fun. / I have trouble sleeping.'],
  'S1:8': ['be good at 的 at 是介系詞，後面用 dancing；can’t wait to＋原形：can’t wait to watch。', ...TF_CAN_WAIT],
  'S1:9': ['找錯的：plan、want、would like 後面都接 to play；enjoy 要接 playing，所以 enjoys to play 是錯的。', '', 'enjoy 後面只接 V-ing。', 'I enjoy playing tennis.'],
  'S1:10': ['後句說「何不計畫當廚師」，和廚師有關的有趣活動是 Cooking。', '', '選擇題先找上下文線索：chef → cooking。', 'Painting is fun, so why not be an artist?'],
  'S1:11': ['like 後面接 to＋原形或 V-ing 都可以；選項裡只有 to make 寫法正確。', '', 'like／love／hate／begin 後面兩種都可以。', 'I like to swim. = I like swimming.'],
  'S1:12': ['keep＋V-ing（一直做）；practice 也接 V-ing，所以是 kept practicing swimming。', 'learned-gerund'],
  'S1:13': ['ask＋人＋to＋原形；叫人「不要」做，not 放在 to 前面：asked my brother not to drink。', ...TF_ASK_NOT],
  'S1:14': ['It is important to＋原形：It 代替後面的 to have enough vegetables。', ...TF_IT],
  'S1:15': ['should 是助動詞，後面接原形 be：should be my son’s favorite。', '', '助動詞 can／will／should／must 後面一律原形。', 'You should be careful.'],
  'S1:16': ['句子沒有主詞，是叫人做事的祈使句，用原形 Study；「…, or you will fail」＝否則會不及格。', ...TF_IMP],
  'S1:17': ['主詞是 Cooking lessons，真正的名詞 lessons 是複數，be 動詞用 are。', '', '找主詞裡真正的名詞決定單複數。', 'These books are interesting.'],
  'S1:18': ['After you ___ it：after 後面有主詞 you，是完整句子，動詞用原形 finish（現在式）。', '', 'after＋主詞＋動詞；沒有主詞時 after＋V-ing。', 'After you finish it, … / After finishing it, …'],
  'S1:20': ['看到很多鳥，要「停止走路」來看，用 stop walking。', ...TF_STOP],
  'S1:21': ['would like＋人＋to＋原形：would like us to take…；need to＋原形：need to prepare。', 'learned-infinitive'],
  'S1:22': ['提醒「飯前記得要去洗手」，是還沒做的事：Remember to＋原形。', '', 'remember to＋原形＝記得要去做；remember＋V-ing＝記得做過。', 'Remember to lock the door.'],
  'S1:23': ['decide to＋原形；否定把 not 放在 to 前面：decided not to go camping。', 'learned-infinitive'],
  'S1:24': ['「何不停下來休息一下」是停下來去做另一件事：stop to take a break。', ...TF_STOP],
  'S1:25': ['句首沒有主詞，是祈使句，用原形 Practice；「…, and you will pass」＝就會通過。', ...TF_IMP],
  'S2:1': ['人當主詞說花時間：spend＋時間＋V-ing，而且是過去，用 spent…doing。', 'spend'],
  'S2:2': ['It 開頭說花時間：It takes／took＋人＋時間＋to＋原形。', 'spend'],
  'S2:3': ['事情（Playing badminton）當主詞花時間，用 take：takes me forty minutes。', 'spend'],
  'S2:4': ['花「錢」用 cost；Did 後面動詞用原形 cost。', 'spend'],
  'S2:5': ['問「花多久時間」用 How long；How much 問錢，How often 問多常。', '', 'How long 問時間長短，How much 問錢，How often 問次數。', 'How long did it take? — About ten minutes.'],
  'S2:6': ['人花錢買東西：spend＋錢＋on＋東西。', 'spend'],
  'S2:7': ['人當主詞：spend＋時間＋on＋事情；事情（designing）當主詞：took＋人＋時間。', 'spend'],
  'S2:8': ['It took＋人＋時間＋to＋原形：It took the police much time to find out…。', 'spend'],
  'S2:9': ['回答是「幾千元」，問價錢用 How much。', '', 'How much 問錢，How long 問時間。', 'How much is this pen? — Ten dollars.'],
  'S2:10': ['事情（蓋捷運站）花「錢」用 cost：cost the city nine million dollars；take 用在花時間。', 'spend'],
  'S2:11': ['天氣晴朗，「所以」去健行：前因後果用 so。', '', 'so＝所以；but＝但是；though＝雖然。', 'It rained, so we stayed home.'],
  'S2:12': ['哥哥開門的那一刻，Ruby「正在煮飯」，過去某一刻正在做：was cooking。', ...TF_PAST_PROG],
  'S2:13': ['去做某種活動用 go＋V-ing；the other day（前幾天）是過去，所以 went sailing。', '', 'go＋V-ing＝去做某活動。', 'We went swimming yesterday.'],
  'S2:14': ['問 How long did it take…?，就用 It took me＋時間 回答。', 'spend'],
  'S2:15': ['要找的人不在，電話裡常問「要留言嗎？」；下一句 I can call him later 也對得上。', '', '對話題先看下一句的回答，再回頭選問句。', 'He is out. Do you want to leave a message?'],
  'S3:1': ['It was important for＋人＋to＋原形：for Sam to finish his homework。', ...TF_IT],
  'S3:2': ['句首當主詞的動作用 V-ing：Playing sports…is good。', 'learned-gerund'],
  'S3:3': ['spelling long words 當主詞是一件事，用 Is；have trouble＋V-ing。', '', '動名詞當主詞算單數；have trouble＋V-ing。', 'Swimming is fun. / I have trouble sleeping.'],
  'S3:4': ['ask＋人＋to＋原形 → to practice；practice＋V-ing → speaking。', '', 'ask 人 to＋原形；practice＋V-ing。', 'Mom asked me to practice playing the piano.'],
  'S3:5': ['about 是介系詞，後面的動作用 V-ing：talking about going on a picnic。', 'learned-gerund'],
  'S3:6': ['回答是「老師」，是想當什麼：want to be；plan to＋原形：plan to find。', 'learned-infinitive'],
  'S3:7': ['like＋人＋to＋原形，否定是 not to go；getting enough sleep 當主詞用 V-ing。', '', 'like 人 not to＋原形；動名詞可以當主詞。', 'Mom likes us not to stay up late.'],
  'S3:8': ['空格後是 playing，只有 enjoy 接 V-ing；plan、want、would like 都接 to＋原形。', 'learned-gerund'],
  'S3:9': ['keep＋V-ing（一直做）：keeps studying。', 'learned-gerund'],
  'S3:10': ['hate 後面接 to＋原形或 V-ing 都可以，選項裡只有 to do 寫法正確。', '', 'like／love／hate／begin 後面兩種都可以。', 'I hate to wait. = I hate waiting.'],
  'S3:11': ['be good at＋V-ing → making；can’t wait to＋原形 → to eat。', ...TF_CAN_WAIT],
  'S3:12': ['Reading comic books 是一件事（動名詞主詞），算單數，用 is。', '', '動名詞當主詞算單數。', 'Playing games is fun.'],
  'S3:13': ['It is easy for＋人＋to＋原形：It 代替後面的 to make delicious food。', ...TF_IT],
  'S3:14': ['ask＋人＋not to＋原形：叫我們不要吃太多糖。', ...TF_ASK_NOT],
  'S3:15': ['句首主詞要用 V-ing；後句說玩水，所以是 Going surfing（go＋V-ing 活動）。', 'learned-gerund'],
  'S3:16': ['「何不停下來看看花」是停下來去做另一件事：stop to look。', ...TF_STOP],
  'S3:17': ['句首沒有主詞，是祈使句，用原形 Practice；「…, or」＝否則。', ...TF_IMP],
  'S3:18': ['Did 已經表示過去，後面的動詞都用原形：ride…or take。', '', 'did 管過去，後面動詞回原形。', 'Did you walk or take the bus?'],
  'S3:19': ['叫人做事的祈使句用原形開頭：Be quiet。', ...TF_IMP],
  'S3:20': ['next weekend 是未來，用 will＋原形；去做活動是 go bike riding。', '', '未來用 will＋原形；go＋V-ing＝去做活動。', 'We will go swimming tomorrow.'],
  'S3:21': ['After 後面沒有主詞，直接接動作用 V-ing：After finishing it。', '', 'after＋主詞＋動詞；沒有主詞時 after＋V-ing。', 'After finishing dinner, I watched TV.'],
  'S3:22': ['begin to＋原形；and 後面第二個動作和第一個對齊，to 可以省略：to do…and (to) listen。', '', 'and 前後的動作要長得一樣。', 'He began to read and (to) write.'],
  'S3:23': ['at that time 指過去某一刻正在做；The students 是複數，用 were cleaning。', ...TF_PAST_PROG],
  'S3:24': ['句首沒有主詞，是祈使句，用原形 Get up；「…, and you can」＝就能。', ...TF_IMP],
  'S3:25': ['主詞是「看小說」和「去露營」兩件事（A and B），算複數，動詞用原形 interest。', '', 'A and B 當主詞＝複數。', 'Tom and Amy like music.'],
  'S4:1': ['回答在介紹「他是我表哥 Alan」，問「那是誰」用 Who’s。', '', '問人 Who、問東西 What、問地方 Where、問狀況 How。', 'Who’s that girl? — She is my sister.'],
  'S4:2': ['Jeff 是第三人稱單數：否定句 doesn’t＋原形 do；肯定句動詞加 s：watches。', '', '他／她／一個人當主詞，現在式動詞加 s；否定 doesn’t＋原形。', 'He doesn’t eat fish. He eats meat.'],
  'S4:3': ['回答是價錢 NT$10，問價錢用 How much。', '', 'How much 問錢，How many 問數量。', 'How much is it? — It’s 50 dollars.'],
  'S4:4': ['sugar 不可數；「有一些」用 a little。many、few 只能接可數名詞。', '', '可數用 many／a few；不可數用 much／a little。', 'a little milk / a few eggs'],
  'S4:5': ['five bags of 後面放不可數的東西，做蛋糕要的是麵粉 flour；egg、strawberry 是可數，不會說 bags of egg。', '', '一袋袋裝的多半是不可數的東西（flour、rice、sugar）。', 'two bags of rice'],
  'S4:6': ['回答 Japan 是地方，問 Where；主詞 your favorite singer 是單數，一般動詞 come 借 does：Where does…come from?', '', '一般動詞的問句借 do／does，主詞單數用 does，動詞回原形。', 'Where does he live?'],
  'S4:7': ['主詞是 father（一個人），用 is；Ken and Lisa’s 只是說明是誰的爸爸。', '', '看 ’s 後面的名詞決定單複數。', 'My parents’ car is red.'],
  'S4:8': ['先答 No，後面要說出正確的東西：it is a pen；it is a pencil 跟 No 互相矛盾。', '', 'No 後面接「真正的答案」。', 'Is it a cat? — No, it is a dog.'],
  'S4:9': ['問人家「有沒有帶一些錢」帶著期待，用 some；後面否定句「我沒有」用 any。', '', '肯定句和請求用 some；否定句和一般問句用 any。', 'I don’t have any money.'],
  'S4:11': ['兩個形容詞的順序：新舊（old）在前，顏色（black）在後；前面已有 that，不再加 a／an。', '', '大小 → 新舊 → 顏色 → 名詞。', 'a big old red bus'],
  'S4:12': ['Jeff 是我表哥，不是我哥哥：省略重複的 is，用 not＋名詞：my cousin, not my brother。', '', 'A, not B＝是 A，不是 B。', 'It’s a pen, not a pencil.'],
  'S4:13': ['the girls 是複數、have 是一般動詞，問句用 Do／Don’t；後面說頭髮很短，所以答 No, they don’t；hair 不可數，用 is。', '', '一般動詞問句借 do／does；hair 不可數用 is。', 'Do they have pets? — No, they don’t.'],
  'S4:14': ['前句 does well 是一般動詞現在式；her sister 單數，後面省略成 doesn’t（＝doesn’t do well）。', '', '前面用哪種動詞，後面就借對應的助動詞。', 'I like it, but she doesn’t.'],
  'S4:15': ['老師在教室「裡面的前方」教唱歌，用 in the front of；in front of 是在某物外面的前方。', '', 'in the front of＝在裡面的前面；in front of＝在外面的前方。', 'The teacher is in the front of the classroom.'],
  'S4:16': ['代替前面的 the books（複數），用 they，所以動詞是 look。', '', '代名詞要和它代替的名詞單複數一致。', 'I like these shoes. They are cool.'],
  'S4:18': ['Where is 後面要接單數；Ben and Joe’s mom 是兩人共同的一位媽媽。your dad and mom 是兩個人，要用 are；uniform、comic book 前面少了冠詞。', '', '單數用 is，兩個人以上用 are。', 'Where is Amy and Ben’s mom?'],
  'S4:19': ['A or B 當主詞，動詞跟最靠近的主詞走：靠近的是 I，所以用 am。', '', 'or 連接的主詞，看最靠近動詞的那個。', 'You or he is right.'],
  'S4:20': ['句子沒有主詞，是提醒人做事的祈使句，用原形 Take 開頭。', ...TF_IMP],
  'S4:21': ['What 問「有什麼」用 is；fruit 不可數，回答 There is much fruit。', '', 'There is＋單數或不可數；There are＋複數。', 'There is some milk. / There are two apples.'],
  'S4:22': ['food 不可數，「冰箱裡沒有食物」用 There isn’t any food；後面「我們能出去吃嗎」也對得上。', '', '不可數用 There isn’t any；可數複數用 There aren’t any。', 'There isn’t any water in the bottle.'],
  'S4:23': ['What does your father do? 是問職業，要回答工作：He is a basketball coach。', '', 'What do／does＋人＋do? ＝問工作。', 'What does she do? — She is a nurse.'],
  'S4:24': ['回答是「謝謝」，前一句應該是客氣地請人坐下：Take a seat, please。', '', '對話題先看下一句的回答，再回頭選。', 'Have some tea, please. — Thank you.'],
  'S4:25': ['coffee 不可數，用 it 代替；here it is＝「在這裡」。not many、here are 都用在可數複數。', '', '不可數名詞用 it 代替。', 'Where is the milk? — Here it is.'],
  'u30-homework-6': ['A 說臭豆腐聞起來很糟，B 說「我也怕它的味道」，用 am afraid of＋名詞。', '', 'be afraid of＋名詞＝害怕…；先看前一句的感覺是好是壞。', 'I am afraid of dogs.'],
  'u30-weekly-4': ['「長得像媽媽」：look like＋名詞（their mother）；「看起來一樣」：look＋形容詞（the same）。', 'linking'],
  'u30-weekly-5': ['想要「更健康」用比較級 healthier；所以鹽糖用得少 uses less；feel like＋V-ing＝想要做 → eating。', '', 'to get＋比較級＝為了變得更…；feel like＋V-ing＝想要。', 'I don’t feel like eating now.']
};
function teachFixFor(q) {
  const id = String(q?.[4] || '');
  const m = id.match(/^(.+):(\d+)$/);
  if (m) for (const [k, src] of Object.entries(TEACH_FIX_SOURCES)) if (m[1] === src) return TEACH_FIXES[k + ':' + m[2]] || null;
  return TEACH_FIXES[id] || null;
}
(function applyTeachFixes() {
  const patch = raw => { const f = teachFixFor([null, null, null, null, raw.id]); if (f) raw.explain = f[0]; };
  try { EXAM_QUESTIONS.forEach(patch); } catch (e) { console.warn('說明補強：原卷題', e); }
  try { UNIT30_REVIEWED.questions.forEach(patch); } catch (e) { console.warn('說明補強：Unit 30', e); }
})();

// ---- 2. 老師卡對應
const TEACH_EXTRA_TALK = {
  'did-base': {
    talk: 'did／didn’t 已經把「過去」帶走了，後面的動詞要回到原形，不能再加 -ed 或變過去式。',
    chant: 'did 背過去，動詞回原形。',
    steps: ['看到 did 或 didn’t。', '後面的動詞用原形（went → go、cleaned → clean）。'],
    good: 'Ben didn’t go to school. / Did you eat breakfast?',
    bad: 'Lily didn’t cleaned her room. → didn’t 後面用 clean。'
  },
  'agree': {
    talk: '附和別人「我也是／我也不」：肯定句後用 so 或句尾 too；否定句後用 neither 或句尾 either。so／neither 放句首時，後面是「助動詞＋主詞」，助動詞照前一句的時態。',
    chant: '肯定 so、too；否定 neither、either；句首倒裝助動詞先。',
    steps: ['看前一句是肯定還是否定。', '照前一句的時態選助動詞（be／do／can…）。'],
    good: 'I went there, and so did Tom. / Ben can’t swim. Neither can his sister.',
    bad: 'Neither can’t his sister. → Neither 已是否定，用 can。'
  },
  'of-agreement': {
    talk: 'Each of、One of 的主詞是 each、one，算單數；Some of、Most of、All of 要看 of 後面：複數名詞用複數動詞，不可數名詞用單數動詞；Both of 一定複數。',
    chant: 'each、one 算單數；some、most 看 of 後面。',
    steps: ['找到 of 前面的字（each／one／some／most／both）。', 'each、one → 單數；some、most → 看 of 後的名詞。'],
    good: 'Each of the boys has a bag. / Most of the water is cold.',
    bad: 'One of my cousins live in Tainan. → One 是單數，用 lives。'
  },
  'pronoun': {
    talk: 'her 後面一定要接名詞（her book）；hers 自己就等於 her＋名詞，可以單獨用。by oneself＝靠自己，用反身代名詞 himself、herself。',
    chant: '所有格要帶名詞，所有格代名詞自己站；靠自己用 -self。',
    steps: ['看空格後面還有沒有名詞。', '有名詞用 her／his；沒有名詞用 hers／his；靠自己用 -self。'],
    good: 'This is her bag. The bag is hers. / He did it by himself.',
    bad: 'The bag is her. → 後面沒有名詞，用 hers。'
  },
  'present-perfect': {
    talk: 'Have you ever…? 問「有沒有做過」，have／has 後面接過去分詞（see → seen、go → gone、eat → eaten）。',
    chant: '有沒有過問 ever，have 後面過去分詞。',
    steps: ['看到 have／has＋ever 或 already。', '動詞用過去分詞。'],
    good: 'Have you ever seen a panda? — Yes, I have.',
    bad: 'Have you ever saw a panda? → 用 seen。'
  },
  'do-does': {
    talk: '一般動詞（live、come、like）的問句和否定句要借 do／does／did；主詞是他、她、一個人時用 does，借了之後動詞回原形。',
    chant: '一般動詞借 do，單數主詞借 does，借完動詞回原形。',
    steps: ['看主詞是不是第三人稱單數。', 'does／doesn’t 後面的動詞用原形。'],
    good: 'Where does your brother live? — He lives in Tainan.',
    bad: 'Where does he lives? → does 後面用 live。'
  }
};
function teachRegexKey(q) {
  const stem = String(q?.[0] || ''), ans = String(q?.[2] || ''), all = [stem, ...(q?.[1] || []), ans, q?.[3], q?.[8]?.topic].join(' ');
  const has = k => Object.hasOwn(TEACHER_TALK, k) ? k : null;
  if (/\bdidn[’']t\s+_{2,}|\bdid\s+(?:not\s+)?(?:I|you|he|she|we|they|it|[A-Z][a-z]+)\s+_{2,}|didn[’']t \w+ed\b/.test(stem)) return 'did-base';
  if (/\b(?:neither|either)\b|附和/i.test(all) && !/^(?:or|nor)$/i.test(ans) && !/either\s*(?:…|\.\.\.)\s*or|neither\s*(?:…|\.\.\.)\s*nor/i.test(all) || /\bso\s+_{2,}\s+(?:I|you|he|she|we|they|[A-Z][a-z]+)\b/.test(stem)) return 'agree';
  if (/\b(?:each|one|most|some|both|all) of\b/i.test(stem) && /單數|複數|動詞/.test(all)) return 'of-agreement';
  if (/\b(?:hers|his|himself|herself|mine|yours)\b/i.test(ans) || /反身代名詞|所有格代名詞/.test(all)) return 'pronoun';
  if (/\bhave you ever\b/i.test(all) || /過去分詞/.test(all) && !/被動/.test(all)) return 'present-perfect';
  if (/^(?:to|for)$/i.test(ans) && /\b(?:gave|give|sent|send|show|bought|buy|made|make|cook|lend|pass)\b/i.test(stem)) return has('giving');
  if (/^on$/i.test(ans) && /\bspen[dt]s?\b/i.test(stem) || /\b(?:spent|took)\b/i.test(ans + ' ' + stem) && /spend|spent|took|花/.test(all)) return has('spend');
  if (/\b(?:sound|sounds|look|looks|feel|felt|smell|smells|taste|tastes)\b[^.?!]{0,8}_{2,}/i.test(stem)) return has('linking');
  if (/\bone(?:s)?\b|\bit\b/i.test(ans) && /one／ones|ones|同類/.test(all)) return has('u32-one');
  if (/\bon foot\b|\bby (?:bus|car|train|bike)\b/i.test([stem, ans, q?.[8]?.topic].join(' '))) return has('transport');
  if (/\b(?:fewer|less)\b/i.test(ans) || /\w+er\b|\bmore \w+/i.test(ans) && /\bthan\b|兩/.test(all)) return has('comparison');
  if (/\b(?:the )?(?:most \w+|\w+est)\b/i.test(ans) && /\bof (?:all|the)\b|最/.test(all)) return has('superlative');
  if (/(?:ly|well|late|hard|fast)$/i.test(ans) && /副詞/.test(all)) return 'adverb-how';
  if (/\b(?:do|does)\b/i.test(ans) && /第三人稱|借 does|疑問句/.test(all) || /\b(?:do|does|doesn[’']t|don[’']t)\s+(?:\w+\s+){0,2}_{2,}/i.test(stem) && /^[a-z]+$/i.test(ans)) return 'do-does';
  return null;
}
TEACH_EXTRA_TALK['adverb-how'] = {
  talk: '形容詞說「人或東西怎麼樣」，放在名詞前或 be 動詞後；副詞說「動作做得怎麼樣」，修飾動詞。good 的副詞是 well；late、hard、fast 本身就能當副詞，lately、hardly 意思不一樣。',
  chant: '形容人和物用形容詞，形容動作用副詞；good 變 well。',
  steps: ['找空格在修飾誰：名詞／be 動詞後 → 形容詞。', '修飾動作（speak、drive、shine）→ 副詞。'],
  good: 'She is a careful driver. She drives carefully. / He speaks English well.',
  bad: 'He speaks English good. → 修飾動作用 well。'
};
TEACH_EXTRA_TALK['passive'] = {
  talk: '先想主詞是「自己做動作」還是「被別人做」。被做的就用被動：be＋過去分詞（speak → spoken、build → built、make → made）。再看時態決定 be：現在 am／is／are，過去 was／were，未來 will be，助動詞 can be。做動作的人放在 by 後面，大家都在做的可以省略。',
  chant: '誰被做？be＋過去分詞，時態看 be。',
  steps: ['誰做動作、誰接受動作？主詞被做 → 被動。', '看時間：現在、過去、未來、can…，決定 be 用哪個。', '動詞變過去分詞，be＋過去分詞（不是過去式）。'],
  good: 'Chinese is spoken by many people. / The bridge was built in 1990.',
  bad: 'Chinese is spoke by many people. → spoke 是過去式，被動要用過去分詞 spoken。'
};
// 題目主題（topic／解說）寫清楚的觀念，先於「選項長相」判斷，避免 -ing／-ed 選項都配到情緒卡。
const TEACH_EMOTION_ADJ = /\b(?:excit|interest|bor|tir|surpris|amaz|disappoint|confus|worr|frighten|scar|touch|satisf|embarrass|annoy|shock|pleas|relax|terrif)(?:ed|ing)\b/i;
const TEACH_PASSIVE_ANS = /\b(?:am|is|are|was|were|be|been|isn[’']t|aren[’']t|wasn[’']t|weren[’']t)\s+(?:not\s+)?\w+(?:ed|en)\b|\b(?:am|is|are|was|were|be)\s+(?:not\s+)?(?:made|built|sold|found|taught|told|kept|held|done|grown|stolen|sent|bought|brought|put|cut|read|paid|caught|sung|won|lost|left|hit|thrown|drawn|shown|known|worn|torn|born)\b/i;
function teachTopicKey(q) {
  const stem = String(q?.[0] || ''), ans = String(q?.[2] || ''), meta = q?.[8] || {};
  const tx = [meta.topic, q?.[3]].join(' '), tp = String(meta.topic || '');
  const has = k => (TEACHER_TALK[k] || TEACH_EXTRA_TALK[k]) ? k : null;
  if (/passive/.test(String(meta.skill || '')) || /被動/.test(tx)) return 'passive';
  if (/\bby\b/i.test(stem) && TEACH_PASSIVE_ANS.test(ans) && !TEACH_EMOTION_ADJ.test(ans)) return 'passive';
  if (/附加問句|附和/.test(tp)) return undefined;
  if (/形容詞片語/.test(tp)) return null;
  if (/完成式|have you ever/i.test(tp + ' ' + stem) || /過去分詞/.test(tp)) return 'present-perfect';
  if (/使役|(?:make|have|let)＋(?:人|受詞)/i.test(tp)) return has('causative');
  if (/交通/.test(tp) && /^(?:on|by|in|take|took)\b/i.test(ans)) return has('transport');
  if (/感官/.test(tp)) return has('sensory');
  if (/\bhelp\b/i.test(tp)) return has('help');
  if (/It\s*t(?:akes|ook)/i.test(tp)) return has('u32-1129-take-time');
  if (/spend|spent|花費|How long/i.test(tp)) return has('spend');
  if (/How often/i.test(tp)) return null;
  if (/\bthe other\b|\banother\b/i.test(tp + ' ' + ans)) return has('u32-1129-reference');
  if (/動名詞|不定詞|V-ing|to V\b|forget to|dream of|mind/i.test(tp)) return /^to\s/i.test(ans) ? has('learned-infinitive') : /ing\b/i.test(ans) ? has('learned-gerund') : undefined;
  return undefined;
}
const teachBeforeKeyFor = teacherKeyFor;
teacherKeyFor = function (q, lesson) {
  // 12/23、12/24 錯題換句：每題自己有口訣和例句，不套老師卡（例如 remember to V 和 want to V 的卡不一樣）。
  if (/^en-t122[34]-w/.test(String(q?.[4] || ''))) return null;
  const fix = teachFixFor(q);
  if (fix) return fix[1] && (TEACHER_TALK[fix[1]] || TEACH_EXTRA_TALK[fix[1]]) ? fix[1] : null;
  if (lesson?.key && TEACHER_TALK[lesson.key]) return lesson.key;
  const pre = teachTopicKey(q);
  if (pre !== undefined) return pre;
  const base = teachBeforeKeyFor(q, lesson), stem = String(q?.[0] || ''), ans = String(q?.[2] || '');
  if (base === 'emotion' && !(/感覺|情緒|形容事物|形容人/.test([q?.[8]?.topic, q?.[3]].join(' ')) || TEACH_EMOTION_ADJ.test(ans))) return /可數/.test(String(q?.[8]?.topic || '')) ? 'quantity' : teachRegexKey(q);
  if (base === 'how-much-many' && !/\bhow\s+(?:much|many|_{2,})/i.test(stem + ' ' + ans)) return teachRegexKey(q);
  return base || teachRegexKey(q);
};
// 現在完成式分兩種卡（GPT 016）：ever／already 問經驗用 present-perfect；since／for 說「從過去持續到現在」用 perfect-duration，不混在同一張卡。
TEACH_EXTRA_TALK['perfect-duration'] = {
  talk: '事情從過去開始、到現在還是這樣，用 have／has＋過去分詞。since 後面接「開始的時間點」（since first grade、since 2020）；for 後面接「一段時間」（for three years、for two weeks）。I、you、we、they 和兩個人用 have，he、she、it 和一個人用 has。',
  chant: 'since 接起點，for 接一段；持續到現在，have／has＋過去分詞。',
  steps: ['看到 since 或 for：事情從過去開始，現在還是這樣嗎？', '主詞是幾個人：I／you／we／they／兩個人用 have，一個人用 has。', '動詞用過去分詞（be → been、live → lived、know → known）。'],
  good: 'Mary and I have been friends since first grade. / He has lived here for three years.',
  bad: 'Mary and I has been friends. → 兩個人用 have。 / I have lived here since three years. → 一段時間用 for。'
};
const TEACH_DURATION = /\bsince\b|\bfor\s+(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|many|several|a few|a long|\d+)\b[^.?!]{0,15}?\b(?:years?|months?|weeks?|days?|hours?|minutes?|time|while)\b/i;
const teachBeforeDuration = teacherKeyFor;
teacherKeyFor = function (q, lesson) {
  const key = teachBeforeDuration(q, lesson);
  if (key !== 'present-perfect') return key;
  const stem = String(q?.[0] || ''), ans = String(q?.[2] || '');
  return (TEACH_DURATION.test(stem + ' ' + ans) || /^(?:since|for)$/i.test(ans.trim())) && !/\b(?:ever|already|never|yet|just)\b/i.test(stem + ' ' + ans) ? 'perfect-duration' : key;
};
function teachRuleCard(rule, example) {
  return '<section class="grammar-helper-memory teacher-voice"><h3>👩‍🏫 一句記法</h3>' +
    '<p class="grammar-helper-memory-line teacher-voice-chant">📌 口訣：' + E(rule) + '</p>' +
    (example ? '<p class="teacher-voice-good"><b>✓ 這樣說</b>　' + E(example) + '</p>' : '') + '</section>';
}
const teachBeforeMemoryCard = helperMemoryCard;
helperMemoryCard = function (q, lesson) {
  const key = teacherKeyFor(q, lesson);
  if (key && TEACH_EXTRA_TALK[key]) return teacherVoiceCard(TEACH_EXTRA_TALK[key]);
  if (key) return teachBeforeMemoryCard(q, lesson);
  const fix = teachFixFor(q);
  if (fix?.[2]) return teachRuleCard(fix[2], fix[3]);
  const helper = q?.[8]?.helper;
  if (helper?.rule) return teachRuleCard(helper.rule, helper.example);
  return teachBeforeMemoryCard(q, lesson);
};

// ---- 3. 單字答錯：你選的字是什麼、拼字差在哪、例句
let teachWordIndex = null;
function teachWordMeaning(word) {
  if (!teachWordIndex) {
    teachWordIndex = new Map();
    try { for (const w of libraryWordBank()) teachWordIndex.set(wordKey(w[0]), w[1]); } catch (e) { /* 沒有字庫就略過 */ }
  }
  const key = wordKey(word || '');
  return teachWordIndex.get(key) || (typeof dictionaryWord === 'function' ? dictionaryWord(key)?.[1] : '') || '';
}
function teachShortMeaning(m) { return String(m || '').replace(/^\s*(?:[a-z]+\.\s*)+/i, '').split(/[,，;；]/)[0].trim(); }
function teachWordByMeaning(meaning, options) {
  if (!teachWordIndex) teachWordMeaning('');
  const want = String(meaning || '').trim(), short = teachShortMeaning(want);
  for (const [w, m] of teachWordIndex) if (m === want) return w;
  for (const [w, m] of teachWordIndex) if (short && teachShortMeaning(m) === short) return w;
  return '';
}
function teachSyllables(word) {
  const w = String(word || '');
  if (w.length <= 4 || /\s/.test(w)) return '';
  const parts = w.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]|$))?/gi);
  if (!parts || parts.join('') !== w || parts.length < 2) return '';
  return parts.join('·');
}
function teachSpellDiff(typed, right) {
  const a = String(typed || '').trim().toLowerCase(), b = String(right || '').toLowerCase();
  if (!a || a === b) return '';
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const wrong = a.slice(i, a.length - j), want = b.slice(i, b.length - j);
  if (!want && !wrong) return '';
  return '你拼成 ' + a + '：' + (wrong && want ? '「' + wrong + '」要改成「' + want + '」' : want ? '少了「' + want + '」' : '多了「' + wrong + '」') + '。';
}
function teachWordFeedback(a) {
  const q = questions(a)[a.pos], last = a.rows.at(-1);
  if (!q || !last || last.correct || a.zone !== 1) return '';
  const word = String(q[4] || q[2] || '');
  const meaning = teachShortMeaning(teachWordMeaning(word) || String(q[3] || '').split('＝')[1] || '');
  const lines = [], stem = String(q[0] || '');
  const picked = String(last.answer || '');
  if (q[1]) {
    const pickedMeaning = /[a-z]/i.test(picked) ? teachWordMeaning(picked) : '';
    const pickedWord = !/[a-z]/i.test(picked) ? teachWordByMeaning(picked) : '';
    if (pickedMeaning) lines.push('你選的 ' + picked + '＝' + teachShortMeaning(pickedMeaning) + '，和題目要的意思不同。');
    else if (pickedWord) lines.push('「' + picked + '」是另一個字 ' + pickedWord + ' 的意思。');
  } else {
    const diff = teachSpellDiff(picked, q[2]);
    if (diff) lines.push(diff);
  }
  const syll = teachSyllables(word);
  const examples = typeof wordClozeExamples === 'function' ? wordClozeExamples() : null;
  const ex = examples?.get(wordKey(word))?.sentence;
  const rule = /例句填空|_____/.test(stem) ? '先讀空格前後的字找線索，再選意思放得進句子的字。'
    : q[1] ? '記法：' + word + ' 就是「' + meaning + '」，把字和中文連起來唸三遍。'
    : '記法：' + (syll ? '拆成 ' + syll + ' 一段一段拼。' : '先唸出聲音，再一個字母一個字母拼。');
  return '<section class="teach-word"><h3>👩‍🏫 老師提醒</h3>' + lines.map(l => '<p>' + E(l) + '</p>').join('') +
    '<p class="teach-chant">📌 ' + E(rule) + '</p>' + (ex && !stem.includes(ex) && !String(q[3]).includes(ex) ? '<p class="teach-example">✓ 例句　' + E(ex) + '</p>' : '') + '</section>';
}

// ---- 4. 閱讀答錯：依題型給解題方法
const TEACH_READING_TIPS = [
  [/細節|DETAIL|人物物件位置|SOURCE_READING|GUIDED/i, '細節題：圈出題目的關鍵字，回到文章找同一句，答案常是原句換個說法。'],
  [/主旨|MAIN_IDEA|標題/i, '主旨題：答案要能包住整篇，不是只講其中一段；先看第一句和最後一句。'],
  [/推論|INFERENCE/i, '推論題：文章沒有直接寫，但要能用兩句以上的線索推出來；不能用自己的想法。'],
  [/指涉/, '指涉題：it、they、this 指的通常是前面最近、而且說得通的名詞，把答案放回去讀讀看。'],
  [/順序/, '順序題：找 first、then、after、later、finally 等時間詞，把事情排好。'],
  [/因果/, '因果題：找 because、so、因為、所以，看哪件事造成哪件事。'],
  [/跨句|跨段|INTEGRATION|整合/i, '跨句題：答案要把兩句以上的資訊合起來，先把相關的句子都找出來再比對。'],
  [/規則|條件|規定|NEGATION|FUNCTIONAL/i, '規則題：先找出題目的條件（誰、什麼時候、多少錢），再對照文章的規定一條一條核對。'],
  [/句意|字義|詞義|VOCAB/i, '字義題：把選項放回原句，前後文意思通不通就知道。']
];
function teachReadingTip(skill) {
  const s = String(skill || '');
  return (TEACH_READING_TIPS.find(([re]) => re.test(s)) || [null, '回到原文找能支持答案的那一句，選項要和原文意思一樣，不能多也不能少。'])[1];
}
function teachReadingFeedback(a) {
  const q = questions(a)[a.pos], last = a.rows.at(-1);
  if (!q || !last || last.correct || !a.examReadingText) return '';
  return '<section class="teach-word"><h3>👩‍🏫 解題方法</h3><p class="teach-chant">📌 ' + E(teachReadingTip(q[8]?.subSkill || q[8]?.skill)) + '</p></section>';
}

const teachBeforeQuest = quest;
quest = function () {
  teachBeforeQuest();
  const a = S.active;
  if (!a?.waiting) return;
  const html = a.zone === 1 ? teachWordFeedback(a) : teachReadingFeedback(a);
  if (!html) return;
  const fb = [...document.querySelectorAll('#app .feedback[role="status"]')].at(-1);
  if (fb) fb.insertAdjacentHTML('afterend', html);
};
const teachBeforeRepair = repairScreen;
repairScreen = function () {
  teachBeforeRepair();
  const r = initCampaign().reading;
  const target = r?.rows.filter(x => !x.correct && !r.repairs.includes(x.q))[0];
  if (!target) return;
  const q = r.data.q[target.q], skill = r.poolReadingDetails?.[target.q]?.subSkill || q.subSkill || q.tag;
  document.querySelector('#app .feedback')?.insertAdjacentHTML('afterend',
    '<section class="teach-word"><h3>👩‍🏫 解題方法</h3><p class="teach-chant">📌 ' + E(teachReadingTip(skill)) + '</p></section>');
};

// ---- 5. 國文答錯：補一句記法（題目池題用自己的口訣，其他依題型）
const TEACH_CN_TIPS = [
  [/改錯|錯字/, '逐字唸、想每個字的意思合不合詞義：小心翼翼的「翼」是翅膀，不是希望的「冀」。'],
  [/字音|讀音|注音/, '先想這個詞的意思再讀：同一個字意思不同，讀音也會不同（新鮮 ㄒㄧㄢ／鮮少 ㄒㄧㄢˇ）。'],
  [/字形|寫法|形近/, '從意思找部首：和吃有關用「食」、和手有關用「扌」（尸位素餐＝白吃飯，用「餐」）。'],
  [/成語/, '先說出成語的白話意思，再看句子是好事還壞事、說人還是說物，情境對了才選。'],
  [/修辭|譬喻|排比|借代|轉化|誇飾/, '先找特徵：像、好像、如＝譬喻；同樣句型連用三次＝排比；用相關的東西代替本名＝借代。'],
  [/文言|一字多義|句讀/, '文言一個字常有好幾個意思：先翻成白話，放回句子讀讀看通不通。'],
  [/閱讀|主旨|推論|細節|指涉|因果|順序|句意/, '回到文章找能支持答案的那一句，選項要和原文意思一樣，不多也不少。'],
  [/字義|詞義|意思/, '把選項放回詞語裡讀一遍，最通順的就是答案（事必躬親：躬＝親自）。'],
  [/節|時辰|曆|孟|仲|季|國學|常識|婉/, '同一類的常識整理成一張表一起記（孟、仲、季＝一季的第一、二、三個月）。'],
  [/複句|關係|連接/, '先看關聯詞：雖然…仍然＝讓步；因為…所以＝因果；不但…而且＝遞進。']
];
function teachCnTip(q) {
  if (q?.pool && q.hint) return q.hint;
  const text = [q?.skill, q?.subSkill, q?.dailyCategory, q?.concept, q?.group].join(' ');
  return (TEACH_CN_TIPS.find(([re]) => re.test(text)) || [null, ''])[1];
}
const teachBeforeCnQuiz = cnQuiz;
cnQuiz = function () {
  teachBeforeCnQuiz();
  const r = cnState().active;
  if (!r?.feedback) return;
  const q = r.questions?.[r.pos], last = r.rows?.filter(x => x.q === r.pos).at(-1);
  if (!q || !last || last.correct) return;
  const tip = teachCnTip(q);
  const box = document.querySelector('#app aside.feedback h3')?.parentElement;
  if (tip && box && !box.querySelector('.teach-chant')) {
    const muted = box.querySelector('p.muted');
    const html = '<p class="teach-chant">📌 記法：' + E(tip) + '</p>';
    if (muted) muted.insertAdjacentHTML('beforebegin', html); else box.insertAdjacentHTML('beforeend', html);
  }
};

(function teachStyles() {
  const css = '.teach-word{margin:.75rem 0;padding:.75rem 1rem;border-left:4px solid #6b8f71;background:#eef4ea;border-radius:10px;color:#22352a}' +
    '.teach-word h3{margin:0 0 .35rem;font-size:1rem}.teach-word p{margin:.3rem 0}' +
    '.teach-chant{font-weight:700;background:#fff7dc;border:1px dashed #c9a94f;border-radius:8px;padding:.4rem .6rem;color:#3d2f0a}' +
    '.teach-example{font-family:Georgia,serif}' +
    '.solo-practice .solo-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}' +
    '.solo-practice .solo-buttons button{width:100%;white-space:normal}';
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
})();
