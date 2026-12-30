'use strict';
// Unit 35：被動語態＋形容詞片語，與「英文單字33-35」Unit 35 詞條（2026-12-13 家長上傳）。
// 例句與題目為自編；單字範圍依「英文單字33-35」Unit 35 詞條。不含作答資料。
// 自 2026-12-13 起成為最新單元。
// 新單字一律拼字練習（孩子要求，家長 12/13）：Unit 35 起，單元新字的新教材與 1/3/7/14 複習都出拼字題。
// 週考卷 12/13 螢光筆標記的不熟單字加入單字複習（例句自編）。
const dailyEn35WordRows = [
  ['post','張貼；發文；貼文','媒體與科技','Mia will _____ the photos of our class trip online tonight.'],
  ['newspaper','報紙','媒體與科技','Grandpa reads the _____ with his coffee every morning.'],
  ['news','新聞','媒體與科技','We heard the good _____ on the radio.'],
  ['message','訊息','媒體與科技','I sent Mom a text _____ after school.'],
  ['opinion','意見','媒體與科技','In my _____, the book is better than the movie.'],
  ['comment','評論；發表評論','媒體與科技','Many people left a nice _____ under her video.'],
  ['file','檔案','媒體與科技','Please save the _____ before you close the computer.'],
  ['e-mail','電子郵件；寄電子郵件','媒體與科技','Can you _____ me the photos tonight?'],
  ['software','軟體','媒體與科技','Dad installed new _____ on his laptop.'],
  ['program','節目；程式','媒體與科技','My favorite TV _____ starts at eight.'],
  ['channel','頻道','媒體與科技','Turn to the sports _____ to watch the game.'],
  ['broadcast','廣播；播出','媒體與科技','The concert will be _____ live on TV.'],
  ['link','連結','媒體與科技','Click the _____ to watch the video.'],
  ['cable','電纜；有線電視','媒體與科技','The power _____ of my laptop is too short.'],
  ['send','傳送；寄','媒體與科技','Please _____ me a postcard from Japan.'],
  ['flash drive','隨身碟','媒體與科技','I saved my report on a _____ and took it to school.'],
  ['machine','機器','媒體與科技','Put the dirty clothes in the washing _____.'],
  ['cellphone','手機','媒體與科技','Please turn off your _____ in the library.'],
  ['share','分享','媒體與科技','Let’s _____ the cake with our friends.'],
  ['film','電影','媒體與科技','We watched a funny _____ at the cinema last night.'],
  ['upload','上傳','媒體與科技','She will _____ the video to her channel tonight.'],
  ['download','下載','媒體與科技','You can _____ this game for free.'],
  ['receive','接收；收到','媒體與科技','Did you _____ my e-mail yesterday?'],
  ['search','搜尋','媒體與科技','Let’s _____ for more information online.']];
// 拼字時也接受的寫法。
const dailyEn35SpellAliases = {'e-mail':['email'], 'cellphone':['cell phone'], 'flash drive':['flashdrive']};
const dailyEn35ExamWords = [
  ['umbrella','雨傘','It’s raining. Take an _____ with you.'],
  ['possible','可能的','Is it _____ to finish the work by Friday?'],
  ['accident','意外事故','Nobody was hurt in the car _____.'],
  ['postcard','明信片','I sent my grandma a _____ from Kyoto.'],
  ['wedding','婚禮','My aunt wore a white dress at her _____.'],
  ['foreigner','外國人','A _____ asked me the way to the station in English.'],
  ['environment','環境','We should protect the _____ and stop wasting water.'],
  ['comfortable','舒服的','This sofa is soft and _____.'],
  ['customer','顧客','The shop gives every _____ a free bag.'],
  ['encourage','鼓勵','My teachers _____ us to read every day.']];
