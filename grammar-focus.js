'use strict';
// 考前文法排程（家長 12/30「文法開始」）：每天文法 20 題不變，其中 10 題「加強兩類、各 5 題」，
// 其餘照原本的到期複習 5 題＋文法偵探 5 題。先練第一次就答對的比例最低的兩類，練到最近 10 題答對 8 題就換下一類。
// 只看孩子裝置上的作答紀錄即時計算，不另外存進度；這個檔案不含任何作答紀錄。
const GF_PER_CATEGORY=5, GF_CATEGORIES=2, GF_START='2026-12-31', GF_BASE_FROM='2026-12-12';
const GF_MASTER={last:10,right:8}, GF_MIN_BASE=8;
const GF_NAMES={passive:'被動語態','to-ving':'不定詞與動名詞',preposition:'介系詞',quantifier:'數量詞','present-progressive':'現在進行式',past:'過去式',
  'present-perfect':'現在完成式','present-simple':'現在簡單式','tag-agree':'附加問句與附和',conjunction:'連接詞',comparison:'比較級與最高級',
  future:'未來式',modal:'助動詞',pronoun:'代名詞','wh-question':'疑問詞'};
// 紀錄還太少、看不出會不會的類別，排在弱的類別後面，照這個順序。
const GF_UNKNOWN=['future','modal','wh-question','pronoun'];
// 題目 → 文法類別（X＝不在 1 月加強範圍）。
const GF_FAMILY={'u33-pp-been':'present-perfect','u33-cloze-review':'present-perfect','u33-wk-might-be':'modal','u33-wk-take-rest':'X','u33-wk-gerund-is':'to-ving','learned-reason':'conjunction','learned-reason-clause':'conjunction','learned-weather':'X','learned-weather-it':'X','unit:32:u32-1129-verb-pattern':'to-ving','unit:32:u32-1129-links':'conjunction','unit:32:spend-doing':'to-ving','unit:31:u31-transport':'tr','en:like-to':'to-ving','en:adjective-order':'X','u1-price-how-much':'wh-question','u1-some-any':'quantifier','u1-wh-does':'wh-question',
'hw36-take-care-of':'present-progressive','hw36-there-be':'present-simple','hw36-with':'preposition','hw36-known-for':'preposition','hw36-either-or':'conjunction',
't1216-w02':'X','t1216-w04':'X','t1216-w05':'if','t1216-w07':'quantifier','t1216-w09':'to-ving','t1216-w11':'present-simple','t1216-w12':'X','t1216-w16':'X','t1216-w23':'to-ving','t1216-w27':'passive','t1216-w29':'X','t1216-w30':'past','t1216-w36':'X','t1216-w37':'comparison','t1216-w38':'to-ving','t1216-w40':'future','t1216-w41':'future','t1216-w42':'to-ving','t1216-w44':'X','t1216-w45':'passive','t1216-w47':'present-simple','t1216-w50':'past',
't1216-g01':'X','t1216-g03':'comparison','t1216-g06':'past','t1216-g08':'to-ving','t1216-g10':'X','t1216-g13':'quantifier','t1216-g14':'modal','t1216-g15':'preposition','t1216-g17':'past','t1216-g18':'X','t1216-g19':'to-ving','t1216-g20':'comparison','t1216-g21':'present-simple','t1216-g22':'pronoun','t1216-g24':'future','t1216-g25':'comparison','t1216-g26':'pronoun','t1216-g28':'to-ving','t1216-g31':'past','t1216-g32':'quantifier','t1216-g33':'tag-agree','t1216-g34':'pronoun','t1216-g35':'pronoun','t1216-g39':'to-ving','t1216-g43':'pronoun','t1216-g46':'comparison','t1216-g48':'X','t1216-g49':'tag-agree',
't1224-w13':'conjunction','t1224-w14':'to-ving','t1224-w17':'pronoun','t1224-w26':'passive','t1224-w29':'to-ving','t1224-w27':'X','t1224-w07':'tr','t1224-w02':'X','t1224-w15':'tag-agree','t1224-w30':'preposition','t1223-w01':'quantifier','t1223-w02':'pronoun','t1223-w03':'quantifier',
'det-past-time':'past','det-agree-every':'present-simple','det-adj-linking':'X','det-prog-listen':'present-progressive','det-pastprog-when':'past','det-simple-usually':'present-simple','det-agree-either':'tag-agree','det-gerund-prep':'to-ving','det-there-past':'past','det-pronoun-poss':'pronoun','det-future-plan':'future','det-agree-oneof':'quantifier','det-modal-better':'modal','det-passive-by':'passive','det-wh-often':'wh-question','det-gerund-mind':'to-ving','det-agree-news':'present-simple','det-wh-did':'wh-question','det-conj-because':'conjunction','det-agree-each':'quantifier','det-phrasal-turnon':'X','det-simple-saturday':'present-simple','det-make-v':'X','det-for-since':'present-perfect'};
function gfClassify(x){
 const f=String(x.f||''),t=String(x.c||x.t||'')+' '+String(x.k||''),s=String(x.s||''),a=String(x.a||'');
 if(/^det-pastprog/.test(f)||/There＋be：過去/.test(t))return'past';if(/所有格代名詞/.test(t))return'pronoun';

 const jan=/^jan-([a-z-]+)-\d+$/.exec(f);if(jan)return jan[1];
 if(/^place-/.test(f))return f.slice(6);
 if(GF_FAMILY[f])return GF_FAMILY[f];
 if(/^det-perfect/.test(f))return'present-perfect';if(/^det-comp/.test(f))return'comparison';if(/^det-prep/.test(f))return'preposition';
 if(/u35-passive|被動/.test(f+t))return'passive';if(/u35-adjphrase|形容詞片語/.test(f+t))return'X';
 if(/^u34-past|when-did/.test(f))return'past';if(/^u34-tag/.test(f))return'tag-agree';if(/^u34/.test(f)||/完成式/.test(t))return'present-perfect';
 if(/關係代名詞/.test(t))return'rel';if(/名詞子句|間接問句/.test(t))return'noun';if(/if.*條件|條件句/i.test(t))return'if';
 if(/附加問句|附和|u33-(tag|agree|wk)/.test(t+f))return'tag-agree';
 if(/使役|感官|情緒|連綴|授與|天氣|副詞|help|causative|sensory|emotion|否定不定詞|整合/.test(t+f)&&!/比較|最高/.test(t))return'X';
 if(/比較|最高|fewer|heavier/.test(t))return'comparison';
 if(/交通/.test(t)&&!/^Unit|old|Is that|careful|at the door/.test(s)&&!/old|long|^am$|^are$/.test(a))return'tr';
 if(/花費|花時間/.test(t))return'to-ving';if(/動名詞|不定詞|搭配/.test(t))return'to-ving';
 if(/原因|雖然|讓步/.test(t))return'conjunction';if(/未來/.test(t))return'future';
 if(/所有格|反身|hers/.test(t+f))return'pronoun';
 if(/one 與|不定代名|數量|可數|指涉|one…|another|others| of |u32-|both|one 代替|the one/.test(t+f))return'quantifier';
 if(/時態與主詞/.test(t))return/they/.test(a)?'pronoun':'present-simple';
 if(/基本句型/.test(t)){if(/Who|How much|Where/.test(a))return'wh-question';if(/little|some|any|flour/.test(a)&&!/There/.test(a))return'quantifier';if(/^(in|on) the/.test(a))return'preposition';if(/is|does|do/i.test(a))return'present-simple';return'X'}
 return'X';
}
const gfCategoryOf=q=>Array.isArray(q)?gfClassify({f:poolGrammarFamily(q),t:q[8]?.topic,k:q[8]?.skill,s:q[0],a:q[2]}):
  gfClassify({f:q.family,c:q.concept,k:q.skill,s:q.stem,a:q.answer});
