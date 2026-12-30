'use strict';

// 每個項目的題量（2026-12-10 家長決定；12/11 英文改兩種組成穿插；12/12 家長決定文法每天都是 20 題，見 poolMakeSnapshot）：英文 文法20、單字30、閱讀1篇5題；
// 國文 形音義30、成語應用20、白話閱讀1篇3題、文言文1篇3題。每個項目各自完成、各自產生下一回合。
const POOL_ITEM_SIZES = {grammar:20, words:30, read:5, sound:30, idiom:20, vern:3, classic:3};
const POOL_QUOTAS = {
  grammarReview:20, grammarNewUnit:10, words:15, '四季時間詞回測':4, '易混字音回測':10,
  '文言強化':3, '字形改錯':10, '成語':20, '一般混合':3, '一般補足':4,
};
const POOL_KINDS = ['英文閱讀','白話','文言'];
const POOL_DAY = /^\d{4}-\d{2}-\d{2}$/;
const POOL_MUTABLE = ['priority','earliestDate','latestDate','tier','requires'];
const poolDay = key => String(key || '').slice(0,10);
const poolOrdinal = key => Number(String(key).match(/-r(\d+)$/)?.[1] || 0);
const poolTime = time => Number.isFinite(Date.parse(time));
const poolDate = day => typeof day==='string' && POOL_DAY.test(day) && poolTime(day) && new Date(day).toISOString().slice(0,10)===day;
const poolOffset = (day, n) => new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const poolTaipei = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'});
const poolActualDay = (row, fallback) => poolTime(row.time)?poolTaipei.format(new Date(row.time)):poolDay(row.day||fallback);
const poolText = value => typeof value==='string' && value.trim().length>0;
const poolList = value => Array.isArray(value) && value.every(poolText);
const poolSource = value => poolText(value?.kind) && poolText(value.ref);
const poolItems = pool => pool ? [...pool.english.grammar,...pool.english.words,...pool.english.readings,
  ...pool.chinese.language,...pool.chinese.passages] : [];
const poolRounds = () => initCampaign().poolRounds || {};
// 週五回測日已取消（家長 12/11 決定）：週五照一般練習出題，錯題回測併進每天的到期複習。
// 保留這個函式與 retestDay 欄位，舊紀錄與退回舊版都不受影響；改回去只要恢復上一版這一行。
const poolRetestDay = () => false;
// 練習卷錯題換句（家長 12/16 選擇混著出）：每回到期複習最多 2 題，其餘照原本順序。
const POOL_PAPER_MISTAKES_PER_ROUND = 2;
const poolPaperMistake = q => /^t\d{4}-w/.test(q?.family||'');
// 練習卷錯題什麼時候算練完、下一句輪到誰（2026-12-24 修正：以前答對也不會離開，同樣兩三句一直重出，後面的句子輪不到）。
// 沒看提示第一次就答對＝這一句練完；答錯的句子先換同觀念還沒出過的句子，都出過了才回來，而且隔 3 天以上。
const POOL_PAPER_RETRY_DAYS = 3;
function poolPaperTurn(pool, day, evidence) {
  const rows=id=>evidence.filter(r=>r.poolItemId===id&&(r.attempt??1)===1&&(r.poolRevision??1)>=(pool.requeued?.[id]||1));
  const paper=poolItems(pool).filter(poolPaperMistake), last=new Map(paper.map(q=>[q.itemId,rows(q.itemId).at(-1)]));
  const unseen=q=>!last.get(q.itemId), done=r=>r.correct===true&&!['hint','word_hint'].includes(r.help);
  const siblings=q=>paper.filter(x=>x.family===q.family&&x.itemId!==q.itemId);
  return {
    due(q) {
      const r=last.get(q.itemId);
      return !r||!done(r)&&r.day<=poolOffset(day,-POOL_PAPER_RETRY_DAYS)&&!siblings(q).some(unseen);
    },
    // 同觀念最近一句答錯，還沒出過的句子優先（隔天換句）。
    next(q) {
      const seen=siblings(q).map(x=>last.get(x.itemId)).filter(Boolean).sort((a,b)=>a.day.localeCompare(b.day)).at(-1);
      return unseen(q)&&!!seen&&!done(seen);
    }
  };
}
const poolRound = key => poolRounds()[key];
// 英文每日兩種組成穿插（家長 12/11 定案）：一三五組成 1，二四六組成 2（多英檢題型）；週日不排練習，若仍練習照組成 1。
const poolMix2Day = day => poolDate(String(day||'').slice(0,10)) && [2,4,6].includes(new Date(String(day).slice(0,10)+'T00:00:00Z').getUTCDay());
// 文法偵探題與定位測驗題沿用 grammarReview 欄位，只用 family 字首區分：det-（偵探）、place-（定位測驗）。
const poolPlacement = q => /^place-/.test(q?.family||'');
const poolDetective = q => /^det-/.test(q?.family||'');
// 題目池文法題屬於哪個單元（family／itemId／skill 裡的 u34- 這種前綴）；看不出來時回傳 null。
const poolGrammarUnit = q => {for(const v of [q?.family,q?.itemId,q?.skill]) {const m=/(?:^|[-:])u(\d+)-/.exec(v||''); if(m) return m[1];} return null;};
// 英檢中級字：放在 english.words，來源類別為「英檢中級字」，另附中文詞義與例句（例句可省略）。
const poolGeptWord = item => item?.word!==undefined && item.source?.kind==='英檢中級字';
// 英檢題型閱讀：放在 english.readings，level.genre 為「英檢」；只在二四六出。
const poolGeptReading = item => item?.kind==='英文閱讀' && item.level?.genre==='英檢';

function poolBank(subject, id) {
  if (subject==='chinese') return reviewedChinesePool().get(id);
  return EXAM_QUESTIONS.find(q=>q.id===id) || [...u30byId.values()].find(q=>q.id===id);
}

function poolEntryKind(item) {
  if (POOL_KINDS.includes(item.kind)) return item.kind;
  if (item.word !== undefined) return 'words';
  return item.slotCategory;
}

