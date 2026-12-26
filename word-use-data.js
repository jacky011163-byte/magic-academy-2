'use strict';
// 單字短文（家長 12/26「開始吧」）：每篇放 3 個英檢中級字，3 題都要讀前後文才知道這個字的意思或用法。
// 文章、題目和解說全部自編。text 用空行分段；o[0] 固定是正確答案，出題時才打亂順序。
// ev：答錯第一次時在文章裡標出來的線索句（要和 text 一字不差）；clue 只說去哪裡找、怎麼想，不寫答案。
// why：先說為什麼，再說答案；no：其他選項為什麼不行。
const WORD_USE_PASSAGES = [
{id: 'wu01', title: 'The Man in the Old Coat', words: ['wealthy', 'comfort', 'mention'],
 text: 'Every morning, a man in an old coat gave bread to the birds in the park. Everyone thought he was poor. One day, Amy sat on a bench and cried because her dog was missing. The man sat down beside her. He comforted her with kind words and a cup of hot tea. Soon, she stopped crying.\n\n' +
  'The next week, Amy saw his picture in the newspaper. He was a wealthy man with three big hotels! "You never mentioned your hotels to me," Amy said the next day. The man smiled. "You never asked," he said.',
 qs: [
  {w: 'wealthy', q: 'What does "wealthy" mean in this story?', o: ['Having a lot of money', 'Having a lot of birds', 'Old and weak', 'Busy every day'],
   ev: ['Everyone thought he was poor.', 'He was a wealthy man with three big hotels!'],
   clue: '大家本來以為他很 poor，後來才發現他有三間大飯店。', why: '「以為他窮」和「其實有三間飯店」剛好相反，所以 wealthy 是「很有錢的」。', no: '文章沒有說他養鳥、身體不好或每天很忙。'},
  {w: 'comfort', q: 'The man "comforted" Amy. What did he do?', o: ['He helped her feel better.', 'He found her dog.', 'He took her picture.', 'He asked her to go home.'],
   ev: ['with kind words and a cup of hot tea', 'Soon, she stopped crying.'],
   clue: 'Amy 本來在哭。看他說了什麼、給了什麼，她後來怎麼了。', why: '他說好聽的話、給她熱茶，Amy 就不哭了，所以 comfort 是「安慰」，讓難過的人好過一點。', no: '狗沒有找到；照片是在報紙上看到的；他也沒有叫她回家。'},
  {w: 'mention', q: 'Which sentence uses "mention" the right way?', o: ['She mentioned her new school in her letter.', 'She mentioned to school every morning.', 'The ball mentioned into the lake.', 'My bag mentions very heavy today.'],
   ev: ['"You never mentioned your hotels to me," Amy said the next day.'],
   clue: 'Amy 是看報紙才知道飯店的事。她問那個人：你以前怎麼都沒有對我做這件事？想想是什麼事。', why: 'mention 是「說話或寫字時提到一件事」，所以寫信時可以提到新學校。', no: 'mention 後面要接「提到的人或事」。走路上學要用 walked，球掉進湖裡要用 fell，書包感覺很重要用 feels。'},
 ]},
{id: 'wu02', title: 'Nina\'s Word Book', words: ['series', 'define', 'lead'],
 text: 'Nina loves a series of books about a girl called Kate. There are nine books, and Nina has read six of them. In every book, Kate finds a strange word. No one knows what it means, so Kate has to define it first. Then the word leads her to a secret room or an old box.\n\n' +
  'Now Nina does the same thing. When she sees a new word, she writes it in a small notebook and defines it in easy English. "My notebook doesn\'t lead me to a secret room," she says, "but it helps me in class!"',
 qs: [
  {w: 'series', q: 'What is a "series" of books?', o: ['A group of books that go together', 'One very long book', 'A shop that sells books', 'A person who writes books'],
   ev: ['There are nine books, and Nina has read six of them.', 'In every book, Kate finds a strange word.'],
   clue: '數一數 Kate 的書有幾本，每一本的主角是不是同一個人。', why: '有九本書，每本都在說 Kate 的故事，所以 series 是「一系列」，同一組、一本接一本。', no: '不是只有一本，也不是書店或作者。'},
  {w: 'define', q: 'What does Nina do when she "defines" a word?', o: ['She says what it means.', 'She reads it out loud.', 'She writes it ten times.', 'She takes it out of the book.'],
   ev: ['No one knows what it means, so Kate has to define it first.'],
   clue: '大家都不懂那個字，Kate 要先做什麼，大家才會懂？', why: '沒有人知道字的意思，要先有人說清楚，所以 define 是「解釋字的意思」。', no: '唸出來、寫十次或拿掉那個字，大家還是不懂它的意思。'},
  {w: 'lead', q: 'Choose the best word: "Follow the small signs. They will ____ you to the gate."', o: ['lead', 'define', 'miss', 'hide'],
   ev: ['Then the word leads her to a secret room or an old box.'],
   clue: '空格後面是「你＋到大門」。想想看，牌子會把你怎麼樣？文章裡也有一句「把她＋到某個地方」。', why: '照著牌子走，就會到大門，所以要用「帶人到某處」的字：lead＋人＋to＋地方。', no: 'define 是解釋意思，miss 是錯過，hide 是躲藏，都不能帶人到大門。'},
 ]},
{id: 'wu03', title: 'A Visit to the New Library', words: ['site', 'inspector', 'highly'],
 text: 'A new library is going up next to our school. Last year, the site was just an empty field. Now it is full of trucks and workers, and students can\'t go in.\n\n' +
  'On Tuesday, an inspector came. She looked at the walls, the stairs, and every door. She found one broken light and asked the workers to fix it before Friday. Everything else was safe. She spoke highly of the workers. "They are careful, and they do a great job," she said. Our principal was so happy that he bought them all cold drinks.',
 qs: [
  {w: 'site', q: 'What does "site" mean in this story?', o: ['The place where they are building', 'A page on the Internet', 'A group of workers', 'A room in our school'],
   ev: ['A new library is going up next to our school.', 'Last year, the site was just an empty field.'],
   clue: '去年這裡是一塊空地，現在有卡車和工人。想想看，這裡在做什麼？', why: '空地上正在蓋圖書館，所以 site 在這裡是「工地、地點」。', no: 'site 也可以是「網站」，但網頁不會是空地，也停不了卡車。它在學校旁邊，不是學校的教室。'},
  {w: 'inspector', q: 'What is an inspector\'s job?', o: ['To check if a place is safe', 'To build walls and stairs', 'To drive a big truck', 'To sell cold drinks'],
   ev: ['She looked at the walls, the stairs, and every door.', 'Everything else was safe.'],
   clue: '看她來了以後做了哪些事：她看了什麼？找到什麼？', why: '她到處看，找出壞掉的燈，確定其他地方安全，所以 inspector 是「檢查員」。', no: '蓋牆、開卡車是工人的工作；買飲料的是校長。'},
  {w: 'highly', q: 'She "spoke highly of" the workers. What did she do?', o: ['She said they were very good.', 'She talked in a loud voice.', 'She stood on a high place.', 'She said they were too slow.'],
   ev: ['"They are careful, and they do a great job," she said.'],
   clue: '看她後面說的那句話，是好話還是壞話？', why: '她說工人很細心、做得很好，都是好話，所以 speak highly of 是「很稱讚」。', no: 'highly 不是說聲音大，也不是站得高，是說「評價很高」。'},
 ]},
{id: 'wu04', title: 'A Walk by the Sea', words: ['earthquake', 'cliff', 'scary'],
 text: 'Last summer, Ken and his dad walked on a path by the sea. The path was at the top of a high cliff, and the waves hit the rocks far below. "Stay away from the edge," Dad said.\n\n' +
  'Suddenly, the ground began to shake, and small stones fell down into the sea. "It\'s an earthquake!" Dad shouted. They sat down and held on to a big tree. The shaking stopped after twenty seconds, but Ken\'s hands were still cold. "That was so scary," he said. "I didn\'t want to open my eyes!"',
 qs: [
  {w: 'earthquake', q: 'What happens in an "earthquake"?', o: ['The ground shakes.', 'Snow covers the ground.', 'It rains for many days.', 'The wind breaks the trees.'],
   ev: ['Suddenly, the ground began to shake, and small stones fell down into the sea.'],
   clue: '看 Dad 大叫的前一句，那時候發生了什麼事？', why: '地面開始搖，Dad 才大叫，所以 earthquake 是「地震」。earth 是地，quake 是搖動。', no: '文章裡沒有下雪、下雨，也沒有颳大風。'},
  {w: 'cliff', q: 'Choose the best word: "The bird lives on the side of a high ____, so no cat can climb up to it."', o: ['cliff', 'river', 'beach', 'field'],
   ev: ['The path was at the top of a high cliff, and the waves hit the rocks far below.'],
   clue: '題目說很高、貓又爬不上去。回文章找一個「很高、下面很遠才是石頭」的地方。', why: '又高又陡，貓才爬不上去，所以是「懸崖」cliff。', no: '河、海灘和田野都不是「很高、要往上爬」的地方。'},
  {w: 'scary', q: 'Which sentence uses "scary" the right way?', o: ['The dark house looks scary at night.', 'I was scary of the snake.', 'I scary the test tomorrow.', 'She sang a scary of songs.'],
   ev: ['"That was so scary," he said.'],
   clue: '文章說 That was so scary。這句是在說那件事「讓人害怕」，還是在說誰「覺得害怕」？', why: 'scary 是「讓人害怕的」。晚上的房子暗暗的，看了讓人害怕，所以用 scary。', no: '「自己覺得害怕」要用 scared：I was scared of the snake.（我怕那條蛇。）scary 也不能當動詞，或說成「一首一首」的歌。'},
 ]},
{id: 'wu05', title: 'Grandpa\'s Knee', words: ['surgery', 'illness', 'label'],
 text: 'Grandpa\'s knee hurt for years. It wasn\'t an illness like a cold or the flu. He hurt it in a soccer game when he was young. Last Monday, he went to the hospital, and a doctor fixed the bone in his knee. The surgery took two hours, and Grandpa slept the whole time.\n\n' +
  'Now he is home, and he has to take medicine. Mia always reads the label on the bottle first. It says, "Take one after each meal." "You are a good little nurse," says Grandpa.',
 qs: [
  {w: 'surgery', q: 'What does "surgery" mean in this story?', o: ['A doctor works on a part of the body to fix it.', 'A doctor talks to you on the phone.', 'You drink medicine after a meal.', 'You run every day to get strong.'],
   ev: ['a doctor fixed the bone in his knee', 'The surgery took two hours'],
   clue: '看 surgery 的前一句：在醫院裡，醫生對爺爺的膝蓋做了什麼？只有給他藥嗎？', why: '醫生不是只給藥，而是動手把膝蓋的骨頭修好，花了兩個小時，所以 surgery 是「手術」。爺爺這次睡著了，但不是每種手術都要睡著。', no: '吃藥是回家以後的事；打電話和跑步都修不好骨頭。'},
  {w: 'illness', q: 'Which one is an "illness"?', o: ['The flu', 'A soccer game', 'A broken window', 'A bottle of medicine'],
   ev: ['It wasn\'t an illness like a cold or the flu.'],
   clue: '看 illness 後面的 like，這裡是「像……」，後面舉了兩個例子。', why: 'like 後面舉的例子是 a cold（感冒）和 the flu（流感），所以 illness 是「疾病」。', no: '足球賽是活動，窗戶是東西，藥是用來治病的，都不是病。'},
  {w: 'label', q: 'What is the "label" on the bottle?', o: ['A piece of paper that tells you about the medicine', 'A small cup for water', 'The top of the bottle', 'A letter from Mia'],
   ev: ['Mia always reads the label on the bottle first.', 'It says, "Take one after each meal."'],
   clue: 'Mia 要「讀」它，它還寫著怎麼吃藥。', why: '貼在瓶子上、寫著怎麼吃藥的，就是「標籤」label。', no: '杯子和瓶蓋不能讀；它在瓶子上，也不是 Mia 寫的信。'},
 ]},
{id: 'wu06', title: 'One Minute on the Stage', words: ['contest', 'exactly', 'pressure'],
 text: 'Our school has a speaking contest every spring. This year, twelve students joined, but only one can win first prize. Each student has exactly one minute. If you talk for 59 or 61 seconds, you lose points.\n\n' +
  'Leo wanted to win, but he felt a lot of pressure. His parents, his teacher, and all his friends were going to watch him, and he couldn\'t sleep the night before. "Don\'t think about the prize," his sister said. "Just tell us your story." Leo smiled and walked onto the stage.',
 qs: [
  {w: 'contest', q: 'Choose the best word: "Twenty kids joined a ____ to see whose paper plane could fly the farthest."', o: ['contest', 'stage', 'prize', 'minute'],
   ev: ['This year, twelve students joined, but only one can win first prize.'],
   clue: '題目裡大家在比誰的紙飛機飛得最遠。回文章找：很多人參加、最後只有一個人拿第一，那是什麼活動？', why: '很多人參加，要比出誰最厲害，所以是「比賽」contest。', no: 'stage 是舞台，prize 是贏了才拿到的獎，minute 是分鐘，都不是可以「參加」的活動。'},
  {w: 'exactly', q: 'You have "exactly one minute." How long can you talk?', o: ['60 seconds, no more and no less', 'About 50 or 70 seconds', 'Any time under one minute', 'One minute or longer'],
   ev: ['If you talk for 59 or 61 seconds, you lose points.'],
   clue: '講 59 秒或 61 秒會怎麼樣？', why: '少一秒、多一秒都會扣分，所以 exactly 是「剛剛好、一點也不差」。', no: '「大約」「不到」「超過」都不是剛好，都會被扣分。'},
  {w: 'pressure', q: 'Leo felt a lot of "pressure." How did he feel?', o: ['He felt he had to do well, and it was hard for him.', 'He was happy because he won.', 'He was bored and wanted to go home.', 'He was angry at his friends.'],
   ev: ['His parents, his teacher, and all his friends were going to watch him, and he couldn\'t sleep the night before.'],
   clue: '那麼多人要來看他，他前一天晚上睡不著。這是什麼樣的心情？', why: '他想贏，又有很多人看，緊張到睡不著，所以 pressure 是「壓力」。', no: '他還沒比賽，不是贏了；文章也沒說他無聊或生氣。'},
 ]},
{id: 'wu07', title: 'Help at Sea', words: ['mighty', 'meaningful', 'rescue'],
 text: 'One winter night, a mighty wind pushed a fishing boat onto the rocks. The wind was so strong that it broke trees on the beach. Five men were on the boat, and water was coming in fast.\n\n' +
  'Mr. Lin and his team went out to rescue them. It took three hours, but they brought all five men back to land. "The work is cold and dangerous, and nobody pays us," said Mr. Lin. "But I see the men go home to their families, and I know my work is meaningful."',
 qs: [
  {w: 'mighty', q: 'What does "mighty" mean in this story?', o: ['Very strong', 'Very warm', 'Soft and quiet', 'A little cold'],
   ev: ['The wind was so strong that it broke trees on the beach.'],
   clue: '看下一句：這陣風可以做到什麼事？', why: '風把船推上石頭，還吹斷了樹，所以 mighty 是「很強大的」。', no: '冬天的風不溫暖；能吹斷樹，就不是輕輕的，也不只是「有點冷」。'},
  {w: 'meaningful', q: 'Why is the work "meaningful" to Mr. Lin?', o: ['It helps people in an important way.', 'It pays him a lot of money.', 'It is easy and safe.', 'It is over in a few minutes.'],
   ev: ['"But I see the men go home to their families, and I know my work is meaningful."'],
   clue: '看他最後說的那句話：他看到了什麼，才這樣覺得？', why: '有人因為他能平安回家，這件事很重要，所以 meaningful 是「有意義的」。meaning（意義）＋ful（充滿）。', no: '文章說沒有薪水、又冷又危險，還花了三個小時。'},
  {w: 'rescue', q: 'What did the team do to "rescue" the men?', o: ['They took them out of danger.', 'They caught fish with them.', 'They took their boat away.', 'They asked them for money.'],
   ev: ['water was coming in fast', 'they brought all five men back to land'],
   clue: '船正在進水。看這個隊伍最後把五個人怎麼了。', why: '船進水很危險，他們把人帶回陸地，所以 rescue 是「救援、救出來」。', no: '他們沒有抓魚或拿走船，也沒有人付錢。'},
 ]},
{id: 'wu08', title: 'Ben Saves Money', words: ['average', 'account', 'instead'],
 text: 'Ben used to spend all his money on snacks. In March, his mom took him to the bank and opened an account for him. "Don\'t buy snacks every day," she said. "Put your money here instead."\n\n' +
  'Ben saved 100 dollars in March, 200 in April, and 300 in May. That was an average of 200 dollars a month. In June, he wanted to buy a new game. Then he looked at the number in his account and changed his mind. He borrowed the game from Leo instead.',
 qs: [
  {w: 'average', q: 'Amy read 2 books in May, 4 in June, and 6 in July. What was her "average" for a month?', o: ['4 books', '12 books', '6 books', '2 books'],
   ev: ['Ben saved 100 dollars in March, 200 in April, and 300 in May.', 'That was an average of 200 dollars a month.'],
   clue: 'Ben 三個月存 100、200、300，average 是 200。想想看 200 是怎麼來的，再用同一個方法算 Amy 的書。', why: '全部加起來再平均分給三個月：2＋4＋6＝12，12÷3＝4，所以 average 是「平均」。', no: '12 是全部的書，6 是最多的一個月，2 是最少的一個月。'},
  {w: 'account', q: 'What did Ben use his "account" for?', o: ['To keep his money in the bank', 'To buy snacks at school', 'To play games with Leo', 'To write to his mom'],
   ev: ['his mom took him to the bank and opened an account for him', '"Put your money here instead."'],
   clue: '看看媽媽帶他去哪裡，又叫他把什麼放進去。', why: '在銀行開的、可以把錢存進去的，就是「帳戶」account。', no: '媽媽叫他不要買零食；遊戲是向 Leo 借的；寫信給媽媽也用不到銀行。'},
  {w: 'instead', q: '"He borrowed the game from Leo instead." What does this tell us?', o: ['He did not buy the game.', 'He bought two games.', 'He gave his game to Leo.', 'He did not like the game.'],
   ev: ['In June, he wanted to buy a new game.', 'changed his mind'],
   clue: '他本來想做什麼？後來改變主意了。', why: '他本來要「買」，後來改成「借」，用後面的代替前面的，所以 instead 是「改成、代替」。', no: '他一個也沒買，也沒有送給 Leo；他想玩才去借，不是不喜歡。'},
 ]},
];
