'use strict';
// 國文定位測驗（第一次能力檢核）— 家長 12/12 定案的國文新計畫：國文首頁獨立一格，40 題一次做完。
// 字音 5、字形 5、字義 5、成語 5、詞語與敬謙稱 3、修辭 3、標點 2、六書與題辭 2、白話 1 篇 5 題、文言 1 短篇 5 題。
// 結果每類分「穩」（全對）、「還要練」（對一半以上）、「先教」（不到一半），只看第一次作答；訂正後答對不算。
// 解說照三步：答對給「找線索、想規則」，答錯三步全寫，再加一個同類例子。
// 題目與文章都是自編（白話為自編短文；文言為《世說新語》〈陳太丘與友期〉原文），不含孩子的資料。
// 作答記在國文的 runs 裡（cn40Scope = 'placement'），格式和其他國文練習一樣；退回舊版時舊版仍讀得懂。
const CN_PLACEMENT_PASSAGES = {"vern":{"title":"屋頂上的小水庫","text":"學校的屋頂上，最近多了四個藍色大水桶。下雨時，雨水從屋簷的水管流進桶裡，經過一層細網過濾樹葉和沙子，就存了起來。\n自然老師說，一個水桶可以裝五百公升的水。晴天時，同學們用這些水澆花、拖地，自來水的用量比去年同一個月少了將近三成。\n不過，計畫一開始並不順利。第一個月，有一個桶子的蓋子沒蓋好，桶裡長出了孑孓。大家才知道，存水一定要加蓋，而且要定時清洗。\n現在，每班輪流擔任「水桶小管家」，每週檢查一次蓋子和濾網。六年級的阿哲說：「以前覺得雨天很討厭，現在看到下雨，反而覺得像在存錢。」"},"classic":{"title":"陳太丘與友期（《世說新語》）","text":"陳太丘與友期行，期日中。過中不至，太丘舍去，去後乃至。元方時年七歲，門外戲。客問元方：「尊君在不？」答曰：「待君久不至，已去。」友人便怒曰：「非人哉！與人期行，相委而去。」元方曰：「君與家君期日中。日中不至，則是無信；對子罵父，則是無禮。」友人慚，下車引之。元方入門不顧。"}};
const CN_PLACEMENT_ITEMS = [
  {"id":"cn-place-sound-1","cat":"sound","skill":"字音","stem":"「膾炙人口」的「炙」怎麼讀？","opts":["ㄓˋ","ㄐㄧㄡˇ","ㄓ","ㄕˋ"],"ans":"ㄓˋ","clue":"「炙」上面是肉（月），下面是火。","rule":"把肉放在火上烤，讀 ㄓˋ。「膾炙」是好吃的烤肉，大家都愛，所以比喻作品受歡迎。","elim":["ㄐㄧㄡˇ：ㄐㄧㄡˇ 是「灸」（中醫針灸）的讀音，下面是「久」。","ㄓ：聲調不對，要讀第四聲。","ㄕˋ：ㄕˋ 不是這個字的讀音。"],"example":"「親炙」（親自受到教導）的「炙」也讀 ㄓˋ。"},
  {"id":"cn-place-sound-2","cat":"sound","skill":"字音","stem":"「一暴十寒」的「暴」怎麼讀？","opts":["ㄅㄠˋ","ㄆㄨˋ","ㄅㄛˊ","ㄆㄠˋ"],"ans":"ㄆㄨˋ","clue":"這個成語在說「曬一天、冷十天」。","rule":"意思是「曬」時，「暴」同「曝」，讀 ㄆㄨˋ。","elim":["ㄅㄠˋ：ㄅㄠˋ 是「暴力、暴雨」的讀音，意思是兇猛。","ㄅㄛˊ：ㄅㄛˊ 不是「暴」的讀音。","ㄆㄠˋ：ㄆㄠˋ 不是「暴」的讀音。"],"example":"「暴露」的「暴」也讀 ㄆㄨˋ（露在外面）。"},
  {"id":"cn-place-sound-3","cat":"sound","skill":"字音","stem":"「供不應求」的「應」怎麼讀？","opts":["ㄧㄥ","ㄧㄥˋ","ㄧㄣˋ","ㄧㄥˊ"],"ans":"ㄧㄥˋ","clue":"「應」在這裡是「滿足、回應需要」。","rule":"當「回應、應付」講時讀第四聲 ㄧㄥˋ；當「應該」講時才讀 ㄧㄥ。","elim":["ㄧㄥ：ㄧㄥ 是「應該」的讀音，這裡不是「應該」的意思。","ㄧㄣˋ：ㄧㄣˋ 韻母不對。","ㄧㄥˊ：沒有第二聲的讀法。"],"example":"「得心應手」的「應」也讀 ㄧㄥˋ。"},
  {"id":"cn-place-sound-4","cat":"sound","skill":"字音","stem":"「他勉強答應了」的「強」怎麼讀？","opts":["ㄑㄧㄤˊ","ㄐㄧㄤˋ","ㄑㄧㄤˇ","ㄑㄧㄤ"],"ans":"ㄑㄧㄤˇ","clue":"「勉強」是不情願、硬要做。","rule":"「強」當「硬要、逼迫」講，讀第三聲 ㄑㄧㄤˇ。","elim":["ㄑㄧㄤˊ：ㄑㄧㄤˊ 是「強壯、堅強」（有力量）的讀音。","ㄐㄧㄤˋ：ㄐㄧㄤˋ 是「倔強」（脾氣硬）的讀音。","ㄑㄧㄤ：沒有第一聲的讀法。"],"example":"「強人所難」的「強」也讀 ㄑㄧㄤˇ。"},
  {"id":"cn-place-sound-5","cat":"sound","skill":"字音","stem":"「否極泰來」的「否」怎麼讀？","opts":["ㄈㄡˇ","ㄆㄧˇ","ㄈㄡ","ㄆㄧ"],"ans":"ㄆㄧˇ","clue":"這個成語在說「壞運到了盡頭，好運就來」。","rule":"「否」當「壞、不順」講，讀 ㄆㄧˇ；當「不是」講才讀 ㄈㄡˇ。","elim":["ㄈㄡˇ：ㄈㄡˇ 是「是否、否定」的讀音。","ㄈㄡ：聲調不對。","ㄆㄧ：聲調不對，要讀第三聲。"],"example":"「臧否人物」（評論好壞）的「否」也讀 ㄆㄧˇ。"},
  {"id":"cn-place-shape-1","cat":"shape","skill":"字形","stem":"哪個詞語沒有錯字？","opts":["迫不急待","一股作氣","再接再厲","走頭無路"],"ans":"再接再厲","clue":"每個詞都想一想字的意思。","rule":"「再接再厲」的「厲」是磨利，意思是一次次更努力。","elim":["迫不急待：應寫「迫不及待」，「及」是來得及。","一股作氣：應寫「一鼓作氣」，「鼓」是打鼓提振士氣。","走頭無路：應寫「走投無路」，「投」是投靠。"],"example":"「厲兵秣馬」的「厲」也是磨利的意思。"},
  {"id":"cn-place-shape-2","cat":"shape","skill":"字形","stem":"「毋＿置疑」空格要填哪個字？","opts":["傭","慵","庸","佣"],"ans":"庸","clue":"「毋庸」是「不需要」。","rule":"「庸」有「需要、用」的意思，沒有部首人或心。","elim":["傭：「傭」是受雇的人（傭人）。","慵：「慵」是懶洋洋（慵懶）。","佣：「佣」是佣金（介紹費）。"],"example":"「無庸贅述」（不用多說）也寫「庸」。"},
  {"id":"cn-place-shape-3","cat":"shape","skill":"字形","stem":"哪個寫法正確？","opts":["按步就班","按部就班","按部就斑","安部就班"],"ans":"按部就班","clue":"「部、班」都在說「順序、類別」。","rule":"「按部就班」是照著順序一步一步來，「部」是部分、門類。","elim":["按步就班：「步」是腳步，這個成語不是走路。","按部就斑：「斑」是斑點，和順序無關。","安部就班：「按」是依照，不是「安」。"],"example":"「部署」的「部」也有安排的意思。"},
  {"id":"cn-place-shape-4","cat":"shape","skill":"字形","stem":"「他這次比賽發揮得淋漓盡至。」哪個字寫錯了？","opts":["「至」應改為「致」","「淋」應改為「琳」","「漓」應改為「離」","「盡」應改為「僅」"],"ans":"「至」應改為「致」","clue":"「盡致」是「表現到最完全」。","rule":"「致」有「達到極點」的意思，「至」是「到」。","elim":["「淋」應改為「琳」：「淋漓」是水流的樣子，用三點水的「淋」才對。","「漓」應改為「離」：「淋漓」的「漓」也是三點水。","「盡」應改為「僅」：「盡」是全部，「僅」是只有，意思相反。"],"example":"「別具一格、別緻」的「緻」，表示精細。"},
  {"id":"cn-place-shape-5","cat":"shape","skill":"字形","stem":"老師教學生從不嫌累，可以說「＿人不倦」。","opts":["悔","晦","侮","誨"],"ans":"誨","clue":"這裡在說「教導」。","rule":"言字旁的「誨」是教導，和說話有關。","elim":["悔：「悔」是後悔，心字旁。","晦：「晦」是昏暗，日字旁。","侮：「侮」是欺負，人字旁。"],"example":"「諄諄教誨」也是言字旁的「誨」。"},
  {"id":"cn-place-meaning-1","cat":"meaning","skill":"字義","stem":"「不學無術」的「術」是什麼意思？","opts":["道路","魔法","學問和本領","計謀"],"ans":"學問和本領","clue":"前面說「不學」，後面接「無術」。","rule":"不讀書，所以沒有本領，「術」是技能、學問。","elim":["道路：這裡不是在說路。","魔法：「法術」才有魔法的意思，這裡沒有。","計謀：「權術」才偏向計謀，這裡不是。"],"example":"「技術、學術」的「術」都是本領、學問。"},
  {"id":"cn-place-meaning-2","cat":"meaning","skill":"字義","stem":"「走馬看花」的「走」是什麼意思？","opts":["慢慢走","跑","離開","經過"],"ans":"跑","clue":"騎在馬上看花，所以看得很快、不仔細。","rule":"古文的「走」常是「跑」的意思。","elim":["慢慢走：慢慢走就能看仔細，和成語意思相反。","離開：這裡不是離開。","經過：「經過」不是「走」在古文的常見意思。"],"example":"「奔走相告」的「走」也是跑。"},
  {"id":"cn-place-meaning-3","cat":"meaning","skill":"字義","stem":"「短兵相接」的「兵」是什麼意思？","opts":["士兵","兵器","軍隊","戰爭"],"ans":"兵器","clue":"「短兵」是短的「兵」。","rule":"能說長短的是刀、劍這類兵器；短兵器相碰，表示近距離打鬥。","elim":["士兵：士兵不會用「短」來形容。","軍隊：軍隊沒有長短之分。","戰爭：戰爭也不能說長短的那種「短」。"],"example":"「兵不血刃」的「兵」也是兵器。"},
  {"id":"cn-place-meaning-4","cat":"meaning","skill":"字義","stem":"「三人行，必有我師」的「師」是什麼意思？","opts":["軍隊","值得學習的人","廚師","首都"],"ans":"值得學習的人","clue":"前面是「三個人一起走」。","rule":"別人身上一定有值得我學的地方，「師」是可以效法的人。","elim":["軍隊：「師」有軍隊的意思（如「出師」），但這句不是。","廚師：這句沒有在說職業。","首都：「京師」才是首都，這句不是。"],"example":"「良師益友」的「師」也是值得學習的人。"},
  {"id":"cn-place-meaning-5","cat":"meaning","skill":"字義","stem":"「春風又綠江南岸」的「綠」是什麼意思？","opts":["綠色的","使……變綠","綠油油的草","碧綠的水"],"ans":"使……變綠","clue":"「綠」後面接「江南岸」。","rule":"「綠」放在動詞的位置，意思是春風吹過，讓岸邊變綠了。","elim":["綠色的：它不是在形容東西的顏色，而是做動作。","綠油油的草：這裡沒有提到草。","碧綠的水：這裡沒有提到水的顏色。"],"example":"「紅了櫻桃，綠了芭蕉」的「紅、綠」也是使變紅、變綠。"},
  {"id":"cn-place-idiom-1","cat":"idiom","skill":"成語","stem":"小明考試前一天才熬夜念書，可以用哪個成語？","opts":["未雨綢繆","臨渴掘井","循序漸進","鍥而不捨"],"ans":"臨渴掘井","clue":"關鍵是「前一天才」。","rule":"平常不準備，事到臨頭才想辦法，就是「臨渴掘井」（渴了才挖井）。","elim":["未雨綢繆：「未雨綢繆」是事先準備，意思相反。","循序漸進：「循序漸進」是照順序慢慢來，小明沒有。","鍥而不捨：「鍥而不捨」是一直堅持，小明沒有。"],"example":"「平時不燒香，臨時抱佛腳」是同類的俗語。"},
  {"id":"cn-place-idiom-2","cat":"idiom","skill":"成語","stem":"哪一句成語用得正確？","opts":["他做事虎頭蛇尾，每件事都做得很完整。","這部卡通很有趣，弟弟看得津津有味。","他對朋友落井下石，大家都稱讚他講義氣。","教室門可羅雀，擠滿了參觀的家長。"],"ans":"這部卡通很有趣，弟弟看得津津有味。","clue":"看成語和句子的意思有沒有打架。","rule":"「津津有味」是很有興趣，和「很有趣」配合。","elim":["他做事虎頭蛇尾，每件事都做得很完整。：「虎頭蛇尾」是開始認真、後來隨便，和「很完整」矛盾。","他對朋友落井下石，大家都稱讚他講義氣。：「落井下石」是趁人有難再害他，是壞事，不會被稱讚。","教室門可羅雀，擠滿了參觀的家長。：「門可羅雀」是很冷清，和「擠滿」矛盾。"],"example":"「這本書很好看，他讀得廢寢忘食。」也是成語和句意相合。"},
  {"id":"cn-place-idiom-3","cat":"idiom","skill":"成語","stem":"哪一個成語是稱讚人的？","opts":["好高騖遠","敷衍了事","一絲不苟","杞人憂天"],"ans":"一絲不苟","clue":"想一想每個成語是好事還是壞事。","rule":"「一絲不苟」是連一點點都不馬虎，是稱讚。","elim":["好高騖遠：「好高騖遠」是不切實際，是批評。","敷衍了事：「敷衍了事」是隨便做完，是批評。","杞人憂天：「杞人憂天」是白擔心，是批評。"],"example":"「兢兢業業」也是稱讚做事認真。"},
  {"id":"cn-place-idiom-4","cat":"idiom","skill":"成語","stem":"「杯弓蛇影」比喻什麼？","opts":["喝太多酒","疑神疑鬼，自己嚇自己","武功很高","環境危險"],"ans":"疑神疑鬼，自己嚇自己","clue":"故事是：杯子裡映出弓的影子，被當成蛇。","rule":"其實沒有蛇，是自己亂想，所以比喻疑神疑鬼。","elim":["喝太多酒：故事有酒杯，但重點不是喝酒。","武功很高：「弓」只是影子，不是在說武功。","環境危險：根本沒有蛇，所以不是危險。"],"example":"「草木皆兵」也是因為害怕而疑神疑鬼。"},
  {"id":"cn-place-idiom-5","cat":"idiom","skill":"成語","stem":"妹妹練琴十年從不間斷，真是＿＿。","opts":["三心二意","持之以恆","一曝十寒","半途而廢"],"ans":"持之以恆","clue":"關鍵是「十年、從不間斷」。","rule":"長時間堅持下去，就是「持之以恆」。","elim":["三心二意：「三心二意」是不專心。","一曝十寒：「一曝十寒」是一下努力、一下偷懶。","半途而廢：「半途而廢」是做到一半就放棄。"],"example":"「水滴石穿」也是說堅持的力量。"},
  {"id":"cn-place-word-1","cat":"word","skill":"詞語與敬謙稱","stem":"對別人提到「自己的父親」，要怎麼稱呼？","opts":["令尊","家父","令堂","舍弟"],"ans":"家父","clue":"說的是「自己的」父親。","rule":"對外人講自己的家人用謙稱「家」：家父、家母。","elim":["令尊：「令尊」是尊稱「對方的」父親。","令堂：「令堂」是尊稱「對方的」母親。","舍弟：「舍弟」是自己的弟弟。"],"example":"對別人說自己的母親，稱「家母」。"},
  {"id":"cn-place-word-2","cat":"word","skill":"詞語與敬謙稱","stem":"同學說「令堂身體好嗎？」他在問誰？","opts":["我的母親","他自己的母親","我的父親","我的祖母"],"ans":"我的母親","clue":"「令」開頭是尊稱「對方的」家人。","rule":"「令堂」＝你的母親。","elim":["他自己的母親：說自己的母親要用「家母」。","我的父親：「令尊」才是你的父親。","我的祖母：祖母不是「令堂」。"],"example":"「令兄」是你的哥哥。"},
  {"id":"cn-place-word-3","cat":"word","skill":"詞語與敬謙稱","stem":"「他說話很＿＿，一句話就讓大家明白。」","opts":["拐彎抹角","簡明扼要","囉哩囉嗦","吞吞吐吐"],"ans":"簡明扼要","clue":"關鍵是「一句話就明白」。","rule":"說得簡單、抓住重點，就是「簡明扼要」。","elim":["拐彎抹角：「拐彎抹角」是說話不直接。","囉哩囉嗦：「囉哩囉嗦」是說太多。","吞吞吐吐：「吞吞吐吐」是不敢說清楚。"],"example":"「言簡意賅」也是話少但意思完整。"},
  {"id":"cn-place-rhetoric-1","cat":"rhetoric","skill":"修辭","stem":"「時間像流水一樣，一去不回頭。」用了哪種修辭？","opts":["譬喻","誇飾","排比","設問"],"ans":"譬喻","clue":"看到「像」。","rule":"用另一樣東西（流水）來比方（時間），就是譬喻。","elim":["誇飾：沒有把事情說得特別誇張。","排比：沒有三句以上句型相同的句子。","設問：沒有自己問、自己答。"],"example":"「月亮像一艘小船」也是譬喻。"},
  {"id":"cn-place-rhetoric-2","cat":"rhetoric","skill":"修辭","stem":"「花兒對著我微笑，風輕輕撫摸我的臉。」用了哪種修辭？","opts":["譬喻","轉化","映襯","類疊"],"ans":"轉化","clue":"花會笑、風會摸，這是人才會做的事。","rule":"把東西寫成像人一樣會動作、有感情，就是轉化（擬人）。","elim":["譬喻：沒有用「像、好比」拿兩樣東西比。","映襯：沒有把相反的兩件事放在一起比。","類疊：沒有重複相同的字詞。"],"example":"「太陽公公笑瞇瞇」也是轉化。"},
  {"id":"cn-place-rhetoric-3","cat":"rhetoric","skill":"修辭","stem":"「他的哭聲大得連屋頂都快被掀開了。」用了哪種修辭？","opts":["排比","誇飾","設問","對偶"],"ans":"誇飾","clue":"哭聲不可能真的掀開屋頂。","rule":"故意把事情說得比真實更大，就是誇飾。","elim":["排比：沒有三句以上相同句型。","設問：沒有自問自答。","對偶：沒有字數相等、兩兩相對的句子。"],"example":"「我餓得可以吃下一頭牛」也是誇飾。"},
  {"id":"cn-place-punct-1","cat":"punct","skill":"標點","stem":"哪一句標點正確？","opts":["我喜歡蘋果、香蕉、和葡萄。","媽媽問：「你吃飽了嗎？」","他說，「明天見」。","今天下雨了？我們不出去。"],"ans":"媽媽問：「你吃飽了嗎？」","clue":"看引號、冒號、問號用得對不對。","rule":"引用別人的話，先用冒號，再用引號；問句用問號放在引號裡。","elim":["我喜歡蘋果、香蕉、和葡萄。：「和」前面不用頓號，寫成「蘋果、香蕉和葡萄」。","他說，「明天見」。：引話前要用冒號，句號放在引號裡：他說：「明天見。」","今天下雨了？我們不出去。：「今天下雨了」不是問句，要用逗號或句號。"],"example":"老師說：「下課了。」"},
  {"id":"cn-place-punct-2","cat":"punct","skill":"標點","stem":"「我買了三樣文具＿鉛筆、橡皮擦、尺。」空格要用哪個標點？","opts":["頓號（、）","冒號（：）","句號（。）","問號（？）"],"ans":"冒號（：）","clue":"後面在列出「三樣文具」是哪些。","rule":"要提出下面的說明或列舉時，用冒號。","elim":["頓號（、）：頓號用在並列的詞之間，不是帶出說明。","句號（。）：句子還沒說完，不能用句號。","問號（？）：這不是問句。"],"example":"「今天的功課有兩項：國語和數學。」"},
  {"id":"cn-place-liushu-1","cat":"liushu","skill":"六書與題辭","stem":"「休」是人靠在樹旁休息，這個字屬於六書的哪一種？","opts":["象形","指事","會意","形聲"],"ans":"會意","clue":"「休」是「人」加「木」。","rule":"把兩個字的意思合起來變成新意思，就是會意。","elim":["象形：象形是照東西的樣子畫，例如「山、日」。","指事：指事是用符號指出位置，例如「上、下」。","形聲：形聲是一邊表意、一邊表音，例如「江」。"],"example":"「明」是日加月，也是會意。"},
  {"id":"cn-place-liushu-2","cat":"liushu","skill":"六書與題辭","stem":"朋友的新家落成，送哪一句題辭最適合？","opts":["杏林春暖","弄璋之喜","美輪美奐","桃李滿門"],"ans":"美輪美奐","clue":"對象是「新房子」。","rule":"「美輪美奐」形容房屋高大華美，可以祝賀新屋落成。","elim":["杏林春暖：「杏林春暖」用來稱讚醫生。","弄璋之喜：「弄璋之喜」是祝賀生男孩。","桃李滿門：「桃李滿門」用來稱讚老師學生多。"],"example":"「里仁為美」可用來祝賀搬新家。"},
  {"id":"cn-place-vern-1","cat":"vern","skill":"白話閱讀","stem":"雨水先經過什麼，才存進水桶？","opts":["煮沸","細網過濾","加入藥水","太陽曬乾"],"ans":"細網過濾","clue":"看第一段「經過……就存了起來」。","rule":"文章寫：雨水經過一層細網，過濾樹葉和沙子。","elim":["煮沸：文章沒有說煮沸。","加入藥水：文章沒有說加藥水。","太陽曬乾：曬乾就沒有水了，文章也沒提。"],"example":"找細節題：回到原文找同樣的句子。","passage":"vern"},
  {"id":"cn-place-vern-2","cat":"vern","skill":"白話閱讀","stem":"四個水桶全部裝滿，一共可以存多少公升？","opts":["500公升","1000公升","2000公升","2500公升"],"ans":"2000公升","clue":"第一段有「四個」水桶，第二段有「一個五百公升」。","rule":"把兩段的數字合起來：4×500＝2000。","elim":["500公升：500 只是一個水桶。","1000公升：1000 是兩個水桶。","2500公升：2500 是五個水桶，學校只有四個。"],"example":"跨段落的數字，要把散在不同段的資料找齊再算。","passage":"vern"},
  {"id":"cn-place-vern-3","cat":"vern","skill":"白話閱讀","stem":"第三段主要在說什麼？","opts":["水桶的價格","計畫遇到的問題和學到的教訓","雨水的成分","怎麼澆花"],"ans":"計畫遇到的問題和學到的教訓","clue":"第三段開頭「計畫一開始並不順利」。","rule":"這段寫桶子長孑孓，大家學到要加蓋、定時清洗。","elim":["水桶的價格：文章沒有提價格。","雨水的成分：文章沒有分析雨水成分。","怎麼澆花：澆花在第二段，而且不是第三段的重點。"],"example":"段落大意：先看段落開頭的句子。","passage":"vern"},
  {"id":"cn-place-vern-4","cat":"vern","skill":"白話閱讀","stem":"阿哲說下雨「像在存錢」，意思是什麼？","opts":["可以賣雨水賺錢","雨水存起來，之後能省下自來水","下雨要去銀行","下雨天有零用錢"],"ans":"雨水存起來，之後能省下自來水","clue":"前面說「自來水用量少了將近三成」。","rule":"存雨水就像存錢，之後用雨水，就少用（少花）自來水。","elim":["可以賣雨水賺錢：文章沒有說賣雨水。","下雨要去銀行：這是比喻，不是真的去銀行。","下雨天有零用錢：文章沒有提零用錢。"],"example":"比喻句要想：兩樣東西哪裡相像。","passage":"vern"},
  {"id":"cn-place-vern-5","cat":"vern","skill":"白話閱讀","stem":"這篇文章最主要想說什麼？","opts":["下雨天很危險","學校收集雨水再利用，大家一起照顧，節省用水","孑孓會傳染疾病","六年級最認真"],"ans":"學校收集雨水再利用，大家一起照顧，節省用水","clue":"把每段的大意串起來。","rule":"收集雨水→用雨水省水→遇到問題→大家輪流照顧。","elim":["下雨天很危險：文章沒有說下雨危險。","孑孓會傳染疾病：孑孓只是第三段的小問題。","六年級最認真：阿哲只是其中一位同學。"],"example":"主旨題：能包含全文每一段的才是答案。","passage":"vern"},
  {"id":"cn-place-classic-1","cat":"classic","skill":"文言閱讀","stem":"「與友期行，期日中」的「期」是什麼意思？","opts":["期待","約定","一段時間","學期"],"ans":"約定","clue":"後面接「行」（出發）和「日中」（中午）。","rule":"和朋友約好中午出發，「期」是約定。","elim":["期待：「期待」是盼望，這裡是說好時間。","一段時間：這裡不是在說一段時間。","學期：古文沒有「學期」的用法。"],"example":"「不期而遇」的「期」也是約定。","passage":"classic"},
  {"id":"cn-place-classic-2","cat":"classic","skill":"文言閱讀","stem":"「過中不至，太丘舍去」的「舍」是什麼意思？","opts":["房屋","放下（不等了）","宿舍","捨不得"],"ans":"放下（不等了）","clue":"朋友過了中午還沒來，太丘就「舍去」。","rule":"「舍」同「捨」，放下不再等，就離開了。","elim":["房屋：這裡是動作，不是房子。","宿舍：這裡沒有宿舍。","捨不得：太丘是放下離開，不是捨不得。"],"example":"「鍥而不舍」的「舍」也是放下、停止。","passage":"classic"},
  {"id":"cn-place-classic-3","cat":"classic","skill":"文言閱讀","stem":"客人問「尊君在不？」，「尊君」指誰？","opts":["元方的父親陳太丘","客人自己","元方","皇帝"],"ans":"元方的父親陳太丘","clue":"客人在問元方。","rule":"「尊君」是尊稱「對方的」父親，元方的父親就是陳太丘。","elim":["客人自己：客人不會問自己在不在。","元方：元方就站在門外，不必問。","皇帝：文章和皇帝無關。"],"example":"「家君」是對別人稱自己的父親。","passage":"classic"},
  {"id":"cn-place-classic-4","cat":"classic","skill":"文言閱讀","stem":"元方說友人「無信」，原因是什麼？","opts":["約好中午卻沒準時到","罵了元方","沒有下車","沒帶禮物"],"ans":"約好中午卻沒準時到","clue":"元方說：「日中不至，則是無信。」","rule":"約好時間卻沒到，就是不守信用。","elim":["罵了元方：罵人是「無禮」，不是「無信」。","沒有下車：下車是後面的事。","沒帶禮物：文章沒提禮物。"],"example":"元方又說「對子罵父，則是無禮」，無信和無禮是兩件事。","passage":"classic"},
  {"id":"cn-place-classic-5","cat":"classic","skill":"文言閱讀","stem":"「友人慚，下車引之」的「之」指誰？","opts":["陳太丘","元方","車子","友人自己"],"ans":"元方","clue":"友人覺得慚愧，下車想拉誰？","rule":"他想拉當時在門外的元方，表示道歉。","elim":["陳太丘：陳太丘已經離開了。","車子：人已經下車，不是拉車。","友人自己：「引之」是拉別人，不是自己。"],"example":"代名詞「之」：找前面剛出現、合理的人或物。","passage":"classic"}
];
const CN_PLACEMENT_RUN = 'placement-cn:v1';
const CN_PLACEMENT_TITLE = '國文定位測驗 40 題';
const CN_PLACEMENT_LABELS = {sound: '字音', shape: '字形', meaning: '字義', idiom: '成語', word: '詞語與敬謙稱',
  rhetoric: '修辭', punct: '標點', liushu: '六書與題辭', vern: '白話閱讀', classic: '文言閱讀'};

