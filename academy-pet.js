// Pet practice uses separate evidence so optional play cannot advance formal mastery.
const PET_CARE = {
  english: {
    word: ['apple', ['蘋果','香蕉','梨子'], 0],
    sentence: ['Put the apple next to the bowl.', ['把蘋果放進碗裡','把蘋果放在碗旁','把碗放在蘋果上'], 1],
    clean: ['The dragon eat fish every day.', ['eating','eat','eats'], 2]
  },

};
const CHINESE_PET_CARE={
  shape:{label:'形音義',area:'forest'},
  idiom:{label:'成語應用比對',area:'words'},
  clean:{label:'改錯字',area:'correction'}
};
function petCareUsesAudio(subject,mode){
  return subject==='english' && (mode==='word'||mode==='sentence');
}
function chinesePetCareQuestion(mode){
  const {area}=CHINESE_PET_CARE[mode];
  const pool=cnPracticePool(area).filter(q=>mode!=='idiom'||q.skill==='成語用法');
  if(!pool.length) return null;
  const day=Math.floor(Date.parse(careToday())/86400000);
  const q=pool[day%pool.length];
  return {prompt:q.stem,choices:q.opts,correct:q.opts.indexOf(q.ans),id:q.id,explanation:q.explain};
}
let careRound=null;
const careToday=()=>missionDate(new Date());
function validPetCare(care,subject){
  return care===undefined || Array.isArray(care) && care.every(row=>row &&
    typeof row.day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(row.day) &&
    (subject==='chinese'?Object.hasOwn(CHINESE_PET_CARE,row.mode)||['word','sentence'].includes(row.mode):Object.hasOwn(PET_CARE[subject]||{},row.mode)) &&
    Number.isInteger(row.first) && row.first>=0 && row.first<(subject==='chinese'&&row.questionId?4:3) &&
    (row.questionId===undefined||typeof row.questionId==='string') &&
    Number.isInteger(row.plays) && row.plays>=0 && typeof row.textHelp==='boolean');
}
function petCarePanel(subject,pet,stage){
  const r=careRound?.subject===subject?careRound:null;
  const label=stage?'聽短句':'聽單字';
  const mode=stage?'sentence':'word';
  const actions=subject==='chinese'
    ? Object.entries(CHINESE_PET_CARE).map(([key,item])=>
        focusButton(key==='clean'?(stage?'幫寵物打掃':'整理蛋窩')+' · '+item.label:item.label,
          "openPetCare('chinese','"+key+"')",false,key==='shape')).join('')
    : focusButton(label,"openPetCare('"+subject+"','"+mode+"')",false,true)+
    focusButton(stage?'幫寵物打掃':'整理蛋窩',"openPetCare('"+subject+"','clean')");
  let challenge='';
  if(r){
    const {prompt,choices}=r.question;
    challenge='<div class="academy-pet-care">'+(r.mode==='clean'?petCareHabitat(subject,pet,stage,r):'')+
      '<p role="status">'+E(r.message||'')+'</p>';
    if(!r.done){
      const isListening=petCareUsesAudio(subject,r.mode);
      challenge+=(isListening?focusButton('播放音訊',"playPetCare('"+subject+"')")+(typeof listenSpeedBar==='function'?listenSpeedBar():'')+
        focusButton('看文字提示',"showPetCareText('"+subject+"')"):subject==='english'?'<p>選出正確寫法</p>':'')+
        (!isListening||r.textHelp?'<p class="academy-pet-care-prompt">'+E(prompt)+'</p>':'')+
        '<div class="academy-pet-actions">'+choices.map((choice,i)=>focusButton(choice,
          "answerPetCare('"+subject+"',"+i+")",isListening&&!r.plays&&!r.textHelp)).join('')+'</div>';
    }
    if(r.done&&r.question.explanation) challenge+='<p>'+E(r.question.explanation)+'</p>';
    challenge+='</div>';
  }
  return '<p>親密度 '+(pet.care?.length||0)+'</p><div class="academy-pet-actions">'+actions+'</div>'+challenge;
}
function openPetCare(subject,mode){
  const pet=S.academyPets?.[subject];
  const modes=subject==='chinese'?CHINESE_PET_CARE:PET_CARE[subject];
  if(!saving||loadValidationFailed||!pet||!modes||!Object.hasOwn(modes,mode)||
    mode==='sentence'&&!academyPetStage(pet)) return;
  if(careRound?.subject===subject && careRound.mode===mode && careRound.day===careToday() && !careRound.done) return;
  const english=PET_CARE[subject]?.[mode];
  const question=english?{prompt:english[0],choices:english[1],correct:english[2]}:chinesePetCareQuestion(mode);
  if(!question){note('這類題目還在準備中。');return}
  careRound={subject,mode,question,day:careToday(),plays:0,textHelp:false,first:null,done:false};
  render();
}
function playPetCare(subject){
  const r=careRound;
  if(r?.subject!==subject||r.done||!petCareUsesAudio(subject,r.mode)) return;
  if(!window.speechSynthesis||typeof SpeechSynthesisUtterance!=='function'){
    r.message='這台裝置暫時無法播放。可以改用文字提示。';
  }else{
    const audio=new SpeechSynthesisUtterance(r.question.prompt);
    audio.lang='en-US';
    audio.rate=typeof listenSpeed==='function'?listenSpeed():1;
    r.message='播放中…';
    const update=message=>{
      if(careRound!==r||r.done) return;
      r.message=message;
      render();
    };
    audio.onend=()=>{r.plays++;update('聽完了，請選一個答案。')};
    audio.onerror=()=>update('播放未完成，可以重試或使用文字提示。');
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(audio);
  }
  render();
}
function showPetCareText(subject){
  if(careRound?.subject!==subject||careRound.done||!petCareUsesAudio(subject,careRound.mode)) return;
  careRound.textHelp=true;
  render();
}
function answerPetCare(subject,index){
  const r=careRound,pet=S.academyPets?.[subject];
  if(!saving||loadValidationFailed||!pet||r?.subject!==subject||r.done||
    r.day!==careToday()||!Number.isInteger(index)||index<0||index>=r.question.choices.length||
    (petCareUsesAudio(subject,r.mode)&&!r.plays&&!r.textHelp)) return;
  if(r.first===null){r.first=index;r.firstPlays=r.plays;r.firstTextHelp=r.textHelp}
  if(index!==r.question.correct){
    r.message=petCareUsesAudio(subject,r.mode)?'再試一次。你可以重聽或看文字。':'再讀一次題目，試試其他選項。';
  }else{
    pet.care??=[];
    const earns=!pet.care.some(row=>row.day===r.day&&row.mode===r.mode);
    if(earns) pet.care.push({mode:r.mode,day:r.day,first:r.first,plays:r.firstPlays,textHelp:r.firstTextHelp,...(r.question.id?{questionId:r.question.id}:{})});
    r.done=true;
    r.message=earns?'牠開心地靠過來。親密度 +1':'牠開心地靠過來。';
    if(earns&&subject==='english'&&r.mode==='sentence'&&academyPetFood(pet)>0) pet.fed++;
    save();
  }
  render();
}

