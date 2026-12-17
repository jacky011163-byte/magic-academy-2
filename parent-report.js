'use strict';
const calendarMissionDate=missionDate;
function missionRecords(d){let c=initCampaign(),sessions=daySessions(d),readings=new Map(c.readings.filter(r=>r.mission===d).map(r=>[r.id,r]));if(c.reading?.mission===d)readings.set(c.reading.id,c.reading);return {sessions,readings:[...readings.values()]}}
function resolveMissionDay(now=new Date()){let c=initCampaign(),today=calendarMissionDate(now);if(!c.activeMissionDay){let keys=Object.keys(c.plans).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d<=today).sort();c.activeMissionDay=(S.active?.mission&&S.active.mission<=today?S.active.mission:null)||keys.at(-1)||today}let day=c.activeMissionDay;if(day>=today)return day;let {sessions,readings}=missionRecords(day),events=[...sessions.flatMap(s=>stat(s)[0].map(r=>({time:r.time,date:s.date}))),...readings.flatMap(r=>r.rows.map(x=>({time:x.time,date:r.date})))];if(!events.length)return day;let lastBoundary=events.map(e=>e.time&&!isNaN(Date.parse(e.time))?calendarMissionDate(new Date(e.time)):e.date||day).sort().at(-1);if(lastBoundary<today)c.activeMissionDay=today;return c.activeMissionDay}
missionDate=function(now){return arguments.length?calendarMissionDate(now):resolveMissionDay()};
const localEventDays=new Map();
function localEventDate(row,fallback){const t=row.time;if(!t)return fallback;let d=localEventDays.get(t);if(d===undefined){d=isNaN(Date.parse(t))?null:TZ_TAIPEI_DAY.format(new Date(t));if(localEventDays.size>200000)localEventDays.clear();localEventDays.set(t,d)}return d===null?fallback:d}
function allReportSessions(){
  const copies=new Map();
  for(const session of [...S.sessions,...Object.values(progressStore()),...(S.active?[S.active]:[])]){
    if(!copies.has(session.id)) copies.set(session.id,[]);
    copies.get(session.id).push(session);
  }
  return [...copies.values()].map(group=>{
    if(group.length===1) return group[0];
    const groups=new Map();
    let longest=group[0];
    for(const session of group){
      if(session.rows.length>=longest.rows.length) longest=session;
      for(const row of session.rows){
        const key=JSON.stringify([row.q,row.attempt??1]);
        if(!groups.has(key)) groups.set(key,new Map());
        const fingerprint=JSON.stringify(Object.entries(row).sort(([a],[b])=>a.localeCompare(b)));
        groups.get(key).set(fingerprint,row);
      }
    }
    const rows=[...groups.values()].filter(g=>g.size===1).map(g=>g.values().next().value);
    const reportConflicts=[...groups.values()].filter(g=>g.size>1).map(g=>[...g.values()]);
    return {...longest,rows,reportConflicts};
  });
}
function parentReport(d=date()){let items=[],retries=[];for(let s of allReportSessions()){if(!s.mission)continue;for(let row of s.rows){if(localEventDate(row,s.date)!==d)continue;let q=questions(s)[row.q],item={event:s.id+':'+row.q,session:s.id,mission:s.mission,task:s.task,type:s.task==='grammar'?'文法':q[5]==='spell'?'主動拼寫':q[5]==='en'?'看字辨義':'中翻英辨認',question:q[0],correctAnswer:q[2],word:q[4],...row,actualDate:d,teachingExposure:!!s.teaching||!!row.teachingExposure};(row.attempt===1?items:retries).push(item)}}let c=initCampaign(),readings=new Map(c.readings.map(r=>[r.id,r]));if(c.reading)readings.set(c.reading.id,c.reading);for(let r of readings.values())for(let row of r.rows){if(localEventDate(row,r.date)!==d)continue;let q=r.data.q[row.q];items.push({...row,event:r.id+':'+row.q,session:r.id,mission:r.mission,task:'read',type:'閱讀理解',question:q.q,correctAnswer:q.o[q.a],actualDate:d,teachingExposure:row.q>0})}items=[...new Map(items.map(r=>[r.event,r])).values()];let firstNoHint=items.filter(r=>r.help==='none'),hinted=items.filter(r=>['hint','feedback'].includes(r.help)),wrong=items.filter(r=>!r.correct),count=a=>a.filter(r=>r.correct).length+'/'+a.length,missions=[...new Set(items.map(r=>r.mission))],lines=['小紅豆英文｜家長每日練習分析','實際練習日期（台北）：'+d+'；整理時間 '+new Date().toISOString(),'來源：本瀏覽器每日任務紀錄；跨來源尚未自動整合。任務日：'+(missions.join('、')||'當日無作答'),'【完成狀況】','當日有效首答 '+items.length+'題；首次正確 '+count(items)+'；同題重試 '+retries.length+'次（不增加題數）。',...['grammar','words','read'].map(k=>({grammar:'文法',words:'字彙',read:'閱讀'}[k])+'：'+count(items.filter(r=>r.task===k))),'未點本題提示：'+count(firstNoHint)+'；已點提示：'+count(hinted)+'（互斥）。','提示情況缺漏：'+items.filter(r=>!['none','hint','feedback'].includes(r.help)).length+'題；未知不推算為已提示或獨立。','未點本題提示仍可能已看過教學或前題回饋，不等於完全獨立診斷。','【需加強與下次安排】',...(wrong.length?wrong.map(r=>'• '+r.type+'｜'+r.question+'｜首次作答：'+String(r.answer)+'｜參考答案：'+r.correctAnswer+'。下次於另一日教學前換情境回測；同日訂正不視為掌握。'):['當日紀錄未見首答錯誤；題數少或已曝光時，不推定整體熟練。']),...['文法','看字辨義','主動拼寫','中翻英辨認','閱讀理解'].map(k=>k+'證據：'+count(items.filter(r=>r.type===k))+'；本報不由單日正確推定STABLE。'),'【能力與證據限制】','只分析每日任務；其他區域另有紀錄，不混入每日60題。','字彙六維度：本次看字辨義／主動拼寫按題型分記；句中理解、閱讀中的詞義、聽音辨義及發音缺乏對應題目時記NOT_TESTED。','每日聽力、口說、發音：NOT_TESTED；遊戲戰鬥聽力另列，不以朗讀或影片推定。','未補造未知首答，未將匯出副本算新回合。','【每日60題任務累計】',...missions.map(m=>{let rec=missionRecords(m),n=rec.sessions.reduce((n,s)=>n+stat(s)[0].length,0)+rec.readings.reduce((n,r)=>n+r.rows.length,0);return m+'：'+n+'/40（可能跨日接續；不同於上方當日題數）'}),'【逐題證據】',...items.map(r=>JSON.stringify(r)),'【重試證據】',...retries.map(r=>JSON.stringify(r)),'短片依家長設定不提供。此報尚未自動送至對話區；請將下方內容貼回原對話供後續整合。'];return {text:lines.join('\n'),items,retries,date:d}}
function parentReportScreen(){let d=$('#parentDate')?.value||date(),r=parentReport(d);$('#app').innerHTML='<section class="quest panel"><div class="tag">PARENT LEARNING JOURNAL</div><h1>家長每日分析</h1><label for="parentDate">實際練習日期（台北）</label><input id="parentDate" type="date" value="'+E(d)+'"><div class="actions">'+btn('查看此日分析','parentReportScreen()')+btn('下載家長分析TXT','downloadParentReport()','primary')+btn('複製分析','copyParentReport()','gold')+'</div><p>分析本瀏覽器實際作答，依實際日期彙整；任務跨日接續時分開顯示當日與任務累計。無作答日不生成虛構成績。</p><p>作答已自動回傳給 Claude 做每晚分析；這裡是給家長自己看的當日摘要。剪貼簿失敗時可選取下方文字。</p><label for="parentReportText">分析內容（可直接複製）</label><textarea id="parentReportText" rows="22">'+E(r.text)+'</textarea></section>'}
function selectedReport(){return parentReport($('#parentDate')?.value||date())}
function downloadParentReport(){let r=selectedReport();download('Hongdou_Parent_Report_'+r.date+'.txt',r.text)}
async function copyParentReport(){let r=selectedReport();try{await navigator.clipboard.writeText(r.text);note('已複製分析')}catch{$('#parentReportText')?.focus?.();$('#parentReportText')?.select?.();note('請複製已選取的分析文字')}}
dailyDelivery=function(){dailyTXT();page('parentReport')};
const parentDailyBase=dailyScreen;dailyScreen=function(){parentDailyBase();$('#app').insertAdjacentHTML('beforeend','<section class="panel"><h2>任務保留與家長分析</h2><p>上一份任務完全沒作答時保留原題；開始作答後，於下一個台北時間10:00檢查換新。任務日期與實際作答日分開記錄。</p>'+btn('查看家長每日分析',"page('parentReport')",'primary')+'</section>')};
const parentResultBase=result;result=function(){parentResultBase();$('#app').insertAdjacentHTML('beforeend','<section class="panel"><h2>給家長的練習分析</h2>'+btn('查看今日分析',"page('parentReport')",'primary')+'</section>')};
const parentRenderBase=render;render=function(){if(view==='parentReport'){save();parentReportScreen();return}parentRenderBase()};
render();