function cnPlacementQuestions() {
  return CN_PLACEMENT_ITEMS.map((it, i) => {
    const p = it.passage && CN_PLACEMENT_PASSAGES[it.passage];
    const q = {id: it.id, group: 'placement', concept: 'placement:' + it.id, skill: it.skill, stem: it.stem, opts: it.opts.slice(),
      ans: it.ans, hint: it.clue, explain: '① 找線索：' + it.clue + '\n② 想規則：' + it.rule + '\n③ 刪選項：' + it.elim.join('；'),
      source: '國文定位測驗（自編）', origin: '自編', level: 0, placementCategory: it.cat,
      placementSteps: {clue: it.clue, rule: it.rule, elim: it.elim, example: it.example}};
    if (p) Object.assign(q, {passageId: 'cn-place-' + it.passage, passageTitle: p.title, passageText: p.text, passageAuthor: '定位測驗'});
    return cn40QuestionSnapshot(q, 'placement:' + i);
  });
}
function cnPlacementRuns() { return cn40Runs().filter(r => r.cn40Scope === 'placement'); }
function cnPlacementInProgress() { return cnPlacementRuns().find(r => !r.complete) || null; }
function cnPlacementDone() { return cnPlacementRuns().filter(r => r.complete).sort((a, b) => String(a.ended).localeCompare(String(b.ended))).at(-1) || null; }

