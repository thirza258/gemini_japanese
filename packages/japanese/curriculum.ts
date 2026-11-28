import type {
  GrammarPoint,
  KanjiItem,
  Level,
  VocabularyItem,
} from "@gemini-japanese/types";

export const SAMPLE_KANJI_ITEMS: KanjiItem[] = [
  {
    id: "kanji-shoku",
    kanji: "食",
    onReadings: ["ショク", "ジキ"],
    kunReadings: ["た.べる", "く.う"],
    meaning: "eat / food",
    level: "N5",
    strokeCount: 9,
    recognitionProgress: 0.85,
    productionProgress: 0.7,
    vocabulary: [
      { word: "食べる", reading: "たべる", meaning: "to eat" },
      { word: "食品", reading: "しょくひん", meaning: "food products" },
      { word: "食事", reading: "しょくじ", meaning: "meal" },
      { word: "食堂", reading: "しょくどう", meaning: "cafeteria / dining hall" },
    ],
    exampleSentences: [
      {
        jp: "毎日、朝ご飯を食べます。",
        reading: "まいにち、あさごはんをたべます。",
        en: "I eat breakfast every day.",
      },
      {
        jp: "日本の食事はおいしいです。",
        reading: "にほんのしょくじはおいしいです。",
        en: "Japanese meals are delicious.",
      },
    ],
  },
  {
    id: "kanji-in",
    kanji: "飲",
    onReadings: ["イン"],
    kunReadings: ["の.む"],
    meaning: "drink",
    level: "N5",
    strokeCount: 12,
    recognitionProgress: 0.9,
    productionProgress: 0.8,
    vocabulary: [
      { word: "飲む", reading: "のむ", meaning: "to drink" },
      { word: "飲み物", reading: "のみもの", meaning: "drink / beverage" },
      { word: "飲食店", reading: "いんしょくてん", meaning: "restaurant / eatery" },
    ],
    exampleSentences: [
      {
        jp: "お茶を飲みます。",
        reading: "おちゃをのみます。",
        en: "I drink green tea.",
      },
    ],
  },
  {
    id: "kanji-kou",
    kanji: "行",
    onReadings: ["コウ", "ギョウ"],
    kunReadings: ["い.く", "ゆ.く", "おこな.う"],
    meaning: "go / act / conduct",
    level: "N5",
    strokeCount: 6,
    recognitionProgress: 0.95,
    productionProgress: 0.9,
    vocabulary: [
      { word: "行く", reading: "いく", meaning: "to go" },
      { word: "旅行", reading: "りょこう", meaning: "travel / trip" },
      { word: "銀行", reading: "ぎんこう", meaning: "bank" },
    ],
    exampleSentences: [
      {
        jp: "明日、学校に行きます。",
        reading: "あした、がっこうにいきます。",
        en: "I will go to school tomorrow.",
      },
    ],
  },
  {
    id: "kanji-ken",
    kanji: "見",
    onReadings: ["ケン"],
    kunReadings: ["み.る", "み.える", "み.せる"],
    meaning: "see / look / view",
    level: "N5",
    strokeCount: 7,
    recognitionProgress: 0.9,
    productionProgress: 0.8,
    vocabulary: [
      { word: "見る", reading: "みる", meaning: "to see / watch" },
      { word: "見学", reading: "けんがく", meaning: "field trip / inspection" },
      { word: "意見", reading: "いけん", meaning: "opinion" },
    ],
    exampleSentences: [
      {
        jp: "映画を見ました。",
        reading: "えいがをみました。",
        en: "I watched a movie.",
      },
    ],
  },
  // N4 Kanji
  {
    id: "kanji-shiken-shi",
    kanji: "試",
    onReadings: ["シ"],
    kunReadings: ["こころ.みる", "ため.す"],
    meaning: "test / try / experiment",
    level: "N4",
    strokeCount: 13,
    recognitionProgress: 0.75,
    productionProgress: 0.6,
    vocabulary: [
      { word: "試験", reading: "しけん", meaning: "exam / test" },
      { word: "試す", reading: "ためす", meaning: "to test / try out" },
      { word: "試着", reading: "しちゃく", meaning: "trying on clothes" },
    ],
    exampleSentences: [
      {
        jp: "来週、日本語の試験があります。",
        reading: "らいしゅう、にほんごのしけんがあります。",
        en: "Next week there is a Japanese exam.",
      },
    ],
  },
  // N3 Kanji
  {
    id: "kanji-kankyou-kan",
    kanji: "環",
    onReadings: ["カン"],
    kunReadings: ["わ"],
    meaning: "ring / circle / surround",
    level: "N3",
    strokeCount: 17,
    recognitionProgress: 0.65,
    productionProgress: 0.5,
    vocabulary: [
      { word: "環境", reading: "かんきょう", meaning: "environment" },
      { word: "循環", reading: "じゅんかん", meaning: "circulation / cycle" },
    ],
    exampleSentences: [
      {
        jp: "自然環境を守る必要があります。",
        reading: "しぜんかんきょうをまもるひつようがあります。",
        en: "We need to protect the natural environment.",
      },
    ],
  },
];

