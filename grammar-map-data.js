'use strict';
// 文法地圖（資料檔，不含任何孩子資料；尚未被其他程式讀取，只提供分類標準）。
// 用途：在不改動既有題目的前提下，替文法題加上「主類別 → 細項」一層，並標示目標等級與線索型態。
// 等級標示（A2／B1）是 Claude 的建議，非官方對照，標 verified:false；之後用週考卷與模擬題驗證。
// 舊分類（skill、family、concept）一律保留原值，只用 legacyRules 推出對應的細項，推不出的標「待驗證」。
const GRAMMAR_MAP = {
  format: 'tz-grammar-map',
  version: 1,
  verified: false,
  levelNote: 'cefr 為建議值（A2＝基礎、B1＝英檢中級範圍），尚未用考卷驗證',
  cueTypes: {
    time: '時間線索（yesterday、since、every day…）',
    structure: '結構線索（空格前後的助動詞、動詞、介系詞…）',
    both: '兩者並用',
    none: '無明顯線索，靠句意'
  },
  categories: [
    { id: 'present', name: '現在簡單式', subs: [
      { id: 'pres-3s', name: '第三人稱單數加 s／es', cefr: 'A2', cue: 'both' },
      { id: 'pres-be', name: 'be 動詞依主詞變化', cefr: 'A2', cue: 'structure' },
      { id: 'pres-habit', name: '習慣與事實（every day、usually）', cefr: 'A2', cue: 'time' }
    ]},
    { id: 'past', name: '過去簡單式', subs: [
      { id: 'past-reg', name: '規則動詞過去式', cefr: 'A2', cue: 'time' },
      { id: 'past-irr', name: '不規則動詞過去式', cefr: 'A2', cue: 'time' },
      { id: 'past-did', name: 'did＋原形（否定、疑問）', cefr: 'A2', cue: 'structure' },
      { id: 'past-be', name: 'was／were', cefr: 'A2', cue: 'both' },
      { id: 'past-cue', name: '過去時間詞（yesterday、last、ago、when did）', cefr: 'A2', cue: 'time' }
    ]},
    { id: 'future', name: '未來式', subs: [
      { id: 'fut-will', name: 'will＋原形', cefr: 'A2', cue: 'both' },
      { id: 'fut-going-to', name: 'be going to', cefr: 'A2', cue: 'both' },
      { id: 'fut-time-clause', name: 'if／when 子句用現在式表未來', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'progressive', name: '進行式', subs: [
      { id: 'prog-now', name: '現在進行式', cefr: 'A2', cue: 'both' },
      { id: 'prog-past', name: '過去進行式（while、when）', cefr: 'B1', cue: 'both' },
      { id: 'prog-vs-simple', name: '進行式與簡單式比較', cefr: 'B1', cue: 'both' }
    ]},
    { id: 'perfect', name: '現在完成式', subs: [
      { id: 'pf-form', name: 'have／has＋過去分詞（主詞決定 have／has）', cefr: 'A2', cue: 'structure' },
      { id: 'pf-pp-reg', name: '規則動詞過去分詞', cefr: 'A2', cue: 'structure' },
      { id: 'pf-pp-irr', name: '不規則動詞過去分詞', cefr: 'A2', cue: 'structure' },
      { id: 'pf-since-for', name: 'since／for／How long', cefr: 'B1', cue: 'time' },
      { id: 'pf-adv', name: 'already／yet／ever／never／just／before／次數', cefr: 'B1', cue: 'time' },
      { id: 'pf-neg-q-short', name: '否定、疑問、簡答、縮寫', cefr: 'A2', cue: 'structure' },
      { id: 'pf-been-gone', name: 'have been to／have gone to／have been in', cefr: 'B1', cue: 'both' },
      { id: 'pf-vs-past', name: '與過去簡單式比較', cefr: 'B1', cue: 'both' },
      { id: 'pf-result', name: '過去動作造成現在結果', cefr: 'B1', cue: 'none' },
      { id: 'past-perfect', name: '過去完成式 had＋過去分詞', cefr: 'B1', cue: 'both' }
    ]},
    { id: 'modal', name: '助動詞與否定', subs: [
      { id: 'mod-basic', name: 'can／must／should＋原形', cefr: 'A2', cue: 'structure' },
      { id: 'mod-might-could', name: 'might／could／may 與推測', cefr: 'B1', cue: 'structure' },
      { id: 'aux-do', name: 'do／does／did 的否定與疑問', cefr: 'A2', cue: 'structure' },
      { id: 'mod-used-to', name: 'used to／would（過去習慣）', cefr: 'B1', cue: 'both' }
    ]},
    { id: 'verb-complement', name: '動詞後接 V-ing／to V／原形', subs: [
      { id: 'vc-gerund', name: '只接 V-ing（enjoy、finish、practice、spend…V-ing）', cefr: 'A2', cue: 'structure' },
      { id: 'vc-infinitive', name: '只接 to V（want、hope、decide、like to）', cefr: 'A2', cue: 'structure' },
      { id: 'vc-both', name: '兩者皆可或意思不同（like、start、stop、remember）', cefr: 'B1', cue: 'structure' },
      { id: 'vc-gerund-subject', name: '動名詞當主詞（動詞用單數）', cefr: 'A2', cue: 'structure' },
      { id: 'vc-prep-gerund', name: '介系詞後接 V-ing', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'comparison', name: '比較級與最高級', subs: [
      { id: 'cmp-comparative', name: '比較級（-er、more）', cefr: 'A2', cue: 'both' },
      { id: 'cmp-superlative', name: '最高級（-est、the most、have ever）', cefr: 'A2', cue: 'both' },
      { id: 'cmp-as-as', name: 'as…as', cefr: 'A2', cue: 'structure' },
      { id: 'cmp-modifier', name: '比較級的修飾語（much、a lot、far）與 fewer／less', cefr: 'B1', cue: 'structure' },
      { id: 'cmp-adverb', name: '副詞比較級與最高級', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'passive', name: '被動語態', subs: [
      { id: 'pas-basic', name: 'be＋過去分詞（現在、過去）', cefr: 'A2', cue: 'structure' },
      { id: 'pas-tenses', name: '完成式、進行式、未來的被動', cefr: 'B1', cue: 'structure' },
      { id: 'pas-modal', name: '情態助動詞的被動', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'causative-sensory', name: '使役與感官動詞', subs: [
      { id: 'cs-causative', name: 'make／let／have＋受詞＋原形', cefr: 'A2', cue: 'structure' },
      { id: 'cs-sensory', name: 'see／hear＋受詞＋原形或 V-ing', cefr: 'A2', cue: 'structure' },
      { id: 'cs-to-verb', name: 'ask／tell／want＋人＋to V', cefr: 'A2', cue: 'structure' },
      { id: 'cs-help', name: 'help＋人＋（to）原形', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'question', name: '問句與回應', subs: [
      { id: 'q-tag-basic', name: '附加問句（肯否相反、助動詞對應）', cefr: 'A2', cue: 'structure' },
      { id: 'q-tag-special', name: '特殊附加問句（I am、Let\'s、祈使句、nothing／seldom、There be）', cefr: 'B1', cue: 'structure' },
      { id: 'q-agree', name: '附和句（so／neither／too／either）', cefr: 'B1', cue: 'structure' },
      { id: 'q-wh', name: '疑問詞問句（what、where、how much、how long）', cefr: 'A2', cue: 'structure' },
      { id: 'q-indirect', name: '間接問句（疑問詞後用肯定語序）', cefr: 'B1', cue: 'structure' },
      { id: 'q-answer', name: '問句的回答（依事實答 Yes／No）', cefr: 'B1', cue: 'none' }
    ]},
    { id: 'clauses', name: '子句與連接詞', subs: [
      { id: 'cl-relative', name: '關係代名詞 who／which／that', cefr: 'B1', cue: 'structure' },
      { id: 'cl-relative-adv', name: 'whose／where／when 引導的子句', cefr: 'B1', cue: 'structure' },
      { id: 'cl-condition', name: '條件句 if（第一類、第二類）與 unless', cefr: 'B1', cue: 'structure' },
      { id: 'cl-reason-contrast', name: 'because／although／so…that／while', cefr: 'B1', cue: 'structure' },
      { id: 'cl-noun', name: '名詞子句（that、wh-）', cefr: 'B1', cue: 'structure' },
      { id: 'cl-and-then', name: '對等連接詞與順序詞（and then、but、so）', cefr: 'A2', cue: 'structure' },
      { id: 'cl-wish', name: 'wish 與假設語氣', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'noun-quantifier', name: '名詞、數量詞與代名詞', subs: [
      { id: 'nq-countable', name: '可數與不可數、單複數', cefr: 'A2', cue: 'structure' },
      { id: 'nq-quantifier', name: 'some／any／much／many／a few／a little', cefr: 'A2', cue: 'structure' },
      { id: 'nq-of-agreement', name: 'each／one／most／all／both／some of 與動詞單複數', cefr: 'B1', cue: 'structure' },
      { id: 'nq-one-others', name: 'one／ones／it；one…another…the other', cefr: 'B1', cue: 'structure' },
      { id: 'nq-pronoun', name: '所有格、所有格代名詞、反身代名詞', cefr: 'A2', cue: 'structure' },
      { id: 'nq-subject-verb', name: '主詞與動詞一致', cefr: 'A2', cue: 'structure' }
    ]},
    { id: 'adjective-adverb', name: '形容詞與副詞', subs: [
      { id: 'aa-order', name: '形容詞順序', cefr: 'B1', cue: 'structure' },
      { id: 'aa-emotion', name: '情緒形容詞 -ed／-ing', cefr: 'A2', cue: 'structure' },
      { id: 'aa-linking', name: '連綴動詞＋形容詞（look、feel、taste）', cefr: 'A2', cue: 'structure' },
      { id: 'aa-adverb', name: '副詞的形成與位置', cefr: 'A2', cue: 'structure' },
      { id: 'aa-participle', name: '分詞當形容詞（修飾名詞）', cefr: 'B1', cue: 'structure' }
    ]},
    { id: 'preposition', name: '介系詞與固定搭配', subs: [
      { id: 'prp-time-place', name: '時間與地點介系詞（in／on／at）', cefr: 'A2', cue: 'structure' },
      { id: 'prp-transport', name: 'by＋交通工具', cefr: 'A2', cue: 'structure' },
      { id: 'prp-because-of', name: 'because of＋名詞', cefr: 'B1', cue: 'structure' },
      { id: 'prp-collocation', name: '形容詞或動詞的固定介系詞（interested in）', cefr: 'B1', cue: 'structure' },
      { id: 'prp-phrasal', name: '片語動詞（take a rest、look for…）', cefr: 'B1', cue: 'none' }
    ]},
    { id: 'sentence-pattern', name: '常用句型', subs: [
      { id: 'pat-there-be', name: 'There＋be（單複數、時態）', cefr: 'A2', cue: 'structure' },
      { id: 'pat-it-weather', name: 'It＋be（天氣、時間、距離）', cefr: 'A2', cue: 'structure' },
      { id: 'pat-ditransitive', name: '授與動詞 give／send＋物＋to＋人', cefr: 'A2', cue: 'structure' },
      { id: 'pat-price', name: '問價錢 How much is／are', cefr: 'A2', cue: 'structure' },
      { id: 'pat-too-enough', name: 'too…to／enough to／so…that', cefr: 'B1', cue: 'structure' },
      { id: 'pat-it-to', name: '虛主詞 It is…to V', cefr: 'B1', cue: 'structure' }
    ]}
  ],
  // 舊分類對照：依序比對，第一個符合的規則生效。比對順序：先只比對 concept（題目的中文考點說明）；
  // 若沒有任何規則符合，再改比對 family。不比對 skill（skill 常含整個單元名稱，例如「使役與感官動詞」，容易誤判）。
  // 舊欄位保留不動；沒有符合任何規則的題目，細項標為「待驗證」。
  matchOrder: ['concept', 'family'],
  legacyRules: [
    // 問句與回應
    { re: '附和句|neither|either|so does|so do|so＋助動詞', sub: 'q-agree' },
    { re: '附加問句.*(I am|Let|祈使|nothing|seldom|little|never|no |There|this|that|this/that|動名詞|had|has to|have to|could)', sub: 'q-tag-special' },
    { re: '附加問句的回答|回答：依事實', sub: 'q-answer' },
    { re: '附加問句|tag', sub: 'q-tag-basic' },
    { re: 'How long|問期間', sub: 'pf-since-for' },
    { re: 'Where does|^u1-wh', sub: 'q-wh' },
    { re: '問價錢|How much is', sub: 'pat-price' },
    // 比較（放在現在完成式之前，避免「have ever」被誤判）
    { re: '最高級|superlative', sub: 'cmp-superlative' },
    // 現在完成式（含 unit:34 家族）
    { re: 'since|for＋|for two|for-period', sub: 'pf-since-for' },
    { re: 'been-twice|been-back|been-in|gone-there|have been|have gone|has been|been to', sub: 'pf-been-gone' },
    { re: 'past-yesterday|past-last|past-ago|when-did|yesterday|last summer|ago|When 疑問句', sub: 'past-cue' },
    { re: '\\bever\\b|never|twice|\\bbefore\\b|\\byet\\b|once', sub: 'pf-adv' },
    { re: 'result-broken|造成現在結果', sub: 'pf-result' },
    { re: 'pp-(seen|ridden|written|eaten|known|swum|drunk|flown|drawn)|irr-|不規則', sub: 'pf-pp-irr' },
    { re: 'reg-|規則動詞', sub: 'pf-pp-reg' },
    { re: 'neg-|q-have|q-has|short-|contract-|否定：|疑問：|簡答|縮寫', sub: 'pf-neg-q-short' },
    { re: 'have-vs-has|have-pl|has-sg|struct-pick|現在完成式|cloze-review|have／has＋過去分詞', sub: 'pf-form' },
    // 動詞補語、使役感官
    { re: 'ask＋|tell|叫人去做', sub: 'cs-to-verb' },
    { re: 'help＋', sub: 'cs-help' },
    { re: '感官|受詞＋V-ing|sensory', sub: 'cs-sensory' },
    { re: 'causative|使役|make＋|let＋|have＋受詞|have＋人', sub: 'cs-causative' },
    { re: '(of|at|in|about)＋V-ing|介系詞.*V-ing', sub: 'vc-prep-gerund' },
    { re: 'spend|finish|V-ing', sub: 'vc-gerund' },
    { re: 'like＋to|like-to|to V', sub: 'vc-infinitive' },
    { re: '動名詞當主詞', sub: 'vc-gerund-subject' },
    // 助動詞
    { re: 'might|could|助動詞', sub: 'mod-might-could' },
    // 比較
    { re: '比較級前面的修飾語|fewer', sub: 'cmp-modifier' },
    { re: '比較級|comparative', sub: 'cmp-comparative' },
    // 名詞、數量詞、代名詞
    { re: 'Each of|each of|One of|one of|Most of|most of|All of|all of|both|Both|Some of|some of|many of|several|剩下|others|most／few', sub: 'nq-of-agreement' },
    { re: 'one／ones|one thing|one…|the one|one 代替|some…others|u32-one', sub: 'nq-one-others' },
    { re: 'countability|可數|不可數|How much＋|a little|any＋|some-any|否定句用 any|There isn', sub: 'nq-quantifier' },
    { re: '所有格|反身|rule:', sub: 'nq-pronoun' },
    // 形容詞與副詞
    { re: '情緒形容詞|emotion|interested', sub: 'aa-emotion' },
    { re: '形容詞順序|adjective-order', sub: 'aa-order' },
    { re: '連綴動詞', sub: 'aa-linking' },
    // 介系詞、連接詞、句型
    { re: '交通|transport', sub: 'prp-transport' },
    { re: 'because of', sub: 'prp-because-of' },
    { re: 'because＋|because-clause|reason-clause', sub: 'cl-reason-contrast' },
    { re: 'although|because|while|unless', sub: 'cl-reason-contrast' },
    { re: '連接詞|and then|links', sub: 'cl-and-then' },
    { re: '授與|give＋', sub: 'pat-ditransitive' },
    { re: '天氣|It＋be|weather-it', sub: 'pat-it-weather' },
    { re: 'There＋be|There be|learned-weather', sub: 'pat-there-be' },
    { re: 'take a rest', sub: 'prp-phrasal' }
  ]
};