function cnPlacementSummary(r) {
  const cats = new Map(Object.keys(CN_PLACEMENT_LABELS).map(k => [k, {cat: k, total: 0, right: 0}]));
  r.questions.forEach((q, i) => {
    const c = cats.get(q.placementCategory); if (!c) return;
    const first = r.rows.find(x => x.q === i && x.attempt === 1);
    c.total++; if (first?.correct === true) c.right++;
  });
  const list = [...cats.values()].filter(c => c.total).map(c => ({...c,
    level: c.right === c.total ? '穩' : c.right * 2 >= c.total ? '還要練' : '先教'}));
  return {list, right: list.reduce((n, c) => n + c.right, 0), total: r.questions.length};
}

function cnPlacementStart() {
  if (cnPlacementDone()) { page('cnDaily'); return; }
  const open = cnPlacementInProgress();
  if (open) { cn40Activate(open); return; }
  cn40Suspend();
  cnState().active = {id: crypto.randomUUID(), subject: '國文', cn40Scope: 'placement', cn40Plan: CN_PLACEMENT_RUN, cn40Task: 'placement',
    area: 'cnPlacement', title: CN_PLACEMENT_TITLE, date: date(), mission: missionDate(new Date()), started: new Date().toISOString(),
    questions: cnPlacementQuestions(), rows: [], corrections: [], pos: 0, hint: false, feedback: false, complete: false, reward: 0};
  page('cnQuiz');
}

