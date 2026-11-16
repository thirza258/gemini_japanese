import type { Level } from "../curriculum";
import { LEVELS } from "../curriculum";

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

export const SKILL_LABELS: Record<SkillType, string> = {
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  kanji: "Kanji",
  reading: "Reading",
  listening: "Listening",
  speaking: "Speaking",
};

export interface SkillMastery {
  score: number; // 0.0 to 1.0 (mastery probability/percentage)
  level: Level; // Estimated level for this skill
  attempts: number;
  correct: number;
  subskills: Record<string, number>; // subskill name -> 0.0 to 1.0
}

export interface JlptMastery {
  level: Level;
  mastery: number; // 0.0 to 1.0
  status: "not_started" | "learning" | "mastered"; // >= 0.8 is mastered
  attempts: number;
  correct: number;
}

export interface ConceptMastery {
  conceptId: string;
  skill: SkillType;
  level: Level;
  subskill?: string;
  pL: number; // Bayesian Knowledge Tracing mastery probability (0.01 to 0.99)
  attempts: number;
  correct: number;
  lastAttemptAt: number;
  // SRS properties
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  repetitions: number;
}

export interface IdentifiedWeakness {
  id: string;
  skill: SkillType;
  level: Level;
  concept: string;
  errorRate: number; // 0.0 to 1.0
  attempts: number;
  summary: string;
  priority: "high" | "medium" | "low";
}

export interface RecommendedActivity {
  id: string;
  title: string;
  skill: SkillType;
  level: Level;
  conceptId?: string;
  description: string;
  count: number;
  actionType: "adaptive_practice" | "tutor_explain" | "sentence_production" | "reading" | "srs_review";
}

export interface LearnerProfile {
  version: 1;
  updatedAt: number;
  overallLevel: Level;
  overallScore: number; // 0.0 to 1.0
  skills: Record<SkillType, SkillMastery>;
  jlpt: Record<Level, JlptMastery>;
  concepts: Record<string, ConceptMastery>;
  weaknesses: IdentifiedWeakness[];
  recommendations: RecommendedActivity[];
}

/**
 * Standard Bayesian Knowledge Tracing (BKT) update rule.
 *
 * Parameters:
 *  - pL: Current mastery probability P(L_t)
 *  - isCorrect: Whether the student answered correctly
 *  - pT: Probability of transition / learning from an attempt (default: 0.12)
 *  - pG: Guess probability (default: 0.25 for 4 options)
 *  - pS: Slip probability (default: 0.10)
 */
export function updateBKT(
  pL: number,
  isCorrect: boolean,
  pT = 0.12,
  pG = 0.25,
  pS = 0.10,
): number {
  const boundedPL = Math.max(0.01, Math.min(0.99, pL));
  let pLGivenObs: number;

  if (isCorrect) {
    const num = boundedPL * (1 - pS);
    const denom = num + (1 - boundedPL) * pG;
    pLGivenObs = denom > 0 ? num / denom : boundedPL;
  } else {
    const num = boundedPL * pS;
    const denom = num + (1 - boundedPL) * (1 - pG);
    pLGivenObs = denom > 0 ? num / denom : boundedPL;
  }

  // Next mastery probability accounting for learning transition
  const nextPL = pLGivenObs + (1 - pLGivenObs) * pT;
  return Math.round(Math.max(0.02, Math.min(0.98, nextPL)) * 100) / 100;
}

export function defaultSubskills(skill: SkillType): Record<string, number> {
  switch (skill) {
    case "grammar":
      return {
        particles: 0.2,
        verb_conjugation: 0.2,
        adjective_conjugation: 0.2,
        tense: 0.2,
        conditionals: 0.1,
        passive: 0.1,
        causative: 0.1,
        relative_clause: 0.1,
        keigo: 0.05,
      };
    case "vocabulary":
      return {
        recognition: 0.25,
        recall: 0.15,
        collocation: 0.1,
        counter_words: 0.1,
      };
    case "kanji":
      return {
        recognition: 0.25,
        production: 0.15,
        onyomi: 0.2,
        kunyomi: 0.2,
      };
    case "reading":
      return {
        main_idea: 0.2,
        detail: 0.2,
        inference: 0.15,
        vocabulary: 0.2,
      };
    case "listening":
      return {
        comprehension: 0.2,
        speed: 0.15,
        detail: 0.2,
      };
    case "speaking":
      return {
        pronunciation: 0.2,
        fluency: 0.15,
        grammar_accuracy: 0.2,
      };
  }
}