const dailyEn35ExamSource = '週考卷 2026-12-13 螢光筆標記；例句自編';
const dailyEn35GrammarRows = [
  ['passive','Chinese ___ by many people in Singapore.','is spoken','speaks','is speaking','spoke','線索：中文是「被說」的語言，後面有 by many people。規則：被動＝be＋過去分詞，Chinese 是單數、現在式用 is。speaks、is speaking 是主動；spoke 是過去式（speak-spoke-spoken），被動要用過去分詞 spoken，而且前面也少了 be。'],
  ['passive','The window ___ by Tom yesterday.','was broken','is broken','broke','was broke','線索：yesterday 是過去，窗戶是「被打破」的。規則：過去被動＝was／were＋過去分詞；break-broke-broken。is 是現在；broke 是主動；was broke 用了過去式，不是過去分詞。'],
  ['passive','These photos ___ by my sister last week.','were taken','was taken','are taken','took','線索：These photos 是複數，last week 是過去。規則：複數的過去被動用 were＋過去分詞 taken。was 配單數；are 是現在；took 是過去式（take-took-taken），而且是主動。'],
  ['passive','The plants ___ by Grandpa every morning.','are watered','water','are watering','were watered','線索：植物是「被澆水」的，every morning 是習慣。規則：現在式被動＝am／is／are＋過去分詞，plants 是複數用 are。water、are watering 是主動；were 是過去。'],
  ['passive','Pork ___ by Amy’s family. They never eat it.','isn’t eaten','doesn’t eaten','isn’t eat','wasn’t eat','線索：They never eat it 是現在的習慣，豬肉是「被吃」的。規則：現在被動的否定＝am／is／are＋not＋過去分詞（eat-ate-eaten）。doesn’t 後面不接過去分詞；eat 不是過去分詞。'],
  ['passive','Jason ___ to the party last Saturday, so he stayed home.','wasn’t invited','didn’t invited','wasn’t invite','isn’t invited','線索：last Saturday 是過去；Jason 是「被邀請」的人。規則：過去被動的否定＝was／were＋not＋過去分詞。didn’t 後面接原形；invite 是原形，過去分詞是 invited；isn’t 是現在。'],
  ['passive','The new bridge ___ next year.','will be built','will build','will built','is built','線索：next year 是未來；橋是「被蓋」的。規則：助動詞的被動＝will／can／must／should＋be＋過去分詞。will build 是主動；will built 少了 be；is built 是現在。'],
  ['passive','Phones ___ in the test room.','can’t be used','can’t use','can’t be use','aren’t use','線索：手機是「被使用」的東西，前面有 can’t。規則：can’t＋be＋過去分詞 used。can’t use 是主動；be use、aren’t use 都沒有用過去分詞。'],
  ['passive','___ this song sung by a famous singer?','Was','Did','Does','Were','線索：sung 是過去分詞（sing-sang-sung），this song 是單數。規則：被動問句把 be 動詞移到句首：Was＋主詞＋過去分詞？Did、Does 後面要接原形；Were 配複數。'],
  ['passive','Ben wrote this story. = This story ___ by Ben.','was written','was wrote','is written','wrote','線索：原句 wrote 是過去式。規則：主動改被動，受詞 this story 變主詞，動詞改成 was＋過去分詞 written，原本的主詞放到 by 後面。was wrote 用了過去式，過去分詞是 written（write-wrote-written）；wrote 少了 be，是主動；is written 是現在，原句是過去。'],
  ['passive','Sam fixed the bike. = The bike was fixed by ___.','him','he','his','himself','線索：by 是介系詞。規則：主動句的主詞搬到 by 後面要改成受格：he → him。his 是所有格；himself 是「他自己」。'],
  ['passive','選出正確的句子。','English is taught in our school.','English teaches in our school.','English is teach in our school.','English taught in our school.','線索：英文是「被教」的科目。規則：be＋過去分詞；做動作的是一般人，by teachers 可以省略。第二句是主動；第三句用了原形；第四句少了 be。'],
  ['passive','The accident ___ near our school last night.','happened','was happened','is happened','was happen','線索：happen 是「發生」，沒有人對它做什麼。規則：happen 不能用被動，直接用過去式 happened。其他三個都硬加了 be。'],
  ['adjphrase','The boy ___ glasses is my brother.','with','on','about','from','線索：要說「戴眼鏡的」男孩。規則：形容詞片語放在名詞後面：with＋東西＝帶著、有……的。on 是在……上面；about 是關於；from 是來自。'],
  ['adjphrase','The woman ___ the purple dress is our new teacher.','in','with','on','about','線索：the purple dress 是穿在身上的衣服。規則：in＋衣服＝穿著……的。with 接戴著、拿著、有的東西；on 是在……上面；about 是關於。'],
  ['adjphrase','I’m reading a book ___ animals in Africa.','about','from','with','at','線索：要說這本書的主題。規則：about＋主題＝關於……的。from 是來自；with 是有；at 是在某個地點或時間。'],
  ['adjphrase','The cup ___ the desk is mine.','on','about','from','with','線索：杯子放在桌子上。規則：on＋地方＝在……上面的，放在 the cup 後面修飾它。'],
  ['adjphrase','My pen pal ___ Japan sent me a postcard.','from','about','with','at','線索：筆友住在日本。規則：from＋地方＝來自……的。about 是關於；with 是有；at 不放在國家名稱前面。'],
  ['adjphrase','The house ___ six bedrooms is very big.','with','in','from','about','線索：房子「有」六間臥室。規則：with＋東西＝有……的。'],
  ['adjphrase','I have ___ to tell you.','something important','important something','anything important','important anything','線索：something 是「某件事」。規則：something、nothing、everything 的形容詞放在後面：something important。anything 多用在問句和否定句。'],
  ['adjphrase','There is ___ on TV tonight, so let’s read a book.','nothing interesting','interesting nothing','something interesting','nothing interested','線索：後半句說改去讀書，表示電視上沒有好看的。規則：nothing＋形容詞；說東西好看用 interesting（interested 是人覺得有興趣）。']];

