/**
 * Vocabulary source data. These are independently authored practice items,
 * not reproduced JLPT questions. Each entry yields a reading question and an
 * orthography question, so the bank always has distractors from the same level.
 */
const WORDS = {
  N5: [
    ["学校", "がっこう", "school"],
    ["先生", "せんせい", "teacher"],
    ["学生", "がくせい", "student"],
    ["日本", "にほん", "Japan"],
    ["毎日", "まいにち", "every day"],
    ["時間", "じかん", "time"],
    ["友達", "ともだち", "friend"],
    ["家族", "かぞく", "family"],
    ["天気", "てんき", "weather"],
    ["電車", "でんしゃ", "train"],
    ["食べる", "たべる", "to eat"],
    ["飲む", "のむ", "to drink"],
    ["行く", "いく", "to go"],
    ["見る", "みる", "to see"],
    ["聞く", "きく", "to listen; to ask"],
    ["書く", "かく", "to write"],
    ["読む", "よむ", "to read"],
    ["買う", "かう", "to buy"],
    ["新しい", "あたらしい", "new"],
    ["大きい", "おおきい", "big"],
  ],
  N4: [
    ["必要", "ひつよう", "necessary"],
    ["予定", "よてい", "plan; schedule"],
    ["経験", "けいけん", "experience"],
    ["準備", "じゅんび", "preparation"],
    ["連絡", "れんらく", "contact; communication"],
    ["説明", "せつめい", "explanation"],
    ["相談", "そうだん", "consultation"],
    ["利用", "りよう", "use; utilization"],
    ["生活", "せいかつ", "daily life"],
    ["文化", "ぶんか", "culture"],
    ["増える", "ふえる", "to increase"],
    ["減る", "へる", "to decrease"],
    ["決める", "きめる", "to decide"],
    ["調べる", "しらべる", "to investigate; look up"],
    ["届ける", "とどける", "to deliver"],
    ["選ぶ", "えらぶ", "to choose"],
    ["続ける", "つづける", "to continue"],
    ["受け取る", "うけとる", "to receive"],
    ["運ぶ", "はこぶ", "to carry"],
    ["直す", "なおす", "to fix; correct"],
  ],
  N3: [
    ["影響", "えいきょう", "influence; effect"],
    ["原因", "げんいん", "cause"],
    ["結果", "けっか", "result"],
    ["状況", "じょうきょう", "situation"],
    ["関係", "かんけい", "relationship"],
    ["目的", "もくてき", "purpose"],
    ["方法", "ほうほう", "method"],
    ["意見", "いけん", "opinion"],
    ["社会", "しゃかい", "society"],
    ["経済", "けいざい", "economy"],
    ["解決", "かいけつ", "resolution; solution"],
    ["確認", "かくにん", "confirmation"],
    ["評価", "ひょうか", "evaluation"],
    ["判断", "はんだん", "judgement; decision"],
    ["提案", "ていあん", "proposal"],
    ["行う", "おこなう", "to carry out"],
    ["認める", "みとめる", "to acknowledge; accept"],
    ["防ぐ", "ふせぐ", "to prevent"],
    ["支える", "ささえる", "to support"],
    ["含む", "ふくむ", "to include"],
  ],
  N2: [
    ["傾向", "けいこう", "tendency"],
    ["対応", "たいおう", "response; handling"],
    ["制度", "せいど", "system; institution"],
    ["課題", "かだい", "issue; task"],
    ["政策", "せいさく", "policy"],
    ["資源", "しげん", "resources"],
    ["環境", "かんきょう", "environment"],
    ["技術", "ぎじゅつ", "technology; skill"],
    ["情報", "じょうほう", "information"],
    ["意識", "いしき", "awareness; consciousness"],
    ["促進", "そくしん", "promotion; facilitation"],
    ["維持", "いじ", "maintenance"],
    ["改善", "かいぜん", "improvement"],
    ["達成", "たっせい", "achievement"],
    ["導く", "みちびく", "to guide; lead"],
    ["求める", "もとめる", "to seek; request"],
    ["与える", "あたえる", "to give; provide"],
    ["生じる", "しょうじる", "to arise; occur"],
    ["伴う", "ともなう", "to accompany"],
    ["及ぼす", "およぼす", "to exert; affect"],
  ],
  N1: [
    ["概念", "がいねん", "concept"],
    ["本質", "ほんしつ", "essence"],
    ["要素", "ようそ", "element; factor"],
    ["基準", "きじゅん", "standard; criterion"],
    ["措置", "そち", "measure; step"],
    ["審査", "しんさ", "examination; screening"],
    ["妥当", "だとう", "appropriate; valid"],
    ["顕著", "けんちょ", "noticeable; marked"],
    ["曖昧", "あいまい", "ambiguous"],
    ["普及", "ふきゅう", "spread; popularization"],
    ["矛盾", "むじゅん", "contradiction"],
    ["遂行", "すいこう", "execution; accomplishment"],
    ["模索", "もさく", "groping; searching for a way"],
    ["崩壊", "ほうかい", "collapse"],
    ["是正", "ぜせい", "correction; redress"],
    ["除外", "じょがい", "exclusion"],
    ["余儀ない", "よぎない", "unavoidable"],
    ["如実", "にょじつ", "faithfully; realistically"],
    ["暗中模索", "あんちゅうもさく", "groping in the dark"],
    ["一概に", "いちがいに", "unqualifiedly; categorically"],
  ],
};

