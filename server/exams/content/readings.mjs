/**
 * Independently authored reading passages. Questions stay with their passage so
 * the examination engine can select a passage as an indivisible unit.
 */
const READINGS = [
  {
    id: "jlpt-n5-reading-morning",
    level: "N5",
    title: "あさの よてい",
    text: "わたしは まいあさ 六時に おきます。それから、パンを 食べて、おちゃを 飲みます。七時半に 家を 出て、八時に 学校へ 行きます。学校は 駅の 近くに あります。",
    translation:
      "I get up at six every morning. Then I eat bread and drink tea. I leave home at seven thirty and go to school at eight. The school is near the station.",
    questions: [
      {
        prompt: "わたしは あさ、何を 飲みますか。",
        options: ["おちゃ", "コーヒー", "水", "ジュース"],
        correct: "おちゃ",
        explanation:
          "「おちゃを飲みます」と書いてあります。コーヒーや水ではありません。",
      },
      {
        prompt: "学校は どこに ありますか。",
        options: ["駅の 近く", "家の 中", "公園の 前", "銀行の となり"],
        correct: "駅の 近く",
        explanation: "最後の文「学校は駅の近くにあります」が答えです。",
      },
    ],
  },
  {
    id: "jlpt-n5-reading-supermarket",
    level: "N5",
    title: "スーパーの お知らせ",
    text: "みなさん、こんにちは。土曜日と 日曜日は やさいが 安いです。トマトは 一つ 百円です。りんごは 三つで 二百円です。お店は 朝九時から 夜八時までです。",
    translation:
      "Hello everyone. Vegetables are cheap on Saturday and Sunday. Tomatoes are 100 yen each. Apples are 200 yen for three. The shop is open from 9 a.m. to 8 p.m.",
    questions: [
      {
        prompt: "いつ やさいが 安いですか。",
        options: ["土曜日と 日曜日", "月曜日と 火曜日", "毎日の 朝", "金曜日の 夜"],
        correct: "土曜日と 日曜日",
        explanation: "「土曜日と日曜日はやさいが安いです」とあります。",
      },
      {
        prompt: "りんごを 三つ 買うと、いくらですか。",
        options: ["二百円", "百円", "三百円", "五百円"],
        correct: "二百円",
        explanation: "「りんごは三つで二百円です」と書いてあります。",
      },
    ],
  },
  {
    id: "jlpt-n5-reading-message",
    level: "N5",
    title: "ともだちからの メール",
    text: "アニさん、こんにちは。あした いっしょに えいがを 見ませんか。えいがは 三時からです。二時半に 駅の 前で 会いましょう。わたしは あおい かさを 持って 行きます。",
    translation:
      "Hello Ani. Shall we watch a film together tomorrow? The film starts at three. Let's meet in front of the station at two thirty. I will bring a blue umbrella.",
    questions: [
      {
        prompt: "二人は どこで 会いますか。",
        options: ["駅の 前", "えいがかんの 中", "学校", "公園"],
        correct: "駅の 前",
        explanation: "「二時半に駅の前で会いましょう」が待ち合わせ場所です。",
      },
      {
        prompt: "メールを 書いた 人は 何を 持ちますか。",
        options: ["あおい かさ", "赤い かばん", "えいがの チケット", "おべんとう"],
        correct: "あおい かさ",
        explanation: "「わたしはあおいかさを持って行きます」とあります。",
      },
    ],
  },
  {
    id: "jlpt-n4-reading-moving",
    level: "N4",
    title: "引っ越しのメール",
    text: "田中さんへ\n\n来月、新しいアパートに引っ越します。今の家は駅から遠いですが、新しい家は駅まで歩いて五分です。引っ越しの日は、友達が手伝いに来てくれます。でも、大きい机を運ぶのを手伝ってくれる人がもう一人必要です。土曜日の午前中、来てもらえませんか。\n\nよろしくお願いします。\nマリア",
    translation:
      "Dear Tanaka,\nNext month I am moving to a new apartment. My current home is far from the station, but the new one is a five-minute walk from the station. Friends are coming to help on moving day. However, I need one more person to help carry a large desk. Could you come on Saturday morning?\nBest regards, Maria",
    questions: [
      {
        prompt: "マリアさんが 田中さんに 頼んで いる ことは 何ですか。",
        options: ["引っ越しを 手伝うこと", "新しい 家を 探すこと", "机を 買うこと", "駅まで 車で 送ること"],
        correct: "引っ越しを 手伝うこと",
        explanation:
          "「大きい机を運ぶのを手伝ってくれる人がもう一人必要です」とあり、土曜日の午前中に来てほしいと頼んでいます。",
      },
      {
        prompt: "新しい 家は どうですか。",
        options: ["駅まで 歩いて 五分だ", "駅から とても 遠い", "友達の 家の 中にある", "会社の 近くに ない"],
        correct: "駅まで 歩いて 五分だ",
        explanation: "「新しい家は駅まで歩いて五分です」と説明されています。",
      },
    ],
  },
  {
    id: "jlpt-n4-reading-library",
    level: "N4",
    title: "図書館からの お知らせ",
    text: "市の図書館は、来週の月曜日から木曜日まで、本の整理のため休みます。金曜日からは、いつもの時間より一時間長く開いています。平日は夜九時まで、土曜日と日曜日は夜七時までです。休みの間に返す本がある人は、入口の横にある返却箱を使ってください。",
    translation:
      "The city library will be closed from Monday to Thursday next week to organize its books. From Friday, it will stay open one hour longer than usual. On weekdays it is open until 9 p.m., and on weekends until 7 p.m. If you have books to return during the closure, use the return box beside the entrance.",
    questions: [
      {
        prompt: "図書館は なぜ 休みますか。",
        options: ["本を 整理するため", "建物を 建て直すため", "新しい 本を 買うため", "職員が 旅行するため"],
        correct: "本を 整理するため",
        explanation: "「本の整理のため休みます」と理由が書かれています。",
      },
      {
        prompt: "休みの 間に 本を 返したい 人は どうしますか。",
        options: ["入口の 横の 返却箱を 使う", "図書館の 中で 待つ", "土曜日まで 持っている", "市役所へ 行く"],
        correct: "入口の 横の 返却箱を 使う",
        explanation:
          "最後の文が、休みの間の返却方法を説明しています。",
      },
    ],
  },
  {
    id: "jlpt-n4-reading-language",
    level: "N4",
    title: "日本語の 勉強",
    text: "私は日本語を勉強して三年になります。最初は漢字を覚えるのがとても大変でした。でも、毎日少しずつ新聞を読むようにしたら、少しずつ読めるようになりました。今は、間違えてもいいから、積極的に話すことが大切だと思っています。",
    translation:
      "I have been studying Japanese for three years. At first, memorizing kanji was very hard. But when I started reading a little of the newspaper every day, I gradually became able to read. Now I think it is important to speak actively, even if you make mistakes.",
    questions: [
      {
        prompt: "この 人が 最初に 大変だった ことは 何ですか。",
        options: ["漢字を 覚えること", "新聞を 買うこと", "友達を 作ること", "日本へ 行くこと"],
        correct: "漢字を 覚えること",
        explanation: "「最初は漢字を覚えるのがとても大変でした」とあります。",
      },
      {
        prompt: "この 人が 今 大切だと 思って いる ことは 何ですか。",
        options: ["間違えても 積極的に 話すこと", "完璧に なるまで 話さないこと", "新聞を 毎日 買うこと", "漢字を 全部 覚えること"],
        correct: "間違えても 積極的に 話すこと",
        explanation:
          "最後の文で、間違えてもいいから積極的に話すことが大切だと述べています。",
      },
    ],
  },
  {
    id: "jlpt-n3-reading-remote-work",
    level: "N3",
    title: "在宅勤務の広がり",
    text: "在宅勤務が広がったことで、通勤時間を減らせるようになった。その一方で、仕事と生活の区切りが曖昧になり、長時間働いてしまう人も増えている。会社は、勤務時間を記録するだけでなく、仕事から離れる時間を意識的に作るよう社員に促す必要があるだろう。",
    translation:
      "The spread of remote work has reduced commuting time. On the other hand, the boundary between work and life has become blurred, and more people are working long hours. Companies should not merely record working hours; they need to encourage employees to deliberately create time away from work.",
    questions: [
      {
        prompt: "在宅勤務の 問題点として、筆者が 挙げて いる ことは 何ですか。",
        options: ["仕事と 生活の 区切りが 曖昧に なること", "通勤時間が 増えること", "会社に 行けなく なること", "給料が 下がること"],
        correct: "仕事と 生活の 区切りが 曖昧に なること",
        explanation:
          "「仕事と生活の区切りが曖昧になり、長時間働いてしまう人も増えている」と述べています。",
      },
      {
        prompt: "筆者は 会社に 何を 求めていますか。",
        options: ["仕事から 離れる 時間を 意識的に 作るよう 促すこと", "在宅勤務を 禁止すること", "勤務時間を 記録しないこと", "通勤時間を 長くすること"],
        correct: "仕事から 離れる 時間を 意識的に 作るよう 促すこと",
        explanation:
          "最後の文「仕事から離れる時間を意識的に作るよう社員に促す必要がある」が答えです。",
      },
    ],
  },
  {
    id: "jlpt-n3-reading-recycling",
    level: "N3",
    title: "地域のリサイクル活動",
    text: "今度の日曜日、市民公園でリサイクル活動を行います。古い電化製品や衣類を回収しますが、電池や壊れたガラスは受け付けません。回収した衣類の一部は、災害で困っている地域へ送られます。参加する人は、午前九時までに公園の東口に集まってください。",
    translation:
      "This Sunday, a recycling event will be held in the city park. We will collect old electrical appliances and clothing, but we cannot accept batteries or broken glass. Some of the collected clothing will be sent to areas affected by disasters. Participants should gather at the park's east entrance by 9 a.m.",
    questions: [
      {
        prompt: "回収できない ものは どれですか。",
        options: ["電池", "古い 電化製品", "衣類", "服"],
        correct: "電池",
        explanation:
          "「電池や壊れたガラスは受け付けません」と書かれています。",
      },
      {
        prompt: "集めた 衣類の 一部は どう なりますか。",
        options: ["災害の 地域へ 送られる", "公園で 売られる", "すべて 捨てられる", "学校へ 贈られる"],
        correct: "災害の 地域へ 送られる",
        explanation:
          "「回収した衣類の一部は、災害で困っている地域へ送られます」とあります。",
      },
    ],
  },
  {
    id: "jlpt-n3-reading-reading",
    level: "N3",
    title: "読書の習慣",
    text: "私は子どものころ、本を読むのが苦手だった。物語の登場人物を覚えるだけで精一杯で、話の面白さがわからなかった。しかし、大人になってから短いエッセイを読むようになり、少しずつ読書が楽しくなった。長い本を読まなければならないという思い込みを捨てたことが、私には必要だったのだ。",
    translation:
      "When I was a child, I was not good at reading. Just remembering the characters was all I could manage, and I could not understand what made a story interesting. But as an adult I began reading short essays, and reading gradually became enjoyable. Discarding the assumption that I had to read long books was what I needed.",
    questions: [
      {
        prompt: "筆者が 読書を 楽しめるように なった きっかけは 何ですか。",
        options: ["短い エッセイを 読むように なったこと", "長い 小説を 読み終えたこと", "子どもに 本を 読んだこと", "図書館で 働き始めたこと"],
        correct: "短い エッセイを 読むように なったこと",
        explanation:
          "「大人になってから短いエッセイを読むようになり、少しずつ読書が楽しくなった」とあります。",
      },
      {
        prompt: "筆者が 捨てた 考え方は 何ですか。",
        options: ["長い 本を 読まなければならないという 考え", "本は 子どもだけの ものだという 考え", "エッセイは つまらないという 考え", "読書は 仕事に 必要ないという 考え"],
        correct: "長い 本を 読まなければならないという 考え",
        explanation:
          "最後の文で「長い本を読まなければならないという思い込みを捨てた」と述べています。",
      },
    ],
  },
  {
    id: "jlpt-n2-reading-ai-work",
    level: "N2",
    title: "職場におけるAIの導入",
    text: "AIを職場に導入する企業が増えている。作業の効率化や単純作業の削減といった利点は大きい。しかし、AIが出した結論をそのまま受け入れる習慣が広がれば、社員が自ら考える機会は失われかねない。大切なのは、AIを判断の代替ではなく、判断を支える道具として位置づけることだ。",
    translation:
      "More companies are introducing AI into the workplace. The benefits—greater efficiency and less routine work—are significant. However, if the habit of accepting AI's conclusions without question spreads, employees may lose opportunities to think for themselves. What matters is positioning AI not as a substitute for judgement but as a tool that supports it.",
    questions: [
      {
        prompt: "筆者が 最も 懸念して いる ことは 何ですか。",
        options: ["社員が 自分で 考える 機会を 失うこと", "AIの 導入に お金が かかること", "単純作業が 増えること", "AIが 間違えること"],
        correct: "社員が 自分で 考える 機会を 失うこと",
        explanation:
          "「AIが出した結論をそのまま受け入れる習慣が広がれば、社員が自ら考える機会は失われかねない」と述べています。",
      },
      {
        prompt: "筆者の AIに対する 立場に 最も 近い ものは どれですか。",
        options: ["判断を 支える 道具として 使うべきだ", "職場から 完全に 排除すべきだ", "AIの 結論を そのまま 採用すべきだ", "AIを 人間の 代わりに 判断させるべきだ"],
        correct: "判断を 支える 道具として 使うべきだ",
        explanation:
          "最後の文が、AIを判断の代替ではなく判断を支える道具として位置づけることを主張しています。",
      },
    ],
  },
  {
    id: "jlpt-n2-reading-tourism",
    level: "N2",
    title: "地域観光の再生",
    text: "人口減少に悩む地方都市では、観光客の増加を地域活性化の手段とする動きが目立つ。しかし、宿泊施設や交通の整備だけを進めても、住民の生活との摩擦が生じれば長続きしない。ある町では、観光客向けのイベントを住民が企画する仕組みを作った結果、来訪者だけでなく住民の満足度も上がったという。",
    translation:
      "In regional cities struggling with population decline, there is a noticeable trend toward using increased tourism as a means of revitalization. However, merely developing accommodation and transport will not last if it creates friction with residents' daily lives. One town created a system in which residents plan events for visitors; as a result, satisfaction rose not only among visitors but also among residents.",
    questions: [
      {
        prompt: "筆者が 問題だと 考えて いる ことは 何ですか。",
        options: ["住民の 生活との 摩擦を 生じさせること", "観光客が 増えすぎること", "イベントを 住民が 企画すること", "宿泊施設を 作ること"],
        correct: "住民の 生活との 摩擦を 生じさせること",
        explanation:
          "「住民の生活との摩擦が生じれば長続きしない」と、摩擦を問題として挙げています。",
      },
      {
        prompt: "ある町の 例から わかる ことは 何ですか。",
        options: ["住民が 企画に 参加すると 住民の 満足度も 高まる", "観光客だけを 優先すると 成功する", "交通の 整備だけでは 十分だ", "人口減少は 観光では 解決できない"],
        correct: "住民が 企画に 参加すると 住民の 満足度も 高まる",
        explanation:
          "住民がイベントを企画する仕組みを作った結果、来訪者だけでなく住民の満足度も上がったと述べています。",
      },
    ],
  },
  {
    id: "jlpt-n2-reading-meetings",
    level: "N2",
    title: "会議の目的を問い直す",
    text: "会議の数を減らせば生産性が上がるという主張には一理ある。だが、会議そのものが悪いのではない。目的が共有されないまま開催され、結論が出ないことこそが問題だ。議題と到達点を事前に示し、必要なら参加者を絞る。こうした工夫のほうが、単に回数を減らすより効果的だろう。",
    translation:
      "There is some truth to the claim that reducing the number of meetings raises productivity. But meetings themselves are not the problem. The real problem is holding them without a shared purpose and ending without a conclusion. State the agenda and desired outcome in advance, and limit participants if necessary. Such measures are likely more effective than simply reducing the number of meetings.",
    questions: [
      {
        prompt: "筆者が 本当の 問題だと 考えて いる ことは 何ですか。",
        options: ["目的が 共有されず、結論が 出ないこと", "会議の 回数が 多いこと", "参加者が 多すぎること", "議題を 事前に 示すこと"],
        correct: "目的が 共有されず、結論が 出ないこと",
        explanation:
          "「目的が共有されないまま開催され、結論が出ないことこそが問題だ」と述べています。",
      },
      {
        prompt: "筆者が 勧めて いる 工夫は どれですか。",
        options: ["議題と 到達点を 事前に 示すこと", "すべての 会議を なくすこと", "参加者を 必ず 増やすこと", "結論を 出さずに 終えること"],
        correct: "議題と 到達点を 事前に 示すこと",
        explanation:
          "「議題と到達点を事前に示し、必要なら参加者を絞る」ことが提案されています。",
      },
    ],
  },
  {
    id: "jlpt-n1-reading-convenience",
    level: "N1",
    title: "便利さが奪うもの",
    text: "利便性の向上は、しばしば選択肢の増加として語られる。だが、あらゆる手続きが自動化され、最適な答えが先回りして提示される社会では、人は選ぶ必要を失う。選択の自由が拡大するはずの技術が、かえって選択する力を衰弱させるという逆説を、私たちは真剣に考えるべきだろう。",
    translation:
      "Improvements in convenience are often described as an increase in options. Yet in a society where every procedure is automated and the optimal answer is presented in advance, people lose the need to choose. We should seriously consider the paradox that a technology meant to expand freedom of choice may instead weaken the capacity to choose.",
    questions: [
      {
        prompt: "筆者が 述べて いる 逆説とは 何ですか。",
        options: ["選択肢を 増やす 技術が 選択する 力を 弱めること", "技術の 進歩が 利便性を 下げること", "自動化が 手続きを 増やすこと", "自由の 拡大が 選択肢を 減らすこと"],
        correct: "選択肢を 増やす 技術が 選択する 力を 弱めること",
        explanation:
          "「選択の自由が拡大するはずの技術が、かえって選択する力を衰弱させる」という逆説です。",
      },
      {
        prompt: "筆者の 主張として 最も 適切な ものは どれですか。",
        options: ["技術の 利便性と 選択する 力の 関係を 検討すべきだ", "自動化を すべて 止めるべきだ", "最適な 答えを 提示する 技術を 増やすべきだ", "選択肢は 多いほど よいと 考えるべきだ"],
        correct: "技術の 利便性と 選択する 力の 関係を 検討すべきだ",
        explanation:
          "最後の文で、この逆説を真剣に考えるべきだと述べています。",
      },
    ],
  },
  {
    id: "jlpt-n1-reading-metrics",
    level: "N1",
    title: "測定できない教育",
    text: "教育の成果を数値で示すことには、説明責任を果たせるという利点がある。しかし、測定しやすい指標だけが重視されれば、数値に表れにくい力——疑問を持つこと、他者と対話すること、失敗から学ぶこと——は、次第に教育の周縁へ追いやられる。指標は手段であって、目的ではない。この原則を見失えば、教育は数値のための営みになりかねない。",
    translation:
      "Showing educational outcomes numerically has the advantage of accountability. But if only easily measurable indicators are valued, abilities that resist numerical expression—asking questions, engaging in dialogue with others, learning from failure—are gradually pushed to the margins of education. Indicators are a means, not an end. Losing sight of this principle risks turning education into an activity that exists for numbers.",
    questions: [
      {
        prompt: "筆者が 危惧して いる ことは 何ですか。",
        options: ["数値に 表れにくい 力が 教育の 周縁に 追いやられること", "教育の 説明責任が 失われること", "数値が まったく 使われなく なること", "子どもが テストを 受けなく なること"],
        correct: "数値に 表れにくい 力が 教育の 周縁に 追いやられること",
        explanation:
          "測定しやすい指標だけが重視されると、数値に表れにくい力が周縁へ追いやられると述べています。",
      },
      {
        prompt: "「指標は手段であって、目的ではない」と あるが、どういう 意味か。",
        options: ["数値は 教育の 目的では なく、教育を 支える 道具だ", "数値は 教育の 唯一の 目的だ", "数値は 使わないほうが よい", "教育の 目的は 測れない"],
        correct: "数値は 教育の 目的では なく、教育を 支える 道具だ",
        explanation:
          "指標を目的化してはいけないという文脈で、数値は教育を支える手段だと述べています。",
      },
    ],
  },
  {
    id: "jlpt-n1-reading-dialogue",
    level: "N1",
    title: "対話と合意",
    text: "対話の目的は、必ずしも合意に達することではない。異なる意見を持つ者が、互いの前提を理解しようと努めること自体に意味がある。むしろ、早すぎる合意は、異論を抑圧した結果にすぎないことがある。合意を急がず、意見の相違を保ったまま議論を続ける能力こそ、成熟した社会には必要ではないだろうか。",
    translation:
      "The purpose of dialogue is not necessarily to reach agreement. There is meaning in people with different views trying to understand each other's premises. Indeed, premature agreement can be merely the result of suppressing dissent. Is it not the ability to continue discussion while preserving disagreement, rather than rushing to consensus, that a mature society needs?",
    questions: [
      {
        prompt: "筆者の 対話に ついての 考え方に 最も 近い ものは どれですか。",
        options: ["合意に 達しなくても 互いの 前提を 理解する ことに 意味が ある", "対話は 必ず 合意で 終わるべきだ", "異なる 意見は 早く まとめるべきだ", "対話より 一人で 考える ほうが 大切だ"],
        correct: "合意に 達しなくても 互いの 前提を 理解する ことに 意味が ある",
        explanation:
          "「互いの前提を理解しようと努めること自体に意味がある」と述べています。",
      },
      {
        prompt: "「早すぎる合意」に ついて、筆者は どう 考えて いますか。",
        options: ["異論を 抑圧した 結果の ことが ある", "常に 望ましい 結果だ", "対話の 唯一の 目的だ", "社会を 成熟させる 方法だ"],
        correct: "異論を 抑圧した 結果の ことが ある",
        explanation:
          "「早すぎる合意は、異論を抑圧した結果にすぎないことがある」と述べています。",
      },
    ],
  },
];

export function buildReadingContent() {
  const passages = [];
  const questions = [];
  for (const reading of READINGS) {
    passages.push({
      id: reading.id,
      examType: "JLPT",
      level: reading.level,
      industryId: null,
      title: reading.title,
      text: reading.text,
      translation: reading.translation,
      source: "Gemini Japanese independently authored reading passage",
      reviewStatus: "approved",
    });
    reading.questions.forEach((item, index) => {
      questions.push({
        id: `${reading.id}-q${index + 1}`,
        examType: "JLPT",
        level: reading.level,
        industryId: null,
        sectionType: "reading",
        topic: index === 0 ? "reading-main-idea" : "reading-detail",
        difficulty:
          reading.level === "N5" || reading.level === "N4"
            ? "easy"
            : reading.level === "N3"
              ? "medium"
              : "hard",
        questionType: "mcq",
        prompt: item.prompt,
        options: item.options,
        correctAnswer: item.correct,
        explanation: item.explanation,
        passageId: reading.id,
        source: "Gemini Japanese independently authored reading passage",
        reviewStatus: "approved",
      });
    });
  }
  return { passages, questions };
}