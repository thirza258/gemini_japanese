/**
 * JFT-Basic preparation items. This track is deliberately independent of JLPT:
 * it focuses on practical communication for daily life and work.
 */
const SCRIPT_VOCABULARY = [
  {
    topic: "daily-life",
    prompt: "「しごと」を漢字で書くと、どれですか。",
    options: ["仕事", "私事", "仕草", "事件"],
    correct: "仕事",
    explanation: "「しごと」は「仕事」と書きます。Work/job.",
  },
  {
    topic: "work",
    prompt: "「きゅうけい」の意味として最も近いものはどれですか。",
    options: ["休憩", "休日", "休業", "休憩室"],
    correct: "休憩",
    explanation: "「きゅうけい」は「休憩」で、a break during work です。",
  },
  {
    topic: "shopping",
    prompt: "店で「これください」と言うとき、何をしていますか。",
    options: ["商品を注文している", "値段を聞いている", "店を出ている", "お金を返している"],
    correct: "商品を注文している",
    explanation: "「これください」は商品を注文する表現です。",
  },
  {
    topic: "transport",
    prompt: "「のりかえ」の意味は何ですか。",
    options: ["違う電車やバスに乗り換えること", "切符を買うこと", "駅を出ること", "電車を待つこと"],
    correct: "違う電車やバスに乗り換えること",
    explanation: "「乗り換え」は transfer between trains or buses です。",
  },
  {
    topic: "health",
    prompt: "「ねつがあります」はどんな状態ですか。",
    options: ["熱がある", "元気がある", "眠い", "おなかが痛い"],
    correct: "熱がある",
    explanation: "「熱があります」は have a fever という意味です。",
  },
  {
    topic: "work",
    prompt: "「しりょう」を漢字で書くと、どれですか。",
    options: ["資料", "試料", "史料", "支料"],
    correct: "資料",
    explanation: "会議などで使う「しりょう」は「資料」です。",
  },
  {
    topic: "housing",
    prompt: "「やちん」の意味は何ですか。",
    options: ["家賃", "家事", "家主", "家電"],
    correct: "家賃",
    explanation: "「やちん」は「家賃」で、rent for a house or apartment です。",
  },
  {
    topic: "communication",
    prompt: "「でんわをかける」の意味は何ですか。",
    options: ["電話をかける", "電話に出る", "電話を切る", "電話を待つ"],
    correct: "電話をかける",
    explanation: "「電話をかける」は to make a phone call です。",
  },
];

const CONVERSATION = [
  {
    topic: "daily-life",
    prompt: "上司に「お先に失礼します」と言われました。何と言いますか。",
    options: ["お疲れさまでした", "いただきます", "おかえりなさい", "はじめまして"],
    correct: "お疲れさまでした",
    explanation: "職場で先に帰る人への自然な返事です。",
  },
  {
    topic: "work",
    prompt: "同僚に「この書類、確認してもらえますか」と頼まれました。引き受けるとき、何と言いますか。",
    options: ["はい、確認します", "いいえ、確認しました", "確認してください", "書類はいりません"],
    correct: "はい、確認します",
    explanation: "依頼を引き受けるときは「はい、確認します」と答えます。",
  },
  {
    topic: "shopping",
    prompt: "店員に「袋は必要ですか」と聞かれました。必要ないとき、何と言いますか。",
    options: ["いいえ、大丈夫です", "はい、お願いします", "袋をください", "いくらですか"],
    correct: "いいえ、大丈夫です",
    explanation: "「大丈夫です」は丁寧に不要を伝える表現です。",
  },
  {
    topic: "transport",
    prompt: "駅で「この電車は東京駅に止まりますか」と聞きたいです。何と言いますか。",
    options: ["この電車は東京駅に止まりますか", "東京駅はどこですか", "切符をください", "電車は何時ですか"],
    correct: "この電車は東京駅に止まりますか",
    explanation: "停車するか確認する表現です。",
  },
  {
    topic: "health",
    prompt: "病院で「どこが痛いですか」と聞かれました。頭が痛いとき、何と言いますか。",
    options: ["頭が痛いです", "頭が好きです", "頭をください", "頭に行きます"],
    correct: "頭が痛いです",
    explanation: "痛みを伝える「〜が痛いです」の形です。",
  },
  {
    topic: "work",
    prompt: "会議で上司に「意見はありますか」と聞かれました。意見を言うとき、何と言いますか。",
    options: ["はい、一つ提案があります", "いいえ、意見はありません", "会議は何時ですか", "資料をください"],
    correct: "はい、一つ提案があります",
    explanation: "会議で意見を述べる自然な導入です。",
  },
  {
    topic: "housing",
    prompt: "大家さんに「水道が壊れました」と伝えたいです。何と言いますか。",
    options: ["水道が壊れました", "水道を買いました", "水道はどこですか", "水道はおいしいです"],
    correct: "水道が壊れました",
    explanation: "設備の故障を伝える表現です。",
  },
  {
    topic: "communication",
    prompt: "電話で「田中さんをお願いします」と言われました。田中さんが不在のとき、何と言いますか。",
    options: ["申し訳ありません。田中は席を外しております", "田中です", "お電話ありがとうございます", "どちら様ですか"],
    correct: "申し訳ありません。田中は席を外しております",
    explanation: "不在を丁寧に伝える表現です。",
  },
];