if (typeof LEARNED_GRAMMAR !== 'undefined' && typeof dailyEn34WordRows !== 'undefined') {
  const en35Source = '115 Unit 35 被動語態、形容詞片語與媒體科技單字';
  const en35Skills = {passive:'u35-passive', adjphrase:'u35-adjphrase'};
  const en35Questions = dailyEn35GrammarRows.map(([kind,stem,answer,b,c,d,explain], i) => ({
    id:'u35-weekly-' + (i+1), unit:'35', skill:en35Skills[kind], topic:kind === 'passive' ? '被動語態' : '形容詞片語',
    source:en35Source, number:i+1, answerSource:'自編',
    stem, options:[answer,b,c,d], answer, explain,
  }));
  const en35Ids = new Set(en35Questions.map(q => q.id));
  LEARNED_GRAMMAR.guides['u35-passive'] = {topic:'Unit 35 被動語態',
    rule:'被動：be＋過去分詞（＋by＋受格）。現在 am／is／are、過去 was／were、助動詞＋be；否定在 be 後加 not。',
    example:'The cup was broken by Bill.', limit:'happen、arrive 這類動詞不能用被動；by＋一般人可以省略。'};
  LEARNED_GRAMMAR.guides['u35-adjphrase'] = {topic:'Unit 35 形容詞片語',
    rule:'介系詞片語放在名詞後面修飾它：with（有、戴）、in（穿著）、about（關於）、from（來自）、on（在上面）；something／nothing＋形容詞。',
    example:'The girl in a green skirt is my sister.', limit:'something、nothing、everything 的形容詞放後面。'};
  const toEn35Snapshot = examQuestion;
  examQuestion = function(q, scope) {
    const snapshot = toEn35Snapshot(q, scope);
    if (en35Ids.has(q.id)) {
      snapshot[1] = shuffled(snapshot[1]);
      snapshot[8].unit = q.unit;
    }
    return snapshot;
  };
  const en35Lesson = (id, name, skill, desc) => ({id, name, rule:LEARNED_GRAMMAR.guides[skill].rule, desc,
    q:en35Questions.filter(q => q.skill === skill).map(q => examQuestion(q,'new'))});
  const en35Unit = {unit:'35', title:'被動語態、形容詞片語與媒體科技單字', source:en35Source,
    words:dailyEn35WordRows.map(([word,meaning]) => [word,meaning]),
    lessons:[en35Lesson('u35-passive','被動語態','u35-passive','be＋過去分詞、否定與問句、助動詞＋be＋過去分詞'),
      en35Lesson('u35-adjphrase','形容詞片語','u35-adjphrase','with、in、about、from、on 放在名詞後；something＋形容詞')]};
  const beforeEn35ListedUnits = allUnits;
  let en35Registered = false;
  allUnits = function() {
    const prior = beforeEn35ListedUnits();
    if (date() < '2026-12-13' || prior.some(unit => unit.unit === '35')) return prior;
    if (!en35Registered) {
      EXAM_QUESTIONS.push(...en35Questions);
      en35Registered = true;
    }
    return [...prior,en35Unit];
  };
  const en35IsCurrent = () => latestWeeklyUnit() === en35Unit;

  const oldEn35Guide = examBasicGuide;
  examBasicGuide = function(q) {
    const raw = en35Ids.has(q?.[4]) && en35Questions.find(item => item.id === q[4]);
    const guide = raw && LEARNED_GRAMMAR.guides[raw.skill];
    return guide ? guide.rule + ' 例句：' + guide.example : oldEn35Guide(q);
  };
  const oldEn35ReviewSkill = reviewSkill;
  reviewSkill = function(q) {
    return en35Questions.find(raw => raw.id === q?.[4])?.skill || oldEn35ReviewSkill(q);
  };
  const oldEn35Application = newUnitApplication;
  newUnitApplication = function(q, level) {
    return en35Ids.has(q.id) ? examQuestion(q,'new') : oldEn35Application(q,level);
  };
  const oldEn35WordExamples = wordClozeExamples;
  wordClozeExamples = function() {
    const pool = oldEn35WordExamples();
    if (date() >= '2026-12-13') for (const [word,gloss,stem] of dailyEn35ExamWords) {
      if (!pool.has(wordKey(word))) pool.set(wordKey(word),{stem,gloss,sentence:stem.replace('_____',word),source:dailyEn35ExamSource});
    }
    if (en35IsCurrent()) for (const [word,gloss,,stem] of dailyEn35WordRows) {
      pool.set(wordKey(word),{stem,gloss,sentence:stem.replace('_____',word),
        source:'英文單字33-35 · Unit 35 詞條；例句自編'});
    }
    return pool;
  };
  const oldEn35UnitPool = newUnitPool;
  newUnitPool = function() {
    if (!en35IsCurrent()) return oldEn35UnitPool();
    const seen = new Set(reviewStore().events.map(event => event.snapshot?.[4]));
    return en35Questions.filter(q => grammarQuestionDue([q.stem]))
      .sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id)));
  };

  // 週考卷螢光字：放進既有字庫，未在 12/13 之後用同一題型、不看提示答對前，複習排在前面。
  const en35ExamIndex = new Map(dailyEn35ExamWords.map(row => [wordKey(row[0]), row]));
  const beforeEn35ExamWords = libraryWords;
  libraryWords = function(scope = 'existing') {
    const pool = beforeEn35ExamWords(scope);
    if (scope === 'new' || date() < '2026-12-13') return pool;
    const merged = new Map(pool.map(row => [wordKey(row[0]), row]));
    for (const [word, meaning, stem] of dailyEn35ExamWords) {
      if (!merged.has(wordKey(word))) merged.set(wordKey(word), [word, meaning, stem.replace('_____', word)]);
    }
    return [...merged.values()];
  };
  const beforeEn35ExamStatus = reviewWordStatus;
  reviewWordStatus = function(word, mode, evidence) {
    const status = beforeEn35ExamStatus(word, mode, evidence);
    const key = wordKey(word);
    if (!en35ExamIndex.has(key) || date() < '2026-12-13') return status;
    const confirmed = evidence.some(event => wordKey(event.word) === key && event.mode === mode &&
      event.day > '2026-12-13' && event.correct && event.help === 'none' && event.teaching === false);
    return confirmed ? status : {...status, priority:Math.min(status.priority, -3)};
  };

  // 新單字一律拼字（孩子要求，家長 12/13）：Unit 35 起的單元新字，新教材和到期複習都出拼字題。
  const en35SpellKeys = () => new Set(allUnits().filter(unit => Number(unit.unit) >= 35)
    .flatMap(unit => unit.words.map(w => wordKey(w[0]))));
  // 考試前停拼字（EN_TYPING_ON，家長 12/30）：這些字改用點選，照一般單字出題。
  const en35SpellOnly = word => EN_TYPING_ON && typeof word === 'string' && en35SpellKeys().has(wordKey(word));
  const beforeEn35Select = selectVocabulary;
  selectVocabulary = function(pool, n = 20, scope = 'existing') {
    const used = new Set();
    return beforeEn35Select(pool, n, scope).map(x => en35SpellOnly(x.w[0]) ? {...x, mode:'spell'} : x)
      .filter(x => { const key = wordKey(x.w[0]) + ':' + x.mode; if (used.has(key)) return false; used.add(key); return true; });
  };
  const beforeEn35Question = vocabularyQuestion;
  vocabularyQuestion = function(choice, optionsPool) {
    if (!choice || !en35SpellOnly(choice.w?.[0])) return beforeEn35Question(choice, optionsPool);
    const q = beforeEn35Question({...choice, mode:'spell'}, optionsPool);
    const row = dailyEn35WordRows.find(r => wordKey(r[0]) === wordKey(choice.w[0]));
    if (q && row) q[3] = row[3].replace('_____', row[0]) + ' · ' + row[0] + '＝' + row[1];
    return q;
  };
  // 拼字練到穩定，就算認得（英翻中、中翻英不再另外出）。
  const beforeEn35Status = vocabularyStatus;
  vocabularyStatus = function(word, mode, events) {
    return mode !== 'spell' && en35SpellOnly(word) ? beforeEn35Status(word, 'spell', events) : beforeEn35Status(word, mode, events);
  };
  const beforeEn35Answer = answer;
  answer = function(...args) {
    const a = S.active, q = a && questions(a)[a.pos], input = $('#ans');
    if (q && !q[1] && input && dailyEn35SpellAliases[q[4]]) {
      const typed = input.value.trim().toLowerCase();
      if (dailyEn35SpellAliases[q[4]].includes(typed)) input.value = q[4];
    }
    return beforeEn35Answer(...args);
  };
  syncUnits();
}