'use strict';

const ACADEMY_PETS = Object.freeze({
  griffin: { name: '星鐘獅鷲', column: 0, play: '牠抖開翅膀，胸前的小鐘亮起來。' },
  dragon: { name: '墨焰小龍', column: 1, play: '牠吐出一小團紫色符文煙。' },
  deer: { name: '月角鹿', column: 2, play: '牠低下頭，鹿角開出月光花。' },
});
const PET_SUBJECTS = ['english', 'chinese'];
const PET_STAGES = ['魔法蛋', '幼年', '成長期', '完整型態'];
const PET_STAGE_DAYS = [10, 20, 30];
let petReaction = null;

function petPracticeDay(time) {
  if (typeof time !== 'string' || !Number.isFinite(Date.parse(time))) return null;
  return missionDate(new Date(time));
}

// 2026-12-10 起每個項目各自完成：某一天英文三項（文法、單字、閱讀）或國文四項（形音義、成語應用、白話、文言）
// 都至少完成一回，就算「完成今天的冒險」。舊版整回完成的紀錄照舊計算。
function petItemCompletions(subject, tasks) {
  const days = new Map();
  for (const c of S.itemRewards?.claims ?? []) {
    if (c.subject !== subject) continue;
    const day = String(c.round).slice(0, 10), entry = days.get(day) || {tasks: new Set(), time: c.time};
    entry.tasks.add(c.task);
    if (c.time > entry.time) entry.time = c.time;
    days.set(day, entry);
  }
  return [...days.values()].filter(e => tasks.every(t => e.tasks.has(t))).map(e => ({time: e.time}));
}