const LISTENING = [
  {
    topic: "work",
    audio: "上司：明日の朝、九時までにこの書類を出してください。\n部下：はい、九時ですね。わかりました。",
    prompt: "書類はいつ出しますか。",
    options: ["明日の朝九時まで", "今日の夜", "明日の午後", "来週の朝"],
    correct: "明日の朝九時まで",
    explanation: "「明日の朝、九時までに」と指示しています。",
  },
  {
    topic: "shopping",
    audio: "店員：こちら、二つで五百円です。\n客：じゃあ、二つください。",
    prompt: "客はいくら払いますか。",
    options: ["五百円", "二百五十円", "千円", "三百円"],
    correct: "五百円",
    explanation: "二つで五百円の商品を二つ買います。",
  },
  {
    topic: "transport",
    audio: "アナウンス：まもなく二番線に電車が参ります。危ないですから、黄色い線の内側でお待ちください。",
    prompt: "どこで待ちますか。",
    options: ["黄色い線の内側", "黄色い線の外側", "電車の中", "改札の前"],
    correct: "黄色い線の内側",
    explanation: "黄色い線の内側で待つよう案内しています。",
  },
  {
    topic: "health",
    audio: "医者：この薬は一日三回、食事の後に飲んでください。\n患者：一日三回ですね。",
    prompt: "薬はいつ飲みますか。",
    options: ["食事の後", "食事の前", "寝る前だけ", "朝だけ"],
    correct: "食事の後",
    explanation: "「食事の後に飲んでください」と指示しています。",
  },
  {
    topic: "housing",
    audio: "大家：来週の月曜日に水道の工事があります。午前九時から十二時まで水が使えません。",
    prompt: "いつ水が使えませんか。",
    options: ["月曜日の午前九時から十二時まで", "月曜日の午後", "来週の火曜日", "今日の朝"],
    correct: "月曜日の午前九時から十二時まで",
    explanation: "工事の時間帯は水が使えないと説明しています。",
  },
  {
    topic: "work",
    audio: "同僚：会議の資料、コピーは何部必要ですか。\n担当者：参加者が八人なので、八部お願いします。",
    prompt: "資料は何部必要ですか。",
    options: ["八部", "六部", "十部", "三部"],
    correct: "八部",
    explanation: "参加者が八人なので八部必要です。",
  },
  {
    topic: "daily-life",
    audio: "女：明日、雨が降るそうですよ。\n男：じゃあ、洗濯は明後日にします。",
    prompt: "男の人はいつ洗濯しますか。",
    options: ["明後日", "明日", "今日", "来週"],
    correct: "明後日",
    explanation: "明日は雨なので、洗濯は明後日にします。",
  },
  {
    topic: "communication",
    audio: "店員：お客様、お忘れ物です。\n客：あ、かさですね。ありがとうございます。",
    prompt: "客は何を忘れましたか。",
    options: ["かさ", "財布", "かばん", "電話"],
    correct: "かさ",
    explanation: "客が「かさですね」と言っています。",
  },
];

