import type { Level } from "../curriculum";
import type { SkillType } from "./learnerModel";

export type GrammarErrorType =
  | "particle"
  | "verb_conjugation"
  | "adjective_conjugation"
  | "tense"
  | "aspect"
  | "politeness"
  | "conditional"
  | "passive"
  | "causative"
  | "causative_passive"
  | "relative_clause"
  | "keigo"
  | "sentence_ending"
  | "conjunction"
  | "word_order";

export type VocabularyErrorType =
  | "wrong_meaning"
  | "wrong_register"
  | "wrong_collocation"
  | "similar_word_confusion"
  | "onyomi_kunyomi_confusion"
  | "counter_word";

export type KanjiErrorType =
  | "meaning"
  | "reading"
  | "onyomi"
  | "kunyomi"
  | "stroke_order"
  | "component";

export type ReadingErrorType =
  | "main_idea"
  | "detail"
  | "inference"
  | "reference"
  | "vocabulary"
  | "grammar";

export type ListeningErrorType =
  | "gist"
  | "detail"
  | "fast_speech"
  | "phoneme_confusion";

export type SpeakingErrorType =
  | "pronunciation"
  | "fluency"
  | "grammar_error"
  | "lexical_gap";

export type ErrorType =
  | GrammarErrorType
  | VocabularyErrorType
  | KanjiErrorType
  | ReadingErrorType
  | ListeningErrorType
  | SpeakingErrorType
  | "general";

export interface LearnerErrorRecord {
  id: string;
  timestamp: number;
  skill: SkillType;
  level: Level;
  concept: string;
  subskill?: string;
  errorType: ErrorType;
  severity: "low" | "medium" | "high";
  userAnswer?: string;
  correctAnswer?: string;
  context?: string;
}

export interface ErrorSummary {
  errorType: ErrorType;
  count: number;
  percentage: number;
  description: string;
}

export interface WeaknessAnalysis {
  totalAnalyzed: number;
  errorCount: number;
  primaryWeaknessSkill: SkillType;
  primaryWeaknessLevel: Level;
  primaryErrorType: ErrorType;
  summaryText: string;
  topErrorTypes: ErrorSummary[];
  recommendedFocus: string[];
}

export const ERROR_TYPE_DESCRIPTIONS: Record<ErrorType, string> = {
  // Grammar
  particle: "Incorrect case particle or postposition (e.g. に vs で vs を)",
  verb_conjugation: "Incorrect verb stem, te-form, or negative/potential inflection",
  adjective_conjugation: "Incorrect i-adjective or na-adjective inflection",
  tense: "Confusion between past (〜た) and non-past (〜る/〜ます)",
  aspect: "Confusion between completed action and ongoing state (〜ている)",
  politeness: "Register mismatch between polite (です/ます) and plain (だ/である)",
  conditional: "Confusion among conditionals (〜ば, 〜たら, 〜なら, 〜と)",
  passive: "Direct or suffering passive construction error (〜れる/〜られる)",
  causative: "Causative structure error (making/letting someone do: 〜せる/〜させる)",
  causative_passive: "Forced action construction error (〜させられる)",
  relative_clause: "Noun modification / relative clause particle or word order error",
  keigo: "Honorific (尊敬語) vs Humble (謙譲語) vs Polite (丁寧語) confusion",
  sentence_ending: "Sentence-ending nuance or particle error (よ, ね, わ, かな)",
  conjunction: "Connecting word error (だから, しかし, それに, のに)",
  word_order: "Non-standard Japanese word order or topic-comment confusion",

  // Vocabulary
  wrong_meaning: "Selected incorrect word meaning or definition",
  wrong_register: "Used casual slang in formal context or vice versa",
  wrong_collocation: "Unnatural word pairing (e.g. 薬を飲む vs 薬を食べる)",
  similar_word_confusion: "Confused phonetically or semantically similar words",
  onyomi_kunyomi_confusion: "Confused Chinese on-reading with Japanese kun-reading",
  counter_word: "Selected inappropriate counting classifier (個, 本, 枚, 台, 匹)",

  // Kanji
  meaning: "Kanji core meaning identification mistake",
  reading: "Contextual pronunciation or furigana error",
  onyomi: "Chinese-derived on'yomi reading mistake",
  kunyomi: "Native Japanese kun'yomi reading mistake",
  stroke_order: "Incorrect stroke count or stroke formation",
  component: "Radical or building-block kanji composition error",

  // Reading
  main_idea: "Misidentified the central argument or theme of the passage",
  detail: "Overlooked or misread a specific stated fact",
  inference: "Failed to draw the logical implication from context",
  reference: "Misidentified what a demonstrative (これ, それ, その) refers to",
  vocabulary: "Reading hindered by unfamiliar lexical item",
  grammar: "Misunderstood sentence structure in complex passage",

  // Listening
  gist: "Failed to grasp overall situation or speaker intent",
  fast_speech: "Struggled with natural conversational tempo or phonological reduction",
  phoneme_confusion: "Confused similar mora or pitch patterns (e.g. long vowel, geminate)",

  // Speaking
  pronunciation: "Phonetic distortion or pitch accent deviation",
  fluency: "Excessive pauses, low mora-per-second speech rate, or repeated false starts",
  grammar_error: "Syntactic or conjugation error during spontaneous production",
  lexical_gap: "Unable to retrieve appropriate vocabulary item spontaneously",

  general: "General understanding or attention slip",
};

