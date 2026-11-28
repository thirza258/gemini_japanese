import type {
  DiagnosticQuestion,
  Level,
  SkillType,
} from "@gemini-japanese/types";

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  // N5 Questions
  {
    id: "diag-n5-g1",
    level: "N5",
    skill: "grammar",
    prompt: "毎朝、パン _____ 食べます。(I eat bread every morning.)",
    options: ["を", "に", "で", "へ"],
    answer: "を",
    explanation: "The direct object marker is を (パンを食べる).",
  },
  {
    id: "diag-n5-v1",
    level: "N5",
    skill: "vocabulary",
    prompt: "「ともだち」の漢字はどれですか。(Which is the kanji for friend?)",
    options: ["友達", "家族", "先生", "学生"],
    answer: "友達",
    explanation: "ともだち (friend) is written 友達.",
  },
  {
    id: "diag-n5-k1",
    level: "N5",
    skill: "kanji",
    prompt: "「日曜日」の読み方はどれですか。(How is 日曜日 read?)",
    options: ["にちようび", "げつようび", "すいようび", "きんようび"],
    answer: "にちようび",
    explanation: "日曜日 is read にちようび (Sunday).",
  },
  {
    id: "diag-n5-r1",
    level: "N5",
    skill: "reading",
    prompt: "田中さんは毎日８時に学校へ行きます。何時に学校へ行きますか。",
    options: ["８時", "７時", "９時", "６時"],
    answer: "８時",
    explanation: "The text states Tanaka goes to school at 8:00 (８時に).",
  },
  {
    id: "diag-n5-l1",
    level: "N5",
    skill: "listening",
    prompt: "「すみません、駅はどこですか。」の返答として正しいものはどれですか。",
    options: ["あそこです。", "いいえ、違います。", "どういたしまして。", "ごちそうさまでした。"],
    answer: "あそこです。",
    explanation: "Asking for location (駅はどこですか) is answered with a location (あそこです).",
  },

  // N4 Questions
  {
    id: "diag-n4-g1",
    level: "N4",
    skill: "grammar",
    prompt: "雨が降って _____、試合は行われます。(Even if it rains, the match will be held.)",
    options: ["も", "なら", "から", "ので"],
    answer: "も",
    explanation: "〜ても indicates concession ('even if / even though').",
  },
  {
    id: "diag-n4-v1",
    level: "N4",
    skill: "vocabulary",
    prompt: "会議の時間を _____。(Please let me know the meeting time.)",
    options: ["知らせてください", "集めてください", "届けてください", "払ってください"],
    answer: "知らせてください",
    explanation: "知らせる means 'to inform / let someone know'.",
  },
  {
    id: "diag-n4-k1",
    level: "N4",
    skill: "kanji",
    prompt: "「試験」の読み方はどれですか。(How is 試験 read?)",
    options: ["しけん", "じけん", "しげん", "じっけん"],
    answer: "しけん",
    explanation: "試験 is read しけん (examination/test).",
  },
  {
    id: "diag-n4-r1",
    level: "N4",
    skill: "reading",
    prompt: "図書館では静かに本を読まなければなりません。何をしてはいけませんか。",
    options: ["大声で話すこと", "本を読むこと", "静かにすること", "座ること"],
    answer: "大声で話すこと",
    explanation: "Reading quietly is required, so talking loudly is prohibited.",
  },
  {
    id: "diag-n4-l1",
    level: "N4",
    skill: "listening",
    prompt: "「この書類、明日までに提出していただけますか。」への適切な返答は？",
    options: ["かしこまりました。すぐ準備します。", "はい、食べました。", "いいえ、行けません。", "はじめまして。"],
    answer: "かしこまりました。すぐ準備します。",
    explanation: "Polite acceptance of a submission request is かしこまりました.",
  },

  // N3 Questions
  {
    id: "diag-n3-g1",
    level: "N3",
    skill: "grammar",
    prompt: "忙しくて、休む _____ がない。(I am so busy that I don't even have time to rest.)",
    options: ["暇", "隙", "間", "時"],
    answer: "暇",
    explanation: "休む暇（ひま）がない is a set expression meaning 'no free time to rest'.",
  },
  {
    id: "diag-n3-v1",
    level: "N3",
    skill: "vocabulary",
    prompt: "彼の意見に _____ します。(I agree with his opinion.)",
    options: ["賛成", "合格", "参加", "完了"],
    answer: "賛成",
    explanation: "賛成（さんせい）means agreement / approval.",
  },
  {
    id: "diag-n3-k1",
    level: "N3",
    skill: "kanji",
    prompt: "「環境」の読み方はどれですか。(How is 環境 read?)",
    options: ["かんきょう", "かんけい", "こうきょう", "かんこう"],
    answer: "かんきょう",
    explanation: "環境 is read かんきょう (environment).",
  },
  {
    id: "diag-n3-r1",
    level: "N3",
    skill: "reading",
    prompt: "近年、遠隔授業の導入が進む一方で、対面でのコミュニケーションの減少が課題となっている。著者が指摘する課題は何か。",
    options: ["対面の交流が減っていること", "授業が面白くないこと", "パソコンが高価なこと", "学校が遠いこと"],
    answer: "対面の交流が減っていること",
    explanation: "The passage identifies the decline in face-to-face communication (対面でのコミュニケーションの減少).",
  },
  {
    id: "diag-n3-l1",
    level: "N3",
    skill: "listening",
    prompt: "先輩「この資料、少し修正してくれると助かるんだけど。」後輩の返答として最も自然なものは？",
    options: ["承知いたしました。すぐに確認します。", "どういたしまして。", "結構です。", "おめでとうございます。"],
    answer: "承知いたしました。すぐに確認します。",
    explanation: "Appropriate workplace response to a senior colleague's request.",
  },

  // N2 Questions
  {
    id: "diag-n2-g1",
    level: "N2",
    skill: "grammar",
    prompt: "たとえ失敗した _____、全力を尽くしたなら悔いはない。(Even if I fail, as long as I did my best, I have no regrets.)",
    options: ["ところで", "にしたって", "ばかりに", "といえども"],
    answer: "にしたって",
    explanation: "たとえ〜にしたって expresses 'even if / even assuming'.",
  },
  {
    id: "diag-n2-v1",
    level: "N2",
    skill: "vocabulary",
    prompt: "予算が大幅に _____ された。(The budget was substantially curtailed/reduced.)",
    options: ["削減", "衰退", "廃止", "消去"],
    answer: "削減",
    explanation: "削減（さくげん）is the standard formal term for budget cut/reduction.",
  },
  {
    id: "diag-n2-k1",
    level: "N2",
    skill: "kanji",
    prompt: "「把握」の読み方はどれですか。(How is 把握 read?)",
    options: ["はあく", "はそく", "ばあく", "ぱあく"],
    answer: "はあく",
    explanation: "把握 is read はあく (grasp / comprehension).",
  },

  // N1 Questions
  {
    id: "diag-n1-g1",
    level: "N1",
    skill: "grammar",
    prompt: "どんなに困難であろうと、最後までやり遂げずには _____。(No matter how difficult, I cannot but see it through to the end.)",
    options: ["おかない", "いられない", "すまない", "やまない"],
    answer: "おかない",
    explanation: "〜ずにはおかない indicates a strong determination or unavoidable consequence.",
  },
  {
    id: "diag-n1-v1",
    level: "N1",
    skill: "vocabulary",
    prompt: "長年の努力が実を結び、事業は _____ を遂げた。(Years of effort bore fruit, and the enterprise achieved a leap forward.)",
    options: ["飛躍", "跳躍", "跳躍", "躍動"],
    answer: "飛躍",
    explanation: "飛躍（ひやく）を遂げる means to make a rapid stride / giant leap.",
  },
  {
    id: "diag-n1-k1",
    level: "N1",
    skill: "kanji",
    prompt: "「脆弱」の読み方はどれですか。(How is 脆弱 read?)",
    options: ["ぜいじゃく", "きじゃく", "さくじゃく", "そじゃく"],
    answer: "ぜいじゃく",
    explanation: "脆弱 is read ぜいじゃく (fragile / vulnerable).",
  },
];

