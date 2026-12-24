---
name: chinese-item-writer
description: 新增或改寫國文題目（形音義、改錯字、成語、題辭稱謂、白話與文言閱讀）到題目池時使用，依現有題目池格式出題並自我核對。
---

# chinese-item-writer（國文出題）

依 `CLAUDE.md` 為題目池寫國文題。題目池 PR **只改題目池資料檔**（`practice-pool-data.js`），不動程式與舊版存檔名稱。
本技能只規定「怎麼寫、怎麼核對」；出多少題、排哪天，依 `/practice` 與 `CLAUDE.md` 第 5 節。

## 一、先決定題型與依據

| 題型 | 放哪裡 | `slotCategory`（沿用既有值） | 依據 |
|---|---|---|---|
| 字音 | `chinese.language` | `易混字音回測` | 教育部《重編國語辭典修訂本》 |
| 字形、改錯字 | `chinese.language` | `字形改錯` | 同上；異體字、兩可寫法不出 |
| 成語與成語應用 | `chinese.language` | `成語`、`成語應用` | 《成語典》；看語境、褒貶、對象 |
| 題辭、稱謂、時令 | `chinese.language` | `一般混合`、`時令`、`四季時間詞回測` | 固定用語，對象不可有歧義 |
| 文言字義 | `chinese.language` | `文言強化`、`文言字義` | 先翻成白話再判斷 |
| 白話、文言閱讀 | `chinese.passages` | （篇章，見第四節） | 只靠文章即可作答 |

來源可用原題、改編或自編（`CLAUDE.md` 第 3 節）。**答案有兩個以上說得通的題目，一律不放。**
`bankRef` 不是 `null` 的題目是「題庫參照題」，內容在網站題庫，不要手寫這類題目。

## 二、單題格式（`chinese.language`）

欄位以現有題目為準，例如 `cn-r4-62ac169883`（題辭）、`cn-r4-1e3f19e333`（成語）、`cn-sound-pan-v1`（字音）、`cn-wy-shi-v1`（文言字義）：

```json
{
  "itemId": "cn-<類型>-<詞>-v1",
  "subject": "chinese",
  "tier": 1,
  "priority": 1,
  "concept": "<考點，例如詞語或規則>",
  "skill": "<考點>",
  "family": "<考點>",
  "slotCategory": "<沿用既有值>",
  "bankRef": null,
  "stem": "<題幹>",
  "options": ["<選項A>", "<選項B>", "<選項C>", "<選項D>"],
  "answer": "<選項A>",
  "acceptable": ["<選項A>"],
  "explain": "<一句判斷技巧>",
  "helper": { "rule": "<規則一句話>", "example": "<一個短例句>" },
  "source": { "kind": "自編", "ref": "<教材或考卷名稱與單元>", "material": null, "url": null },
  "origin": "自編",
  "earliestDate": "<YYYY-MM-DD，最早出題日>",
  "latestDate": null,
  "variantGroup": "vg-<itemId 去掉 cn- 的部分>",
  "variantOf": [],
  "noSameRoundWith": [],
  "noSameDayWith": [],
  "requires": null,
  "evidenceGoal": "first_independent",
  "reviewWindow": null,
  "verify": { "claude": "<YYYY-MM-DD>", "check": "<YYYY-MM-DD>" }
}
```

- `options` 固定四個，`answer` 是**字串**，必須與其中一個選項完全相同；`itemId` 不可與既有題重複。
- `tier`、`priority` 沿用同類既有題的值；不確定時請教家長，不要自己發明意義。
- `source.kind` 用 `考卷`、`教材`、`網站錯題` 或 `自編`；`origin` 用 `原題`、`改編` 或 `自編`。
- **隱私（`CLAUDE.md` 第 2 節優先）**：`source.ref` 只寫教材或考卷名稱與單元，不寫孩子哪天錯、錯幾次、分數、作答結果。既有題目若有這類字樣，不要沿用。
- 換句回測：`evidenceGoal` 用 `cross_day_retest`，`variantOf` 放原題編號，`reviewWindow` 填複習間隔天數（1、3、7、14），同一考點換不同句子與不同干擾選項。
- 取代舊題時，舊題移到 `retired`（含 `itemId`、`reason`），不要直接刪除。

## 三、各題型寫法

- **字音**：把詞放進完整句子，問句中該字讀什麼；選項是易混讀音。一字多音的詞，確認句中只有一種讀法。
- **字形、改錯字**：「下列哪一個詞語的寫法完全正確？」四個詞，只有一個全對；錯字用形近或音近字。遇到辭典同時收錄的寫法，換題。
- **成語**：寫情境，不直接寫成語義；干擾選項是近義或相反的成語。成語應用要讓褒貶、對象、語境只容得下一個選項。
- **題辭、稱謂**：先確定對象（性別、長幼、喜喪）再出題，題幹要把對象寫清楚。
- **文言字義**：問句中該字的意思，四個選項都是這個字的合理義項，由句意決定唯一答案。
- **判斷技巧一句、例句一個**：`explain` 與 `helper` 要短，例句本身也必須正確。

## 四、閱讀篇章（`chinese.passages`）

欄位以 `cn-p-shoe-stall`（白話）、`cn-c-shouzhu`（文言）為準：`itemId`、`subject`、`kind`（`白話` 或 `文言`）、`tier`、`priority`、`earliestDate`、`latestDate`、`variantGroup`、`title`、`text`、`vocabulary`、`readingFocus`、`level`（`length`、`genre`）、`source`、`noSameDayWith`、`verify`、`questions`。

- 每篇 5 題；每題有 `stem`、`options`（四個）、`answer`、`explain`、`skill`、`subSkill`、`evidenceLine`。
- **篇章題的 `answer` 是選項的序號（從 0 開始的數字）**，不是字串；與單題不同，寫錯會整題錯位。
- `evidenceLine` 必須是文章裡真的有的原文。
- 要用到兩處以上才答得出來的題目（跨段、計算、順序），另寫 `evidence: [[哪一段, 原文], …]`，每一句都要是原文。
- `readingFocus` 與 `skill` 用既有類別：白話——因果、指涉、有據推論、跨段推論、跨段整合、順序；文言——文言關鍵字、指涉、句意、因果、主旨。
- 文言節選要標明出處，並註明「題目自編」；白話為自編時 `source.ref` 寫自編即可。

## 五、寫完自我核對（缺一不可）

1. **蓋住答案重解一次**；再逐個檢查三個干擾選項，是否有任何一個也說得通。有就改題或換題。
2. **查證**字音、字形、成語義；沒把握就標「待驗證」，不放進題目池，不捏造。
3. 例句與解析再讀一遍，確認和答案一致。
4. 用 `TZ=Asia/Taipei date +%F` 取得當天日期，填入 `verify.claude` 與 `verify.check`。
5. 更新 `revision`、`publishedAt`，並在 `notes` 補一行說明（沿用既有寫法）。`?v=` 版本參數要不要更新，見 `CLAUDE.md` 第 10 節；不確定就問家長。
6. 執行 `/preflight-check`；有 `answer-uniqueness-reviewer` 子代理時，交給它做獨立審查，再開 PR。

## 六、不做

- 不在公開倉庫寫入孩子的成績、弱點、作答紀錄或真實姓名。
- 不更動程式內的舊版存檔名稱，不新增舊拼音前綴。
- 不自行合併；除 `/practice` 21:00 後的題目池例外，一律等家長說「發布」。