function petDailyCompletions() {
  return {
    english: [...(S.dailyAutoRewards?.claims ?? []), ...petItemCompletions('english', ['grammar', 'words', 'read'])],
    chinese: [...(S.chinese?.daily40?.claims ?? []).filter(c => c.scope === 'daily' && c.task === 'mixed'),
      ...petItemCompletions('chinese', ['sound', 'idiom', 'vern', 'classic'])],
  };
}

function updateAcademyPet() {
  if (!saving || loadValidationFailed) return;
  const today = missionDate(new Date());
  const completions = petDailyCompletions();
  for (const subject of PET_SUBJECTS) {
    let pet = S.academyPets?.[subject];
    const days = [...new Set(completions[subject].map(c => petPracticeDay(c.time)).filter(day =>
      day && day <= today && (pet ? day >= pet.days[0] : day === today)
    ))].sort();
    if (!days.length) continue;
    if (!pet) {
      const kinds = Object.keys(ACADEMY_PETS);
      if (!S.academyPets) S.academyPets = {};
      pet = S.academyPets[subject] = {
        kind: kinds[Math.floor(Math.random() * kinds.length)], days: [], fed: 0,
      };
    }
    pet.days = [...new Set([...pet.days, ...days])].sort();
  }
}

function academyPetStage(pet) {
  return PET_STAGE_DAYS.filter(threshold => pet.days.length >= threshold).length;
}

function academyPetFood(pet) {
  return Math.max(0, pet.days.length - PET_STAGE_DAYS[0] + 1) - pet.fed;
}

function interactWithAcademyPet(subject, action) {
  if (!saving || loadValidationFailed || !PET_SUBJECTS.includes(subject)) return;
  const pet = S.academyPets?.[subject];
  if (!pet) return;
  const stage = academyPetStage(pet);
  let message;
  if (action === 'pet') {
    message = stage ? '牠靠過來，輕輕蹭了蹭你的手。' : '蛋輕輕晃了一下。';
  } else if (stage && action === 'play') {
    message = ACADEMY_PETS[pet.kind].play;
  } else if (stage && action === 'feed' && academyPetFood(pet) > 0) {
    pet.fed++;
    message = '牠開心地吃完了這份飼料。';
  } else {
    return;
  }
  petReaction = { subject, action, message };
  render();
  petReaction = null;
}

function academyPetArt(pet, stage, eggPhase, motion = '') {
  if (stage) {
    return '<span class="academy-pet-portrait academy-pet-portrait--column-' + ACADEMY_PETS[pet.kind].column +
      ' academy-pet-portrait--stage-' + stage + motion + '" aria-hidden="true"></span>';
  }
  const eggTone = pet ? ' academy-pet-egg--' + pet.kind : '';
  return '<span class="academy-pet-egg academy-pet-egg-phase-' + eggPhase + eggTone + motion + '" aria-hidden="true"></span>';
}

