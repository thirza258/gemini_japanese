import type { Level } from "../curriculum";
import type { LearnerProfile, SkillType } from "./learnerModel";

export type LearningGoalType =
  | "jlpt_n5"
  | "jlpt_n4"
  | "jlpt_n3"
  | "jlpt_n2"
  | "jlpt_n1"
  | "conversational"
  | "travel"
  | "business";

export const GOAL_DETAILS: Record<
  LearningGoalType,
  {
    title: string;
    description: string;
    targetLevel: Level;
    skillRequirements: Record<SkillType, number>; // target score 0..1
  }
> = {
  jlpt_n5: {
    title: "Pass JLPT N5",
    description: "Master kana, 100 essential kanji, and basic grammar for daily routines.",
    targetLevel: "N5",
    skillRequirements: {
      grammar: 0.75,
      vocabulary: 0.75,
      kanji: 0.75,
      reading: 0.70,
      listening: 0.70,
      speaking: 0.50,
    },
  },
  jlpt_n4: {
    title: "Pass JLPT N4",
    description: "Express daily events, ask for assistance, and handle everyday Japanese conversations.",
    targetLevel: "N4",
    skillRequirements: {
      grammar: 0.78,
      vocabulary: 0.78,
      kanji: 0.75,
      reading: 0.72,
      listening: 0.72,
      speaking: 0.55,
    },
  },
  jlpt_n3: {
    title: "Pass JLPT N3",
    description: "Bridge between beginner and advanced Japanese; connect ideas, follow articles and viewpoints.",
    targetLevel: "N3",
    skillRequirements: {
      grammar: 0.80,
      vocabulary: 0.80,
      kanji: 0.78,
      reading: 0.75,
      listening: 0.75,
      speaking: 0.60,
    },
  },
  jlpt_n2: {
    title: "Pass JLPT N2",
    description: "Understand complex written texts, newspapers, formal notices, and natural conversation.",
    targetLevel: "N2",
    skillRequirements: {
      grammar: 0.82,
      vocabulary: 0.82,
      kanji: 0.80,
      reading: 0.80,
      listening: 0.78,
      speaking: 0.65,
    },
  },
  jlpt_n1: {
    title: "Pass JLPT N1",
    description: "Full professional Japanese proficiency across nuanced texts, critical articles, and high-speed audio.",
    targetLevel: "N1",
    skillRequirements: {
      grammar: 0.88,
      vocabulary: 0.88,
      kanji: 0.85,
      reading: 0.85,
      listening: 0.82,
      speaking: 0.70,
    },
  },
  conversational: {
    title: "Conversational Fluency",
    description: "Prioritize spontaneous speaking, listening comprehension, and practical vocabulary.",
    targetLevel: "N3",
    skillRequirements: {
      grammar: 0.70,
      vocabulary: 0.75,
      kanji: 0.50,
      reading: 0.60,
      listening: 0.85,
      speaking: 0.85,
    },
  },
  travel: {
    title: "Travel & Practical Japanese",
    description: "Learn situational Japanese for dining, transport, hotels, shopping, and emergencies.",
    targetLevel: "N4",
    skillRequirements: {
      grammar: 0.65,
      vocabulary: 0.70,
      kanji: 0.40,
      reading: 0.60,
      listening: 0.80,
      speaking: 0.75,
    },
  },
  business: {
    title: "Business Japanese & Keigo",
    description: "Formal honorifics, business correspondence, workplace meetings, and professional etiquette.",
    targetLevel: "N2",
    skillRequirements: {
      grammar: 0.85,
      vocabulary: 0.85,
      kanji: 0.80,
      reading: 0.85,
      listening: 0.80,
      speaking: 0.80,
    },
  },
};

export interface SkillGap {
  skill: SkillType;
  currentScore: number;
  targetScore: number;
  gap: number; // positive = needs improvement
  status: "ready" | "in_progress" | "critical_gap";
}

export interface DayPlan {
  dayName: string;
  focus: string;
  tasks: {
    title: string;
    description: string;
    count: number;
    activityType: "grammar" | "vocabulary" | "kanji" | "reading" | "listening" | "srs" | "production" | "review";
  }[];
  estimatedMinutes: number;
}

export interface StudyPlan {
  goal: LearningGoalType;
  targetDate: string; // YYYY-MM-DD
  daysRemaining: number;
  currentEstimatedLevel: Level;
  gaps: SkillGap[];
  weeklySchedule: DayPlan[];
}

