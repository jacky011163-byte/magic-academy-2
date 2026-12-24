'use strict';
// 點字查詢補充字庫（家長 2026-12-17：閱讀裡點了沒中文的字，要主動查字典補上）。
// 範圍：每日閱讀、考試題型的生活閱讀文件、英檢聽力原文裡點了會出現「還沒有中文」的字。
// 只在原本字庫查不到時才用這裡的中文，不會蓋掉題庫已有的詞義。
// 縮寫字（didn't、I'm…）寫出完整形式；人名寫「人名」；台灣與外國地名用常見中文譯名。

const TAP_EXTRA_GLOSS = {
  // 跨句找證據短文（english-pair-data.js）
  momo: '貓的名字', centimeters: 'centimeter 的複數：公分', centimeter: '公分', grader: '…年級學生（sixth grader 六年級學生）', bamboo: '竹子', hamster: '倉鼠', shook: 'shake 的過去式：搖動（shook his head 搖頭）', skateboard: '滑板',
  whisker: '（貓的）鬍鬚', color: '顏色', swimmer: '游泳的人', curry: '咖哩', daytime: '白天', farther: '更遠（far 的比較級）', farthest: '最遠（far 的最高級）',
  tablecloth: '桌巾', garbage: '垃圾', nobel: '諾貝爾（Nobel Prize 諾貝爾獎）', von: '人名的一部分', frisch: '人名', hank: '人名', ho: '姓氏：何', vicky: '人名',
  ella: '人名', gao: '姓氏：高', cathy: '人名', kilometer: '公里', kilometers: 'kilometer 的複數：公里', raincoat: '雨衣', "hasn't": 'has not：還沒有、沒有', "isn't": 'is not：不是', max: '人名', fang: '姓氏：方', yang: '姓氏：楊',
  // 一般單字
  yoga: '瑜伽', taekwondo: '跆拳道', karate: '空手道', judo: '柔道', cello: '大提琴', flute: '長笛', calligraphy: '書法', sushi: '壽司',
  turtle: '烏龜', backpack: '背包', math: '數學', relay: '接力（relay race 接力賽）', baton: '接力棒',
  "o'clock": '…點鐘', cactus: '仙人掌', mint: '薄荷', mom: '媽媽', classmate: '同學', colorful: '色彩繽紛的',
  'thank-you': '感謝的（thank-you card 感謝卡）', bookmark: '書籤', favorite: '最喜歡的', kitten: '小貓',
  email: '電子郵件', strawberry: '草莓', muddy: '泥濘的、沾滿泥巴的', tuna: '鮪魚', seaweed: '海藻、海苔',
  tire: '輪胎', vacation: '假期', penguin: '企鵝', website: '網站', trash: '垃圾', center: '中心',
  'after-school': '課後的、放學後的', noodle: '麵條', spicy: '辣的', candy: '糖果', recess: '下課時間',
  skating: '溜冰', skate: '溜冰', quarrel: '爭吵', drawback: '缺點', sneer: '嘲笑（sneer at 嘲笑某人）',
  painkiller: '止痛藥', elevator: '電梯', fireworks: '煙火', firework: '煙火', online: '線上的、網路上',
  'check-in': '報到、登記（例如機場報到）', checkpoint: '檢查站（security checkpoint 安檢處）',
  'born-to-smiles': '（花的名字）', kilogram: '公斤', gram: '公克', 'best-seller': '暢銷書', pedal: '踏板',
  driverless: '無人駕駛的', 'self-driving': '自動駕駛的', 'co-worker': '同事', calorie: '卡路里、熱量',
  smartphone: '智慧型手機', airplane: '飛機', executor: '行刑者', dessert: '甜點', doorbell: '門鈴',
  gutter: '水溝', flashlight: '手電筒', fried: '油炸的', cutlet: '肉排', pork: '豬肉', watermelon: '西瓜',
  popcorn: '爆米花', piggy: '小豬（piggy bank 存錢筒）', cute: '可愛的', 'bow-wow': '汪汪（狗叫聲）',
  yummy: '好吃的', scallion: '青蔥', 'five-minute': '五分鐘的', 'well-known': '有名的', fourteenth: '第十四',
  honor: '榮譽、光榮', motorcycle: '摩托車', joyful: '快樂的、高興的', 'door-to-door': '挨家挨戶的',
  omelet: '煎蛋捲、歐姆蛋', recreate: '重新創造、重現', taboo: '禁忌', pronunciation: '發音', impolite: '不禮貌的',
  grandchild: '孫子、孫女', grandchildren: '孫子女（grandchild 的複數）', 'e-book': '電子書', ipad: 'iPad 平板電腦',
  southeast: '東南方', aboriginal: '原住民的', scuba: '水肺潛水（scuba diving）', hiking: '健行、爬山',
  'must-try': '必吃的、一定要試的', scooter: '機車、滑板車', eater: '吃東西的人（competitive eater 大胃王）',
  'yellow-colored': '黃色的', pygg: '一種便宜的黏土（古時候用來做罐子）', pug: '哈巴狗；文中是 pygg 唸起來的聲音',
  potter: '陶工、做陶器的人', 'clean-up': '清掃、清理', fries: '薯條', gym: '體育館、健身房',
  'year-old': '…歲的（例如 ten-year-old 十歲的）', swimsuit: '泳衣', schoolbag: '書包', drummer: '鼓手',
  pizza: '披薩', shopper: '購物的人', checkout: '結帳（處）', panda: '貓熊', thunderstorm: '雷雨', jog: '慢跑',
  hamburger: '漢堡', laptop: '筆記型電腦', thankful: '感謝的', bun: '小圓麵包、包子', toothache: '牙痛',
  cannot: '不能', 'twenty-four': '二十四', 'twenty-five': '二十五', 'twenty-seven': '二十七', 'forty-five': '四十五',
  // 比較級、最高級、不規則變化（寫出原形）
  biggest: '最大的（big 的最高級）', bigger: '比較大的（big 的比較級）', heaviest: '最重的（heavy 的最高級）',
  heavier: '比較重的（heavy 的比較級）', friendlier: '比較友善的（friendly 的比較級）', thinner: '比較瘦的（thin 的比較級）',
  healthier: '比較健康的（healthy 的比較級）', happier: '比較快樂的（happy 的比較級）',
  lent: '借出（lend 的過去式）', hung: '掛（hang 的過去式）', drew: '畫（draw 的過去式）', drawn: '畫（draw 的過去分詞）', understood: '了解（understand 的過去式）',
  blew: '吹（blow 的過去式）', became: '變成（become 的過去式）', led: '帶領（lead 的過去式）',
  knives: '刀子（knife 的複數）', knife: '刀子', me: '我（受格）', i: '我',
  // 縮寫字
  "didn't": '沒有（did not）', "couldn't": '不能（could not）', "wasn't": '不是（was not）', "can't": '不能（can not）',
  "don't": '不（do not）', "haven't": '還沒有（have not）', "won't": '不會（will not）', "weren't": '不是（were not）',
  "doesn't": '不（does not）', "aren't": '不是（are not）', "it'll": '它將會（it will）', "you'll": '你將會（you will）',
  "we're": '我們是（we are）', "we'll": '我們將會（we will）', "i'm": '我是（I am）', "you're": '你是（you are）',
  "i'll": '我將會（I will）', "they're": '他們是（they are）', "you've": '你已經（you have）', "i'd": '我會、我已經（I would／I had）',
  // 縮寫、單位、網址片段、序數字尾
  m: 'a.m.／p.m. 的 m（a.m. 上午、p.m. 下午）', p: 'p.m. 的 p（p.m. 下午）', s: "'s 的一部分（表示「…的」，或 is 的縮寫）",
  th: '序數的字尾（5th 第五）', st: '序數的字尾（1st 第一）；也可當 Street 街的縮寫', nd: '序數的字尾（2nd 第二）',
  rd: '路（Road 的縮寫）；在 3rd 裡是序數字尾（第三）', hr: '小時（hour 的縮寫）', kg: '公斤（kilogram 的縮寫）',
  ppm: '百萬分之一（濃度單位）', c: '攝氏（°C）；也是字母 C', f: '樓（9F＝九樓）', b: '字母 B（Room B＝B 教室）',
  co: '二氧化碳 CO2 的一部分（CO2 二氧化碳）', qty: '數量（quantity 的縮寫）', mr: '先生', mrs: '太太（已婚女士）',
  ms: '女士', dr: '醫生、博士（Doctor 的縮寫）', ok: '好、沒問題', wow: '哇（驚訝）', meow: '喵（貓叫聲）',
  www: '網址的開頭（全球資訊網）', http: '網址的開頭', com: '網址的一部分（公司網站）', tw: '網址的一部分（台灣）',
  gov: '網址的一部分（政府網站）', openurear: '網址的一部分（網站名稱）', picturemyowncity: '網址的一部分（網站名稱）',
  swancity: '網址的一部分（Swan City 天鵝市）', caf: '咖啡館（Café）', mart: '賣場、超市', 'sign-up': '報名',
  eraser: '橡皮擦', dental: '牙齒的、牙科的', weekday: '平日（星期一到五）', typhoon: '颱風', maple: '楓樹',
  cookie: '餅乾', north: '北方', unused: '沒用過的、閒置的', 'medium-rare': '三分熟（牛排熟度）', bunny: '小兔子',
  fingertip: '指尖', undercover: '臥底的、祕密的', congratulation: '恭喜（常寫成 Congratulations）', congratulations: '恭喜',
  grandma: '奶奶、外婆', grandpa: '爺爺、外公', 't-shirt': 'T恤', 'all-star': '明星（All-Star 明星賽）',
  marvel: '驚奇；文中 Marvel City 是城市名', orchid: '蘭花（Orchid Island 蘭嶼）', chestnut: '栗子；文中是姓氏（Joey Chestnut）',
  // 星期、月份、語言、國家
  monday: '星期一', tuesday: '星期二', wednesday: '星期三', thursday: '星期四', friday: '星期五', saturday: '星期六', sunday: '星期日',
  january: '一月', february: '二月', april: '四月', june: '六月', july: '七月', september: '九月', november: '十一月', december: '十二月',
  english: '英文、英語', japanese: '日本的、日語、日本人', chinese: '中文、中國的', french: '法國的、法語',
  american: '美國的、美國人', arab: '阿拉伯人', england: '英格蘭（英國）', japan: '日本', china: '中國', france: '法國',
  sweden: '瑞典', norway: '挪威', europe: '歐洲', america: '美國、美洲', usa: '美國（USA）', canada: '加拿大',
  indonesia: '印尼', africa: '非洲', london: '倫敦', yemen: '葉門', dubai: '杜拜', miami: '邁阿密（美國城市）',
  winnipeg: '溫尼伯（加拿大城市）', nanjing: '南京', burj: '哈里發塔（Burj Khalifa，杜拜的高樓）', khalifa: '哈里發塔（Burj Khalifa，杜拜的高樓）',
  // 台灣地名
  taipei: '台北', taichung: '台中', tainan: '台南', kaohsiung: '高雄', keelung: '基隆', yilan: '宜蘭', hualien: '花蓮',
  taitung: '台東', lanyu: '蘭嶼', houbifu: '後壁湖（屏東恆春的漁港）', tao: '達悟族（Tao people，蘭嶼的原住民）',
  yuan: '圓（Yuan Shan 圓山）', shan: '山（Yuan Shan 圓山）', huahua: '花花（夜市的名字）',
  // 專有名詞、品牌
  mrt: '捷運', hsr: '高鐵', tv: '電視', atm: '自動提款機', nba: '美國職業籃球聯盟（NBA）', cnn: '美國有線電視新聞網（CNN）',
  covid: '新冠肺炎（COVID-19）', google: 'Google（網路搜尋公司）', kindle: 'Kindle（電子書閱讀器）', michelin: '米其林',
  guinness: '金氏（Guinness World Records 金氏世界紀錄）', napoleon: '拿破崙（法國皇帝）', confucius: '孔子',
  tai: '邰（姓氏；Tai Shuang-qiu 邰爽秋）', 'shuang-qiu': '爽秋（人名；Tai Shuang-qiu 邰爽秋）',
  takeru: '尊（人名；Takeru Kobayashi 小林尊）', kobayashi: '小林（日本姓氏；Takeru Kobayashi 小林尊）',
  haux: '（法國小鎮的名字）', pico: '（機器人的名字）', portago: '（城市名）', wankoo: '（城市名）', marami: '（城市名）', alberto: '（城市名）',
  // 姓氏
  chen: '（姓氏，例如陳）', wang: '（姓氏，例如王）', chang: '（姓氏，例如張）', lin: '（姓氏，例如林）', wu: '（姓氏，例如吳）',
};
// 人名：點了顯示「人名」。
for (const name of ['nora', 'ivy', 'mei', 'sam', 'rita', 'mia', 'coco', 'tina', 'leo', 'hana', 'oscar', 'priya', 'yuki', 'chloe',
  'ethan', 'ricky', 'lara', 'gino', 'katie', 'sherry', 'larry', 'henna', 'colby', 'joey']) TAP_EXTRA_GLOSS[name] = '（人名）';

// 字形規則補強：happier→happy、heaviest→heavy、biggest→big（-er 雙子音不拆，免得 summer 變 sum）。
const tapWordFormsBase = tapWordForms;
tapWordForms = function (key) {
  const out = tapWordFormsBase(key), add = w => { if (w && w.length > 1 && !out.includes(w)) out.push(w); };
  const k = key.replace(/['’]s$/, '');
  if (/ier$/.test(k)) add(k.slice(0, -3) + 'y');
  if (/iest$/.test(k)) add(k.slice(0, -4) + 'y');
  if (/([b-df-hj-np-tv-z])\1est$/.test(k)) add(k.slice(0, -4));
  return out;
};
const tapWordGlossBase = tapWordGloss;
tapWordGloss = function (word) {
  const found = tapWordGlossBase(word);
  if (found.meaning) return found;
  for (const form of tapWordForms(wordKey(word))) {
    if (Object.hasOwn(TAP_EXTRA_GLOSS, form)) return {base: form, meaning: TAP_EXTRA_GLOSS[form]};
  }
  return found;
};