export interface DiagnosticState {
  currentQuestionIndex: number;
  currentLevel: Level;
  answers: { questionId: string; userChoice: string; isCorrect: boolean; level: Level; skill: SkillType }[];
  isComplete: boolean;
}

export function createInitialDiagnosticState(): DiagnosticState {
  return {
    currentQuestionIndex: 0,
    currentLevel: "N4", // Start at N4 to balance up and down
    answers: [],
    isComplete: false,
  };
}

export function getNextDiagnosticQuestion(
  state: DiagnosticState,
  bank: DiagnosticQuestion[] = DIAGNOSTIC_QUESTIONS
): DiagnosticQuestion | null {
  if (state.answers.length >= 8) {
    return null; // Test capped at 8 adaptive questions
  }

  const answeredIds = new Set(state.answers.map((a) => a.questionId));
  const availableAtLevel = bank.filter(
    (q) => q.level === state.currentLevel && !answeredIds.has(q.id)
  );

  if (availableAtLevel.length > 0) {
    // Pick skill least tested so far
    const skillCounts: Partial<Record<SkillType, number>> = {};
    for (const a of state.answers) {
      skillCounts[a.skill] = (skillCounts[a.skill] || 0) + 1;
    }
    availableAtLevel.sort(
      (a, b) => (skillCounts[a.skill] || 0) - (skillCounts[b.skill] || 0)
    );
    return availableAtLevel[0];
  }

  // Fallback to any remaining question
  const remaining = bank.filter((q) => !answeredIds.has(q.id));
  return remaining.length > 0 ? remaining[0] : null;
}

