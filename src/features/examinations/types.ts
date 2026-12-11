export type ExamType = "JLPT" | "JFT" | "SSW";
export type ExamMode =
  | "full-mock"
  | "section-practice"
  | "topic-practice"
  | "timed-practice"
  | "untimed-practice"
  | "adaptive"
  | "diagnostic"
  | "review"
  | "daily-challenge"
  | "weekly-challenge";

export interface Composition {
  type: string | null;
  count: number;
  scope?: "shared" | "industry";
  topic?: string;
}

export interface ExamSection {
  id: string;
  title: string;
  sectionType: string;
  orderIndex: number;
  durationMinutes: number;
  composition: Composition[];
  instructions: string;
}

export interface ScoringSection {
  id: string;
  title: string;
  maxScore: number;
  minScore: number;
  types: string[];
  orderIndex: number;
}

export interface ExamTopic {
  topic: string;
  sectionType: string;
  count: number;
}

export interface ExamBlueprint {
  id: string;
  examType: ExamType;
  level: string | null;
  industryId: string | null;
  typeNumber: number;
  title: string;
  description: string;
  durationMinutes: number;
  config: {
    modes?: ExamMode[];
    scoringDisclaimer?: string;
    languageRequirement?: string;
    interface?: string;
    [key: string]: unknown;
  };
  scoring: {
    totalMax: number;
    passMark: number;
    estimated: boolean;
    officialFormat: boolean;
    sections: ScoringSection[];
  };
  sections: ExamSection[];
  topics: ExamTopic[];
  questionCount: number;
  industry: {
    id: string;
    name: string;
    name_ja: string;
    language_requirement: string;
  } | null;
  sourceUrl: string | null;
  sourceRevisedAt: string | null;
  version: number;
}

export interface Industry {
  id: string;
  name: string;
  nameJa: string;
  description: string;
  type1: boolean;
  type2: boolean;
  languageRequirement: string;
  languageNote: string | null;
  examReference: string;
  competencies: { id: string; name: string; topics: string[] }[];
  blueprintId: string;
  type2BlueprintId: string | null;
}

export interface ModeInfo {
  label: string;
  description: string;
  timed: boolean;
  strict: boolean;
  feedback: string;
  requiresSection?: boolean;
  requiresTopic?: boolean;
  minutes?: number;
  count?: number;
}

export interface Catalog {
  blueprints: {
    jlpt: ExamBlueprint[];
    jft: ExamBlueprint[];
    ssw: ExamBlueprint[];
  };
  industries: Industry[];
  modes: Record<ExamMode, ModeInfo>;
  activeAttempts: {
    id: string;
    blueprint_id: string;
    mode: string;
    started_at: number;
    expires_at: number | null;
    current_section_index: number;
  }[];
  dailyChallenge: {
    date: string;
    mode: "daily-challenge";
    label: string;
    count: number;
  };
  weeklyChallenge: {
    weekStart: string;
    mode: "weekly-challenge";
    label: string;
    count: number;
  };
  sourceRegistry: { name: string; url: string; retrievedAt: string }[];
  disclosure: string;
}

export interface Answer {
  optionIndex?: number;
  order?: number[];
}

export interface AttemptQuestion {
  attemptQuestionId: string;
  questionId: string;
  sectionId: string;
  orderIndex: number;
  questionType: "mcq" | "ordering" | "matching";
  topic: string;
  difficulty: string;
  prompt: string;
  options: { index: number; label: string }[];
  passage: {
    id: string;
    title: string;
    text: string;
    translation: string | null;
  } | null;
  audioScript: string | null;
  audioUrl: string | null;
  audioKind: string | null;
  imageUrl: string | null;
  source: string;
  flagged: boolean;
  answer: Answer | null;
}

export interface AttemptSection {
  id: string;
  title: string;
  sectionType: string;
  orderIndex: number;
  durationMinutes: number;
  startedAt: number | null;
  completedAt: number | null;
  questionCount: number;
  answeredCount: number;
  locked: boolean;
  deadline: number | null;
}

export interface Attempt {
  id: string;
  blueprintId: string;
  title?: string | null;
  examType?: ExamType | null;
  level?: string | null;
  mode: ExamMode;
  modeLabel: string;
  status: "active" | "submitted" | "expired" | "abandoned";
  startedAt: number;
  submittedAt: number | null;
  serverNow: number;
  deadline: number | null;
  remainingSeconds: number | null;
  currentSectionIndex: number;
  currentSectionId: string | null;
  strictSections: boolean;
  sectionTiming: boolean;
  feedback: string;
  allowReference: boolean;
  estimatedScoring: boolean;
  officialFormat: boolean;
  scoringDisclaimer: string;
  interface: string;
  audioReplays: number;
  transcriptPolicy: string;
  totalQuestions: number;
  answeredCount: number;
  flaggedCount: number;
  sections: AttemptSection[];
  questions: AttemptQuestion[];
  resultAvailable: boolean;
}

export interface ResultQuestion {
  questionId: string;
  attemptQuestionId: string;
  sectionId: string;
  questionType: string;
  sectionType: string;
  topic: string;
  difficulty: string;
  prompt: string;
  options: { index: number; label: string }[];
  passage: {
    id: string;
    title: string;
    text: string;
    translation: string | null;
  } | null;
  audioScript: string | null;
  audioUrl: string | null;
  audioKind: string | null;
  imageUrl: string | null;
  yourAnswer: string | string[] | null;
  correctAnswer: string | string[];
  correct: boolean;
  answered: boolean;
  explanation: string;
  source: string;
  aiExplanationAvailable: boolean;
}