// 暫停：回國文首頁，下次從同一題接著做。
const cnPlacementBeforePause = cn40Pause;
cn40Pause = function () {
  const r = cnState().active;
  if (r?.cn40Scope !== 'placement') { cnPlacementBeforePause(); return; }
  cn40Suspend(); page('cnDaily');
};

// 完成：訂正完才算完成；定位測驗不發獎勵，只看能力。
const cnPlacementBeforeFinish = cnFinish;
cnFinish = function (done) {
  const c = cnState(), r = c.active;
  if (r?.cn40Scope !== 'placement') { cnPlacementBeforeFinish(done); return; }
  if (!done) { cn40Pause(); return; }
  if (!r.questions.every((q, i) => cn40Resolved(r, i)) ||
      new Set(r.rows.filter(x => x.attempt === 1).map(x => x.q)).size !== r.questions.length) return;
  r.complete = true; r.ended = new Date().toISOString(); r.reward = 0;
  c.runs = c.runs.filter(x => x.id !== r.id); c.runs.push(r); c.active = null;
  page('cnDaily'); save();
  note('國文定位測驗完成！');
};

// 作答畫面：標題改成定位測驗，解說改成三步（答對給 1、2 步，答錯三步全寫再加同類例子）。
const cnPlacementBeforeQuiz = cnQuiz;
cnQuiz = function () {
  cnPlacementBeforeQuiz();
  const r = cnState().active;
  if (r?.cn40Scope !== 'placement') return;
  const scope = document.querySelector('.cn40-scope');
  if (scope) scope.textContent = '🧭 第一次能力檢核：做到一半可以離開，會記住';
  const pause = document.querySelector('button[onclick="cn40Pause()"]');
  if (pause) pause.textContent = '先休息，下次接著做';
  const passage = document.querySelector('.cn-passage small');
  if (passage) passage.textContent = '定位測驗文章';
  // 孩子看到的畫面要精簡（家長 12/12）：拿掉給大人看的紀錄說明。
  document.querySelectorAll('#app .quest > p.muted, #app aside.feedback > p.muted').forEach(x => x.remove());
  const h2 = document.querySelector('#app .quest > h2');
  if (h2) h2.textContent = CN_PLACEMENT_LABELS[r.questions[r.pos].placementCategory] || r.questions[r.pos].skill;
  if (!r.feedback) return;
  const q = r.questions[r.pos], s = q.placementSteps, last = r.rows.filter(x => x.q === r.pos).at(-1);
  const box = document.querySelector('#app aside.feedback');
  if (!box || !s) return;
  box.querySelectorAll('.teach-chant').forEach(x => x.remove());
  const ps = [...box.querySelectorAll(':scope > p')];
  const target = ps[1];
  if (!target) return;
  let html = '<div class="cn-place-steps"><p><b>① 找線索</b>　' + E(s.clue) + '</p><p><b>② 想規則</b>　' + E(s.rule) + '</p>';
  if (!last?.correct) {
    html += '<p><b>③ 刪選項</b></p>' + s.elim.map(t => '<p>・' + E(t) + '</p>').join('');
    if (s.example) html += '<p><b>同類例子</b>　' + E(s.example) + '</p>';
  }
  target.outerHTML = html + '</div>';
};