/**
 * Automatically infers the probable error type from question context, concept, and answers.
 */
export function inferErrorType(params: {
  skill: SkillType;
  concept: string;
  subskill?: string;
  questionPrompt?: string;
  correctAnswer?: string;
  userAnswer?: string;
}): ErrorType {
  const {
    skill,
    concept,
    questionPrompt = "",
    correctAnswer = "",
  } = params;
  const promptLower = questionPrompt.toLowerCase();
  const conceptLower = concept.toLowerCase();

  if (skill === "grammar") {
    if (conceptLower.includes("particle") || promptLower.includes("particle") || /^[はがをにへでもでと]$/.test(correctAnswer)) {
      return "particle";
    }
    if (conceptLower.includes("cond") || conceptLower.includes("ば") || conceptLower.includes("たら") || conceptLower.includes("なら")) {
      return "conditional";
    }
    if (conceptLower.includes("passive") || conceptLower.includes("られる") || conceptLower.includes("れる")) {
      return "passive";
    }
    if (conceptLower.includes("causative") || conceptLower.includes("せる") || conceptLower.includes("させる")) {
      return conceptLower.includes("passive") ? "causative_passive" : "causative";
    }
    if (conceptLower.includes("keigo") || conceptLower.includes("honorific") || conceptLower.includes("humble")) {
      return "keigo";
    }
    if (conceptLower.includes("te-form") || conceptLower.includes("conjugat") || conceptLower.includes("potential")) {
      return "verb_conjugation";
    }
    if (conceptLower.includes("tense") || conceptLower.includes("past")) {
      return "tense";
    }
    if (conceptLower.includes("aspect") || conceptLower.includes("ている")) {
      return "aspect";
    }
    return "conjunction";
  }

  if (skill === "vocabulary") {
    if (conceptLower.includes("counter") || promptLower.includes("counter")) {
      return "counter_word";
    }
    if (conceptLower.includes("collocat")) {
      return "wrong_collocation";
    }
    if (conceptLower.includes("register") || conceptLower.includes("polite") || conceptLower.includes("casual")) {
      return "wrong_register";
    }
    return "wrong_meaning";
  }

  if (skill === "kanji") {
    if (promptLower.includes("read") || promptLower.includes("how is")) {
      return "reading";
    }
    if (promptLower.includes("component") || promptLower.includes("radical") || conceptLower.includes("builder")) {
      return "component";
    }
    return "meaning";
  }

  if (skill === "reading") {
    if (promptLower.includes("main") || promptLower.includes("purpose") || promptLower.includes("why")) {
      return "main_idea";
    }
    if (promptLower.includes("refer") || promptLower.includes("mean by")) {
      return "reference";
    }
    return "detail";
  }

  if (skill === "listening") {
    if (promptLower.includes("main") || promptLower.includes("where") || promptLower.includes("topic")) {
      return "gist";
    }
    return "detail";
  }

  if (skill === "speaking") {
    return "grammar_error";
  }

  return "general";
}

