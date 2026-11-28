import { create } from "zustand";
import type {
  DailySessionPlan,
  DailySessionSegment,
  JapaneseLearnerProfile,
  Level,
  SkillType,
} from "@gemini-japanese/types";

interface LearnerStoreState {
  profile: JapaneseLearnerProfile;
  hasCompletedOnboarding: boolean;
  dailyPlan: DailySessionPlan;
  recentTrends: Record<SkillType, "up" | "neutral" | "down">;

  setOnboardingData: (data: {
    level: Level;
    targetLevel?: Level;
    goals: string[];
    nativeLanguage: string;
    explanationLanguage: "English" | "Indonesian" | "Japanese";
  }) => void;

  setEstimatedJLPT: (level: Level) => void;
  updateSkillMastery: (skill: SkillType, delta: number) => void;
  recordStudySession: (minutes: number, xpGained: number) => void;
  addWeakPoint: (type: "grammar" | "vocabulary" | "kanji", item: string) => void;
  removeWeakPoint: (type: "grammar" | "vocabulary" | "kanji", item: string) => void;
  generateAdaptiveDailyPlan: () => DailySessionPlan;
}

const initialProfile: JapaneseLearnerProfile = {
  estimatedJLPT: "N5",
  targetJLPT: "N3",
  nativeLanguage: "English",
  explanationLanguage: "English",
  goals: ["JLPT", "Conversation"],
  vocabularyMastery: 0.35,
  kanjiMastery: 0.25,
  grammarMastery: 0.4,
  listeningMastery: 0.2,
  readingMastery: 0.3,
  speakingMastery: 0.15,
  weakGrammar: ["〜ながら", "助詞 (に/で/を)"],
  weakVocabulary: ["環境", "知らせる"],
  weakKanji: ["食", "試"],
  currentStreak: 3,
  totalStudyMinutes: 145,
  xp: 320,
};

function createAdaptivePlan(profile: JapaneseLearnerProfile): DailySessionPlan {
  const segments: DailySessionSegment[] = [
    { type: "srs_review", minutes: 5 },
  ];

  // If listening is weak (< 0.35), dedicate 10 minutes to listening
  if (profile.listeningMastery < 0.35) {
    segments.push({ type: "listening", minutes: 10 });
    segments.push({ type: "grammar", minutes: 5 });
  } else if (profile.grammarMastery < 0.35) {
    // If grammar is weak, allocate more time to grammar
    segments.push({ type: "grammar", minutes: 10 });
    segments.push({ type: "listening", minutes: 5 });
  } else {
    // Balanced 20-min session
    segments.push({ type: "grammar", minutes: 5 });
    segments.push({ type: "listening", minutes: 5 });
    segments.push({ type: "conversation", minutes: 5 });
  }

  const totalMinutes = segments.reduce((sum, s) => sum + s.minutes, 0);

  return {
    date: new Date().toISOString().split("T")[0],
    totalMinutes,
    segments,
  };
}

export const useLearnerStore = create<LearnerStoreState>((set, get) => ({
  profile: initialProfile,
  hasCompletedOnboarding: false,
  dailyPlan: createAdaptivePlan(initialProfile),
  recentTrends: {
    grammar: "up",
    vocabulary: "up",
    listening: "neutral",
    kanji: "up",
    reading: "neutral",
    speaking: "up",
  },

  setOnboardingData: (data) =>
    set((state) => {
      const updatedProfile: JapaneseLearnerProfile = {
        ...state.profile,
        estimatedJLPT: data.level,
        targetJLPT: data.targetLevel || "N3",
        goals: data.goals,
        nativeLanguage: data.nativeLanguage,
        explanationLanguage: data.explanationLanguage,
      };
      return {
        profile: updatedProfile,
        hasCompletedOnboarding: true,
        dailyPlan: createAdaptivePlan(updatedProfile),
      };
    }),

  setEstimatedJLPT: (level) =>
    set((state) => ({
      profile: { ...state.profile, estimatedJLPT: level },
    })),

  updateSkillMastery: (skill, delta) =>
    set((state) => {
      const field = `${skill}Mastery` as keyof JapaneseLearnerProfile;
      const current = (state.profile[field] as number) || 0;
      const nextScore = Math.max(0, Math.min(1, Math.round((current + delta) * 100) / 100));

      const updatedProfile = {
        ...state.profile,
        [field]: nextScore,
      };

      return {
        profile: updatedProfile,
        dailyPlan: createAdaptivePlan(updatedProfile),
      };
    }),

  recordStudySession: (minutes, xpGained) =>
    set((state) => ({
      profile: {
        ...state.profile,
        totalStudyMinutes: state.profile.totalStudyMinutes + minutes,
        xp: state.profile.xp + xpGained,
        currentStreak: state.profile.currentStreak + 1,
      },
    })),

  addWeakPoint: (type, item) =>
    set((state) => {
      const key =
        type === "grammar"
          ? "weakGrammar"
          : type === "vocabulary"
          ? "weakVocabulary"
          : "weakKanji";

      if (state.profile[key].includes(item)) return state;

      return {
        profile: {
          ...state.profile,
          [key]: [...state.profile[key], item],
        },
      };
    }),

  removeWeakPoint: (type, item) =>
    set((state) => {
      const key =
        type === "grammar"
          ? "weakGrammar"
          : type === "vocabulary"
          ? "weakVocabulary"
          : "weakKanji";

      return {
        profile: {
          ...state.profile,
          [key]: state.profile[key].filter((x) => x !== item),
        },
      };
    }),

  generateAdaptiveDailyPlan: () => {
    const plan = createAdaptivePlan(get().profile);
    set({ dailyPlan: plan });
    return plan;
  },
}));