// 定位結果只給家長看（家長 12/14）：孩子的國文首頁做完定位就不再顯示結果，改放在「家長管理」頁。
// 定位資料照常保存、照常影響出題。
function cnPlacementResultPanel(done) {
  const sum = cnPlacementSummary(done), cls = {穩: 'cn-place-ok', 還要練: '', 先教: 'cn-place-teach'};
  return '<section class="panel" aria-label="國文定位結果"><h2>國文定位結果（' + sum.right + ' / ' + sum.total + ' 第一次就答對）</h2>' +
    '<div class="cn-place-result">' + sum.list.map(c => '<p class="' + cls[c.level] + '"><b>' + E(c.level) + '</b>　' +
      E(CN_PLACEMENT_LABELS[c.cat]) + ' ' + c.right + '/' + c.total + '</p>').join('') + '</div></section>';
}

function cnPlacementPanel() {
  if (cnPlacementDone()) return '';
  const a = cnPlacementInProgress(), total = CN_PLACEMENT_ITEMS.length;
  const n = a ? new Set(a.rows.filter(x => x.attempt === 1).map(x => x.q)).size : 0;
  return '<section class="panel focus-daily" aria-label="國文定位測驗">' +
    itemHeader('中土世界 · 第一次能力檢核', '國文定位測驗', 0).replace(/<strong class="focus-total">.*<\/strong>/, '') +
    '<div class="focus-task-grid">' + itemCard({title: '國文定位', desc: '40題', n: Math.min(n, total), max: total, done: false, lap: 0,
      state: n ? 'current' : 'next', action: 'cnPlacementStart()', note: ''}) + '</div></section>';
}

const cnPlacementBeforeHub = focusedChineseHub;
focusedChineseHub = function (...args) { return cnPlacementPanel() + cnPlacementBeforeHub(...args); };

const cnPlacementBeforeRender = render;
render = function (...args) {
  cnPlacementBeforeRender(...args);
  const done = view === 'archive' && cnPlacementDone();
  const head = done && document.querySelector('#app')?.firstElementChild;
  if (head) head.insertAdjacentHTML('afterend', cnPlacementResultPanel(done));
};

(function cnPlacementStyles() {
  const style = document.createElement('style');
  style.textContent = '.cn-place-steps p{margin:.3rem 0}.cn-place-result{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.25rem .75rem}' +
    '.cn-place-result p{margin:.15rem 0}.cn-place-ok b{color:#2f7d4f}.cn-place-teach b{color:#b4442f}';
  document.head.appendChild(style);
})();
