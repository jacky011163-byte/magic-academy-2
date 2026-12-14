'use strict';
// 單元重點（家長 12/14 決定）：每個新單元的教材整理成一頁好掌握的關鍵要點，首頁獨立一格。
// 內容依補習班教材整理、用自己的話改寫；例句自編。不放教材原文、不放作答資料。
// 新單元加在各科陣列最前面（最新的先顯示）。區塊格式同文法卡：{t:'li'|'p', text} 或 {t:'table', rows}。
const UNIT_NOTES = {
  english: [
    {id:'en-35', unit:'Unit 35', title:'被動語態＋形容詞片語', from:'2026-12-13', cards:[25, 26], sections:[
      {h:'一句話記住', blocks:[
        {t:'p', text:'被動語態：主詞是「被」做的那一方。公式＝be 動詞＋過去分詞（＋by＋做的人）。'},
        {t:'p', text:'形容詞片語：介系詞片語放在名詞「後面」，說明是哪一個。'}]},
      {h:'被動語態：看時態換 be', blocks:[
        {t:'table', rows:[['時態','公式','例句'],
          ['現在','am／is／are＋過去分詞','Chinese is spoken by many people.'],
          ['過去','was／were＋過去分詞','The cup was broken by Bill.'],
          ['未來、助動詞','will／can／must＋be＋過去分詞','Oranges will be grown by us.']]}]},
      {h:'否定和問句：都動 be', blocks:[
        {t:'li', text:'否定：be 後面加 not → Beef isn’t eaten by them.'},
        {t:'li', text:'問句：be 搬到句首 → Was the window broken by Tom?'},
        {t:'li', text:'助動詞問句：助動詞搬到句首 → Can this movie be watched by kids?'}]},
      {h:'主動改被動：三步', blocks:[
        {t:'li', text:'1. 受詞搬到前面當主詞：Ben wrote this story. → This story …'},
        {t:'li', text:'2. 動詞改成 be＋過去分詞，時態跟原句一樣：wrote → was written'},
        {t:'li', text:'3. 原來的主詞放到 by 後面，改受格：he → him、she → her、they → them'},
        {t:'p', text:'by people、by them 這種「一般人」可以省略：English is taught in our school.'}]},
      {h:'最常見的錯', blocks:[
        {t:'li', text:'didn’t、doesn’t 後面接過去分詞 ✗ → 被動否定用 wasn’t／isn’t。'},
        {t:'li', text:'助動詞後面忘了 be ✗：will built → will be built。'},
        {t:'li', text:'用成過去式 ✗：was broke → was broken。'},
        {t:'li', text:'happen、arrive 不能用被動 ✗：was happened → happened。'}]},
      {h:'形容詞片語：放在名詞後面', blocks:[
        {t:'table', rows:[['介系詞','意思','例子'],
          ['with','有、戴著、拿著','the boy with glasses'],
          ['in','穿著（衣服、顏色）','the woman in a purple dress'],
          ['about','關於','a book about animals'],
          ['from','來自','my pen pal from Japan'],
          ['on','在……上面','the cup on the desk']]},
        {t:'p', text:'something／nothing／anything＋形容詞：something important、nothing interesting。'}]},
      {h:'本單元單字：媒體與科技', blocks:[
        {t:'p', text:'post 張貼 · newspaper 報紙 · news 新聞 · message 訊息 · opinion 意見 · comment 評論 · file 檔案 · e-mail 電子郵件 · software 軟體 · program 節目；程式 · channel 頻道 · broadcast 廣播 · link 連結 · cable 電纜 · send 傳送 · flash drive 隨身碟 · machine 機器 · cellphone 手機 · share 分享 · film 電影 · upload 上傳 · download 下載 · receive 收到 · search 搜尋'},
        {t:'p', text:'不規則的過去分詞：send → sent、broadcast → broadcast。其他加 -ed：posted、shared、uploaded、received。'}]}]}
  ],
  chinese: [
    {id:'cn-35', unit:'單元35', title:'信封書寫＋人物典故', from:'2026-12-13', sections:[
      {h:'信封：寫在哪裡', blocks:[
        {t:'table', rows:[['','直式信封','橫式信封'],
          ['收件人','右邊寫地址，中間寫姓名','中間寫地址和姓名'],
          ['寄件人','左邊寫地址和姓名','左上角寫地址和姓名'],
          ['郵票','左上角','右上角']]}]},
      {h:'收件人稱呼：郵差怎麼叫他', blocks:[
        {t:'li', text:'寫「先生、女士、小姐」或公家職稱（校長、署長）。'},
        {t:'li', text:'不寫爸爸、媽媽這種家人稱呼，也不寫私人公司的職稱（經理）。'}]},
      {h:'啟封詞（寫在收件人姓名後）', blocks:[
        {t:'table', rows:[['寄給誰','用'],['祖父母、父母等親屬長輩','安啟'],['老師','道啟'],['政商界的長官','鈞啟'],['軍中的長官','勛啟'],['同學、朋友（平輩）','台啟、大啟']]},
        {t:'p', text:'口訣：親長安、老師道、平輩台、軍界勛。'}]},
      {h:'緘封詞和明信片', blocks:[
        {t:'li', text:'緘＝封起來，寫在寄件人姓名後：寄給長輩、上級寫「謹緘」，寄給平輩、晚輩寫「緘」。'},
        {t:'li', text:'啟給收信人（打開），緘給寄信人（封起來）。'},
        {t:'li', text:'明信片沒有封口，不用啟和緘：收信人寫「收」，寄信人寫「寄」。'}]},
      {h:'人物典故：照時代排', blocks:[
        {t:'table', rows:[['時代','人物','關鍵詞'],
          ['春秋','管仲','管鮑之交、老馬識途；輔佐齊桓公稱霸'],
          ['春秋','范蠡','幫越王勾踐滅吳，後來經商致富（陶朱公）'],
          ['戰國','荊軻','刺秦王、圖窮匕見、「風蕭蕭兮易水寒」'],
          ['秦','秦始皇','統一六國；書同文、車同軌、統一度量衡；焚書坑儒'],
          ['秦末','項羽','西楚霸王；破釜沉舟、四面楚歌、霸王別姬、烏江自刎'],
          ['漢初','劉邦','漢高祖；鴻門宴脫險，楚漢相爭獲勝'],
          ['漢初','張良','圯上老人授兵書；運籌帷幄'],
          ['漢初','韓信','胯下之辱、一飯千金、多多益善、背水一戰'],
          ['三國','曹操','挾天子以令諸侯、望梅止渴'],
          ['三國','劉備','桃園三結義、三顧茅廬'],
          ['三國','諸葛亮','草船借箭、空城計、〈出師表〉鞠躬盡瘁'],
          ['東晉','王羲之','書聖；〈蘭亭集序〉、東床快婿、入木三分'],
          ['北朝','花木蘭','〈木蘭詩〉，女扮男裝、代父從軍'],
          ['唐','楊貴妃','唐玄宗的貴妃；〈長恨歌〉、愛吃荔枝'],
          ['南宋','岳飛','精忠報國、〈滿江紅〉；被秦檜以「莫須有」害死'],
          ['明末','鄭成功','國姓爺、延平郡王；趕走荷蘭人，收復臺灣']]},
        {t:'p', text:'朝代口訣：（春秋戰國）秦漢三國晉南北，隋唐五代宋元明清。排順序的題目先寫出每個人的朝代再排。'}]}]}
  ]
};
