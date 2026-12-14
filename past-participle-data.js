'use strict';
// 過去分詞記憶練習（家長 12/14 決定）：放在英文「單字」項目裡一起練，選擇題，不出拼字。
// 常用不規則動詞，依使用頻率由高到低排列；有兩種通用寫法的動詞（get、show、learn 等）不收，避免兩個正解。
// 每列：原形|過去式|過去分詞|中文|干擾選項（以逗號分隔，至少 3 個，不可含正解）|自編例句（用到過去分詞）
const PAST_PARTICIPLE_ROWS = `
be|was／were|been|是；在|was,were,being,be|I have been to Japan twice.
have|had|had|有；吃|have,haved,having,has|We have had lunch already.
do|did|done|做|did,doing,doed,do|My homework is done.
say|said|said|說|say,sayed,saying,says|Nothing was said about the test.
make|made|made|做；製作|make,maked,making,makes|This cake was made by my mom.
go|went|gone|去|went,goed,going,go|Dad has gone to work.
know|knew|known|知道；認識|knew,knowed,knowing,know|This song is known by everyone.
take|took|taken|拿；拍；搭乘|took,taked,taking,take|These photos were taken in Kenting.
see|saw|seen|看見|saw,seed,seeing,see|Have you seen my pencil case?
come|came|come|來|came,comed,coming,comes|Spring has come.
think|thought|thought|想；認為|think,thinked,thinking,thinks|I have thought about your question.
give|gave|given|給|gave,gived,giving,give|The gifts were given to the children.
find|found|found|找到|find,finded,finding,finds|My lost key was found under the sofa.
tell|told|told|告訴|tell,telled,telling,tells|We were told to line up.
become|became|become|變成|became,becomed,becoming,becomes|She has become a doctor.
leave|left|left|離開；留下|leave,leaved,leaving,leaves|The bag was left on the bus.
feel|felt|felt|感覺|feel,feeled,feeling,feels|I have never felt so happy.
bring|brought|brought|帶來|bring,bringed,bringing,brang|Lunch was brought to the classroom.
begin|began|begun|開始|began,beginned,beginning,begin|The game has already begun.
keep|kept|kept|保持；保存|keep,keeped,keeping,keeps|The milk is kept in the fridge.
hold|held|held|舉行；拿著|hold,holded,holding,holds|The meeting was held in the library.
write|wrote|written|寫|wrote,writed,writing,write|This story was written by Ben.
hear|heard|heard|聽見|hear,heared,hearing,hears|The bell was heard all over the school.
put|put|put|放|putted,putting,puts,putten|The books were put on the shelf.
meet|met|met|遇見；見面|meet,meeted,meeting,meets|I have met her before.
run|ran|run|跑；經營|ran,runned,running,runs|The shop is run by Amy’s family.
pay|paid|paid|付錢|pay,paying,pays,paidden|The bill was paid by Dad.
speak|spoke|spoken|說（語言）|spoke,speaked,speaking,speak|English is spoken in many countries.
read|read|read|讀|readed,reading,reads,readen|This book is read by many kids.
grow|grew|grown|種；長大|grew,growed,growing,grow|Oranges are grown on this farm.
lose|lost|lost|遺失|lose,losed,losing,loses|I have lost my umbrella.
fall|fell|fallen|掉落|fell,falled,falling,fall|The leaves have fallen from the tree.
send|sent|sent|寄；傳送|send,sended,sending,sends|The e-mail was sent last night.
build|built|built|建造|build,builded,building,builds|The bridge was built ten years ago.
understand|understood|understood|了解|understand,understanded,understanding,understands|The rules were understood by everyone.
draw|drew|drawn|畫|drew,drawed,drawing,draw|This picture was drawn by my sister.
break|broke|broken|打破|broke,breaked,breaking,break|The window was broken by Tom.
spend|spent|spent|花（錢、時間）|spend,spended,spending,spends|I have spent all my money.
cut|cut|cut|切；剪|cutted,cutting,cuts,cutten|The cake was cut into eight pieces.
drive|drove|driven|開車；載|drove,drived,driving,drive|We were driven to school by Dad.
buy|bought|bought|買|buy,buyed,buying,buys|These shoes were bought last week.
wear|wore|worn|穿；戴|wore,weared,wearing,wear|This dress was worn by my mom at her wedding.
choose|chose|chosen|選擇|chose,choosed,choosing,choose|Amy was chosen as class leader.
throw|threw|thrown|丟；扔|threw,throwed,throwing,throw|The ball was thrown over the wall.
catch|caught|caught|抓到；接住|catch,catched,catching,catches|The thief was caught by the police.
win|won|won|贏|win,winned,winning,wins|The game was won by our team.
forget|forgot|forgotten|忘記|forgot,forgetted,forgetting,forget|I have forgotten his name.
sell|sold|sold|賣|sell,selled,selling,sells|All the tickets were sold.
teach|taught|taught|教|teach,teached,teaching,teaches|English is taught in our school.
eat|ate|eaten|吃|ate,eated,eating,eat|Pork isn’t eaten by them.
fly|flew|flown|飛；搭飛機|flew,flyed,flying,fly|Have you ever flown in a plane?
sing|sang|sung|唱|sang,singed,singing,sing|This song was sung by a famous singer.
drink|drank|drunk|喝|drank,drinked,drinking,drink|I have drunk two glasses of water.
swim|swam|swum|游泳|swam,swimmed,swimming,swim|I have swum in the sea.
hide|hid|hidden|藏|hid,hided,hiding,hide|The gift was hidden under the bed.
steal|stole|stolen|偷|stole,stealed,stealing,steal|My bike was stolen yesterday.
ride|rode|ridden|騎|rode,rided,riding,ride|I have never ridden a horse.
sleep|slept|slept|睡覺|sleep,sleeped,sleeping,sleeps|The baby has slept all afternoon.
bite|bit|bitten|咬|bit,bited,biting,bite|He was bitten by a dog.
blow|blew|blown|吹|blew,blowed,blowing,blow|The paper was blown away by the wind.
feed|fed|fed|餵|feed,feeded,feeding,feeds|The fish are fed every morning.
hit|hit|hit|打；撞|hitted,hitting,hits,hitten|The boy was hit by a ball.
hurt|hurt|hurt|弄傷|hurted,hurting,hurts,hurten|Nobody was hurt in the accident.
lend|lent|lent|借出|lend,lended,lending,lends|This book was lent to me by Amy.
tear|tore|torn|撕破|tore,teared,tearing,tear|My T-shirt was torn.
freeze|froze|frozen|結冰；冷凍|froze,freezed,freezing,freeze|The lake is frozen in winter.
forgive|forgave|forgiven|原諒|forgave,forgived,forgiving,forgive|He was forgiven by his mom.
`.trim().split('\n').map(line => {
  const [base, past, pp, zh, wrong, example] = line.split('|');
  return {base, past, pp, zh, wrong:wrong.split(','), example};
});
