'use strict';

const reviewWordModes = ['cloze', 'en', 'zh'];
// 英文只用點選（家長 12/30「照這樣改」：考試全部是選擇題）：到 2027-03-13 考試前不出拼字題、不出句型翻譯。
// 考後要恢復，把 EN_TYPING_ON 改成 true（單字拼字、單元 35 起的新單字拼字、句型翻譯一起回來）。舊的拼字紀錄都留著。
const EN_TYPING_ON = false;
const newWordModes = EN_TYPING_ON ? ['cloze', 'en', 'zh', 'spell'] : ['cloze', 'en', 'zh'];

// Original sentences for the current course and the first unlocked 7000-word lists.
const practiceWordSentences = [
  ['the', '定冠詞（已提過的人或物）', 'I found a key. _____ key was under my bed.'],
  ['and', '和', 'I brought a pencil _____ a notebook to class.'],
  ['in', '在……裡面', 'The apples are _____ the bag.'],
  ['have', '有', 'We _____ two tickets for the show.'],
  ['with', '和……一起', 'I went to the park _____ my sister.'],
  ['on', '在……上面', 'The book is _____ the desk.'],
  ['she', '她', 'My aunt is a nurse. _____ works at a hospital.'],
  ['at', '在（某時刻）', 'The train leaves _____ eight o’clock.'],
  ['but', '但是', 'The bag is small, _____ it can hold all my books.'],
  ['from', '來自', 'This letter is _____ my friend in Japan.'],
  ['or', '或者', 'Would you like tea _____ juice?'],
  ['an', '一個（用在母音音素前）', 'I ate _____ apple after lunch.'],
  ['will', '將會', 'I _____ call you when I get home tonight.'],
  ['say', '說', 'Please _____ your name slowly.'],
  ['can', '能夠', 'Ben _____ swim across the small pool now.'],
  ['what', '什麼', '_____ did you eat for breakfast?'],
  ['if', '如果', 'Take an umbrella _____ it rains.'],
  ['make', '做、製作', 'Let’s _____ a paper boat.'],
  ['who', '誰', '_____ left this umbrella by the door?'],
  ['see', '看見', 'I can _____ the moon through the window.'],
  ['know', '知道', 'Do you _____ the answer to this question?'],
  ['take', '搭乘', 'We can _____ the bus to the zoo.'],
  ['when', '何時', '_____ does your class end?'],
  ['two', '二、兩個', 'Anna bought _____ tickets, one for herself and one for me.'],
  ['ferry', '渡輪', 'We took a _____ across the river.'],
  ['airplane', '飛機', 'The _____ took off from the airport.'],
  ['flight', '航班', 'Our _____ to Tokyo leaves at six.'],
  ['subway', '地鐵', 'We took the _____ from the station under the city hall.'],
  ['traffic', '交通', 'Heavy _____ made us late for school.'],
  ['public', '公共的', 'Anyone can borrow books from this _____ library.'],
  ['truck', '卡車', 'A large _____ carried the boxes to our new home.'],
  ['helicopter', '直升機', 'The rescue _____ landed on the roof.'],
  ['engine', '引擎', 'Dad turned off the car’s _____ before getting out.'],
  ['wheel', '車輪', 'The front _____ of my bicycle stopped turning.'],
  ['sidewalk', '人行道', 'Walk on the _____, away from the moving cars.'],
  ['tunnel', '隧道', 'The train went through a long _____ under the mountain.'],
  ['platform', '月台', 'Wait on the _____ until the train stops.'],
];

