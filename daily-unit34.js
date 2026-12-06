'use strict';
// Unit 34 學校與科目單字（24 字）與現在完成式新單元。自 2026-12-07 起成為最新單元。
// 例句與題目為自編；單字範圍依「英文單字33-35」Unit 34 詞條。不含作答資料。
const dailyEn34WordRows = [
  ["education","教育",1,"A good _____ helps children grow into helpful adults."],
  ["primary","初級的；主要的",1,"The _____ goal of this plan is to save water.（指主要的）"],
  ["elementary school","小學",1,"My little brother just started _____ and learned to read.（指小學）"],
  ["secondary","中等的",2,"A _____ school teaches students after the first stage of school.（指中等的）"],
  ["junior high school","國中",1,"After elementary school, Amy will spend three years in _____.（指國中）"],
  ["senior high school","高中",1,"Students take an exam to enter _____ after junior high school.（指高中）"],
  ["degree","學位",2,"He studied for four years to get a college _____.（指學位）"],
  ["department","系；部門",2,"Tom works in the sales _____ of a big company."],
  ["major","主修",2,"Her _____ in college is history.（指主修科目）"],
  ["college","大學；學院",2,"He studies at a medical _____ near the hospital.（指學院）"],
  ["semester","學期",2,"The new _____ starts in September, and we get new books."],
  ["university","大學",2,"She wants to attend a large public _____ with many departments.（指綜合大學）"],
  ["subject","科目",3,"Math is my favorite _____ at school.（指科目）"],
  ["physics","物理",3,"In _____ class, we learned why a ball falls to the ground."],
  ["biology","生物",3,"We studied plants and animals in _____ class."],
  ["chemistry","化學",3,"We mixed two liquids in _____ class and the color changed."],
  ["Chinese","華語（中文）",3,"Wang Lin is from Taipei, so his first language is _____.（指華語）"],
  ["English","英文",3,"We use _____ to talk with students from other countries.（指英語）"],
  ["knowledge","知識",4,"Reading many books gives you more _____ about the world."],
  ["geography","地理",4,"In _____ class, we looked at a map and found the rivers."],
  ["history","歷史",4,"We learned about ancient kings in _____ class."],
  ["music","音樂",4,"Lily plays the piano in _____ class."],
  ["science","科學",4,"The _____ museum has many experiments for children to try.（指科學）"],
  ["PE","體育",4,"We run and play basketball in _____ class.（指體育）"]];
const dailyEn34GrammarRows = [
  ["Mark ___ his homework, so he can watch TV now.","has finished","has finish","finishes","is finish","過去的動作已完成，造成「現在可以看電視」的結果，用 has＋過去分詞。"],
  ["She has played the piano ___ she was five.","since","for","ago","yesterday","she was five 是過去時間點的子句，用 since。"],
  ["___ Tom ever eaten durian?","Has","Have","Did","Is","Tom 是第三人稱單數，Has＋主詞＋ever＋過去分詞問經驗。"],
  ["I have ___ to Hualien three times.","been","gone","went","going","說去過幾次用 have been to；have gone to 表示人還沒回來。"],
  ["My aunt has ___ in Canada since 2010.","lived","live","living","lives","has 後面接過去分詞 lived。"],
  ["The shop opened two years ago. = The shop ___ open for two years.","has been","is been","has be","was being","開到現在一段時間，用 has been＋形容詞，配 for＋一段時間。"]];
if (typeof LEARNED_GRAMMAR !== 'undefined' && typeof dailyEn33WordRows !== 'undefined') {
  const en34Source = '115 Unit 34 現在完成式與學校科目單字';
  const en34Questions = dailyEn34GrammarRows.map(([stem,answer,b,c,d,explain], i) => ({
    id:'u34-weekly-' + (i+1), unit:'34', skill:'u34-pp', topic:'現在完成式',
    source:en34Source, number:i+1, answerSource:'自編',
    stem, options:[answer,b,c,d], answer, explain,
  }));
  const en34Ids = new Set(en34Questions.map(q => q.id));
  LEARNED_GRAMMAR.guides['u34-pp'] = {topic:'Unit 34 現在完成式',
    rule:'現在完成式：have／has＋過去分詞；for＋一段時間、since＋過去時間點。',
    example:'She has lived here since 2020.',limit:'有 yesterday、ago、last year 等明確過去時間時用過去式。'};
  const toEn34Snapshot = examQuestion;
  examQuestion = function(q, scope) {
    const snapshot = toEn34Snapshot(q, scope);
    if (en34Ids.has(q.id)) {
      snapshot[1] = shuffled(snapshot[1]);
      snapshot[8].unit = q.unit;
    }
    return snapshot;
  };
  const en34Unit = {unit:'34', title:'現在完成式與學校、科目單字', source:en34Source,
    words:dailyEn34WordRows.map(([word,meaning]) => [word,meaning]),
    lessons:[{id:'u34-weekly',name:'現在完成式',rule:LEARNED_GRAMMAR.guides['u34-pp'].rule,desc:'have／has＋過去分詞、for 與 since、been 與 gone',
      q:en34Questions.map(q => examQuestion(q,'new'))}]};
  const beforeEn34ListedUnits = allUnits;
  let en34Registered = false;
  allUnits = function() {
    const prior = beforeEn34ListedUnits();
    if (date() < '2026-12-07' || prior.some(unit => unit.unit === '34')) return prior;
    if (!en34Registered) {
      EXAM_QUESTIONS.push(...en34Questions);
      en34Registered = true;
    }
    return [...prior,en34Unit];
  };
  const en34IsCurrent = () => latestWeeklyUnit() === en34Unit;

  const oldEn34Guide = examBasicGuide;
  examBasicGuide = function(q) {
    const raw = en34Ids.has(q?.[4]) && en34Questions.find(item => item.id === q[4]);
    const guide = raw && LEARNED_GRAMMAR.guides[raw.skill];
    return guide ? guide.rule + ' 例句：' + guide.example : oldEn34Guide(q);
  };
  const oldEn34ReviewSkill = reviewSkill;
  reviewSkill = function(q) {
    return en34Questions.find(raw => raw.id === q?.[4])?.skill || oldEn34ReviewSkill(q);
  };
  const oldEn34Application = newUnitApplication;
  newUnitApplication = function(q, level) {
    return en34Ids.has(q.id) ? examQuestion(q,'new') : oldEn34Application(q,level);
  };
  const oldEn34WordExamples = wordClozeExamples;
  wordClozeExamples = function() {
    const pool = oldEn34WordExamples();
    if (en34IsCurrent()) for (const [word,gloss,,stem] of dailyEn34WordRows) {
      pool.set(wordKey(word),{stem,gloss,sentence:stem.replace('_____',word),
        source:'英文單字33-35 · Unit 34 詞條；例句自編'});
    }
    return pool;
  };
  const oldEn34UnitPool = newUnitPool;
  newUnitPool = function() {
    if (!en34IsCurrent()) return oldEn34UnitPool();
    const seen = new Set(reviewStore().events.map(event => event.snapshot?.[4]));
    return en34Questions.filter(q => grammarQuestionDue([q.stem]))
      .sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id)));
  };
  syncUnits();
}