export interface ScoringResult {
  id: string;
  title: string;
  correctCount: number;
  questionCount: number;
  score: number;
  maxScore: number;
  minScore: number;
  passed: boolean;
}

export interface TopicResult {
  topic: string;
  sectionType: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface ReadinessEvidence {
  readiness: number | null;
  evidenceCount: number;
  basis: string;
  sections: {
    id: string;
    title: string;
    readiness: number;
    latestPercent: number;
    minScore: number;
    maxScore: number;
  }[];
  topics: {
    topic: string;
    correct: number;
    total: number;
    accuracy: number;
  }[];
  weakTopics: { topic: string; accuracy: number; total: number }[];
  updatedAt: number;
}

export interface Achievement {
  key: string;
  title: string;
  description: string;
  earnedAt?: number;
}

export interface SswEligibility {
  languageRequirement: string;
  requiredJlptLevel: string;
  languageEvidence: {
    type: string;
    level: string | null;
    blueprintId: string;
    passed: boolean;
  } | null;
  languageQualified: boolean;
  skillsSimulationPassed: boolean;
  eligibleForSsw: boolean;
  status: string;
  disclaimer: string;
}

export interface ExamResult {
  attemptId: string;
  blueprintId: string;
  title: string;
  examType: ExamType;
  level: string | null;
  industryId: string | null;
  industry: { id: string; name: string; nameJa: string } | null;
  mode: ExamMode;
  modeLabel: string;
  startedAt: number;
  submittedAt: number;
  durationMs: number;
  status: string;
  totalScore: number;
  maxScore: number;
  passMark: number;
  passed: boolean;
  estimated: boolean;
  officialFormat: boolean;
  scoringDisclaimer: string;
  scoringSections: ScoringResult[];
  timedSections: ScoringResult[];
  topicBreakdown: TopicResult[];
  eligibility: SswEligibility | null;
  readiness: ReadinessEvidence | null;
  achievements: Achievement[];
  questions: ResultQuestion[];
  certificate: {
    kind: string;
    title: string;
    disclaimer: string;
  };
}

export interface AttemptHistoryItem {
  id: string;
  blueprintId: string;
  examType: ExamType;
  level: string | null;
  industryId: string | null;
  title: string;
  mode: ExamMode;
  modeLabel: string;
  status: string;
  startedAt: number;
  submittedAt: number | null;
  durationMs: number | null;
  totalScore: number | null;
  maxScore: number | null;
  passMark: number | null;
  passed: boolean | null;
  estimated: boolean | null;
  scoringSections: ScoringResult[];
}

export interface ExamAnalytics {
  attempts: number;
  passed: number;
  personalBest: {
    percent: number;
    score: number;
    maxScore: number;
    title: string;
    date: string;
  } | null;
  streak: number;
  topics: TopicResult[];
  sections: {
    section: string;
    correct: number;
    total: number;
    accuracy: number;
  }[];
  trend: { week: string; attempts: number; averagePercent: number }[];
  scoreHistory: {
    date: string;
    percent: number;
    score: number;
    maxScore: number;
    title: string;
    passed: boolean;
  }[];
  timeManagement: {
    answeredQuestions: number;
    measuredQuestions: number;
    averageQuestionMs: number;
    timedAttempts: number;
    averageAttemptMs: number;
  };
  readiness: {
    blueprintId: string;
    readiness: number;
    evidence: ReadinessEvidence | null;
    updatedAt: number;
  }[];
  achievements: Achievement[];
}

export interface StudyPlanTask {
  type: string;
  mode?: ExamMode;
  blueprintId?: string;
  sectionId?: string;
  topic?: string;
  label: string;
  minutes: number;
}

export interface StudyPlan {
  id: string;
  blueprintId: string;
  blueprintTitle: string;
  targetDate: string;
  minutesPerDay: number;
  createdAt: number;
  updatedAt: number;
  generatedAt: number;
  days: {
    date: string;
    phase: string;
    phaseLabel: string;
    minutes: number;
    tasks: StudyPlanTask[];
  }[];
  summary: {
    totalDays: number;
    phases: { key: string; share: number; label: string }[];
    weakTopics: string[];
    weakSections: string[];
    basis: string;
  };
}

export interface AdminQuestion {
  id: string;
  examType: ExamType;
  level: string | null;
  industryId: string | null;
  sectionType: string;
  topic: string;
  difficulty: string;
  questionType: string;
  prompt: string;
  options: string[];
  correctAnswer: string | string[];
  explanation: string;
  passageId: string | null;
  audioScript: string | null;
  audioUrl: string | null;
  audioKind: string | null;
  imageUrl: string | null;
  source: string;
  reviewStatus: string;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface AdminSummary {
  questions: Record<string, number>;
  approvedByExam: Record<string, number>;
  blueprints: number;
  passages: number;
  industries: number;
  attempts: number;
  submitted: number;
  audioScripts: number;
  recordings: number;
  quality: {
    duplicatePrompts: number;
    missingExplanations: number;
    listeningWithoutAudio: number;
    draftsAwaitingReview: number;
  };
  seed: { version: number; seeded_at: number } | null;
  audit: AuditEntry[];
}

export interface AuditEntry {
  id: number;
  actorUserId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: unknown;
  createdAt: number;
}

export interface AiExplanation {
  summary: string;
  why_correct: string;
  why_others: string[];
  grammar: string;
  vocabulary: string[];
  example: string;
  next_step: string;
}