export function createInitialLearnerProfile(baselineLevel: Level = "N5"): LearnerProfile {
  const skills = {} as Record<SkillType, SkillMastery>;
  for (const skill of SKILL_TYPES) {
    skills[skill] = {
      score: 0.2,
      level: baselineLevel,
      attempts: 0,
      correct: 0,
      subskills: defaultSubskills(skill),
    };
  }

  const jlpt = {} as Record<Level, JlptMastery>;
  for (const lvl of LEVELS) {
    jlpt[lvl] = {
      level: lvl,
      mastery: lvl === "N5" ? 0.35 : 0.05,
      status: "learning",
      attempts: 0,
      correct: 0,
    };
  }

  return {
    version: 1,
    updatedAt: Date.now(),
    overallLevel: baselineLevel,
    overallScore: 0.25,
    skills,
    jlpt,
    concepts: {},
    weaknesses: [],
    recommendations: [
      {
        id: "rec-init-grammar",
        title: "Foundation Grammar & Particles",
        skill: "grammar",
        level: baselineLevel,
        description: "Practice foundational Japanese sentence structure and particles.",
        count: 10,
        actionType: "adaptive_practice",
      },
      {
        id: "rec-init-vocab",
        title: "Core Vocabulary Recall",
        skill: "vocabulary",
        level: baselineLevel,
        description: "Reinforce high-frequency vocabulary recognition.",
        count: 10,
        actionType: "adaptive_practice",
      },
      {
        id: "rec-init-kanji",
        title: "Essential Kanji Recognition",
        skill: "kanji",
        level: baselineLevel,
        description: "Review essential kanji readings and radicals.",
        count: 5,
        actionType: "adaptive_practice",
      },
    ],
  };
}

/**
 * Recalculates estimated overall JLPT level from multidimensional skill scores.
 */
export function calculateEstimatedJlptLevel(skills: Record<SkillType, SkillMastery>): {
  level: Level;
  score: number;
} {
  const skillScores = Object.values(skills).map((s) => s.score);
  const avgScore = skillScores.reduce((a, b) => a + b, 0) / (skillScores.length || 1);

  let level: Level = "N5";
  if (avgScore >= 0.85) level = "N1";
  else if (avgScore >= 0.7) level = "N2";
  else if (avgScore >= 0.52) level = "N3";
  else if (avgScore >= 0.35) level = "N4";
  else level = "N5";

  return { level, score: Math.round(avgScore * 100) / 100 };
}

/**
 * Updates a LearnerProfile in response to a practice attempt.
 */