/**
 * Analyzes learner error records and generates an informative narrative diagnostic.
 */
export function generateErrorAnalytics(
  errors: LearnerErrorRecord[],
  windowSize = 30,
): WeaknessAnalysis {
  const recentErrors = errors.slice(-windowSize);
  const total = recentErrors.length;

  if (total === 0) {
    return {
      totalAnalyzed: 0,
      errorCount: 0,
      primaryWeaknessSkill: "grammar",
      primaryWeaknessLevel: "N5",
      primaryErrorType: "particle",
      summaryText: "No recent errors recorded. Complete adaptive practice to identify your weak spots.",
      topErrorTypes: [],
      recommendedFocus: ["Foundational particles", "Everyday verb conjugations"],
    };
  }

  // Count by error type
  const counts = new Map<ErrorType, number>();
  const skillCounts = new Map<SkillType, number>();
  const levelCounts = new Map<Level, number>();

  for (const err of recentErrors) {
    counts.set(err.errorType, (counts.get(err.errorType) || 0) + 1);
    skillCounts.set(err.skill, (skillCounts.get(err.skill) || 0) + 1);
    levelCounts.set(err.level, (levelCounts.get(err.level) || 0) + 1);
  }

  // Sort error types
  const sortedTypes = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const primaryErrorType = sortedTypes[0][0];

  // Primary skill
  const sortedSkills = [...skillCounts.entries()].sort((a, b) => b[1] - a[1]);
  const primarySkill = sortedSkills[0][0];

  // Primary level
  const sortedLevels = [...levelCounts.entries()].sort((a, b) => b[1] - a[1]);
  const primaryLevel = sortedLevels[0][0];

  const topErrorTypes: ErrorSummary[] = sortedTypes.slice(0, 5).map(([type, count]) => ({
    errorType: type,
    count,
    percentage: Math.round((count / total) * 100),
    description: ERROR_TYPE_DESCRIPTIONS[type] || type,
  }));

  // Build targeted summary text
  const primaryDesc = ERROR_TYPE_DESCRIPTIONS[primaryErrorType];
  const summaryText =
    `Your last ${total} attempts show that ${primaryErrorType.replace(/_/g, " ")} (${primarySkill}) is your biggest ${primaryLevel} weakness (${topErrorTypes[0]?.percentage}% of recent mistakes). ` +
    `Specifically: ${primaryDesc}.`;

  const recommendedFocus: string[] = [];
  if (primaryErrorType === "conditional") {
    recommendedFocus.push("Review conditional distinctions: 〜ば (logical) vs 〜たら (sequential) vs 〜なら (contextual).");
    recommendedFocus.push("Sentence completion drills comparing 〜ば and 〜たら.");
  } else if (primaryErrorType === "particle") {
    recommendedFocus.push("Focus on subtle particle boundaries: に vs で vs を.");
    recommendedFocus.push("Target time/location particle drills.");
  } else if (primaryErrorType === "passive" || primaryErrorType === "causative") {
    recommendedFocus.push("Practice transitive/intransitive pairs and agent marking with に.");
    recommendedFocus.push("Drill causative-passive forms (〜させられる).");
  } else if (primaryErrorType === "counter_word") {
    recommendedFocus.push("Review Japanese counter groupings (本 for slender objects, 枚 for flat, 台 for machines).");
  } else {
    recommendedFocus.push(`Practice 10 targeted ${primaryLevel} ${primarySkill} exercises focused on ${primaryErrorType}.`);
  }

  return {
    totalAnalyzed: total,
    errorCount: total,
    primaryWeaknessSkill: primarySkill,
    primaryWeaknessLevel: primaryLevel,
    primaryErrorType,
    summaryText,
    topErrorTypes,
    recommendedFocus,
  };
}
