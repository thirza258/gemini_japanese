export type Level = "N5" | "N4" | "N3" | "N2" | "N1";

export type WritingSystem = "hiragana" | "katakana" | "kanji";

export interface FuriganaSegment {
  base: string;
  ruby?: string;
}

export type SkillType =
  | "grammar"
  | "vocabulary"
  | "kanji"
  | "reading"
  | "listening"
  | "speaking";

export const SKILL_TYPES: readonly SkillType[] = [
  "grammar",
  "vocabulary",
  "kanji",
  "reading",
  "listening",
  "speaking",
] as const;

export type KanjiPracticeMode =
  | "recognition"
  | "reading"
  | "production"
  | "context";

export interface KanjiItem {
  id: string;
  kanji: string;
  onReadings: string[];
  kunReadings: string[];
  meaning: string;
  level: Level;
  vocabulary: { word: string; reading: string; meaning: string }[];
  exampleSentences: { jp: string; reading?: string; en: string }[];
  strokeCount?: number;
  recognitionProgress: number; // 0 to 1
  productionProgress: number; // 0 to 1
}

export interface VocabularyMastery {
  meaning: number; // 0 to 1
  reading: number; // 0 to 1
  listening: number; // 0 to 1
  production: number; // 0 to 1
}

export interface VocabularyItem {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  level: Level;
  partsOfSpeech?: string;
  mastery: VocabularyMastery;
  exampleSentence?: { jp: string; en: string };
}

export type SrsRating = "again" | "hard" | "good" | "easy";

export type SrsModality =
  | "recognition"
  | "production"
  | "reading"
  | "listening"
  | "sentence_completion";

export interface SrsCard {
  id: string;
  conceptId: string;
  skill: SkillType;
  level: Level;
  modalitiesTested: SrsModality[];
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number;
}

export interface SrsScheduleResult {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  dueAt: number;
  lapses: number;
}

export interface GrammarPoint {
  id: string;
  pattern: string;
  meaning: string;
  formation: string;
  examples: { jp: string; reading?: string; en: string }[];
  commonMistakes?: string[];
  nuance?: string;
  relatedGrammar?: string[];
  level: Level;
}

export type RegisterLevel =
  | "casual"
  | "polite"
  | "formal"
  | "business"
  | "keigo";

export type MistakeSeverity =
  | "critical"
  | "grammar"
  | "naturalness"
  | "vocabulary"
  | "particle"
  | "kanji"
  | "pronunciation"
  | "register";

export interface CorrectionItem {
  original: string;
  corrected: string;
  category: MistakeSeverity;
  isGrammaticallyCorrect: boolean;
  isNatural: boolean;
  naturalnessScore: number; // 0 to 100
  explanation: string;
  nuanceTips?: string;
}

export interface JapaneseLearnerProfile {
  estimatedJLPT: Level;
  targetJLPT?: Level;
  nativeLanguage: string;
  explanationLanguage: "English" | "Indonesian" | "Japanese";
  goals: string[];
  vocabularyMastery: number;
  kanjiMastery: number;
  grammarMastery: number;
  listeningMastery: number;
  readingMastery: number;
  speakingMastery: number;
  weakGrammar: string[];
  weakVocabulary: string[];
  weakKanji: string[];
  currentStreak: number;
  totalStudyMinutes: number;
  xp: number;
}

export interface DailySessionSegment {
  type: "srs_review" | "grammar" | "listening" | "conversation" | "kanji";
  minutes: number;
  targetConceptIds?: string[];
}

export interface DailySessionPlan {
  date: string;
  totalMinutes: number;
  segments: DailySessionSegment[];
}

export interface DiagnosticQuestion {
  id: string;
  level: Level;
  skill: SkillType;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface TutorExplanationResponse {
  grammar_point: string;
  meaning: string;
  level: Level;
  simple_japanese: string;
  breakdown: { part: string; role: string }[];
  explanation: string;
  common_mistake: string;
  examples: { jp: string; reading?: string; en: string }[];
  challenge_prompt: string;
}

export interface SentenceProductionResponse {
  isCorrect: boolean;
  naturalnessScore: number;
  grammarAccuracy: number;
  issue?: string;
  why?: string;
  naturalSentence: string;
  feedback: string;
}

export interface SpeakingAnalysisResponse {
  transcript: string;
  targetText?: string;
  durationSeconds: number;
  moraCount: number;
  speechRateMoraPerSec: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  pronunciationScore: number;
  overallScore: number;
  feedback: string;
  fluencyTier: "A+" | "A" | "B+" | "B" | "C";
}

export interface User {
  id: string;
  email: string;
}

export interface AuthTokens {
  token: string;
  refreshToken?: string;
  expiresAt?: number;
}

export interface SyncQueueItem {
  id: string;
  entity: "vocabulary" | "kanji" | "grammar" | "srs" | "profile" | "progress";
  action: "create" | "update" | "delete";
  data: unknown;
  timestamp: number;
  retries: number;
}

export interface JapaneseAIProvider {
  generateExercise(req: {
    level: Level;
    skill: SkillType;
    topic?: string;
  }): Promise<{
    prompt: string;
    options: string[];
    answer: string;
    explanation: string;
  }>;
  evaluateAnswer(req: {
    userSentence: string;
    targetContext: string;
    level: Level;
  }): Promise<SentenceProductionResponse>;
  generateConversation(req: {
    scenario: string;
    userLevel: Level;
    messages: { role: "user" | "assistant"; content: string }[];
  }): Promise<{
    reply: string;
    corrections?: CorrectionItem[];
    naturalAlternative?: string;
    followUpPrompt?: string;
  }>;
  explainGrammar(req: {
    grammarPoint: string;
    userLevel: Level;
    explanationLanguage?: string;
  }): Promise<TutorExplanationResponse>;
}
