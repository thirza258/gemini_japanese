import type { Level } from "../curriculum";
import {
  createInitialLearnerProfile,
  type LearnerProfile,
  type SkillType,
  SKILL_TYPES,
  defaultSubskills,
} from "./learnerModel";

export interface DiagnosticQuestion {
  id: string;
  level: Level;
  skill: SkillType;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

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
    prompt: "「約束」の意味はどれですか。(What is the meaning of 約束?)",
    options: ["Promise / Appointment", "Explanation", "Preparation", "Experience"],
    answer: "Promise / Appointment",
    explanation: "約束 (やくそく) means promise or appointment.",
  },
  {
    id: "diag-n4-r1",
    level: "N4",
    skill: "reading",
    prompt: "「エレベーターが故障中のため、階段をご利用ください。」何をすべきですか？",
    options: [
      "階段を使う (Use the stairs)",
      "エレベーターを待つ (Wait for the elevator)",
      "管理人に連絡する (Call management)",
      "非常口へ走る (Run to emergency exit)",
    ],
    answer: "階段を使う (Use the stairs)",
    explanation: "The notice requests using the stairs because the elevator is out of order.",
  },

  // N3 Questions
  {
    id: "diag-n3-g1",
    level: "N3",
    skill: "grammar",
    prompt: "急な用事ができた _____、少し遅れます。(Because an urgent errand came up, I'll be a little late.)",
    options: ["ので", "のに", "こと", "わけ"],
    answer: "ので",
    explanation: "ので expresses an objective reason or polite cause.",
  },
  {
    id: "diag-n3-g2",
    level: "N3",
    skill: "grammar",
    prompt: "薬を _____ なければ、風邪は治りません。(Unless you take medicine, your cold won't heal.)",
    options: ["飲ま", "飲み", "飲む", "飲んだ"],
    answer: "飲ま",
    explanation: "Conditional negative requires the nai-stem: 飲ま + なければ.",
  },
  {
    id: "diag-n3-k1",
    level: "N3",
    skill: "kanji",
    prompt: "「状況」の読み方はどれですか。",
    options: ["じょうきょう", "じょうたい", "こうきょう", "かんきょう"],
    answer: "じょうきょう",
    explanation: "状況 is read じょうきょう and means 'situation / circumstances'.",
  },

  // N2 Questions
  {
    id: "diag-n2-g1",
    level: "N2",
    skill: "grammar",
    prompt: "決して不可能という _____ ではない。(It does not necessarily mean it's impossible.)",
    options: ["わけ", "はず", "もの", "こと"],
    answer: "わけ",
    explanation: "〜わけではない expresses partial denial ('not necessarily the case that...').",
  },
  {
    id: "diag-n2-v1",
    level: "N2",
    skill: "vocabulary",
    prompt: "「深刻」の類義語（似た意味）はどれですか。",
    options: ["重大", "複雑", "退屈", "迅速"],
    answer: "重大",
    explanation: "深刻 (grave/serious) is synonymous with 重大 (serious/critical).",
  },
  {
    id: "diag-n2-r1",
    level: "N2",
    skill: "reading",
    prompt: "「本人の同意なしに個人情報を提供することは禁じられている。」の意味は？",
    options: [
      "本人の許可がなければ個人情報を渡してはならない (Cannot provide personal info without consent)",
      "個人情報は誰でも自由に利用できる (Anyone can freely use personal info)",
      "本人が同意すれば情報を隠すことができる (Can hide info if agreed)",
      "個人情報は必ず削除される (Personal info is always deleted)",
    ],
    answer: "本人の許可がなければ個人情報を渡してはならない (Cannot provide personal info without consent)",
    explanation: "「同意なしに〜禁じられている」means providing it without agreement is prohibited.",
  },

  // N1 Questions
  {
    id: "diag-n1-g1",
    level: "N1",
    skill: "grammar",
    prompt: "彼の実力をもって _____、その難関を突破できるだろう。(With his ability, he should be able to break through.)",
    options: ["すれば", "あって", "おいて", "して"],
    answer: "すれば",
    explanation: "〜をもってすれば expresses 'given/judging from [such high capability]'.",
  },
  {
    id: "diag-n1-v1",
    level: "N1",
    skill: "vocabulary",
    prompt: "「余儀なくされる」の意味として最も適切なものはどれですか。",
    options: [
      "やむを得ずそうさせられる (Forced into doing something unavoidably)",
      "喜んで引き受ける (Gladly taking on)",
      "自然に解決する (Naturally resolving)",
      "完全に忘れてしまう (Completely forgetting)",
    ],
    answer: "やむを得ずそうさせられる (Forced into doing something unavoidably)",
    explanation: "〜を余儀なくされる means being compelled or forced to do something due to circumstances.",
  },
  {
    id: "diag-n1-k1",
    level: "N1",
    skill: "kanji",
    prompt: "「乖離」の読み方はどれですか。",
    options: ["かいり", "けいり", "はいり", "かいれい"],
    answer: "かいり",
    explanation: "乖離 is read かいり and means divergence, estrangement, or gap.",
  },
];