export function recordDiagnosticAnswer(
  state: DiagnosticState,
  question: DiagnosticQuestion,
  userChoice: string
): DiagnosticState {
  const isCorrect = userChoice === question.answer;
  const newAnswers = [
    ...state.answers,
    {
      questionId: question.id,
      userChoice,
      isCorrect,
      level: question.level,
      skill: question.skill,
    },
  ];

  // Adaptive stepping:
  // N5 <-> N4 <-> N3 <-> N2 <-> N1
  const levelOrder: Level[] = ["N5", "N4", "N3", "N2", "N1"];
  const currentIndex = levelOrder.indexOf(state.currentLevel);

  let nextLevel = state.currentLevel;
  if (isCorrect && currentIndex < levelOrder.length - 1) {
    nextLevel = levelOrder[currentIndex + 1];
  } else if (!isCorrect && currentIndex > 0) {
    nextLevel = levelOrder[currentIndex - 1];
  }

  const isComplete = newAnswers.length >= 8;

  return {
    currentQuestionIndex: state.currentQuestionIndex + 1,
    currentLevel: nextLevel,
    answers: newAnswers,
    isComplete,
  };
}

export function computeDiagnosticResult(answers: DiagnosticState["answers"]): {
  estimatedJLPT: Level;
  skillScores: Record<SkillType, number>;
  strongSkills: SkillType[];
  weakSkills: SkillType[];
} {
  const levelScores: Record<Level, { correct: number; total: number }> = {
    N5: { correct: 0, total: 0 },
    N4: { correct: 0, total: 0 },
    N3: { correct: 0, total: 0 },
    N2: { correct: 0, total: 0 },
    N1: { correct: 0, total: 0 },
  };

  const skillScoresMap: Record<SkillType, { correct: number; total: number }> = {
    grammar: { correct: 0, total: 0 },
    vocabulary: { correct: 0, total: 0 },
    kanji: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    speaking: { correct: 0, total: 0 },
  };

  for (const a of answers) {
    levelScores[a.level].total += 1;
    if (a.isCorrect) levelScores[a.level].correct += 1;

    skillScoresMap[a.skill].total += 1;
    if (a.isCorrect) skillScoresMap[a.skill].correct += 1;
  }

  // Calculate skill percentages
  const skillScores: Record<SkillType, number> = {
    grammar: 0.5,
    vocabulary: 0.5,
    kanji: 0.5,
    reading: 0.5,
    listening: 0.5,
    speaking: 0.5,
  };

  const strongSkills: SkillType[] = [];
  const weakSkills: SkillType[] = [];

  for (const skill of Object.keys(skillScoresMap) as SkillType[]) {
    const data = skillScoresMap[skill];
    const score = data.total > 0 ? data.correct / data.total : 0.5;
    skillScores[skill] = Math.round(score * 100) / 100;
    if (score >= 0.75) strongSkills.push(skill);
    else if (score <= 0.4) weakSkills.push(skill);
  }

  // Determine estimated JLPT
  let estimatedJLPT: Level = "N5";
  for (const lvl of ["N1", "N2", "N3", "N4", "N5"] as Level[]) {
    const stats = levelScores[lvl];
    if (stats.total > 0 && stats.correct / stats.total >= 0.5) {
      estimatedJLPT = lvl;
      break;
    }
  }

  return {
    estimatedJLPT,
    skillScores,
    strongSkills,
    weakSkills,
  };
}