// 發布前核對：verify.check（Claude 自我核對日期，2026-12-02 起）；舊題目池用 verify.gpt，兩者擇一即可出題。
function poolVerified(item) { return poolDate(item?.verify?.check) || poolDate(item?.verify?.gpt); }
function poolEntryError(item) {
  if (!item || !/^(en|cn)-[a-z0-9][a-z0-9:_-]{0,110}$/i.test(item.itemId || '') ||
      ![1,2,3].includes(item.tier) || ![1,2,3,4,5].includes(item.priority) ||
      !poolDate(item.earliestDate) || (item.latestDate!=null && (!poolDate(item.latestDate)||item.latestDate<item.earliestDate)) ||
      !poolSource(item.source) || !poolText(item.variantGroup) || !poolDate(item.verify?.claude) ||
      (item.verify.gpt!=null && !poolDate(item.verify.gpt)) || (item.verify.check!=null && !poolDate(item.verify.check))) return '題目識別、來源、日期或核對欄位無效';
  const kind = poolEntryKind(item);
  const english = ['grammarReview','grammarNewUnit','words','英文閱讀'].includes(kind);
  if (!item.itemId.startsWith(english?'en-':'cn-') ||
      (kind!=='words' && item.subject!==(english?'english':'chinese'))) return '科別與題目類別不符';
  for (const key of ['variantOf','noSameRoundWith','noSameDayWith']) {
    if ((item[key]!==undefined && !poolList(item[key])) || item[key]?.some(v=>v===item.itemId||v===item.variantGroup)) return '換句或互斥設定無效';
  }
  if (POOL_KINDS.includes(kind)) {
    const questions = item.questions;
    // 私人教材篇章：公開題庫只留題目，文章只在家長裝置（private-materials.js），所以 text 必須是空的、不比對原文依據。
    const privateArticle = item.privateArticle === true;
    if (item.privateArticle !== undefined && (!privateArticle || item.text !== '')) return '私人教材篇章不能附文章內容';
    if (!poolText(item.title)||(!privateArticle&&!poolText(item.text))||!poolList(item.readingFocus)||!item.readingFocus.length ||
        !poolText(item.level?.length)||!poolText(item.level?.genre) ||
        !Array.isArray(questions)||questions.length!==5||new Set(questions.map(q=>q?.stem)).size!==5 ||
        questions.some(q=>!poolText(q?.stem)||!poolText(q.skill)||!poolText(q.explain)||!poolText(q.subSkill)||
          !poolText(q.evidenceLine)||(!privateArticle&&!item.text.replace(/\s+/g,' ').includes(q.evidenceLine.replace(/\s+/g,' ').trim()))||
          (q.evidence!==undefined&&(!Array.isArray(q.evidence)||!q.evidence.length||q.evidence.some(e=>!Array.isArray(e)||!poolText(e[0])||!poolText(e[1])||(!privateArticle&&!item.text.includes(e[1])))))||
          (q.clue!==undefined&&!poolText(q.clue))||
          !poolList(q.options)||q.options.length!==4||new Set(q.options.map(v=>v.trim())).size!==4||
          !Number.isInteger(q.answer)||q.answer<0||q.answer>3) ||
        questions.filter(q=>item.readingFocus.includes(q.subSkill)).length<2 ||
        (english&&!validReviewedReading(item))) return '閱讀題、原文依據或弱點分配不符';
    return '';
  }
  if (kind==='words') return /^[a-z][a-z' -]{0,59}$/.test(wordKey(item.word)) && poolText(item.mode) &&
    (!poolGeptWord(item) || poolText(item.gloss) && (item.example==null || poolText(item.example) && item.example.split('_____').length===2)) ? '' : '單字格式有誤';
  if (!Object.hasOwn(POOL_QUOTAS,kind)||kind==='一般補足'||!poolText(item.family)||!poolText(item.skill)||
      !poolText(item.concept)||!poolList(item.variantOf)||!poolList(item.noSameRoundWith)||
      !poolList(item.noSameDayWith)||!['原題','改編','自編'].includes(item.origin)||
      !['first_independent','cross_day_retest','extension'].includes(item.evidenceGoal) ||
      ![null,3,7].includes(item.reviewWindow) ||
      (item.requires!==null && (!poolText(item.requires?.family)||item.requires?.evidence!=='cross_day_independent'||
        !Number.isInteger(item.requires?.min)||item.requires.min<1))) return '語文題考點或證據設定有誤';
  if (item.bankRef) return poolBank(item.subject,item.bankRef)?'':'題庫引用不存在';
  return poolText(item.stem)&&poolList(item.options)&&(item.options.length===4||english&&item.options.length===3)&&
    new Set(item.options.map(x=>x.trim())).size===item.options.length&&item.options.includes(item.answer)&&
    poolList(item.acceptable)&&item.acceptable.length===1&&item.acceptable[0]===item.answer&&poolText(item.explain)&&
    poolText(item.helper?.rule)&&poolText(item.helper?.example) ? '' : '題幹、選項、答案或小幫手有誤';
}

function poolShapeError(pool) {
  if (pool?.format!=='tz-pool'||pool.version!==1||!poolText(pool.poolId)||!poolText(pool.handoffId)||
      !Number.isInteger(pool.revision)||pool.revision<1||pool.basedOnRevision!==pool.revision-1||
      !poolTime(pool.reviewedThrough)||!/^[a-f0-9]{64}$/i.test(pool.sourceSha256||'')||
      !poolDate(pool.coverage?.from)||!poolDate(pool.coverage?.through)||pool.coverage.through<pool.coverage.from||
      ![1,2,3].includes(pool.coverage.expectedRoundsPerDay)||
      pool.rules?.english?.grammarPoolMaxPerRound!==25||pool.rules?.english?.grammarNewUnitFromPool!==15||
      pool.rules?.english?.focusWordsPerRound!==20||pool.rules?.chinese?.dailySize!==60||
      ![pool.english?.grammar,pool.english?.words,pool.english?.readings,pool.chinese?.language,pool.chinese?.passages,pool.retired]
        .every(Array.isArray)) return '題目池格式、涵蓋日期或題量設定不符';
  const items=poolItems(pool);
  for (const item of items) {
    const error=poolEntryError(item);
    if(error) return (item?.itemId||'題目')+'：'+error;
  }
  const ids = new Map(items.map(item=>[item.itemId,item]));
  if (ids.size!==items.length || new Set(pool.retired.map(r=>r?.itemId)).size!==pool.retired.length ||
      pool.retired.some(r=>!ids.has(r?.itemId)||!poolText(r.reason))) return '題目 ID 或退休清單無效';
  if (pool.requeued && (Array.isArray(pool.requeued)||typeof pool.requeued!=='object'||
      Object.entries(pool.requeued).some(([id,rev])=>!ids.has(id)||!Number.isInteger(rev)||rev<1||rev>pool.revision))) {
    return '重新排入的題目或版次不符';
  }
  if (pool.english.grammar.some(q=>!['grammarReview','grammarNewUnit'].includes(q.slotCategory)) ||
      pool.english.words.some(q=>poolEntryKind(q)!=='words') || pool.english.readings.some(q=>q.kind!=='英文閱讀') ||
      pool.chinese.language.some(q=>q.subject!=='chinese'||POOL_KINDS.includes(poolEntryKind(q))) ||
      pool.chinese.passages.some(q=>!['白話','文言'].includes(q.kind))) return '有題目放在錯誤的題庫分類';
  for (const item of items) {
    if (item.variantOf?.some(id=>ids.has(id)?ids.get(id).variantGroup!==item.variantGroup:
      !poolBank(item.subject,id)&&!(item.source.kind==='考卷'&&/^paper:[\w:-]+$/.test(id)))) return item.itemId+'：原題對應不符';
    if (item.noSameRoundWith?.some(id=>ids.get(id)?.variantGroup===item.variantGroup)) return item.itemId+'：同換句組重複指定互斥';
  }
  return '';
}

function poolMerge(patch, previous, day=date()) {
  if (patch?.format!=='tz-pool-patch'||!poolText(patch.poolId)||patch.basedOnRevision!==(previous?.revision||0)||
      previous&&previous.poolId!==patch.poolId||![patch.add,patch.update,patch.retire,patch.conflicts].every(Array.isArray)||
      patch.conflicts.length||!poolDate(patch.coverageThrough)) throw Error('補丁版本或格式不符');
  const pool = previous ? structuredClone(previous) : {
    format:'tz-pool',version:1,poolId:patch.poolId,revision:0,
    coverage:{from:patch.coverageFrom||day,expectedRoundsPerDay:3},
    rules:{english:{grammarPoolMaxPerRound:25,grammarNewUnitFromPool:15,focusWordsPerRound:20},chinese:{dailySize:60}},
    english:{grammar:[],words:[],readings:[]},chinese:{language:[],passages:[]},retired:[],notes:[],
  };
  const map = new Map(poolItems(pool).map(q=>[q.itemId,q]));
  for (const edit of patch.update) {
    const q = map.get(edit?.itemId);
    if (!q||Object.keys(edit).some(k=>!['itemId','reason',...POOL_MUTABLE].includes(k))) throw Error('補丁不可覆寫正式題目');
    if (edit.earliestDate && edit.earliestDate !== q.earliestDate) (pool.requeued||={})[q.itemId]=patch.basedOnRevision+1;
    for (const key of POOL_MUTABLE) if (Object.hasOwn(edit,key)) q[key]=edit[key];
  }
  for (const item of patch.add) {
    const error=poolEntryError(item);
    if (error||map.has(item.itemId)) throw Error(error||'新增 ID 已經存在');
    const kind=poolEntryKind(item);
    const target=kind==='words'?pool.english.words:kind==='英文閱讀'?pool.english.readings:
      POOL_KINDS.includes(kind)?pool.chinese.passages:item.subject==='chinese'?pool.chinese.language:pool.english.grammar;
    target.push(structuredClone(item));
    map.set(item.itemId,item);
  }
  pool.retired.push(...patch.retire);
  pool.coverage.through=patch.coverageThrough;
  pool.basedOnRevision=patch.basedOnRevision;
  pool.revision=patch.basedOnRevision+1;
  for (const key of ['handoffId','reviewedThrough','sourceSha256','readingFocus']) {
    if (Object.hasOwn(patch,key)) pool[key]=structuredClone(patch[key]);
  }
  const error=poolShapeError(pool);
  if (error) throw Error(error);
  return pool;
}

function poolImportError(next) {
  const current=S.practicePool;
  const error=poolShapeError(next);
  if (error) return error;
  if (next.basedOnRevision!==(current?.revision||0)||current&&next.poolId!==current.poolId) return '題目池版本不符';
  if (Date.parse(next.reviewedThrough)<latestReviewedActivity()) return '已有更新的作答，請重新匯出';
  if (current) {
    const items=new Map(poolItems(next).map(q=>[q.itemId,q]));
    const locked=q=>Object.fromEntries(Object.entries(q).filter(([key])=>!POOL_MUTABLE.includes(key)).sort(([a],[b])=>a.localeCompare(b)));
    if (poolItems(current).some(q=>!items.has(q.itemId)||JSON.stringify(locked(q))!==JSON.stringify(locked(items.get(q.itemId))))) return '既有題目須保留；改題請另建 ID';
    if (current.retired.some(q=>!next.retired.some(r=>r.itemId===q.itemId))) return '退休題目須保留';
  }
  return '';
}

function applyPracticePool(payload) {
  try {
    const next=payload?.format==='tz-pool-patch'?poolMerge(payload,S.practicePool):payload;
    const error=poolImportError(next);
    if (error) return error;
    S.practicePool=structuredClone(next);
    save();
    return '';
  } catch(error) { return String(error.message); }
}

const poolGrammarFamilies=new Map();
function poolGrammarFamily(q) {
  if(q[8]?.pool?.family) return q[8].pool.family;
  const key=q[4]+'\n'+q[0];
  if(!poolGrammarFamilies.has(key)) poolGrammarFamilies.set(key,policyGrammarKey(q)||grammarEvidenceSkill(q)||q[4]);
  return poolGrammarFamilies.get(key);
}
function poolQuestionRef(q, kind) {
  const m = (Array.isArray(q)?q[8]?.pool:q?.pool) || {};
  if (Array.isArray(q)) {
    const word=kind==='words'?wordKey(q[4]):null;
    return {...m,id:word?'word:'+word+':'+q[5]:q[4],word,family:word?'word:'+word:poolGrammarFamily(q),kind};
  }
  return {...m,id:q.id,family:q.subSkill?kind+':'+q.subSkill:m.family||cn40Family(q),kind,reviewWindow:q.cn60ReviewWindow};
}
function poolNormalize(text) {
  return String(text||'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|quot|lt|gt|#39);/g,' ')
    .normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
}

function poolHistory() {
  const c=initCampaign();
  const sessions=new Map([...allReportSessions(),...Object.values(progressStore()),...(S.active?[S.active]:[])].map(a=>[a.id,a]));
  const englishReadings=new Map([...c.readings,...(c.reading?[c.reading]:[])].map(r=>[r.id,r]));
  const runs=cn40Runs();
  const evidence=[];
  function push(run,row,ref) {
    if(!ref?.id) return;
    evidence.push({...ref,day:poolActualDay(row,run.date),round:row.roundKey||run.mission||null,
      class:row.evidenceClass,help:row.help,correct:row.correct,independent:row.independent,
      exposure:row.teachingExposure||row.lookupExposure,attempt:row.attempt??1,time:row.time});
  }
  for(const a of sessions.values()) {
    const qs=questions(a);
    for(const row of a.rows || []) if(qs[row.q]) push(a,row,a.examReadingText?
      {id:qs[row.q][4]||a.examReadingId+':'+row.q,family:'英文閱讀:'+(qs[row.q][8]?.subSkill||qs[row.q][8]?.skill||'閱讀'),kind:'英文閱讀'}:
      poolQuestionRef(qs[row.q],a.zone===1?'words':'grammar'));
  }
  for(const r of englishReadings.values()) for(const row of r.rows) {
    const q=r.data.q[row.q];
    push(r,row,{...r.pool,id:q.id||r.data.id+':'+row.q,family:'英文閱讀:'+(row.subSkill||q.subSkill||q.tag),kind:'英文閱讀'});
  }
  for(const r of runs) for(const row of r.rows||[]) {
    const q=r.questions[row.q];
    if(q) push(r,row,poolQuestionRef(q,q.passageId?(q.dailyCategory==='文言閱讀'?'文言':'白話'):'language'));
  }
  return {evidence,englishReadings,sessions,runs};
}

function poolDescriptor(item,pool) {
  return {poolId:pool.poolId,poolRevision:pool.revision,poolItemId:item.itemId,tier:item.tier,
    variantGroup:item.variantGroup,evidenceGoal:item.evidenceGoal||null,family:item.family||null,
    bankRef:item.bankRef||null, noSameRoundWith:item.noSameRoundWith||[], noSameDayWith:item.noSameDayWith||[],
    variantOf:item.variantOf||[]};
}

function poolSelector(pool, day, key, history=poolHistory()) {
  const items=poolItems(pool);
  const related=new Map();
  for(const item of items) for(const id of [item.itemId,item.bankRef,item.word&&wordKey(item.word),...(item.variantOf||[])].filter(Boolean)) {
    if(!related.has(id)) related.set(id,new Set());
    related.get(id).add(item.variantGroup);
  }
  const groups=ref=>new Set([ref.variantGroup,...(related.get(ref.id)||[]),...(related.get(ref.poolItemId)||[]),
    ...(related.get(ref.word)||[])].filter(Boolean));
  const identities=ref=>new Set([ref.id,ref.poolItemId,ref.bankRef,...groups(ref)].filter(Boolean));
  const retired=new Set(pool?.retired.map(r=>r.itemId)||[]);
  const today = [...history.evidence.filter(r=>r.day===day&&r.round!==key)];
  for(const [round, value] of Object.entries(poolRounds())) {
    if(round!==key&&poolDay(round)===day) today.push(...poolSnapshotRefs(value));
  }
  const selected=[];
  function conflicts(a,b,within) {
    const ai=identities(a),bi=identities(b);
    const forA=within?[...(a.noSameRoundWith||[]),...(a.noSameDayWith||[])]:a.noSameDayWith||[];
    const forB=within?[...(b.noSameRoundWith||[]),...(b.noSameDayWith||[])]:b.noSameDayWith||[];
    return a.id&&a.id===b.id||[...groups(a)].some(g=>groups(b).has(g))||
      forA.some(id=>bi.has(id))||forB.some(id=>ai.has(id))||
      within&&a.family&&a.family===b.family;
  }
  function eligible(item) {
    if (!poolVerified(item)||retired.has(item.itemId)||day<item.earliestDate||item.latestDate&&day>item.latestDate) return false;
    if (poolRetestDay(day)&&item.evidenceGoal&&item.evidenceGoal!=='cross_day_retest') return false;
    const ref={...poolDescriptor(item,pool),id:item.itemId};
    if(today.some(r=>conflicts(ref,r,false))||selected.some(r=>conflicts(ref,r,true))) return false;
    if(item.requires) {
      const rows=history.evidence.filter(r=>r.family===item.requires.family&&r.day<day&&r.correct&&r.attempt===1&&
        r.help==='none'&&!r.exposure&&r.class==='跨天回測');
      if(new Set(rows.map(r=>r.day)).size<item.requires.min) return false;
    }
    if(item.reviewWindow) {
      const rows=history.evidence.filter(r=>r.family===item.family&&r.attempt===1)
        .map(r=>({...r,question:{cn60ReviewWindow:r.reviewWindow}}));
      if(rows.some(r=>r.correct===false)&&cn60ReviewWindow(rows,day)!==item.reviewWindow) return false;
    }
    const evidenceClass=item.evidenceGoal==='cross_day_retest'?['跨天回測']:
      item.evidenceGoal==='first_independent'?['首次獨立']:['首次獨立','跨天回測'];
    return !history.evidence.some(r=>r.poolItemId===item.itemId&&r.poolRevision>=(pool.requeued?.[item.itemId]||1)&&
      r.correct&&evidenceClass.includes(r.class));
  }
  function order(list) {
    const last = item=>history.evidence.findLast(r=>r.family===item.family)?.day||'';
    const wrong = item=>history.evidence.filter(r=>r.family===item.family&&r.correct===false&&r.day>=poolOffset(day,-7)).length;
    return list.slice().sort((a,b)=>a.tier-b.tier||
      (a.tier===1?a.earliestDate.localeCompare(b.earliestDate):0)||
      (a.tier===3?Number(!!a.requires)-Number(!!b.requires):0)||a.priority-b.priority||
      (a.tier===2?wrong(b)-wrong(a):0)||last(a).localeCompare(last(b))||a.itemId.localeCompare(b.itemId));
  }
  return {day,history,today,selected,eligible,order,conflicts,groups, add(ref){selected.push(ref);}};
}

// 國文題目交錯出（家長 12/13 決定）：錯題（來源標「優先複習」）和一般題交錯，錯題比例加重（每 3 題 2 題錯題）；
// 同一層題目裡，新舊日期也輪流出，不讓舊日期的題目全部排在前面。
function poolWeaveChinese(list) {
  const isPri=q=>/優先複習/.test(q.source?.ref||'');
  const byDate=arr=>{
    const out=[];
    for(const tier of [...new Set(arr.map(q=>q.tier))]) {
      const groups=[...Map.groupBy(arr.filter(q=>q.tier===tier),q=>q.earliestDate||'').values()];
      for(let i=0;groups.some(g=>i<g.length);i++) for(const g of groups) if(i<g.length) out.push(g[i]);
    }
    return out;
  };
  const pri=byDate(list.filter(isPri)), rest=byDate(list.filter(q=>!isPri(q))), out=[];
  while(pri.length||rest.length) {
    for(let n=0;n<2&&pri.length;n++) out.push(pri.shift());
    if(rest.length) out.push(rest.shift());
  }
  return out;
}

function poolSnapshotRefs(round) {
  return [
    ...(round.grammar||[]).map(q=>poolQuestionRef(q,'grammar')),
    ...(round.words||[]).map(q=>poolQuestionRef(q,'words')),
    ...(round.chinese||[]).filter(q=>!q.passageId).map(q=>poolQuestionRef(q,'language')),
    ...Object.values(round.passages||{}).filter(Boolean).map(p=>({...p.pool,id:p.id})),
  ];
}


// 私人教材篇章只有在這台裝置匯入文章後才出題。
function poolPrivateReady(p) {
  return p.privateArticle!==true||(typeof privateArticleHas==='function'&&privateArticleHas(p.itemId));
}

function poolAvailableReading(kind, selector, pool) {
  const {englishReadings,sessions,runs,evidence}=selector.history;
  const seen=new Set(), texts=new Set(), titles=new Set(), lastRead=new Map();
  function mark(id,text,title,day) {
    const keys=[id&&'id:'+id,text&&'text:'+poolNormalize(text),title&&'title:'+poolNormalize(title)].filter(Boolean);
    if(id) seen.add(id);
    if(text) texts.add(poolNormalize(text));
    if(title) titles.add(poolNormalize(title));
    if(poolDate(day)) for(const k of keys) if(!(lastRead.get(k)>=day)) lastRead.set(k,day);
  }
  const readOn=p=>[p.edition||p.id,p.id].filter(Boolean).map(id=>lastRead.get('id:'+id))
    .concat(lastRead.get('text:'+poolNormalize(p.text)),lastRead.get('title:'+poolNormalize(p.title))).filter(Boolean).sort().at(-1)||'';
  const readingKind=kind==='英文閱讀'?'英文閱讀':kind+'閱讀';
  if(kind==='英文閱讀') {
    for(const r of englishReadings.values()) {
      const id=r.data.editionOf||r.data.id.replace(/^exam-daily:/,'');
      const raw=EXAM_READINGS.find(x=>x.id===id||x.editionOf===id);
      mark(id,r.reviewedSource?.text||raw?.text,r.data.title,r.date||poolDay(r.mission));
    }
    for(const a of sessions.values()) if(a.examReadingId) {
      const p=EXAM_READINGS.find(x=>x.id===a.examReadingId)||GATE_READING_PACK.readings.find(x=>x.id===a.examReadingId);
      mark(p?.editionOf||a.examReadingId,p?.text||a.examReadingText,p?.title||a.lessonTitle,a.date);
    }
  } else {
    for(const r of runs) for(const q of r.questions || []) {
      if(q.passageId && (!q.dailyCategory||q.dailyCategory===readingKind)) {
        const answered=(r.rows||[]).some(row=>r.questions[row.q]?.passageId===q.passageId);
        if(answered) mark(q.passageId,q.passageText,q.passageTitle,poolActualDay((r.rows||[]).find(row=>r.questions[row.q]?.passageId===q.passageId)||{},r.date));
        else mark(q.passageId,q.passageText,q.passageTitle,r.date);
      }
    }
  }
  for(const round of Object.values(poolRounds())) {
    const p=round.passages?.[kind];
    if(p) mark(p.edition||p.id,p.text,p.title,round.day);
  }
  const fresh=p=>!seen.has(p.edition||p.id)&&!texts.has(poolNormalize(p.text))&&!titles.has(poolNormalize(p.title));
  const weak=pool?.readingFocus?.[kind==='英文閱讀'?'english':kind]||[];
  const recent=evidence.filter(e=>e.kind===kind&&e.correct===false).sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  const latest=new Set([...weak,...recent.filter(e=>e.day===recent[0]?.day).map(e=>e.family.split(':').at(-1))]);
  const score=focus=>(focus||[]).filter(s=>latest.has(s)).length;
  const active=poolItems(pool).filter(p=>p.kind===kind&&selector.eligible(p))
    .filter(poolPrivateReady).map(p=>({...p,id:p.itemId,pool:poolDescriptor(p,pool)})).filter(fresh)
    .sort((a,b)=>a.tier-b.tier||a.priority-b.priority||score(b.readingFocus)-score(a.readingFocus)||a.id.localeCompare(b.id));
  const fallback=kind==='英文閱讀'?
    [...EXAM_READINGS.filter(p=>p.dailyQ?.length===5).map(p=>({id:p.id,edition:p.editionOf,title:p.title,text:p.text,raw:p,
      focus:p.dailyQ.map(q=>q.subSkill||q.tag)})),
    ...EN_SOURCE_READINGS.filter(p=>p.q?.length===5).map(p=>({id:p.id,title:p.title,raw:p,external:true,focus:[]}))]:
    cn60Passages.filter(p=>p.kind===kind).map(p=>({...p,focus:p.items.map(row=>row[0])}));
  const uniqueActive=new Map();
  for(const p of active) if(!uniqueActive.has(poolNormalize(p.text)||p.id)) uniqueActive.set(poolNormalize(p.text)||p.id,p);
  const unique=new Map();
  for(const p of fallback.filter(fresh).sort((a,b)=>score(b.focus)-score(a.focus))) {
    if(!unique.has(p.edition||p.id)) unique.set(p.edition||p.id,p);
  }
  const activeText=new Set(active.map(p=>poolNormalize(p.text)).filter(Boolean));
  // 已讀再練：沒有新文章時，改出「最久以前讀過」的篇章（今天讀過的不出），並標記已讀再練。
  const day=selector.day||date();
  const retired=new Set(pool?.retired?.map(r=>r.itemId)||[]);
  const readPool=poolItems(pool).filter(p=>p.kind===kind&&poolVerified(p)&&!retired.has(p.itemId)&&poolPrivateReady(p))
    .map(p=>({...p,id:p.itemId,pool:poolDescriptor(p,pool)}));
  const rereadMap=new Map();
  // 今天已讀過的篇章排在最後，只在完全沒有其他已讀篇時才用（避免整篇缺題）。
  for(const p of [...readPool,...fallback]) {
    const last=readOn(p);
    if(!last||selector.selected.some(r=>r.id===p.id)) continue;
    const k=p.edition||poolNormalize(p.text)||p.id;
    if(!rereadMap.has(k)) rereadMap.set(k,{...p,reread:true,lastRead:last});
  }
  const reread=[...rereadMap.values()].sort((a,b)=>Number(a.lastRead>=day)-Number(b.lastRead>=day)||a.lastRead.localeCompare(b.lastRead)||
    score(b.readingFocus||b.focus)-score(a.readingFocus||a.focus)||String(a.id).localeCompare(String(b.id)));
  return {active:[...uniqueActive.values()], fallback:[...unique.values()].filter(p=>!activeText.has(poolNormalize(p.text))), reread};
}

function poolReadingRun(p,key,day) {
  const reviewedSource=p.pool?structuredClone(p):null;
  const data=reviewedSource?reviewedReadingData(reviewedSource,p.id):p.external?sourceReadingData(p.raw):schoolReadingData(p.raw);
  const details=p.pool?p.questions.map(q=>({subSkill:q.subSkill,evidenceLine:q.evidenceLine})):
    data.q.map(q=>({subSkill:q.subSkill||({DETAIL:'細節',MAIN_IDEA:'主旨或標題',CONTEXT_INTEGRATION:'跨句證據',INTEGRATION:'跨句證據'}[q.tag]||q.tag)}));
  return {id:crypto.randomUUID(),date:day,mission:key,data,pool:p.pool||null,poolReadingDetails:details,
    ...(reviewedSource?{reviewedSource,reviewId:p.id}:{}),pos:0,phase:'answer',
    rows:[],hints:[],repairs:[],complete:false,repeated:!!p.reread,...(p.reread?{readingStatus:'已讀再練',lastRead:p.lastRead}:{}),
    started:new Date().toISOString()};
}

function poolChineseReading(p,kind,history,day) {
  const rows=p.pool?p.questions:p.items.map(([skill,stem,options,answer,explain])=>({skill,subSkill:skill,stem,options,answer,explain}));
  return rows.map((q,i)=>{
    const subSkill=q.subSkill||q.skill;
    const hits=history.filter(r=>r.kind===kind&&r.family===kind+':'+subSkill)
      .map(r=>({...r,question:{cn60ReviewWindow:r.reviewWindow}}));
    const due=cn60ReviewWindow(hits,day);
    return cn40QuestionSnapshot({id:p.id+'-'+(i+1),group:'external',skill:q.skill,subSkill,concept:p.title+' · '+subSkill,
      stem:q.stem,opts:q.options,ans:q.options[q.answer],explain:q.explain+(q.evidence?'\n原文依據：'+q.evidence.map(([where,line])=>'\n・'+where+'：'+line).join(''):q.evidenceLine?' 原文依據：'+q.evidenceLine:''),
      hint:q.clue||'回到本文找出能直接支持答案的詞句。',
      ...(q.clue?{clueFirst:true,clueWhy:Object.fromEntries(Object.entries(q.why||{}).map(([n,t])=>[q.options[n],t]))}:{}),passageId:p.id,passageTitle:p.title,passageText:p.text,
      source:p.pool?p.source.ref:p.source,reference:p.pool?p.source.url:p.url,passageAuthor:p.pool?p.source.ref:p.source,
      origin:p.reread?'已讀再練':'自編閱讀題',level:0,dailyCategory:kind+'閱讀',readingRepeat:!!p.reread,
      scheduledProbe:due>0,cn60ReviewWindow:due,pool:p.pool||null},'mixed:'+i);
  });
}

function poolGrammarQuestion(item,pool,scope) {
  const raw=item.bankRef?poolBank('english',item.bankRef):item;
  const q=examQuestion(raw,scope);
  q[4]=item.bankRef||item.itemId;
  q[8]={...q[8],skill:item.skill,topic:item.concept,source:item.source.ref,origin:item.origin,
    helper:item.helper,pool:poolDescriptor(item,pool)};
  return q;
}

function poolChineseQuestion(item,pool) {
  const raw=item.bankRef?poolBank('chinese',item.bankRef):
    {id:item.itemId,group:'shape',concept:item.concept,skill:item.skill,stem:item.stem,opts:item.options,ans:item.answer,
      explain:item.explain,hint:item.helper.rule,source:item.source.ref,origin:item.origin,level:0};
  return {...raw,pool:poolDescriptor(item,pool),scheduledProbe:item.tier===1,cn60ReviewWindow:item.reviewWindow,
    dailyCategory:['字形改錯','成語'].includes(item.slotCategory)?'一般混合':item.slotCategory};
}

const poolBaseGrammar=dailyGrammar;
const poolBaseWords=dailyWords;
const poolBaseChineseLanguage=cn60Language;

// relax 0：完全不衝突；1：允許與今天較早回合同考點／同換句組（不同題）；
// 2：再允許同一回內同考點（不同題）；3：再允許今天較早回合出過的同一題。題目池題目只用 0。
// 文法同一題答對後先休息（12/30 修正：以前第一次就答對的題不會離開，答對十幾次還是每天出）：
// 沒看提示第一次就答對，隔 3 天再考；再答對隔 14 天再考；再答對就不再出。答錯就重新算，隔天可以再出。
const POOL_GRAMMAR_REST = [3, 14];
function poolGrammarResting(evidence, day) {
  const rows=new Map(), out=new Set();
  for(const e of evidence) {
    if(e.kind!=='grammar'||!poolDate(e.day)||e.day>=day||(e.attempt??1)!==1) continue;
    const id=e.poolItemId||e.id;
    if(!rows.has(id)) rows.set(id,new Map());
    const days=rows.get(id);
    days.set(e.day,(days.get(e.day)??true)&&e.correct===true&&!['hint','word_hint'].includes(e.help));
  }
  for(const [id,days] of rows) {
    let step=0, due='';
    for(const [d,ok] of [...days].sort((a,b)=>a[0].localeCompare(b[0]))) {
      if(!ok) {step=0;due='';}
      else if(d>=due) {due=step<POOL_GRAMMAR_REST.length?poolOffset(d,POOL_GRAMMAR_REST[step]):'9999-12-31';step++;}
    }
    if(due>day) out.add(id);
  }
  return out;
}
function poolFallbackOk(selector,ref,relax=0) {
  if(selector.selected.some(r=>r.id===ref.id)) return false;
  if(relax<2&&selector.selected.some(r=>selector.conflicts(ref,r,true))) return false;
  if(relax<3&&selector.today.some(r=>r.id===ref.id)) return false;
  if(relax<1&&selector.today.some(r=>selector.conflicts(ref,r,false))) return false;
  return true;
}

// 英檢中級字「記得住才加新字」（家長 12/12 決定；12/23「單字開始」改成下面的分配）。
// 每天 30 題不變，其中固定留 18 題複習學過的英檢中級字；到期不夠 18 個時，空位還給舊單元字。
const POOL_WORD_GATE = {
  full:5, reduced:2,           // 每天新字：積欠 20 個以內 5 個；21–40 個 2 個；超過 40 個暫停
  windowDays:7, minAnswers:10, // 最近 7 天的複習首答，只寫在家長紀錄裡參考，不影響新字數量
  backlogReduce:20, backlogPause:40,
};
const POOL_GEPT_REVIEW = {
  slots:18,                    // 每回保留給英檢中級字複習的題數
  steps:[1,3,7,14,30,60],      // 答對一次往後一級，隔的天數
  missBack:2, missMaxWait:3,   // 答錯退 2 級，而且最晚 3 天內再考
};
// 一個字合起來算一次複習：各題型的作答都看，同一天只算一次；當天有答錯、看提示或教學後才答對，就算沒記住。
// 進度每次都從既有作答紀錄推算，不另外存，也不改舊紀錄。沒到期就先答對（例如強化挑戰），不提早升級。
// keyed（家長 12/26）：文法、閱讀裡靠這個字才答得出來、第一次就答對的題（word-use.js），到期時也算複習一次；
// 剛答錯的字不適用，要先直接考對一次。那天有直接考這個字，就只看直接考的結果。
function poolGeptReview(geptItems, events, day, rule=POOL_GEPT_REVIEW, keyed=typeof wordKeyEvents==='function'?wordKeyEvents(geptItems):[]) {
  const keyDays=Map.groupBy(keyed.filter(k=>poolDate(k.day)&&k.day<=day),k=>wordKey(k.word));
  const rows=new Map(geptItems.map(it=>[wordKey(it.word),[]]));
  for(const e of events) if(poolDate(e.day)&&e.day<=day) rows.get(wordKey(e.word||''))?.push(e);
  const out=[];
  for(const it of geptItems) {
    const list=rows.get(wordKey(it.word));
    if(!list?.length) continue;
    const days=new Map(), lastOf={};
    for(const e of list.slice().sort((a,b)=>a.day.localeCompare(b.day)||String(a.time).localeCompare(String(b.time)))) {
      if(!days.has(e.day)) days.set(e.day,{ok:true,mode:null});
      const d=days.get(e.day);
      if(!(e.correct===true&&e.help==='none'&&e.teaching!==true)) {d.ok=false;d.mode=e.mode;}
      lastOf[e.mode]=String(e.time);
    }
    for(const k of keyDays.get(wordKey(it.word))||[]) if(!days.has(k.day)) days.set(k.day,{ok:true,mode:null,keyed:true});
    let first=null, last=null, step=0, due=null, missed=null;
    for(const [d,r] of [...days].sort((a,b)=>a[0].localeCompare(b[0]))) {
      if(r.keyed&&(first===null||missed!==null||d<due)) continue;
      if(first===null) {first=d;due=poolOffset(d,rule.steps[0]);}
      else if(!r.ok) {step=Math.max(0,step-rule.missBack);due=poolOffset(d,Math.min(rule.steps[step],rule.missMaxWait));}
      else if(d>=due) {step=Math.min(step+1,rule.steps.length-1);due=poolOffset(d,rule.steps[step]);}
      missed=r.ok?null:r.mode;
      last=d;
    }
    // 題型輪流：上次答錯的題型先考，其餘照最久沒考的排。聽力的錯用英翻中補，拼字的錯用例句填空或中翻英補。
    const again=missed==='listen'?['en']:missed==='spell'?['cloze','zh']:missed?[missed,'zh']:[];
    const turn=reviewWordModes.slice().sort((a,b)=>(lastOf[a]||'').localeCompare(lastOf[b]||''));
    out.push({item:it,first,last,step,due,missed:missed!==null,modes:[...new Set([...again.filter(m=>reviewWordModes.includes(m)),...turn])]});
  }
  return out;
}
// 今天該複習的字：答錯的先，其次是拖最久的。今天剛學或今天已經練過的字不算。
// 很熟的字考前不再排（家長 12/30「很熟的單字應該不用再考一次了」；入學考後再恢復）：
// 隔 14 天以上再考也答對、之後沒再錯，就不再排進每天 30 題；之後在短文或別的地方答錯，會自己回來。
// 英檢中級字看複習階段（第 4 階段＝14 天那次已答對）；舊單元字看有沒有不同 3 天都答對、其中一次隔 14 天以上。每天仍湊滿 30 題。
const POOL_FAMILIAR_STEP = 4, POOL_FAMILIAR_DAYS = 14;
function poolFamiliarWords(events, day) {
  const words=new Map(), out=new Set();
  for(const e of events) {
    const key=wordKey(e.word||'');
    if(!key||!poolDate(e.day)||e.day>=day) continue;
    if(!words.has(key)) words.set(key,new Map());
    const days=words.get(key);
    days.set(e.day,(days.get(e.day)??true)&&e.correct===true&&(e.help??'none')==='none'&&e.teaching!==true);
  }
  for(const [key,days] of words) {
    const list=[...days].sort((a,b)=>a[0].localeCompare(b[0]));
    let passed=false, right=0;
    list.forEach(([d,ok],i)=>{if(!ok) {passed=false;right=0;return;} right++;if(i&&list[i-1][0]<=poolOffset(d,-POOL_FAMILIAR_DAYS)) passed=true;});
    if(passed&&right>=3) out.add(key);
  }
  return out;
}
function poolGeptDue(geptItems, events, day) {
  return poolGeptReview(geptItems,events,day).filter(r=>r.first<day&&r.last<day&&r.due<=day&&!(r.step>=POOL_FAMILIAR_STEP&&!r.missed))
    .sort((a,b)=>Number(b.missed)-Number(a.missed)||a.due.localeCompare(b.due)||a.last.localeCompare(b.last)||a.item.itemId.localeCompare(b.item.itemId));
}
function poolWordGate(geptItems, events, day, rule=POOL_WORD_GATE) {
  const gept=new Set(geptItems.map(it=>wordKey(it.word))), first=new Map(), firstOfDay=new Map();
  for(const e of events) {
    const key=wordKey(e.word||'');
    if(!gept.has(key)||!poolDate(e.day)) continue;
    if(!first.has(key)||e.day<first.get(key)) first.set(key,e.day);
  }
  // 答對率（只供參考）：學過的字在「學的那天之後」再遇到時，每字每天只算第一次作答；看提示或教學後答對不算對。
  const since=poolOffset(day,-rule.windowDays);
  for(const e of events) {
    const key=wordKey(e.word||'');
    if(!first.has(key)||e.day<=first.get(key)||e.day>=day||e.day<since) continue;
    const slot=key+'|'+e.day;
    if(!firstOfDay.has(slot)||e.time<firstOfDay.get(slot).time) firstOfDay.set(slot,e);
  }
  const answers=[...firstOfDay.values()], correct=answers.filter(e=>e.correct===true&&e.help==='none'&&e.teaching!==true).length;
  const accuracy=answers.length>=rule.minAnswers?correct/answers.length:null;
  // 積欠：今天以前學過、現在已到期還沒複習的字；和出題用同一個算法。
  const backlog=poolGeptDue(geptItems,events,day).length;
  const limit=backlog>rule.backlogPause?0:backlog>rule.backlogReduce?rule.reduced:rule.full;
  const reasons=[];
  if(limit<rule.full) {
    reasons.push(backlog+' 個學過的字到期還沒複習');
    if(accuracy!==null) reasons.push('最近 '+rule.windowDays+' 天複習首答答對 '+correct+'/'+answers.length+'（'+Math.round(accuracy*100)+'%）');
  }
  // 每天的額度：同一天做第 2 回以後，新字不再另外加，多出來的位置都給複習。
  const introduced=[...first.values()].filter(d=>d===day).length;
  return {limit,today:Math.max(0,limit-introduced),introduced,accuracy,answers:answers.length,correct,backlog,reasons};
}
function poolWordGateLine(gate, audience='child') {
  // 看當時記下的原因，不看現在的門檻：以前規則存下的回合照樣顯示得對。
  if(!gate?.reasons?.length) return '';
  if(audience==='child') return gate.limit?'今天新字 '+gate.limit+' 個，其餘複習':'今天先複習學過的字';
  return '英檢中級新字今天'+(gate.limit?'減為 '+gate.limit+' 個':'暫停')+'：'+gate.reasons.join('；')+'（門檻為暫定值）';
}

// 家長 12/23「取消單元35」「一起拿掉」：這裡列的英文單元，每日文法、單字和強化挑戰都不再出題；題目資料和作答紀錄都留著。
// 停的是最新單元時，新教材 10 題和單元單字 10 題改由到期複習補滿，不拿舊單元當新單元；之後上新單元（例如 36）就自動恢復新教材。
const EN_PAUSED_UNITS=new Set(['35']);
// 可傳題庫原題、每日題目（陣列）或題目池題目。
function enPausedGrammar(q) {
  if(!q) return false;
  if(!Array.isArray(q)) return EN_PAUSED_UNITS.has(String(q.unit??''))||EN_PAUSED_UNITS.has(poolGrammarUnit({family:q.family,itemId:q.itemId||q.id,skill:q.skill}));
  const m=q[8]||{};
  return EN_PAUSED_UNITS.has(String(m.unit??''))||EN_PAUSED_UNITS.has(poolGrammarUnit({family:m.pool?.family||m.family,itemId:q[4],skill:m.skill}));
}
function enPausedWords() {
  return new Set(allUnits().filter(u=>EN_PAUSED_UNITS.has(String(u.unit))).flatMap(u=>u.words.map(w=>wordKey(w[0]))));
}
const enLatestPaused=()=>EN_PAUSED_UNITS.has(String(latestWeeklyUnit().unit));

function poolMakeSnapshot(key,day) {
  const pool=S.practicePool, selector=poolSelector(pool,day,key);
  const {evidence}=selector.history;
  const gaps={}, passages={};
  let grammarFocus=null;
  let rereads=null;
  // 錯題回測日：補位題只用孩子做過的題目或同考點（換句），不出沒做過的新考點。
  const retest=poolRetestDay(day);
  const seenIds=new Set(evidence.map(e=>e.id)), seenFamilies=new Set(evidence.map(e=>e.family));
  const seen=(q,kind)=>{const r=poolQuestionRef(q,kind);return seenIds.has(r.id)||seenFamilies.has(r.family);};
  const mix2=poolMix2Day(day);
  for(const kind of POOL_KINDS) {
    let {active,fallback,reread}=poolAvailableReading(kind,selector,pool);
    // 英文閱讀：二四六先出英檢題型的篇章；一三五不出英檢題型篇章，留給二四六。
    if(kind==='英文閱讀') active=mix2?[...active.filter(poolGeptReading),...active.filter(p=>!poolGeptReading(p))]:active.filter(p=>!poolGeptReading(p));
    const choice=(retest?reread[0]||active[0]||fallback[0]:active[0]||fallback[0]||reread[0])||null;
    passages[kind]=choice;
    if(choice) selector.add({...choice.pool,id:choice.id});
    if(!active.length) gaps[kind]=5;
    if(choice?.reread) (rereads||={})[kind]={id:choice.id,title:choice.title,lastRead:choice.lastRead};
  }
  const resting=poolGrammarResting(evidence,day);
  const grammarRests=ref=>resting.has(ref.poolItemId)||resting.has(ref.id);
  function pick(category, count, baseline, expanded, maker, kind, only) {
    const kinds=Array.isArray(category)?category:[category];
    category=kinds[0];
    const available=poolItems(pool).filter(q=>kinds.includes(poolEntryKind(q))&&!(kind==='grammar'&&enPausedGrammar(q))&&(!only||only(q))&&!(kind==='grammar'&&(resting.has(q.itemId)||resting.has(q.bankRef)))&&selector.eligible(q));
    const ordered=list=>kind==='language'?poolWeaveChinese(selector.order(list)):selector.order(list);
    const list=[];
    if(retest) {baseline=baseline.filter(q=>seen(q,kind));expanded=expanded.filter(q=>seen(q,kind));}
    function add(q, relax=0) {
      const ref=poolQuestionRef(q,kind);
      if(kind==='grammar'&&relax<3&&grammarRests(ref)) return false;
      if(!poolFallbackOk(selector,ref,relax)) return false;
      selector.add(ref);
      list.push(q);
      return true;
    }
    const reserve=category==='四季時間詞回測'||category==='易混字音回測';
    if(reserve) {
      const due=ordered(available).filter(item=>item.tier===1||item.tier===2);
      for(const item of due) if(list.length<count/2&&selector.eligible(item)) add(maker(item));
      for(const q of baseline) {
        if(list.length>=count/2) break;
        const family=cn40Family(q), latest=evidence.findLast(row=>row.family===family&&row.kind==='language');
        if(q.scheduledProbe||latest?.correct===false) add(q);
      }
    }
    for(const item of ordered(available)) {
      if(list.length>=count) break;
      if(selector.eligible(item)) add(maker(item));
    }
    gaps[category]=(gaps[category]||0)+count-list.filter(q=>poolQuestionRef(q,kind).poolItemId).length;
    // 網站原邏輯補位：先找不衝突的題；仍不足時逐步放寬（同日同考點→同回同考點→同日原題），
    // 題量維持不變，證據類別由作答時判定為「同日教學後」或「重複原題」。
    for(let relax=0;relax<=3&&list.length<count;relax++) for(const q of [...baseline,...expanded]) {
      if(list.length>=count) break;
      add(q,relax);
    }
    return list;
  }
  const grammarBase=poolBaseGrammar().filter(q=>!enPausedGrammar(q)), activeUnit=latestWeeklyUnit().unit, unitPaused=enLatestPaused();
  const rawGrammar=EXAM_QUESTIONS.filter(q=>Array.isArray(q.options)&&q.options.includes(q.answer)&&!q.passage&&!enPausedGrammar(q));
  // 文法：每天都是新教材 10＋到期複習 5＋偵探 5＝20 題（2026-12-12 家長決定，一三五也從 30 改 20）。
  // 定位測驗不放在每日文法裡（2026-12-12 家長決定：獨立一格一次做完，見 placement-test.js）。
  // 偵探題不夠時，沿用網站原邏輯以複習題補足，每回總數不變。
  const reviewMaker=q=>poolGrammarQuestion(q,pool,'review');
  const reviewBase=grammarBase.filter(q=>q[7]!=='new'), reviewRaw=rawGrammar.filter(q=>q.unit!==activeUnit).map(q=>examQuestion(q,'review'));
  const detSlots=5, reviewSlots=20-(unitPaused?0:10)-detSlots;
  // 新教材 10 題只出最新單元（2026-12-14 家長決定：新單元因應課程先拉出來多練）；
  // 舊單元的新教材題（例如 Unit 34 換句）回到複習位置，照到期順序和其他複習題一起排。以後換新單元也照這條。
  const currentUnit=q=>{const u=poolGrammarUnit(q);return u===null||u===String(activeUnit);};
  const oldNewUnit=q=>unitPaused||poolEntryKind(q)!=='grammarNewUnit'||!currentUnit(q);
  const reviewKinds=['grammarReview','grammarNewUnit'];
  const grammar=retest?pick(reviewKinds,20,grammarBase,
    rawGrammar.map(q=>examQuestion(q,'review')),reviewMaker,'grammar',q=>!poolPlacement(q)):[
    ...unitPaused?[]:pick('grammarNewUnit',10,grammarBase.filter(q=>q[7]==='new'),
      rawGrammar.filter(q=>q.unit===activeUnit).map(q=>examQuestion(q,'new')),q=>poolGrammarQuestion(q,pool,'new'),'grammar',currentUnit),
    ...pick(reviewKinds,detSlots,reviewBase,reviewRaw,reviewMaker,'grammar',q=>poolDetective(q)&&oldNewUnit(q)),
    ...reviewMix(),
  ];
  // 隔天同觀念換句（家長 12/21）：昨天答錯的文法觀念，今天換一題同觀念、不同句子的題目，換掉複習位置的一般題，總題數不變。
  if(!retest&&!selector.today.length) poolSameConceptSwap(grammar,{day,evidence,selector,
    universe:()=>[...grammarBase,...rawGrammar.map(q=>examQuestion(q,'review')),
      ...poolItems(pool).filter(q=>reviewKinds.includes(poolEntryKind(q))&&!enPausedGrammar(q)&&!poolPlacement(q)&&!poolPaperMistake(q)&&selector.eligible(q)).map(reviewMaker)]});
  // 到期複習 5 題（家長 12/16 選擇）：新進的練習卷錯題（family 以 t＋月日-w 開頭，例如 t1216-w30）每回最多 2 題，
  // 依觀念組別順序出；其餘 3 題照原本的到期順序出舊的複習題，舊錯題不被擠掉。練習卷錯題出完，5 題都回到原本順序。
  function reviewMix() {
    const due=q=>!poolDetective(q)&&!poolPlacement(q)&&oldNewUnit(q);
    const turn=poolPaperTurn(pool,day,evidence), gap=gaps.grammarReview||0;
    const paperPick=(count,only)=>pick(reviewKinds,count,[],[],reviewMaker,'grammar',q=>due(q)&&poolPaperMistake(q)&&only(q));
    const paper=paperPick(POOL_PAPER_MISTAKES_PER_ROUND,turn.next);
    paper.push(...paperPick(POOL_PAPER_MISTAKES_PER_ROUND-paper.length,turn.due));
    gaps.grammarReview=gap;
    const seenBefore=q=>seenIds.has(q.itemId);
    const rest=q=>due(q)&&!poolPaperMistake(q)&&!(gfNewQuestion(q)&&!seenBefore(q));
    const focus=focusMix(due), count=reviewSlots-paper.length-focus.length;
    return [...focus,...paper,...pick(reviewKinds,count,reviewBase,reviewRaw,reviewMaker,'grammar',rest)];
  }
  // 考前文法排程（家長 12/30「文法開始」，見 grammar-focus.js）：到期複習的位置裡，10 題給正在加強的兩類，各 5 題。
  // 有新單元時（複習位置只剩 5 題）不加強，照原本的分配。
  function focusMix(due) {
    if(!unitPaused||reviewSlots<15||day<GF_START) return [];
    const gap=gaps.grammarReview||0, latest=new Map();
    for(const e of evidence) if(e.kind==='grammar'&&e.id) latest.set(e.id,e.day);
    const base=[...reviewBase,...reviewRaw].filter(q=>{const ref=poolQuestionRef(q,'grammar');return !poolPlacement(ref)&&!grammarRests(ref);})
      .sort((a,b)=>(latest.get(a[4])||'').localeCompare(latest.get(b[4])||''));
    const byCategory=Map.groupBy(base,gfCategoryOf);
    const {list,used}=gfPick(gfPlan(selector.history,day),day,(c,count)=>{
      const got=pick(reviewKinds,count,[],[],reviewMaker,'grammar',q=>due(q)&&!poolPaperMistake(q)&&gfCategoryOf(q)===c);
      for(const q of byCategory.get(c)||[]) {
        if(got.length>=count) break;
        const ref=poolQuestionRef(q,'grammar');
        if(!poolFallbackOk(selector,ref,1)) continue;
        selector.add(ref);got.push(structuredClone(q));
      }
      return got;
    });
    gaps.grammarReview=gap;grammarFocus=used;
    return list;
  }
  const pausedWords=enPausedWords();
  const wordItems=new Map(selector.order((pool?.english.words||[]).filter(q=>!poolGeptWord(q)&&selector.eligible(q)))
    .map(item=>[wordKey(item.word),item]).slice(0,15));
  const status=vocabularyStatus, reportStatus=reviewWordStatus, examplesFor=wordClozeExamples, wordEvidenceFor=vocabularyEvidence;
  const dateFor=localEventDate;
  let familiar=new Set();
  const boost=(original,word,mode,events)=>{
    const record=original(word,mode,events), item=wordItems.get(wordKey(word));
    if(familiar.has(wordKey(word))) return {...record,priority:100};
    return item&&record.priority<100&&(item.mode==='any'||item.mode===mode)?{...record,priority:Math.min(-6,record.priority)}:record;
  };
  let wordBase;
  const wordExtra={}, urgency=new Map(), urgent=q=>urgency.get(q)??0;
  // 英檢中級字：照單字分組表的每日順序，每天取還沒練過的前幾個（數量見 poolWordGate）；練過的字用保留的位置複習（見 poolGeptReview）。
  const geptItems=(pool?.english.words||[]).filter(it=>poolGeptWord(it)&&!pausedWords.has(wordKey(it.word))&&poolVerified(it)&&it.earliestDate<=day&&
    !pool.retired.some(r=>r.itemId===it.itemId))
    .sort((a,b)=>a.earliestDate.localeCompare(b.earliestDate)||a.priority-b.priority||a.itemId.localeCompare(b.itemId));
  let geptNew=[], wordGate=null, useQs=[];
  try {
    localEventDate=poolActualDay;
    const examples=new Map(examplesFor()), wordEvidence=wordEvidenceFor();
    for(const it of geptItems) if(it.example&&!examples.has(wordKey(it.word))) examples.set(wordKey(it.word),{gloss:it.gloss,stem:it.example,
      sentence:it.example.replace('_____',it.example.startsWith('_____')?it.word[0].toUpperCase()+it.word.slice(1):it.word),source:'英檢中級字例句'});
    const seenWords=new Set(wordEvidence.map(e=>wordKey(e.word||'')));
    familiar=poolFamiliarWords(wordEvidence,day);
    const geptBank=geptItems.map(it=>[it.word,it.gloss]);
    const geptSeen=new Set(geptBank.map(w=>wordKey(w[0])).filter(k=>seenWords.has(k)));
    wordClozeExamples=()=>examples;
    vocabularyEvidence=()=>wordEvidence;
    vocabularyStatus=(word,mode,events)=>boost(status,word,mode,events);
    reviewWordStatus=(word,mode,events)=>boost(reportStatus,word,mode,events);
    // 記得住才加新字（家長 12/12 決定）：學過的英檢中級字積太多沒複習時，新字先減量或暫停。
    wordGate=poolWordGate(geptItems,wordEvidence,day);
    geptNew=retest?[]:geptItems.filter(it=>!seenWords.has(wordKey(it.word))).slice(0,wordGate.today);
    wordBase=poolBaseWords().filter(q=>!pausedWords.has(wordKey(q[4]))&&!geptSeen.has(wordKey(q[4])));
    for(const scope of ['new','existing']) {
      const bank=(scope==='new'?libraryWords('new'):libraryWords().filter(w=>!geptSeen.has(wordKey(w[0])))).filter(w=>!pausedWords.has(wordKey(w[0]))), modes=scope==='new'?newWordModes:reviewWordModes;
      const chosen=selectVocabulary(bank,Math.min(bank.length,scope==='new'?30:80),scope);
      const assessment=scope==='new'&&EN_TYPING_ON?vocabularyStatus:reviewWordStatus;
      wordExtra[scope]=chosen.flatMap(({w,mode})=>
        [...new Set([mode,...modes])].filter(m=>assessment(w[0],m,wordEvidence).priority<100)
          .map(m=>vocabularyQuestion({w,mode:m},bank)).filter(Boolean).map(q=>{q[6]=scope;return q;}));
    }
    // 舊單元字的位置不多，答錯的先出。
    for(const q of [...wordBase,...wordExtra.existing]) if(q[6]==='existing') urgency.set(q,reviewWordStatus(q[4],q[5],wordEvidence).priority);
    const dueWords=poolGeptDue(geptItems,wordEvidence,day);
    // 單字短文（家長 12/26，word-use.js）：短文裡的字這一回不再單獨考。
    try {if(typeof wordUsePick==='function') useQs=wordUsePick(day,poolGeptReview(geptItems,wordEvidence,day),dueWords,key);} catch(error) {console.warn('單字短文排入失敗',error);}
    const inUse=new Set(useQs.map(q=>wordKey(q[4])));
    wordExtra.geptReview=dueWords.filter(r=>!inUse.has(wordKey(r.item.word))).map(r=>{
      const w=[r.item.word,r.item.gloss];
      let q=null;
      for(const mode of r.modes) if(!q&&(mode!=='cloze'||examples.has(wordKey(w[0])))) q=vocabularyQuestion({w,mode},[...geptBank,...libraryWords()]);
      if(q) {q[6]='existing';q[8]={...q[8],gept:true};}
      return q;
    }).filter(Boolean);
    const geptWords=geptNew.map(it=>[it.word,it.gloss]);
    wordExtra.gept=selectVocabulary(geptWords,geptWords.length,'new').map(({w,mode})=>{
      const q=vocabularyQuestion({w,mode},[...geptBank,...libraryWords()]);
      if(!q) return null;
      const item=geptNew.find(it=>wordKey(it.word)===wordKey(w[0]));
      q[6]='new';
      q[8]={...q[8],gept:true,pool:poolDescriptor(item,pool)};
      return q;
    }).filter(Boolean);
  } finally {
    vocabularyStatus=status;
    reviewWordStatus=reportStatus;
    wordClozeExamples=examplesFor;
    vocabularyEvidence=wordEvidenceFor;
    localEventDate=dateFor;
  }
  const words=[];
  // 單字 30 題：英檢中級新字（0／2／5）＋英檢中級複習（最多 18）＋舊單元字補滿；有補習班新單元時先留它的 10 題。
  // 過去分詞 5 題之後會換掉最後面的舊單元字（past-participle.js），所以有新單元時複習的保留數要扣掉這 5 題。
  const unitNew=retest||unitPaused?0:10, geptQs=(wordExtra.gept||[]).slice(0,10);
  for(const q of geptQs) {selector.add(poolQuestionRef(q,'words'));words.push(q);}
  // 有單字短文時（最多 6 題）也佔舊單元字的位置，所以同樣先留 5 題給過去分詞。
  for(const q of useQs) {selector.add(poolQuestionRef(q,'words'));words.push(q);}
  const fixed=geptQs.length+useQs.length+unitNew;
  const reserve=Math.max(0,Math.min(POOL_GEPT_REVIEW.slots,30-fixed-(unitNew||useQs.length?5:0))), spare=[];
  let reviewed=0;
  for(const q of wordExtra.geptReview) {
    const ref=poolQuestionRef(q,'words');
    if(reviewed>=reserve||!poolFallbackOk(selector,ref,0)) {spare.push(q);continue;}
    selector.add(ref);words.push(q);reviewed++;
  }
  // 舊單元字也不夠時，才用保留數以外的英檢中級複習補滿。
  for(const [scope,count] of [...(unitNew?[['new',unitNew]]:[]),['existing',30-fixed-reviewed]]) {
    const base=wordBase.filter(q=>q[6]===scope);
    const candidates=[...base,...wordExtra[scope]].filter(q=>!retest||seen(q,'words'));
    if(scope==='existing') {candidates.sort((a,b)=>urgent(a)-urgent(b));candidates.push(...spare);}
    let added=0;
    for(let relax=0;relax<=3&&added<count;relax++) for(const original of candidates) {
      if(added>=count) break;
      const q=structuredClone(original), item=wordItems.get(wordKey(q[4]));
      if(relax===0&&item&&selector.eligible(item)&&(item.mode==='any'||item.mode===q[5])) q[8]={...q[8],pool:poolDescriptor(item,pool)};
      const ref=poolQuestionRef(q,'words');
      if(!poolFallbackOk(selector,ref,relax)) continue;
      selector.add(ref);
      words.push(q);
      added++;
    }
  }
  gaps.words=Math.max(0,15-words.filter(q=>q[8]?.pool).length);
  const cnHistory=cn40First();
  // 國文項目備用題：沿用既有排序（到期回測、上次答錯的先出，其次是做得少的），同考點只留一題。
  const cnRank=(list,count)=>{
    const byFamily=Map.groupBy(cnHistory,row=>cn40Family(row.question)), counts=new Map(), families=new Set();
    for(const row of cnHistory) counts.set(row.question.id,(counts.get(row.question.id)||0)+1);
    return list.map(q=>{const rows=byFamily.get(cn40Family(q))||[];
      return {q,due:cn60ReviewWindow(rows,day),miss:rows.at(-1)?.correct===false,seen:counts.get(q.id)||0};})
      .sort((a,b)=>Number(b.due>0)-Number(a.due>0)||Number(b.miss)-Number(a.miss)||a.seen-b.seen)
      .filter(({q})=>{const family=cn40Family(q);if(families.has(family)) return false;families.add(family);return true;})
      .slice(0,count*3).map(({q,due})=>({...q,scheduledProbe:due>0,cn60ReviewWindow:due}));
  };
  const cnPool=[...new Map([...cn33Questions,...cn80Pool()].filter(q=>!q.passageId).map(q=>[q.id,q])).values()];
  const cnSeason=cnPool.filter(cn60SeasonTerms);
  const cnSound=cnPool.filter(q=>!cn60SeasonTerms(q)&&cn60IsSound(q));
  const cnShape=cnPool.filter(q=>!cn60SeasonTerms(q)&&!cn60IsSound(q)&&/字形|改錯字/.test(q.skill));
  const cnMeaning=cnPool.filter(q=>!cn60SeasonTerms(q)&&!cn60IsSound(q)&&/字義|詞義/.test(q.skill));
  const cnIdiom=cnPool.filter(q=>!cn60SeasonTerms(q)&&!cn60IsSound(q)&&/成語/.test(q.skill));
  const cnClassical=cn60ClassicalDrills.map(([skill,passage,stem,answer,...other],i)=>({
    id:'cn60-classical-drill-'+(i+1),group:'shape',concept:'文言語文 · '+skill,skill:'文言'+skill,
    stem:passage+'\n'+stem,opts:[answer,...other],ans:answer,explain:'在這句裡，正解是「'+answer+'」。',
    hint:'先圈出所問的字或能看出事件先後的詞。',source:'自編文言短句',origin:'自編',level:0}));
  const cnTake=(name,count,list,only)=>pick(name,count,cnRank(list,count),[],q=>poolChineseQuestion(q,pool),'language',only);
  const label=(list,name)=>list.map(q=>({...q,dailyCategory:name}));
  const isMeaning=q=>/字義|詞義/.test(q.skill)||q.skill?.startsWith('文言');
  // 形音義 30：字音10（正確注音選擇）、字形10（文字填空選擇）、字義10（含四季時間詞、文言一字多義）
  const sound=label([
    ...cnTake('易混字音回測',10,cnSound),
    ...cnTake('字形改錯',10,cnShape),
    ...cnTake('四季時間詞回測',4,cnSeason),
    ...cnTake('文言強化',3,cnClassical),
    ...cnTake('一般混合',3,cnMeaning,isMeaning),
  ],'形音義');
  const idiom=label(cnTake('成語',20,cnIdiom),'成語應用');
  // 閱讀一篇只出 3 題：優先取弱點考點，其餘依原順序。
  const readThree=(kind,p)=>{
    if(!p) return [];
    const all=poolChineseReading(p,kind,evidence,day), focus=new Set(p.readingFocus||p.focus||[]);
    const rank=all.map((q,i)=>({q,i,hit:focus.has(q.subSkill)?0:1})).sort((a,b)=>a.hit-b.hit||a.i-b.i).slice(0,POOL_ITEM_SIZES[kind==='白話'?'vern':'classic']);
    return rank.sort((a,b)=>a.i-b.i).map(x=>x.q);
  };
  const snapshotItem=(list,key)=>list.map((q,index)=>cn40QuestionSnapshot(q,key+':'+index));
  const chineseItems={sound:snapshotItem(sound,'sound'),idiom:snapshotItem(idiom,'idiom'),
    vern:snapshotItem(readThree('白話',passages['白話']),'vern'),classic:snapshotItem(readThree('文言',passages['文言']),'classic')};
  const chinese=[...chineseItems.sound,...chineseItems.idiom,...chineseItems.vern,...chineseItems.classic];
  const earlierKeys=new Set(evidence.filter(row=>row.day===day&&row.round&&row.round!==key).map(row=>row.round));
  for(const previous of Object.keys(poolRounds())) if(poolDay(previous)===day&&previous!==key) earlierKeys.add(previous);
  return {key,day,retestDay:retest,roundOfDay:earlierKeys.size+1,created:new Date().toISOString(),poolId:pool?.poolId||null,poolRevision:pool?.revision||null,
    grammar,words,chinese,chineseItems,passages,laps:{},wordGate,grammarFocus,uncovered:Object.fromEntries(Object.entries(gaps).filter(([,count])=>count>0)),
    missingReading:POOL_KINDS.filter(kind=>!passages[kind]),rereadReading:rereads||{}};
}

function poolInstallRound(round) {
  const c=initCampaign();
  if(!S.readingOne) S.readingOne={version:1,sinceMission:round.day,enabled:round.created};
  (c.poolRounds||={})[round.key]=round;
  c.activeMissionDay=round.key;
  reviewedMissionsEnabled=true;
  cn40Store().plans[round.key+':80']={id:crypto.randomUUID(),mission:round.key,created:round.created,curriculum:30,
    policy:60,itemRound:true,tasks:{},shortage:0,poolRound:true,
    // mixed 是舊版的欄位（全部國文題合併）：退回舊版時，舊版仍能讀懂這份計畫，存檔不會被擋下。
    questions:{...structuredClone(round.chineseItems),mixed:structuredClone(round.chinese)}};
  return round;
}

function poolNextKey(day) {
  const c=initCampaign();
  const existing=[...Object.keys(poolRounds()),...Object.keys(c.plans),...Object.keys(c.reviewedMissions||{}),
    ...Object.values(cn40Store().plans).map(p=>p.mission),c.activeMissionDay].filter(key=>poolDay(key)===day);
  return day+'-r'+String(Math.max(0,...existing.map(poolOrdinal))+1).padStart(4,'0');
}
const poolBeforeCnPlan=cn80Plan;
cn80Plan=function(...args) {
  const key=missionDate(), round=poolRound(key);
  return round&&(!args.length||args[0]===key)?cn40Store().plans[key+':80']:poolBeforeCnPlan(...args);
};
const poolBeforeCnTasks=cn40Tasks;
cn40Tasks=function(p) {
  const tasks=poolBeforeCnTasks(p);
  return p?.poolRound?tasks.map(([key,title,,...rest])=>[key,title,p.questions[key].length,...rest]):tasks;
};
dailyGrammar=function(...args) {return poolRound(missionDate())?.grammar||poolBaseGrammar(...args);};
dailyWords=function(...args) {return poolRound(missionDate())?.words||poolBaseWords(...args);};

const poolBeforeReading=startReading;
startReading=function(...args) {
  const key=missionDate(), round=poolRound(key), c=initCampaign();
  if(!round) return poolBeforeReading(...args);
  if(c.reading&&!c.reading.complete&&c.reading.phase!=='done') {page('reading');return;}
  if(taskDone('read')) {page('daily');return;}
  if(!round.passages['英文閱讀']) {note('閱讀斷炊：這一回沒有可用的新英文文章。');return;}
  if(busy()||towerBusy()) return;
  c.reading=poolReadingRun(round.passages['英文閱讀'],key,date());
  page('reading');
};

function poolInProgress() {
  const c=initCampaign();
  const englishExtras=[S.active,...Object.values(progressStore()),...S.sessions].some(a=>a?.extraMission&&!a.complete&&
    (poolDay(a.extraMission)===date()||a===S.active));
  const chineseExtras=cn40Runs().some(r=>!r.complete&&(r.cn40Scope==='extra'||r.bonusPlan)&&
    (r===cnState().active||poolDay(r.mission)===date()));
  return englishExtras||chineseExtras||!!(c.reading&&!c.reading.complete&&c.reading.phase!=='done');
}
function poolRoundInProgress() {
  const key=missionDate(), c=initCampaign(), round=poolRound(key);
  const cn=round?cn40Store().plans[key+':80']:Object.values(cn40Store().plans).find(p=>p.mission===key);
  const activities=missionRecords(key);
  const started=activities.sessions.some(a=>a.rows.length)||activities.readings.some(a=>a.rows.length)||cn&&Object.keys(cn.tasks).length;
  const english=round?['grammar','words','read'].every(t=>poolTaskResolved(round,t)):rewardDailyComplete(key);
  return !!started&&(!english||!!cn&&!cn40Complete(cn));
}
function poolCurrentComplete() {
  const key=missionDate(), round=poolRound(key);
  const english=round?['grammar','words','read'].every(task=>poolTaskResolved(round,task)):rewardDailyComplete(key);
  const cn=cn80Plan();
  // 家長 12/5 決定：完成今天的英文與國文冒險＝完成每天的練習；加碼是額外的，不影響完成判斷。
  return !!english&&(round&&!round.chinese.length||cn40Complete(cn));
}
// 每個項目有自己的「回」（round.laps[task]）：完成後 item-rounds.js 會換上新一回的題目，只算同一回的作答。
function poolTaskResolved(round,task) {
  const lap=round.laps?.[task]||0;
  if(task==='read') return !round.passages['英文閱讀']||missionRecords(round.key).readings.some(r=>(r.lap||0)===lap&&fullReading(r));
  const count=round[task].length;
  return !count||missionRecords(round.key).sessions.some(a=>a.task===task&&(a.lap||0)===lap&&a.complete&&
    new Set(a.rows.map(row=>row.q)).size===count&&questions(a).every((_,i)=>a.rows.findLast(row=>row.q===i)?.correct===true));
}
const poolBeforeTaskDone=taskDone;
taskDone=function(task) {
  const round=poolRound(missionDate());
  return round&&['grammar','words','read'].includes(task)?poolTaskResolved(round,task):poolBeforeTaskDone(task);
};
function startNextPracticeRound() {
  if(!poolCurrentComplete()) {note('請先完成今天的英文與國文冒險（含訂正）。');return false;}
  if(poolInProgress()) {note('加碼還在進行中，請先完成或結束加碼，再開下一回。');return false;}
  settleDailyRewards();
  const today=date(), key=poolNextKey(today), c=initCampaign(), current=c.activeMissionDay;
  let round;
  c.activeMissionDay=key;
  try {round=poolMakeSnapshot(key,today);}
  finally {c.activeMissionDay=current;}
  if(!round.grammar.length&&!round.words.length&&!round.chinese.length&&!round.passages['英文閱讀']) {
    note('今天已用完可練的新題目，今晚會自動補新題。');
    return false;
  }
  poolInstallRound(round);
  save();
  page('daily');
  if(round.retestDay) note('今天是週五錯題回測日：只出做過的題目與錯題換句，閱讀是已讀再練。');
  return true;
}

const poolExtraAvailable=extraAvailable;
extraAvailable=function(task,key=missionDate()) {
  if(!poolExtraAvailable(task,key)) return false;
  return !extraStudyState().claims.some(c=>c.task===task&&poolDay(c.mission)===poolDay(key));
};
const poolGrantExtra=grantExtraStudyReward;
grantExtraStudyReward=function(activity) {
  if(!extraAvailable(activity.extraTask,activity.extraMission)) return false;
  return poolGrantExtra(activity);
};


function poolEvidence(row, run, ref, prior) {
  const day=poolActualDay(row,run.date), key=run.mission||run.extraMission||row.mission||null;
  const selector=poolSelector(S.practicePool,day,key,prior);
  const group=selector.groups(ref);
  const shares=other=>other.family&&other.family===ref.family||[...selector.groups(other)].some(g=>group.has(g));
  const dayEvidence=prior.evidence.filter(x=>x.day===day);
  const earlierRound=dayEvidence.some(x=>x.round&&x.round!==key&&shares(x))||
    selector.today.some(x=>shares(x));
  const taught=dayEvidence.some(shares)||row.teachingExposure||row.context==='同日教後題'||
    (ref.kind!=='英文閱讀'&&(S.examTeachingHistory||[]).some(e=>e.day===day&&e.skill===ref.family));
  let evidenceClass='unknown';
  if((row.attempt??1)>1) evidenceClass='訂正／同日教後確認';
  else if(['hint','word_hint'].includes(row.help)||row.lookupExposure) evidenceClass='提示或查字後';
  else if(earlierRound||taught) evidenceClass='同日教學後';
  else if(prior.evidence.some(x=>x.id===ref.id)) evidenceClass='重複原題';
  else if(row.help==='none'&&ref.family&&prior.evidence.some(x=>x.day<day&&x.family===ref.family&&x.correct===false)) evidenceClass='跨天回測';
  else if(row.help==='none'&&ref.family&&poolDate(day)) evidenceClass='首次獨立';
  return {roundKey:key,roundOfDay:key?(poolRound(key)?.roundOfDay||poolOrdinal(key)||1):null,
    poolId:ref.poolId||null,poolRevision:ref.poolRevision||null,poolItemId:ref.poolItemId||null,tier:ref.tier||null,
    family:ref.family||null,variantGroup:ref.variantGroup||[...group][0]||null,evidenceGoal:ref.evidenceGoal||null,
    sameDayPriorExposure:!!earlierRound,evidenceClass,...(ref.subSkill?{subSkill:ref.subSkill}:{})};
}

function poolCapture(run,before,prior,toRef) {
  if(!run||run.rows.length===before) return;
  for(const row of run.rows.slice(before)) Object.assign(row,poolEvidence(row,run,toRef(row),prior));
}

const poolBeforeAnswer=answer;
answer=function(...args) {
  const a=S.active, n=a?.rows.length, q=a&&questions(a)[a.pos], prior=a?poolHistory():null;
  poolBeforeAnswer(...args);
  if(a&&q&&a.rows.length>n) {
    poolCapture(a,n,prior,()=>poolQuestionRef(q,a.zone===1?'words':'grammar'));
    const row=a.rows.at(-1), event=reviewStore().events.find(e=>e.id===a.id+':'+row.q);
    if(event&&row.attempt===1) {
      const ref=poolQuestionRef(q,a.zone===1?'words':'grammar');
      const fields=poolEvidence(row,a,ref,prior);
      Object.assign(event,fields);
      if(!['首次獨立','跨天回測'].includes(row.evidenceClass)) event.independent=false;
    }
    save();
  }
};
const poolBeforeReadingAnswer=readingAnswer;
readingAnswer=function(...args) {
  const a=initCampaign().reading,n=a?.rows.length,prior=a?poolHistory():null;
  poolBeforeReadingAnswer(...args);
  if(a&&a.rows.length>n) {
    poolCapture(a,n,prior,row=>{
      const raw=a.data.q[row.q], subSkill=a.poolReadingDetails?.[row.q]?.subSkill||raw.tag;
      return {...a.pool,id:raw.id||a.data.id+':'+row.q,family:'英文閱讀:'+subSkill,kind:'英文閱讀',subSkill};
    });
    save();
  }
};
const poolBeforeReadingScreen=readingScreen;
readingScreen=function(...args) {
  poolBeforeReadingScreen(...args);
  const activity=initCampaign().reading;
  const evidence=activity?.poolReadingDetails?.[activity.pos]?.evidenceLine;
  if(activity?.phase==='feedback'&&evidence) $('#app').insertAdjacentHTML('beforeend','<p class="muted">原文依據：'+E(evidence)+'</p>');
};
const poolBeforeRepair=repairAnswer;
repairAnswer=function(q,i) {
  const a=initCampaign().reading, before=a?.repairs.length;
  poolBeforeRepair(q,i);
  if(a&&a.repairs.length>before) {
    const first=a.rows.find(r=>r.q===q);
    (a.poolCorrections||=[]).push({q,time:new Date().toISOString(),attempt:2,evidenceClass:'訂正／同日教後確認',
      ...Object.fromEntries(['roundKey','roundOfDay','poolId','poolRevision','poolItemId','tier','variantGroup','evidenceGoal','sameDayPriorExposure','subSkill']
        .map(key=>[key,first?.[key]??null]))});
    save();
  }
};
const poolBeforeChineseAnswer=cnAnswer;
cnAnswer=function(...args) {
  const a=cnState().active, q=a?.questions[a.pos], n=a?.rows.length, prior=a?poolHistory():null;
  poolBeforeChineseAnswer(...args);
  if(a&&q&&a.rows.length>n) {
    const kind=q.passageId?(q.dailyCategory==='文言閱讀'?'文言':'白話'):'language';
    poolCapture(a,n,prior,()=>({...poolQuestionRef(q,kind),subSkill:q.subSkill||null}));
    const row=a.rows.at(-1);
    if(!['首次獨立','跨天回測'].includes(row.evidenceClass)) row.independent=false;
    save();
  }
};
const poolBeforeChineseCorrection=cn40Acknowledge;
cn40Acknowledge=function(...args) {
  const a=cnState().active, n=a?.corrections?.length;
  poolBeforeChineseCorrection(...args);
  if(a&&a.corrections?.length>n) {
    const last=a.corrections.at(-1), first=a.rows.find(r=>r.q===last.q);
    for(const key of ['roundKey','roundOfDay','poolId','poolRevision','poolItemId','tier','variantGroup','evidenceGoal','sameDayPriorExposure','subSkill']) last[key]=first?.[key]??null;
    last.evidenceClass='訂正／同日教後確認';
    save();
  }
};

function poolRoundList(day, history=poolHistory()) {
  const result=new Map();
  function use(key,start,end,task,rows,used=[]) {
    if(!key||!rows?.length) return;
    const entry=result.get(key)||{roundKey:key,roundOfDay:poolRound(key)?.roundOfDay||poolOrdinal(key)||1,
      started:start||null,ended:null,tasks:{},poolItems:[]};
    if(start&&(!entry.started||start<entry.started)) entry.started=start;
    if(end&&(!entry.ended||end>entry.ended)) entry.ended=end;
    entry.tasks[task]=(entry.tasks[task]||0)+new Set(rows.filter(r=>(r.attempt??1)===1).map(r=>r.q)).size;
    entry.poolItems=[...new Set([...entry.poolItems,...used,...rows.map(x=>x.poolItemId).filter(Boolean)])];
    if(poolRound(key)) {
      entry.uncovered=poolRound(key).uncovered;
      entry.missingReading=poolRound(key).missingReading;
    }
    result.set(key,entry);
  }
  const relevant=(a)=>a.rows.filter(row=>poolActualDay(row,a.date)===day);
  for(const a of history.sessions.values()) if(a.mission||a.extraMission)
    use(a.mission||a.extraMission,a.started,a.ended,a.task||'加碼',relevant(a));
  for(const a of history.englishReadings.values()) use(a.mission,a.started,a.ended,'英文閱讀',relevant(a));
  for(const a of history.runs) if(a.mission||a.bonusPlan) {
    const key=a.mission||cn40GetPlan(a.bonusPlan)?.mission;
    use(key,a.started,a.ended,a.cn40Scope==='extra'||a.bonusPlan?'國文加碼':'國文',relevant(a));
  }
  return [...result.values()].sort((a,b)=>a.roundKey.localeCompare(b.roundKey));
}

function practicePoolStatus(day=date()) {
  const pool=S.practicePool, history=poolHistory(), selector=poolSelector(pool,day,'',history);
  const byDate=Map.groupBy(history.evidence.filter(e=>poolDate(e.day)),e=>e.day);
  const dailyCounts=[...byDate.keys()].sort().slice(-7).map(d=>poolRoundList(d,history).length);
  const use=dailyCounts.some(Boolean)?Math.min(3,Math.max(2,...dailyCounts)):3;
  const tomorrow=poolOffset(day,1);
  const classes={};
  for(const [kind,quota] of Object.entries(POOL_QUOTAS)) {
    if(kind==='一般補足') continue;
    const nextSelector=poolSelector(pool,tomorrow,null,history);
    const count=poolItems(pool).filter(x=>poolEntryKind(x)===kind&&
      (selector.eligible(x)||nextSelector.eligible(x)&&!selector.today.some(r=>selector.conflicts({id:x.itemId,variantGroup:x.variantGroup},r,false)))).length;
    classes[kind]={count,rounds:count/quota};
  }
  const reading=Object.fromEntries(POOL_KINDS.map(kind=>{
    const {active,fallback,reread}=poolAvailableReading(kind,selector,pool);
    return [kind,{count:active.length,days:active.length/use,backup:active.length+fallback.length,
      backupDays:(active.length+fallback.length)/use,exhausted:!active.length&&!fallback.length,rereadable:reread.length}];
  }));
  const missingDue=[], cnByFamily=Map.groupBy(cn40First(),row=>cn40Family(row.question));
  const enById=new Map(reviewStore().events.filter(e=>e.snapshot?.[4]).map(e=>[e.snapshot[4],e.snapshot]));
  const wrong=Map.groupBy(history.evidence.filter(e=>e.correct===false&&e.family),e=>e.family);
  for(const [family,rows] of wrong) {
    const last=rows.at(-1), raw=last.kind==='language'&&cnByFamily.get(family);
    const cnDue=raw?.length&&cn60ReviewWindow(raw,day);
    const due=cnDue||(last.kind==='grammar'&&last.day<day&&
      enById.has(last.id)&&grammarQuestionDue(enById.get(last.id)));
    if(due&&!poolItems(pool).some(q=>q.tier===1&&q.family===family&&selector.eligible(q))) missingDue.push(family);
  }
  const exhausted=POOL_KINDS.filter(k=>reading[k].exhausted);
  const red=Object.entries(classes).filter(([,v])=>v.rounds<1).map(([k])=>k)
    .concat(POOL_KINDS.filter(k=>reading[k].days<1));
  if(missingDue.length) red.push('到期考點沒有可用題');
  if(pool&&pool.coverage.through<day) red.push('題目池已過涵蓋日期');
  const yellow=Object.entries(classes).filter(([,v])=>v.rounds<3).map(([k])=>k)
    .concat(POOL_KINDS.filter(k=>reading[k].days<2));
  if(pool?.coverage.through===day) yellow.push('題目池涵蓋至今天');
  return {day,poolId:pool?.poolId||null,revision:pool?.revision||0,coverage:pool?.coverage||null,
    level:red.length?'紅燈':yellow.length?'黃燈':'正常',red,yellow,dailyReadingUse:use,classes,reading,exhausted,
    rounds:poolRoundList(day,history),missingDue,expired:poolItems(pool).filter(q=>q.latestDate&&q.latestDate<day).map(q=>q.itemId),
    todayItems:[...new Set(selector.today.flatMap(r=>[r.poolItemId,r.id]).filter(Boolean))]};
}

function practicePoolSummary(status) {
  return [
    ...(status.exhausted.length?['新文章用完：'+status.exhausted.join('、')+'（會改出最久前讀過的篇章，標「已讀再練」，不算新閱讀）']:[]),
    '題目池 '+(status.poolId||'尚未匯入')+' · 第 '+status.revision+' 版 · '+status.level,
    '題量 '+Object.entries(status.classes).map(([k,v])=>k+' '+v.count+'題／約'+v.rounds.toFixed(1)+'回').join('；'),
    '篇章 '+Object.entries(status.reading).map(([k,v])=>k+' '+v.days.toFixed(1)+'天（含網站備用 '+v.backupDays.toFixed(1)+'天）').join('；'),
    ...(status.missingDue.length?['到期缺題：'+status.missingDue.join('、')]:[]),
    ...(status.expired.length?['過期題：'+status.expired.join('、')]:[]),
  ];
}

const poolBeforeParent=focusedParentEnglish;
focusedParentEnglish=function(...args) {
  poolBeforeParent(...args);
  const status=practicePoolStatus();
  $('#app').insertAdjacentHTML('afterbegin','<section class="panel" aria-label="多日題目池"><h2>多日題目池</h2>'+
    practicePoolSummary(status).map(line=>'<p>'+E(line)+'</p>').join('')+
    (poolWordGateLine(poolRound(missionDate())?.wordGate,'parent')?'<p role="status">'+E(poolWordGateLine(poolRound(missionDate()).wordGate,'parent'))+'</p>':'')+
    '<p class="muted">題目池由每晚交接自動更新進網站，家長不用匯入。</p>'+
    '<details><summary>今天各回題目池使用情形</summary>'+status.rounds.map(round=>
      '<p>'+E(round.roundKey)+' · '+E(round.poolItems.join('、')||'未使用題目池')+'</p>').join('')+'</details></section>');
};
function poolCompletionLine() {
  if(!poolCurrentComplete()) return '';
  const status=practicePoolStatus();
  return '<div class="panel">'+(poolInProgress()?'<p>今天的冒險已完成；加碼是額外的，可以隨時休息。</p>':btn('開始下一回','startNextPracticeRound()','primary'))+
    (status.level!=='正常'?'<p>今晚會自動補新題目。</p>':'')+'</div>';
}
const poolBeforeEnglishHub=focusedEnglishHub;
focusedEnglishHub=function(...args) {
  const html=poolBeforeEnglishHub(...args);
  const round=poolRound(missionDate());
  // 每回應有題數：文法20＋單字30＋閱讀5＝55（2026-12-12 起每天都是）。
  const expected=55;
  const available=round?round.grammar.length+round.words.length+(round.passages['英文閱讀']?5:0):expected;
  const reread=round?.rereadReading?.['英文閱讀'];
  return html+(available<expected?'<p role="status">本回可練 '+available+'／'+expected+' 題。題目池未覆蓋。'+
    (round.missingReading.includes('英文閱讀')?'閱讀斷炊：缺新英文篇章。':'')+'</p>':'')+
    (poolWordGateLine(round?.wordGate)?'<p role="status" class="word-gate">'+E(poolWordGateLine(round.wordGate))+'</p>':'')+
    (reread?'<p role="status">今天的英文閱讀是已讀再練：《'+E(reread.title||reread.id)+'》（上次 '+E(reread.lastRead)+'）。</p>':'')+poolCompletionLine();
};
const poolBeforeChineseHub=focusedChineseHub;
focusedChineseHub=function(...args) {
  const round=poolRound(missionDate());
  const rereads=['白話','文言'].filter(k=>round?.rereadReading?.[k]).map(k=>k+'《'+E(round.rereadReading[k].title||round.rereadReading[k].id)+'》');
  const alert=(round&&round.chinese.length<60?'<p role="status">本回可練 '+round.chinese.length+'／60 題。題目池未覆蓋。'+
    (round.missingReading.some(k=>k!=='英文閱讀')?'閱讀斷炊：缺新國文篇章。':'')+'</p>':'')+
    (rereads.length?'<p role="status">本回國文閱讀為已讀再練：'+rereads.join('、')+'。</p>':'');
  return poolBeforeChineseHub(...args)+alert+poolCompletionLine();
};

const poolBeforeReport=parentReport;
parentReport=function(...args) {
  const report=poolBeforeReport(...args), status=practicePoolStatus(report.date);
  const gateLine=poolWordGateLine(Object.values(poolRounds()).filter(r=>r.day===report.date&&r.wordGate).at(-1)?.wordGate,'parent');
  report.text=practicePoolSummary(status).concat(gateLine?[gateLine]:[]).join('\n')+'\n\n'+report.text+'\n【逐回列表與題目池使用情形】\n'+
    status.rounds.map(r=>JSON.stringify({...r,poolNote:r.uncovered&&Object.keys(r.uncovered).length?'題目池未覆蓋':null})).join('\n');
  return report;
};
const poolBeforeValid=valid;
valid=function(s) {
  if(!poolBeforeValid(s)) return false;
  try {return !Object.hasOwn(s,'practicePool')||!poolShapeError(s.practicePool);}
  catch {return false;}
};

// ---- 隔天同觀念換句（家長 12/21 同意「隔天回測同觀念換情境題」）
// 觀念用老師卡判斷（被動、完成式、使役……）；沒有老師卡的題目用題目主題。
// 只在當天第一回、非回測日做；最多 3 個觀念；只換「複習位置」（第 11 題以後）的一般題，
// 不換練習卷錯題、不換本身就是錯題回測的題，所以每天總題數和錯題回測都不變。
const POOL_SAME_CONCEPT_MAX = 3;
function poolConceptKey(q) {
  try { const k = typeof teacherKeyFor === 'function' ? teacherKeyFor(q, null) : null; if (k) return 'card:' + k; } catch (e) { /* 沒有老師卡 */ }
  const t = String(q?.[8]?.topic || '').replace(/^(?:定位測驗|文法偵探)：/, '').trim();
  return t ? 'topic:' + t : null;
}
function poolSameConceptSwap(grammar, ctx) {
  try {
    const {day, evidence, selector} = ctx;
    const recent = evidence.filter(e => e.kind === 'grammar' && e.day < day && e.day >= poolOffset(day, -3)).map(e => e.day).sort();
    const prev = recent.at(-1);
    if (!prev) return 0;
    const wrong = [];
    for (const a of selector.history.sessions.values()) {
      if (!a || a.zone === 1 || a.examReadingText || /placement/i.test(String(a.activityKey || ''))) continue;
      const qs = questions(a), first = new Set();
      for (const row of a.rows || []) {
        if (first.has(row.q)) continue;
        first.add(row.q);
        const q = qs[row.q];
        if (!q || row.correct !== false || q[5] && q[5] !== 'grammar' || poolActualDay(row, a.date) !== prev) continue;
        wrong.push(q);
      }
    }
    if (!wrong.length) return 0;
    const wrongIds = new Set(wrong.map(q => q[4])), wrongStems = new Set(wrong.map(q => poolNormalize(q[0])));
    const concepts = [...new Set(wrong.map(poolConceptKey).filter(Boolean))].slice(0, POOL_SAME_CONCEPT_MAX);
    if (!concepts.length) return 0;
    const lastSeen = new Map();
    for (const e of evidence) if (e.id) lastSeen.set(e.id, e.day);
    const universe = ctx.universe();
    const recentWrongFamilies = new Set(evidence.filter(e => e.correct === false && e.day >= poolOffset(day, -7)).map(e => e.family));
    let swapped = 0;
    for (const c of concepts) {
      // 今天的清單已經有同觀念的「新句子」，就不用再換。
      if (grammar.some(g => !wrongIds.has(g[4]) && poolConceptKey(g) === c && !lastSeen.has(g[4]))) continue;
      const ids = new Set(grammar.map(g => g[4]));
      const cands = universe.filter(q => Array.isArray(q) && q[4] && !ids.has(q[4]) && !wrongIds.has(q[4]) &&
          !wrongStems.has(poolNormalize(q[0])) && (!lastSeen.has(q[4]) || lastSeen.get(q[4]) < poolOffset(day, -3)) &&
          poolConceptKey(q) === c)
        .sort((a, b) => (lastSeen.get(a[4]) || '').localeCompare(lastSeen.get(b[4]) || ''));
      const pick = cands.find(q => poolFallbackOk(selector, poolQuestionRef(q, 'grammar'), 2));
      if (!pick) continue;
      let slot = -1;
      for (let i = grammar.length - 1; i >= 10; i--) {
        const g = grammar[i], ref = poolQuestionRef(g, 'grammar');
        if (g[8]?.sameConceptRetest || g[8]?.focus?.day===day || poolPaperMistake(ref) || recentWrongFamilies.has(ref.family) || concepts.includes(poolConceptKey(g))) continue;
        slot = i; break;
      }
      if (slot < 0) break;
      const q = pick.slice();
      q[8] = {...(pick[8] || {}), sameConceptRetest: prev};
      selector.add(poolQuestionRef(q, 'grammar'));
      grammar[slot] = q;
      swapped++;
    }
    return swapped;
  } catch (e) { console.warn('隔天同觀念換句', e); return 0; }
}