export interface DiagnosticResult {
  score: number;
  total: number;
  accuracy: number;
  estimatedLevel: Level;
  calibratedProfile: LearnerProfile;
  skillBreakdown: Record<SkillType, { correct: number; total: number; score: number; estimatedLevel: Level }>;
  levelBreakdown: Record<Level, { correct: number; total: number }>;
}

export function evaluateDiagnosticAssessment(
  userAnswers: Record<string, string>,
): DiagnosticResult {
  let correctCount = 0;
  const skillStats: Record<SkillType, { correct: number; total: number }> = {
    grammar: { correct: 0, total: 0 },
    vocabulary: { correct: 0, total: 0 },
    kanji: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    speaking: { correct: 0, total: 0 },
  };

  const levelStats: Record<Level, { correct: number; total: number }> = {
    N5: { correct: 0, total: 0 },
    N4: { correct: 0, total: 0 },
    N3: { correct: 0, total: 0 },
    N2: { correct: 0, total: 0 },
    N1: { correct: 0, total: 0 },
  };

  for (const q of DIAGNOSTIC_QUESTIONS) {
    const isCorrect = userAnswers[q.id]?.trim() === q.answer.trim();
    if (isCorrect) correctCount++;

    skillStats[q.skill].total++;
    if (isCorrect) skillStats[q.skill].correct++;

    levelStats[q.level].total++;
    if (isCorrect) levelStats[q.level].correct++;
  }

  const accuracy = Math.round((correctCount / (DIAGNOSTIC_QUESTIONS.length || 1)) * 100);

  // Determine estimated overall level based on tiered performance
  let estimatedLevel: Level = "N5";
  if (levelStats.N1.correct >= 2 && levelStats.N2.correct >= 2) estimatedLevel = "N1";
  else if (levelStats.N2.correct >= 2 && levelStats.N3.correct >= 2) estimatedLevel = "N2";
  else if (levelStats.N3.correct >= 2 && levelStats.N4.correct >= 2) estimatedLevel = "N3";
  else if (levelStats.N4.correct >= 2) estimatedLevel = "N4";
  else estimatedLevel = "N5";

  // Build skill breakdown
  const skillBreakdown = {} as DiagnosticResult["skillBreakdown"];
  for (const skill of SKILL_TYPES) {
    const stat = skillStats[skill];
    const score = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) / 100 : 0.25;

    let sLevel: Level = "N5";
    if (score >= 0.85) sLevel = "N1";
    else if (score >= 0.7) sLevel = "N2";
    else if (score >= 0.5) sLevel = "N3";
    else if (score >= 0.3) sLevel = "N4";

    skillBreakdown[skill] = {
      correct: stat.correct,
      total: stat.total,
      score,
      estimatedLevel: sLevel,
    };
  }

  // Construct calibrated learner profile
  const baseProfile = createInitialLearnerProfile(estimatedLevel);
  baseProfile.overallScore = Math.max(0.1, Math.min(0.95, accuracy / 100));

  for (const skill of SKILL_TYPES) {
    baseProfile.skills[skill] = {
      score: skillBreakdown[skill].score,
      level: skillBreakdown[skill].estimatedLevel,
      attempts: skillBreakdown[skill].total,
      correct: skillBreakdown[skill].correct,
      subskills: defaultSubskills(skill),
    };
  }

  for (const lvl of ["N5", "N4", "N3", "N2", "N1"] as Level[]) {
    const lStat = levelStats[lvl];
    const mastery = lStat.total > 0 ? lStat.correct / lStat.total : 0.1;
    baseProfile.jlpt[lvl] = {
      level: lvl,
      mastery: Math.round(mastery * 100) / 100,
      status: mastery >= 0.8 ? "mastered" : "learning",
      attempts: lStat.total,
      correct: lStat.correct,
    };
  }

  return {
    score: correctCount,
    total: DIAGNOSTIC_QUESTIONS.length,
    accuracy,
    estimatedLevel,
    calibratedProfile: baseProfile,
    skillBreakdown,
    levelBreakdown: levelStats,
  };
}