function petCareHabitat(subject, pet, stage, round) {
  const tidy = round.done || pet.care?.some(row => row.day === round.day && row.mode === 'clean');
  const place = stage ? '寵物小屋' : '魔法蛋窩';
  const state = tidy ? '已整理乾淨' : '落葉和碎枝待整理';
  return '<figure class="academy-pet-habitat academy-pet-habitat--' + subject +
    (tidy ? ' academy-pet-habitat--tidy' : '') + '">' +
    '<div class="academy-pet-habitat-scene" aria-hidden="true">' +
    '<span class="academy-pet-habitat-moon"></span>' +
    '<span class="academy-pet-habitat-lantern"></span>' +
    '<span class="academy-pet-habitat-bedding"></span>' +
    '<span class="academy-pet-habitat-occupant">' + academyPetArt(pet, stage, academyPetEggPhase(pet.days.length)) + '</span>' +
    '<span class="academy-pet-habitat-debris"><i></i><i></i><i></i><i></i></span>' +
    '<span class="academy-pet-habitat-glints"><i></i><i></i><i></i></span></div>' +
    '<figcaption><strong>' + place + '</strong><span>' + state + '</span></figcaption></figure>';
}

function academyPetEggPhase(days) {
  return days >= 9 ? 3 : days >= 6 ? 2 : days >= 3 ? 1 : 0;
}

function academyPetPanel(subject) {
  const pet = S.academyPets?.[subject];
  const subjectName = subject === 'english' ? '英文' : '國文';
  const days = pet?.days.length ?? 0;
  const stage = pet ? academyPetStage(pet) : 0;
  const reaction = petReaction?.subject === subject ? petReaction : null;
  const motion = reaction ? ' academy-pet-react--' + reaction.action : '';
  const species = pet && ACADEMY_PETS[pet.kind];
  const eggPhase = academyPetEggPhase(days);
  const cleaning = careRound?.subject === subject && careRound.mode === 'clean';
  const art = cleaning ? '' : academyPetArt(pet, stage, eggPhase, motion);
  let title = subjectName + '魔法孵化室';
  let details = '<p>第一次完成' + (subject === 'english' ? '今天的英文冒險' : '國文每日任務') + '，就會隨機領到一顆魔法蛋。領蛋那天算第 1 日。</p>';

  if (pet) {
    title = subjectName + '夥伴 · ' + (stage ? species.name : '魔法蛋');
    const next = PET_STAGE_DAYS[stage];
    const meter = next
      ? '<p id="academy-pet-progress-' + subject + '">' + PET_STAGES[stage] + ' · 已完成 ' + days + ' / ' + next + ' 日</p>' +
        '<progress aria-labelledby="academy-pet-progress-' + subject + '" value="' + days + '" max="' + next + '"></progress>'
      : '<p>完整型態 · 已完成 ' + days + ' 日</p>';
    const guide = stage
      ? (next ? '再完成 ' + (next - days) + ' 個練習日，就能解鎖' + PET_STAGES[stage + 1] + '。' : '牠已長成，可以繼續餵食、玩耍和撫摸。')
      : ['蛋殼安靜地發著微光。', '蛋殼上的花紋亮了起來。', '蛋殼出現了細小裂紋。', '蛋在搖晃，再完成一天就會孵化。'][eggPhase];
    const action = (label, key, disabled = false, primary = false) =>
      focusButton(label, "interactWithAcademyPet('" + subject + "','" + key + "')", disabled, primary);
    const feed = academyPetFood(pet);
    const buttons = stage
      ? action('餵食 · ' + feed, 'feed', !feed, true) + action('一起玩耍', 'play') + action('摸摸牠', 'pet')
      : action('摸摸寵物蛋', 'pet');
    details = meter + '<p>' + guide + '</p><p>完成本科每日任務，每天計一次，休息日保留進度。</p>' +
      '<div class="academy-pet-actions">' + buttons + '</div><p role="status">' + E(reaction?.message ?? '') + '</p>';
  }
  if (pet) details += petCarePanel(subject, pet, stage);
  return '<section class="panel academy-pet' + (cleaning ? ' academy-pet--cleaning' : '') +
    '" aria-label="' + subjectName + '魔法寵物養成">' + art +
    '<div class="academy-pet-copy"><h2>' + title + '</h2>' + details + '</div></section>';
}