const DIFFICULTY = {
  N5: "easy",
  N4: "easy",
  N3: "medium",
  N2: "medium",
  N1: "hard",
};

function rotate(values, offset) {
  return [...values.slice(offset), ...values.slice(0, offset)];
}

function arrangeOptions(correct, candidates, position) {
  const distractors = [];
  for (const candidate of candidates) {
    if (distractors.length === 3) break;
    if (candidate !== correct && !distractors.includes(candidate))
      distractors.push(candidate);
  }
  while (distractors.length < 3)
    distractors.push(`—${distractors.length + 1}—${correct}`);
  const options = [...distractors];
  options.splice(position % 4, 0, correct);
  return options;
}

export function buildVocabularyQuestions() {
  const questions = [];
  for (const level of Object.keys(WORDS)) {
    const words = WORDS[level];
    for (let index = 0; index < words.length; index += 1) {
      const [word, reading, meaning] = words[index];
      const offset = (index * 3 + 1) % words.length;
      const others = rotate(words, offset).filter(
        ([otherWord]) => otherWord !== word,
      );

      const readingOptions = arrangeOptions(
        reading,
        others.map(([, otherReading]) => otherReading),
        index + 1,
      );
      questions.push({
        id: `jlpt-${level.toLowerCase()}-vocab-read-${String(index + 1).padStart(2, "0")}`,
        examType: "JLPT",
        level,
        industryId: null,
        sectionType: "vocabulary",
        topic: "kanji-reading",
        difficulty: DIFFICULTY[level],
        questionType: "mcq",
        prompt: `次の言葉の読み方として、正しいものを選んでください。\n\n「${word}」`,
        options: readingOptions,
        correctAnswer: reading,
        explanation: `「${word}」は「${reading}」と読みます。意味は「${meaning}」です。`,
        source: "Gemini Japanese independently authored vocabulary set",
        reviewStatus: "approved",
      });

      const wordOptions = arrangeOptions(
        word,
        others.map(([otherWord]) => otherWord),
        index + 2,
      );
      questions.push({
        id: `jlpt-${level.toLowerCase()}-vocab-orth-${String(index + 1).padStart(2, "0")}`,
        examType: "JLPT",
        level,
        industryId: null,
        sectionType: "vocabulary",
        topic: "orthography",
        difficulty: DIFFICULTY[level],
        questionType: "mcq",
        prompt: `「${reading}」を漢字で書くと、どれですか。`,
        options: wordOptions,
        correctAnswer: word,
        explanation: `「${reading}」は「${word}」と書きます。意味は「${meaning}」です。`,
        source: "Gemini Japanese independently authored vocabulary set",
        reviewStatus: "approved",
      });
    }
  }
  return questions;
}

export const VOCABULARY_WORDS = WORDS;