export function recordConceptAttempt(
  profile: LearnerProfile,
  params: {
    conceptId: string;
    skill: SkillType;
    level: Level;
    subskill?: string;
    isCorrect: boolean;
    now?: number;
  },
): LearnerProfile {
  const now = params.now || Date.now();
  const existingConcept = profile.concepts[params.conceptId] || {
    conceptId: params.conceptId,
    skill: params.skill,
    level: params.level,
    subskill: params.subskill,
    pL: 0.25,
    attempts: 0,
    correct: 0,
    lastAttemptAt: now,
    intervalDays: 1,
    easeFactor: 2.5,
    dueAt: now,
    repetitions: 0,
  };

  const newPL = updateBKT(existingConcept.pL, params.isCorrect);
  const attempts = existingConcept.attempts + 1;
  const correct = existingConcept.correct + (params.isCorrect ? 1 : 0);

  // SRS interval update
  let intervalDays = existingConcept.intervalDays;
  let easeFactor = existingConcept.easeFactor;
  let repetitions = existingConcept.repetitions;

  if (params.isCorrect) {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions++;
  } else {
    intervalDays = 1;
    repetitions = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  }

  const dueAt = now + intervalDays * 24 * 60 * 60 * 1000;

  const updatedConcepts = {
    ...profile.concepts,
    [params.conceptId]: {
      ...existingConcept,
      pL: newPL,
      attempts,
      correct,
      lastAttemptAt: now,
      intervalDays,
      easeFactor,
      dueAt,
      repetitions,
    },
  };

  // Update Skill Mastery
  const currentSkill = profile.skills[params.skill];
  const skillAttempts = currentSkill.attempts + 1;
  const skillCorrect = currentSkill.correct + (params.isCorrect ? 1 : 0);
  const skillAccuracy = skillAttempts > 0 ? skillCorrect / skillAttempts : 0.2;
  const skillScore = Math.round((currentSkill.score * 0.85 + skillAccuracy * 0.15) * 100) / 100;

  const updatedSubskills = { ...currentSkill.subskills };
  if (params.subskill) {
    const prevSub = updatedSubskills[params.subskill] ?? 0.2;
    const subDelta = params.isCorrect ? 0.08 : -0.06;
    updatedSubskills[params.subskill] = Math.max(0.05, Math.min(0.98, Math.round((prevSub + subDelta) * 100) / 100));
  }

  // Estimated skill JLPT level
  let skillLevel: Level = "N5";
  if (skillScore >= 0.85) skillLevel = "N1";
  else if (skillScore >= 0.7) skillLevel = "N2";
  else if (skillScore >= 0.52) skillLevel = "N3";
  else if (skillScore >= 0.35) skillLevel = "N4";

  const updatedSkills = {
    ...profile.skills,
    [params.skill]: {
      ...currentSkill,
      attempts: skillAttempts,
      correct: skillCorrect,
      score: skillScore,
      level: skillLevel,
      subskills: updatedSubskills,
    },
  };

  // Update JLPT Level Mastery
  const currentJlpt = profile.jlpt[params.level];
  const jlptAttempts = currentJlpt.attempts + 1;
  const jlptCorrect = currentJlpt.correct + (params.isCorrect ? 1 : 0);
  const jlptScore = Math.round((jlptCorrect / (jlptAttempts || 1)) * 100) / 100;

  const updatedJlpt = {
    ...profile.jlpt,
    [params.level]: {
      ...currentJlpt,
      attempts: jlptAttempts,
      correct: jlptCorrect,
      mastery: jlptScore,
      status: (jlptScore >= 0.8 && jlptAttempts >= 10 ? "mastered" : "learning") as JlptMastery["status"],
    },
  };

  const { level: overallLevel, score: overallScore } = calculateEstimatedJlptLevel(updatedSkills);

  // Discover weaknesses
  const weaknesses: IdentifiedWeakness[] = [];
  for (const [id, concept] of Object.entries(updatedConcepts)) {
    if (concept.attempts >= 2) {
      const errorRate = 1 - concept.correct / concept.attempts;
      if (errorRate >= 0.45 || concept.pL < 0.45) {
        weaknesses.push({
          id: `weakness-${id}`,
          skill: concept.skill,
          level: concept.level,
          concept: id,
          errorRate: Math.round(errorRate * 100) / 100,
          attempts: concept.attempts,
          summary: `${concept.level} ${concept.skill}: ${concept.subskill || id}`,
          priority: errorRate >= 0.65 ? "high" : "medium",
        });
      }
    }
  }
  weaknesses.sort((a, b) => b.errorRate - a.errorRate);

  // Build dynamic recommendations based on weaknesses and gaps
  const recommendations: RecommendedActivity[] = [];
  if (weaknesses.length > 0) {
    const topWeak = weaknesses[0];
    recommendations.push({
      id: `rec-weak-${topWeak.concept}`,
      title: `Remediate ${topWeak.summary}`,
      skill: topWeak.skill,
      level: topWeak.level,
      conceptId: topWeak.concept,
      description: `Target your ${topWeak.summary} weakness with tailored practice.`,
      count: 10,
      actionType: "adaptive_practice",
    });
  }

  // Look for due SRS items
  const dueItems = Object.values(updatedConcepts).filter((c) => c.dueAt <= now);
  if (dueItems.length > 0) {
    recommendations.push({
      id: "rec-srs-due",
      title: `Spaced Repetition Review (${dueItems.length} due)`,
      skill: dueItems[0].skill,
      level: dueItems[0].level,
      description: `Review ${dueItems.length} scheduled concepts to reinforce long-term memory.`,
      count: Math.min(15, dueItems.length),
      actionType: "srs_review",
    });
  }

  // Sentence production / active learning recommendation
  recommendations.push({
    id: "rec-production-active",
    title: `${overallLevel} Active Sentence Production`,
    skill: "speaking",
    level: overallLevel,
    description: "Write or speak original Japanese sentences to test active recall.",
    count: 5,
    actionType: "sentence_production",
  });

  return {
    version: 1,
    updatedAt: now,
    overallLevel,
    overallScore,
    skills: updatedSkills,
    jlpt: updatedJlpt,
    concepts: updatedConcepts,
    weaknesses: weaknesses.slice(0, 8),
    recommendations: recommendations.slice(0, 4),
  };
}