export const SAMPLE_VOCABULARY_ITEMS: VocabularyItem[] = [
  {
    id: "vocab-taberu",
    word: "食べる",
    reading: "たべる",
    meaning: "to eat",
    level: "N5",
    partsOfSpeech: "Ichidan Verb",
    mastery: {
      meaning: 1.0,
      reading: 0.8,
      listening: 0.6,
      production: 0.5,
    },
    exampleSentence: {
      jp: "寿司を食べます。",
      en: "I eat sushi.",
    },
  },
  {
    id: "vocab-nomu",
    word: "飲む",
    reading: "のむ",
    meaning: "to drink",
    level: "N5",
    partsOfSpeech: "Godan Verb",
    mastery: {
      meaning: 1.0,
      reading: 0.9,
      listening: 0.7,
      production: 0.6,
    },
    exampleSentence: {
      jp: "水を飲みます。",
      en: "I drink water.",
    },
  },
  {
    id: "vocab-gakkou",
    word: "学校",
    reading: "がっこう",
    meaning: "school",
    level: "N5",
    partsOfSpeech: "Noun",
    mastery: {
      meaning: 1.0,
      reading: 0.95,
      listening: 0.85,
      production: 0.8,
    },
    exampleSentence: {
      jp: "学校へ行きます。",
      en: "I go to school.",
    },
  },
  {
    id: "vocab-shiraseru",
    word: "知らせる",
    reading: "しらせる",
    meaning: "to notify / inform",
    level: "N4",
    partsOfSpeech: "Ichidan Verb",
    mastery: {
      meaning: 0.8,
      reading: 0.7,
      listening: 0.6,
      production: 0.4,
    },
    exampleSentence: {
      jp: "後で結果を知らせます。",
      en: "I will let you know the result later.",
    },
  },
  {
    id: "vocab-kankyou",
    word: "環境",
    reading: "かんきょう",
    meaning: "environment",
    level: "N3",
    partsOfSpeech: "Noun",
    mastery: {
      meaning: 0.7,
      reading: 0.6,
      listening: 0.5,
      production: 0.3,
    },
    exampleSentence: {
      jp: "職場環境を改善します。",
      en: "Improve the workplace environment.",
    },
  },
];

