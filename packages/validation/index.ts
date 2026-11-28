import { z } from "zod";

export const LevelSchema = z.enum(["N5", "N4", "N3", "N2", "N1"]);

export const SkillTypeSchema = z.enum([
  "grammar",
  "vocabulary",
  "kanji",
  "reading",
  "listening",
  "speaking",
]);

export const MistakeSeveritySchema = z.enum([
  "critical",
  "grammar",
  "naturalness",
  "vocabulary",
  "particle",
  "kanji",
  "pronunciation",
  "register",
]);

export const RegisterLevelSchema = z.enum([
  "casual",
  "polite",
  "formal",
  "business",
  "keigo",
]);

export const LoginSchema = z.object({
  email: z.string().email("Enter a valid email address.").max(254),
  password: z
    .string()
    .min(10, "Use a password between 10 and 128 characters.")
    .max(128),
});

export const RegisterSchema = z.object({
  email: z.string().email("Enter a valid email address.").max(254),
  password: z
    .string()
    .min(10, "Use a password between 10 and 128 characters.")
    .max(128),
});

export const RecoverySchema = z.object({
  email: z.string().email("Enter a valid email address.").max(254),
  recoveryCode: z.string().min(1, "Enter your recovery code."),
  password: z
    .string()
    .min(10, "Use a password between 10 and 128 characters.")
    .max(128),
});

export const LearnerProfileSchema = z.object({
  estimatedJLPT: LevelSchema,
  targetJLPT: LevelSchema.optional(),
  nativeLanguage: z.string().default("English"),
  explanationLanguage: z.enum(["English", "Indonesian", "Japanese"]).default("English"),
  goals: z.array(z.string()).default([]),
  vocabularyMastery: z.number().min(0).max(1).default(0),
  kanjiMastery: z.number().min(0).max(1).default(0),
  grammarMastery: z.number().min(0).max(1).default(0),
  listeningMastery: z.number().min(0).max(1).default(0),
  readingMastery: z.number().min(0).max(1).default(0),
  speakingMastery: z.number().min(0).max(1).default(0),
  weakGrammar: z.array(z.string()).default([]),
  weakVocabulary: z.array(z.string()).default([]),
  weakKanji: z.array(z.string()).default([]),
  currentStreak: z.number().int().min(0).default(0),
  totalStudyMinutes: z.number().int().min(0).default(0),
  xp: z.number().int().min(0).default(0),
});

export const CorrectionItemSchema = z.object({
  original: z.string(),
  corrected: z.string(),
  category: MistakeSeveritySchema,
  isGrammaticallyCorrect: z.boolean(),
  isNatural: z.boolean(),
  naturalnessScore: z.number().min(0).max(100),
  explanation: z.string(),
  nuanceTips: z.string().optional(),
});

export const TutorExplanationSchema = z.object({
  grammar_point: z.string(),
  meaning: z.string(),
  level: LevelSchema,
  simple_japanese: z.string(),
  breakdown: z.array(
    z.object({
      part: z.string(),
      role: z.string(),
    })
  ),
  explanation: z.string(),
  common_mistake: z.string(),
  examples: z.array(
    z.object({
      jp: z.string(),
      reading: z.string().optional(),
      en: z.string(),
    })
  ),
  challenge_prompt: z.string(),
});

export const SentenceProductionSchema = z.object({
  isCorrect: z.boolean(),
  naturalnessScore: z.number().min(0).max(100),
  grammarAccuracy: z.number().min(0).max(100),
  issue: z.string().optional(),
  why: z.string().optional(),
  naturalSentence: z.string(),
  feedback: z.string(),
});

export const SpeakingAnalysisSchema = z.object({
  transcript: z.string(),
  targetText: z.string().optional(),
  durationSeconds: z.number().min(0),
  moraCount: z.number().min(1),
  speechRateMoraPerSec: z.number().min(0),
  fluencyScore: z.number().min(0).max(100),
  grammarScore: z.number().min(0).max(100),
  vocabularyScore: z.number().min(0).max(100),
  pronunciationScore: z.number().min(0).max(100),
  overallScore: z.number().min(0).max(100),
  feedback: z.string(),
  fluencyTier: z.enum(["A+", "A", "B+", "B", "C"]),
});

export const GeneratedExerciseSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.string(),
  explanation: z.string(),
});

export const AIConversationResponseSchema = z.object({
  reply: z.string(),
  corrections: z.array(CorrectionItemSchema).optional(),
  naturalAlternative: z.string().optional(),
  followUpPrompt: z.string().optional(),
});

export const SyncQueueItemSchema = z.object({
  id: z.string(),
  entity: z.enum(["vocabulary", "kanji", "grammar", "srs", "profile", "progress"]),
  action: z.enum(["create", "update", "delete"]),
  data: z.unknown(),
  timestamp: z.number(),
  retries: z.number().int().min(0).default(0),
});