let wordClozeIndex;
function wordClozeExamples() {
  if (wordClozeIndex) return wordClozeIndex;
  const index = new Map();
  function add(word, gloss, stem, sentence, source) {
    const key = wordKey(word);
    if (!stem || !gloss || index.has(key)) return;
    index.set(key, {gloss, stem, sentence, source});
  }
  // 上課「單字&例句」的課本原句最優先（2026-12-02）。
  if (typeof courseWordSentences !== 'undefined') {
    for (const [word, gloss, stem] of courseWordSentences) {
      add(word, gloss, stem, stem.replace('_____', stem.startsWith('_____') ? word[0].toUpperCase() + word.slice(1) : word), '上課單字例句');
    }
  }
  for (const [word, gloss, stem] of unit32WorksheetExamples) {
    add(word, gloss, stem, stem.replace('_____', word), unit32WorksheetSource);
  }
  for (const [word, gloss, stem] of unit31Retest2Words) {
    add(word, gloss, stem, stem.replace('_____', word), unit31Retest2Source);
  }
  for (const [word, gloss, stem] of [...practiceWordSentences, ...supplementalWordSentences]) {
    add(word, gloss, stem, stem.replace('_____', stem.startsWith('_____') ? word[0].toUpperCase() + word.slice(1) : word), '自編練習例句');
  }
  for (const question of infernoSentenceBank()) {
    const stem = question.stem.split('\n')[0];
    const gloss = question.explain.split('\n').at(-1).split('＝')[1];
    if (stem.split('_____').length === 2) add(question.word, gloss, stem, question.sentence, question.source);
  }
  const unit31 = typeof UNIT31_REVIEWED === 'undefined' ? [] : UNIT31_REVIEWED.vocabulary
    .filter(row => row.verified).map(row => [row.word, row.meaning, row.sentence]);
  for (const [word, gloss, sentence] of [...unit31, ...V]) {
    if (typeof sentence !== 'string' || !/^[a-z]+(?:[ '-][a-z]+)*$/i.test(word)) continue;
    const pattern = new RegExp('\\b' + word + '\\b', 'gi');
    if ([...sentence.matchAll(pattern)].length === 1) add(word, gloss, sentence.replace(pattern, '_____'), sentence, '字庫例句');
  }
  wordClozeIndex = index;
  return index;
}

function wordChoiceOptions(word, pool, mode) {
  const en = mode === 'en', reading = wordKey(word[0]);
  return [...new Set(shuffled(pool.filter(w => wordKey(w[0]) !== reading && w[1] !== word[1] &&
    !sameMeaning(wordKey(w[0]), reading))).map(w => en ? w[1] : w[0]))].slice(0, 3);
}

function vocabularyQuestion({w, mode}, optionsPool) {
  const en = mode === 'en', cloze = mode === 'cloze', answer = en ? w[1] : w[0];
  const example = cloze ? wordClozeExamples().get(wordKey(w[0])) : null;
  const label = {en:'英翻中', zh:'中翻英', cloze:'例句填空', spell:'英文拼字'}[mode];
  // 2026-12-01 家長決定：例句題不再附中文詞義提示，詞義只在作答後的解說出現。
  const stem = example ? example.stem : en ? w[0] : w[1];
  const choices = mode === 'spell' ? null : shuffled([answer, ...wordChoiceOptions(w, optionsPool, mode)]);
  // A word without an independent choice can still be shown in the word list.
  if (choices && choices.length < 2) return null;
  const question = [label + '：' + stem, choices, answer,
    example ? example.sentence + ' · ' + w[0] + '＝' + example.gloss : w[0] + '＝' + w[1], w[0], mode];
  if (example) question[8] = {source:example.source};
  return question;
}

function reviewWordStatus(word, mode, evidence) {
  const status = vocabularyStatus(word, mode, evidence);
  const key = wordKey(word);
  const hasExample = wordClozeExamples().has(key);
  if (mode !== (hasExample ? 'cloze' : 'zh')) return status;
  // Carry past spelling misses forward through a question format available for review.
  const miss = evidence.findLast(e => wordKey(e.word) === key && (e.mode === 'spell' || !hasExample && e.mode === 'cloze'));
  if (miss?.correct !== false || evidence.some(e => wordKey(e.word) === key && e.mode === mode && e.time > miss.time)) return status;
  return {...status, priority:Math.min(status.priority, vocabularyStatus(word, miss.mode, evidence).priority)};
}

selectVocabulary = function (pool, n = 20, scope = 'existing') {
  if (n < 1) return [];
  const modes = scope === 'new' ? newWordModes : reviewWordModes;
  // 停拼字時，新單字以前拼錯的紀錄也要帶到點選題型（reviewWordStatus）。
  const statusFor = scope === 'new' && EN_TYPING_ON ? vocabularyStatus : reviewWordStatus;
  const evidence = vocabularyEvidence(), examples = wordClozeExamples();
  const words = [...new Map(pool.map(w => [wordKey(w[0]), w])).values()];
  const candidates = words.flatMap(w => modes.filter(mode => mode !== 'cloze' || examples.has(wordKey(w[0])))
    .map(mode => ({w, mode, status:statusFor(w[0], mode, evidence), tie:Math.random()})))
    .filter(x => x.status.priority < 100)
    .sort((a,b) => a.status.priority - b.status.priority || a.tie - b.tie);
  const used = new Set(), selected = [];
  function add(x) {
    if (!x || used.has(wordKey(x.w[0]))) return;
    used.add(wordKey(x.w[0]));
    selected.push(x);
  }
  // Reserve each eligible mode when there is room, then fill by review priority.
  if (n >= modes.length) for (const mode of modes) add(candidates.find(x => x.mode === mode && !used.has(wordKey(x.w[0]))));
  for (const x of candidates) {
    if (selected.length === n) break;
    add(x);
  }
  return shuffled(selected);
};

mixedVocabulary = function (pool, n = 20, scope = 'existing', optionsPool = pool) {
  const chosen = selectVocabulary(pool, n, scope);
  const questions = chosen.map(x => vocabularyQuestion(x, optionsPool)).filter(Boolean);
  for (const q of questions) q[6] = scope;
  return questions.length === n ? questions : null;
};

notebookQuestion = function (choice, reason) {
  const q = vocabularyQuestion(choice, libraryWords());
  if (q) q[8] = {...q[8], selection:reason};
  return q;
};