const READING = [
  {
    topic: "work",
    prompt: "次のお知らせを読んでください。\n\n【休憩時間】\n午前の休憩は十時から十五分です。午後の休憩は三時から十五分です。休憩室は二階にあります。\n\n午後の休憩は何時からですか。",
    options: ["三時", "十時", "二時", "四時"],
    correct: "三時",
    explanation: "「午後の休憩は三時から十五分です」と書かれています。",
  },
  {
    topic: "transport",
    prompt: "【電車のお知らせ】\n強風のため、三時以降の電車は遅れる場合があります。お時間に余裕を持ってお越しください。\n\n何に注意する必要がありますか。",
    options: ["電車の遅れ", "電車の料金", "駅の工事", "切符の販売"],
    correct: "電車の遅れ",
    explanation: "強風により電車が遅れる場合があると書かれています。",
  },
  {
    topic: "housing",
    prompt: "【ごみの出し方】\n燃えるごみは月曜日と木曜日です。朝八時までに出してください。\n\n燃えるごみはいつ出しますか。",
    options: ["月曜日と木曜日の朝八時まで", "毎日の夜", "火曜日と金曜日", "日曜日だけ"],
    correct: "月曜日と木曜日の朝八時まで",
    explanation: "燃えるごみの収集日は月曜日と木曜日で、朝八時までです。",
  },
  {
    topic: "shopping",
    prompt: "【セールのお知らせ】\n今週の土曜日、午前十時から午後六時まで、全品十パーセント引きです。\n\nいつセールをしていますか。",
    options: ["土曜日の午前十時から午後六時まで", "日曜日の午後", "毎日", "金曜日の朝"],
    correct: "土曜日の午前十時から午後六時まで",
    explanation: "セールは土曜日の午前十時から午後六時までです。",
  },
  {
    topic: "work",
    prompt: "【会議室の変更】\n今日の三時の会議は、第二会議室から第四会議室に変更になりました。\n\n会議はどこで行いますか。",
    options: ["第四会議室", "第二会議室", "三階の食堂", "事務所"],
    correct: "第四会議室",
    explanation: "第二会議室から第四会議室に変更になりました。",
  },
  {
    topic: "health",
    prompt: "【病院からのお知らせ】\n診察の予約は電話かインターネットでお願いします。当日の予約は受け付けません。\n\nどうやって予約しますか。",
    options: ["電話かインターネット", "病院の受付だけ", "当日の朝だけ", "友達に頼む"],
    correct: "電話かインターネット",
    explanation: "電話かインターネットで予約するよう案内しています。",
  },
  {
    topic: "daily-life",
    prompt: "【メール】\nアニさん、明日の日本語教室は休みです。来週の水曜日にあります。\n\n日本語教室はいつありますか。",
    options: ["来週の水曜日", "明日", "今週の水曜日", "毎日"],
    correct: "来週の水曜日",
    explanation: "明日は休みで、来週の水曜日にあると書かれています。",
  },
  {
    topic: "communication",
    prompt: "【職場のルール】\n休憩室では電話で話さないでください。電話は入口の横で話してください。\n\n電話はどこで話しますか。",
    options: ["入口の横", "休憩室", "自分の席", "会議室"],
    correct: "入口の横",
    explanation: "電話は入口の横で話すようルールに書かれています。",
  },
];

const SETS = [
  ["script-vocabulary", SCRIPT_VOCABULARY],
  ["conversation", CONVERSATION],
  ["listening", LISTENING],
  ["reading", READING],
];

export function buildJftQuestions() {
  const questions = [];
  for (const [sectionType, items] of SETS) {
    items.forEach((item, index) => {
      questions.push({
        id: `jft-${sectionType}-${String(index + 1).padStart(2, "0")}`,
        examType: "JFT",
        level: "A2",
        industryId: null,
        sectionType,
        topic: item.topic,
        difficulty: index < 4 ? "easy" : "medium",
        questionType: "mcq",
        prompt: item.prompt,
        options: item.options,
        correctAnswer: item.correct,
        explanation: item.explanation,
        audioScript: sectionType === "listening" ? item.audio : null,
        audioKind: sectionType === "listening" ? "synthesized" : null,
        source: "Gemini Japanese independently authored JFT-Basic preparation set",
        reviewStatus: "approved",
      });
    });
  }
  return questions;
}