export function generateStudyPlan(
  profile: LearnerProfile,
  goal: LearningGoalType = "jlpt_n3",
  targetDate: string = "2026-12-06",
): StudyPlan {
  const goalConfig = GOAL_DETAILS[goal];
  const targetTime = new Date(targetDate).getTime();
  const now = Date.now();
  const daysRemaining = Math.max(1, Math.round((targetTime - now) / (1000 * 60 * 60 * 24)));

  // Calculate gaps for each skill
  const gaps: SkillGap[] = [];
  for (const [skill, reqScore] of Object.entries(goalConfig.skillRequirements) as [SkillType, number][]) {
    const currentScore = profile.skills[skill]?.score ?? 0.2;
    const gap = Math.round((reqScore - currentScore) * 100) / 100;
    let status: SkillGap["status"] = "ready";
    if (gap > 0.3) status = "critical_gap";
    else if (gap > 0) status = "in_progress";

    gaps.push({
      skill,
      currentScore,
      targetScore: reqScore,
      gap: Math.max(0, gap),
      status,
    });
  }

  // Sort by biggest gap first
  gaps.sort((a, b) => b.gap - a.gap);

  const targetLvl = goalConfig.targetLevel;

  // Generate 7-day schedule
  const weeklySchedule: DayPlan[] = [
    {
      dayName: "Monday",
      focus: `${targetLvl} Grammar & SRS`,
      estimatedMinutes: 25,
      tasks: [
        {
          title: `${targetLvl} Grammar Practice`,
          description: "Target key sentence structures and connective particles.",
          count: 10,
          activityType: "grammar",
        },
        {
          title: "SRS Vocabulary Review",
          description: "Clear due flashcards to retain vocabulary.",
          count: 15,
          activityType: "srs",
        },
      ],
    },
    {
      dayName: "Tuesday",
      focus: `${targetLvl} Reading & Recall`,
      estimatedMinutes: 30,
      tasks: [
        {
          title: `${targetLvl} Reading Comprehension`,
          description: "Read contextual passages for main ideas and nuance.",
          count: 2,
          activityType: "reading",
        },
        {
          title: "Vocabulary Recall Drills",
          description: "Active word recall and collocation practice.",
          count: 15,
          activityType: "vocabulary",
        },
      ],
    },
    {
      dayName: "Wednesday",
      focus: "Listening & Grammar Checkpoint",
      estimatedMinutes: 20,
      tasks: [
        {
          title: `${targetLvl} Listening Practice`,
          description: "Follow conversational Japanese at natural tempo.",
          count: 5,
          activityType: "listening",
        },
        {
          title: "Grammar Reinforcement",
          description: "Focus on previously missed grammar points.",
          count: 8,
          activityType: "grammar",
        },
      ],
    },
    {
      dayName: "Thursday",
      focus: "Sentence Production & Kanji",
      estimatedMinutes: 25,
      tasks: [
        {
          title: "AI Sentence Production",
          description: "Translate English prompts into natural Japanese.",
          count: 5,
          activityType: "production",
        },
        {
          title: `${targetLvl} Kanji Radical & Readings`,
          description: "Kanji builder & on'yomi/kun'yomi flashcards.",
          count: 10,
          activityType: "kanji",
        },
      ],
    },
    {
      dayName: "Friday",
      focus: "Weakness Remediation Drill",
      estimatedMinutes: 25,
      tasks: [
        {
          title: "Targeted Weakness Remediation",
          description: "Adaptive question engine prioritizes your identified error taxonomy.",
          count: 12,
          activityType: "review",
        },
      ],
    },
    {
      dayName: "Saturday",
      focus: "Mock Checkpoint Quiz",
      estimatedMinutes: 30,
      tasks: [
        {
          title: `${targetLvl} Full Course Checkpoint`,
          description: "Complete an untimed checkpoint covering all 6 activities.",
          count: 15,
          activityType: "review",
        },
      ],
    },
    {
      dayName: "Sunday",
      focus: "Light Review & Rest",
      estimatedMinutes: 15,
      tasks: [
        {
          title: "Spaced Repetition Queue",
          description: "Keep your daily streak alive with a light review session.",
          count: 10,
          activityType: "srs",
        },
      ],
    },
  ];

  return {
    goal,
    targetDate,
    daysRemaining,
    currentEstimatedLevel: profile.overallLevel,
    gaps,
    weeklySchedule,
  };
}