function placeAcademyPet(markup, subject) {
  const bonus = '<section class="panel focus-bonus"';
  return markup.replace(bonus, academyPetPanel(subject) + bonus);
}

const academyPetEnglishHub = focusedEnglishHub;
focusedEnglishHub = function () { return placeAcademyPet(academyPetEnglishHub(), 'english'); };
const academyPetChineseHub = focusedChineseHub;
focusedChineseHub = function () { return placeAcademyPet(academyPetChineseHub(), 'chinese'); };

const academyPetValidateBase = valid;
valid = function (s) {
  if (!academyPetValidateBase(s)) return false;
  if (!Object.hasOwn(s, 'academyPets')) return true;
  const pets = s.academyPets;
  if (!pets || typeof pets !== 'object' || Array.isArray(pets)) return false;
  return Object.entries(pets).every(([subject, pet]) =>
    PET_SUBJECTS.includes(subject) && pet && Object.hasOwn(ACADEMY_PETS, pet.kind) &&
    Array.isArray(pet.days) && pet.days.length > 0 &&
    pet.days.every((day, i) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && (!i || pet.days[i - 1] < day)) &&
    validPetCare(pet.care, subject) && Number.isSafeInteger(pet.fed) && pet.fed >= 0 && academyPetFood(pet) >= 0
  );
};

function practicePetContext(screen = view) {
  const runs = {
    quest: S.active,
    reading: S.campaign?.reading,
    battle: S.battle?.phase === 'over' ? null : S.battle,
    inferno: S.combat?.active,
    challengeQuiz: S.towerChallenges?.active?.[S.towerChallenges?.grade],
    towerQuiz: S.expansion?.tower?.active,
    epicQuiz: S.epicRoad?.active?.[S.epicRoad?.chapter],
    videoFollowup: screen === 'videoFollowup' ? S.videoFollowups?.[missionDate()] : null,
    cnQuiz: S.chinese?.active,
  };
  const run = runs[screen];
  return run?.id ? { key: screen + ':' + run.id, subject: screen === 'cnQuiz' ? 'chinese' : 'english', answers: run.rows?.length ?? 0 } : null;
}

function practicePetIntroduction(subject) {
  const name = subject === 'english' ? '英文' : '國文';
  const pet = S.academyPets?.[subject];
  let message = '完成' + name + '每日任務，就能領到這一科的魔法蛋。';
  if (pet) {
    const stage = academyPetStage(pet);
    const days = pet.days.length;
    if (!stage) {
      message = name + '的魔法蛋已累積 ' + days + ' / 10 個練習日，再完成 ' + (10 - days) + ' 日就會孵化。';
    } else {
      const species = ACADEMY_PETS[pet.kind];
      message = name + '的' + species.name + '正在等你。' +
        (stage < 3 ? '再完成 ' + (PET_STAGE_DAYS[stage] - days) + ' 個' + name + '練習日就會進化。' : '牠已長成完整型態。') +
        '回每日任務頁就能餵牠、摸摸牠或一起玩。';
    }
  }
  return '<aside class="panel practice-pet-intro" aria-label="小幫手介紹寵物">' +
    helperSprite() + '<div><strong>小幫手說</strong><p>' + E(message) + '</p></div></aside>';
}

let currentPracticePetIntro = null;
const practicePetRender = render;
render = function () {
  practicePetRender();
  const entry = practicePetContext();
  if (!entry || entry.key !== currentPracticePetIntro?.key) currentPracticePetIntro = entry;
  if (entry && entry.answers === currentPracticePetIntro.answers) {
    $('#app').insertAdjacentHTML('afterbegin', practicePetIntroduction(entry.subject));
  }
};