// 1 月新題只在輪到那一類時第一次出現；做過的照一般到期複習回來。
const gfNewQuestion=q=>/^jan-/.test(q?.family||'');
// 每題每天只算第一次作答；看提示才答對的不算對。
function gfAnswers(history,day) {
  const rows={};
  for(const a of history.sessions.values()) {
    if(a.zone!==0||a.trialGrammar||!Array.isArray(a.rows)) continue;
    const qs=questions(a), done=new Set();
    for(const row of a.rows) {
      const q=qs?.[row.q];
      if(!Array.isArray(q)||q[5]!=='grammar'||done.has(row.q)) continue;
      done.add(row.q);
      const d=poolActualDay(row,a.date);
      if(!poolDate(d)||d<GF_BASE_FROM||d>=day) continue;
      const c=gfCategoryOf(q);
      if(GF_NAMES[c]) (rows[c]||=[]).push({d,t:String(row.time||''),ok:row.correct===true&&!['hint','word_hint'].includes(row.help)});
    }
  }
  for(const list of Object.values(rows)) list.sort((x,y)=>x.d.localeCompare(y.d)||x.t.localeCompare(y.t));
  return rows;
}
function gfPlan(history,day) {
  const rows=gfAnswers(history,day), rate=list=>list.length?list.filter(r=>r.ok).length/list.length:1;
  const info=Object.keys(GF_NAMES).map(c=>{
    const all=rows[c]||[], base=all.filter(r=>r.d<GF_START), since=all.filter(r=>r.d>=GF_START), tail=since.slice(-GF_MASTER.last);
    const group=base.length>=GF_MIN_BASE?(rate(base)<GF_MASTER.right/GF_MASTER.last?0:2):GF_UNKNOWN.includes(c)?1:2;
    // 弱的和紀錄太少的：開始加強後最近 10 題要答對 8 題；本來就熟的：最近 10 題掉到 8 題以下才回來練。
    const recent=all.slice(-GF_MASTER.last);
    const mastered=group===2?recent.length<GF_MASTER.last||recent.filter(r=>r.ok).length>=GF_MASTER.right:
      tail.length>=GF_MASTER.last&&tail.filter(r=>r.ok).length>=GF_MASTER.right;
    return {c,name:GF_NAMES[c],group,base:rate(base),recent:rate(recent),answers:since.length,mastered};
  });
  const order=(a,b)=>a.group-b.group||(a.group===1?GF_UNKNOWN.indexOf(a.c)-GF_UNKNOWN.indexOf(b.c):a.base-b.base);
  return [...info.filter(x=>!x.mastered).sort(order),...info.filter(x=>x.mastered).sort((a,b)=>a.recent-b.recent||order(a,b))];
}
// 照順序挑兩類各 5 題；某一類可用的題目不夠 5 題，空位給下一類，總數一定是 10 題以內，缺的由到期複習補滿。
function gfPick(plan,day,take) {
  const out=[], used=[], total=GF_PER_CATEGORY*GF_CATEGORIES;
  for(const x of plan) {
    if(out.length>=total) break;
    const got=take(x.c,Math.min(GF_PER_CATEGORY,total-out.length));
    for(const q of got) q[8]={...(q[8]||{}),focus:{category:x.c,day}};
    if(got.length) used.push(x.c);
    out.push(...got);
  }
  return {list:out,used};
}