export const SAMPLE_GRAMMAR_POINTS: GrammarPoint[] = [
  {
    id: "gram-n5-nagara",
    pattern: "〜ながら",
    meaning: "while doing...",
    formation: "Verb stem + ながら",
    level: "N5",
    examples: [
      {
        jp: "音楽を聞きながら勉強します。",
        reading: "おんがくをききながらべんきょうします。",
        en: "I study while listening to music.",
      },
      {
        jp: "テレビを見ながらご飯を食べないでください。",
        reading: "テレビをみながらごはんをたべないでください。",
        en: "Please do not eat meals while watching TV.",
      },
    ],
    nuance:
      "The secondary action comes with ながら; the primary main action comes in the final predicate.",
    commonMistakes: [
      "Attaching ながら to the dictionary form instead of the verb stem.",
    ],
    relatedGrammar: ["〜あいだに", "〜うちに"],
  },
  {
    id: "gram-n4-te-mo",
    pattern: "〜ても / 〜でも",
    meaning: "even if / even though...",
    formation: "Verb/Adjective て-form + も",
    level: "N4",
    examples: [
      {
        jp: "雨が降っても、出かけます。",
        reading: "あめがふっても、でかけます。",
        en: "Even if it rains, I will go out.",
      },
    ],
    nuance: "Introduces a condition that does not change the outcome.",
    commonMistakes: ["Using なら instead of ても for hypothetical concession."],
    relatedGrammar: ["〜のに", "たとえ〜ても"],
  },
  {
    id: "gram-n3-sou-you-rashii",
    pattern: "〜そう vs 〜よう vs 〜らしい vs 〜みたい",
    meaning: "Conjecture, appearance, and hearsay differences",
    formation: "Different attachment rules per form",
    level: "N3",
    examples: [
      {
        jp: "雨が降りそうだ。(Direct visual observation: looks like it will rain)",
        en: "It looks like it will rain any moment.",
      },
      {
        jp: "明日は雨らしい。(Hearsay or typical characteristics)",
        en: "I heard it will rain tomorrow / It seems like rain based on reliable sources.",
      },
    ],
    nuance:
      "〜そう is immediate visual impression ('looks like'); 〜よう is intuitive deduction based on sensory clues; 〜らしい is hearsay or typicality; 〜みたい is casual/conversational equivalent of 〜よう.",
    commonMistakes: [
      "Using 〜そう for hearsay without the proper plain form stem.",
    ],
    relatedGrammar: ["〜ようだ", "〜らしい", "〜みたいだ"],
  },
];

export interface ReadingArticle {
  id: string;
  title: string;
  level: Level;
  text: string;
  translation: string;
  vocabulary: { word: string; reading: string; meaning: string }[];
  questions: { prompt: string; options: string[]; answer: string; explanation: string }[];
}

export const SAMPLE_READINGS: ReadingArticle[] = [
  {
    id: "read-n5-morning",
    title: "私の一日 (My Day)",
    level: "N5",
    text: "私[わたし]は毎朝[まいあさ]七時[しちじ]に起[お]きます。朝[あさ]ご飯[はん]を食[た]べてから、学校[がっこう]へ行[い]きます。学校[がっこう]では日本語[にほんご]を勉強[べんきょう]します。とても楽[たの]しいです。",
    translation: "I wake up at 7:00 every morning. After eating breakfast, I go to school. At school, I study Japanese. It is very enjoyable.",
    vocabulary: [
      { word: "毎朝", reading: "まいあさ", meaning: "every morning" },
      { word: "起きる", reading: "おきる", meaning: "to wake up" },
      { word: "勉強する", reading: "べんきょうする", meaning: "to study" },
    ],
    questions: [
      {
        prompt: "何時に起きますか。",
        options: ["七時", "八時", "六時", "九時"],
        answer: "七時",
        explanation: "The text says 七時に起きます (wakes up at 7:00).",
      },
    ],
  },
  {
    id: "read-n4-weekend",
    title: "週末の旅行 (Weekend Trip)",
    level: "N4",
    text: "先週末[せんしゅうまつ]、友達[ともだち]と京都[きょうと]へ行[い]きました。新幹線[しんかんせん]に乗[の]りながら、富士山[ふじさん]を見[み]ることができました。京都[きょうと]のお寺[てら]はとても静[しず]かで美[うつく]しかったです。",
    translation: "Last weekend, I went to Kyoto with a friend. While riding the Shinkansen, I was able to see Mount Fuji. The temples in Kyoto were very quiet and beautiful.",
    vocabulary: [
      { word: "先週末", reading: "せんしゅうまつ", meaning: "last weekend" },
      { word: "お寺", reading: "おてら", meaning: "temple" },
      { word: "静か", reading: "しずか", meaning: "quiet" },
    ],
    questions: [
      {
        prompt: "新幹線に乗りながら何をしましたか。",
        options: ["富士山を見た", "本を読んだ", "寝た", "仕事をした"],
        answer: "富士山を見た",
        explanation: "The text says 新幹線に乗りながら、富士山を見ることができました.",
      },
    ],
  },
];