// 固定搭配（be known for、be covered with）和「by＋車」考的是介系詞：被動、交通的老師卡會講偏或露出答案，這幾題只用自己的三步解說。
const GF_NO_CARD=/^jan-(?:passive-1[234]|preposition-10)$/;
const gfBaseTeacherKey=teacherKeyFor;
teacherKeyFor=function (q,lesson) {
  return GF_NO_CARD.test(q?.[8]?.skill||'')?null:gfBaseTeacherKey(q,lesson);
};

// ---------- 試做模式專用：英文頁多一顆按鈕，直接看全部 1 月新題 ----------
// 剛打開連結時題庫還沒載入，先載入再數題數。
const gfTrialList=()=>{
  if(typeof ensureBuiltinPool==='function') ensureBuiltinPool();
  return poolItems(S.practicePool).filter(gfNewQuestion);
};
function gfTrialStart() {
  if(!window.TZ_TRIAL) return;
  const key='grammarjan:'+date();
  switchStudy(key,()=>{
    S.active={id:crypto.randomUUID(),date:date(),started:new Date().toISOString(),zone:0,pos:0,rows:[],hint:false,revealed:false,waiting:false,
      questionSet:gfTrialList().map(q=>poolGrammarQuestion(q,S.practicePool,'review')),activityKey:key,trialGrammar:true,lessonTitle:'試做：1 月基礎文法'};
    page('quest');
  });
}
const gfBaseHub=focusedEnglishHub;
focusedEnglishHub=function (...args) {
  const html=gfBaseHub.apply(this,args);
  if(!window.TZ_TRIAL) return html;
  return '<section class="panel focus-daily" aria-label="試做：1 月基礎文法"><div class="focus-task-grid"><article class="focus-task"><div class="focus-task-info">'+
    '<div class="focus-task-title"><h2>🧪 試做：1 月基礎文法</h2></div><p class="focus-quiet">'+gfTrialList().length+' 題新題目，全部選擇題。每天的文法一樣是 20 題。</p></div>'+
    '<div class="focus-task-actions">'+focusButton('開始試做','gfTrialStart()')+'</div></article></div></section>'+html;
};
