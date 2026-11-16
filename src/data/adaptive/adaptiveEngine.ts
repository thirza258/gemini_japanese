import { getContentGraph, type ConceptNode } from "./contentGraph";
import {
  recordConceptAttempt,
  type LearnerProfile,
  type SkillType,
} from "./learnerModel";
import {
  inferErrorType,
  type LearnerErrorRecord,
} from "./errorTaxonomy";
import { calculateNextReview, createNewSrsCard, type SrsCard } from "./srsEngine";
import type { Level } from "../curriculum";
import type { CourseQuestion } from "../courses";

export interface AdaptiveQuestion {
  id: string;
  conceptId: string;
  conceptTitle: string;
  skill: SkillType;
  level: Level;
  subskill: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  translation?: string;
  audio?: string;
  // BKT mastery before answering
  currentPL: number;
  reasonForSelection: "weakness_remediation" | "srs_due" | "zone_of_proximal_development" | "new_concept" | "mastery_retention";
}

export interface AdaptiveEvaluationResult {
  isCorrect: boolean;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  errorRecord?: LearnerErrorRecord;
  oldPL: number;
  newPL: number;
  plDelta: number;
  updatedProfile: LearnerProfile;
  srsCard: SrsCard;
  relatedConceptIds: string[];
}

/**
 * Gathers candidate questions with their concept associations.
 */
function gatherCandidateQuestions(
  targetLevel?: Level,
  preferredSkill?: SkillType,
): { concept: ConceptNode; question: CourseQuestion }[] {
  const graph = getContentGraph();
  const candidates: { concept: ConceptNode; question: CourseQuestion }[] = [];

  for (const concept of graph.values()) {
    if (targetLevel && concept.level !== targetLevel) continue;
    if (preferredSkill && concept.skill !== preferredSkill) continue;

    for (const question of concept.questions) {
      if (question.options.length >= 2) {
        candidates.push({ concept, question });
      }
    }
  }

  return candidates;
}

/**
 * Selects the next optimal question for the learner based on:
 * - Identified weaknesses
 * - Due spaced repetition reviews
 * - Zone of proximal development (BKT mastery 0.3 - 0.7)
 * - Target level progression
 */
export function selectAdaptiveQuestion(
  profile: LearnerProfile,
  options?: {
    targetLevel?: Level;
    preferredSkill?: SkillType;
    now?: number;
  },
): AdaptiveQuestion | null {
  const now = options?.now || Date.now();
  const effectiveLevel = options?.targetLevel || profile.overallLevel || "N5";
  const candidates = gatherCandidateQuestions(effectiveLevel, options?.preferredSkill);

  if (candidates.length === 0) {
    // Fallback without level restriction
    const broadCandidates = gatherCandidateQuestions(undefined, options?.preferredSkill);
    if (broadCandidates.length === 0) return null;
    candidates.push(...broadCandidates);
  }

  const weaknessConceptIds = new Set(profile.weaknesses.map((w) => w.concept));

  // Score each candidate
  interface ScoredCandidate {
    concept: ConceptNode;
    question: CourseQuestion;
    score: number;
    reason: AdaptiveQuestion["reasonForSelection"];
    currentPL: number;
  }

  const scored: ScoredCandidate[] = [];

  for (const { concept, question } of candidates) {
    const conceptData = profile.concepts[concept.id];
    const currentPL = conceptData ? conceptData.pL : 0.25;
    const isDue = conceptData ? conceptData.dueAt <= now : false;
    const isWeakness = weaknessConceptIds.has(concept.id) || (conceptData && currentPL < 0.4 && conceptData.attempts >= 1);

    let score = 10;
    let reason: AdaptiveQuestion["reasonForSelection"] = "new_concept";

    if (isWeakness) {
      // 60% priority on active weaknesses
      score = 60 + Math.random() * 20;
      reason = "weakness_remediation";
    } else if (isDue) {
      // 25% priority on due SRS reviews
      score = 45 + Math.random() * 15;
      reason = "srs_due";
    } else if (currentPL >= 0.3 && currentPL <= 0.7) {
      // Zone of proximal development (ZPD)
      score = 35 + Math.random() * 15;
      reason = "zone_of_proximal_development";
    } else if (!conceptData) {
      // New unencountered concept
      score = 25 + Math.random() * 10;
      reason = "new_concept";
    } else {
      // Mastered concept review
      score = 5 + Math.random() * 10;
      reason = "mastery_retention";
    }

    scored.push({
      concept,
      question,
      score,
      reason,
      currentPL,
    });
  }

  // Sort by score descending and choose from top candidates
  scored.sort((a, b) => b.score - a.score);
  const topWindow = scored.slice(0, Math.min(8, scored.length));
  const chosen = topWindow[Math.floor(Math.random() * topWindow.length)];

  // Shuffle options so answer isn't predictably first
  const shuffledOptions = [...chosen.question.options];
  for (let i = shuffledOptions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
  }

  return {
    id: chosen.question.id,
    conceptId: chosen.concept.id,
    conceptTitle: chosen.concept.title,
    skill: chosen.concept.skill,
    level: chosen.concept.level,
    subskill: chosen.concept.subskill,
    prompt: chosen.question.prompt,
    options: shuffledOptions,
    answer: chosen.question.answer,
    explanation: chosen.question.explanation,
    translation: chosen.question.translation,
    audio: chosen.question.audio,
    currentPL: chosen.currentPL,
    reasonForSelection: chosen.reason,
  };
}

/**
 * Evaluates an adaptive question answer, executes BKT updates,
 * computes SRS intervals, applies error taxonomy, and returns updated profile.
 */
export function evaluateAdaptiveAnswer(
  profile: LearnerProfile,
  question: AdaptiveQuestion,
  userAnswer: string,
  now: number = Date.now(),
): AdaptiveEvaluationResult {
  const isCorrect = userAnswer.trim() === question.answer.trim();
  const oldPL = profile.concepts[question.conceptId]?.pL ?? 0.25;

  let errorRecord: LearnerErrorRecord | undefined;
  if (!isCorrect) {
    const inferredError = inferErrorType({
      skill: question.skill,
      concept: question.conceptId,
      subskill: question.subskill,
      questionPrompt: question.prompt,
      correctAnswer: question.answer,
      userAnswer,
    });

    errorRecord = {
      id: `err-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      skill: question.skill,
      level: question.level,
      concept: question.conceptId,
      subskill: question.subskill,
      errorType: inferredError,
      severity: "medium",
      userAnswer,
      correctAnswer: question.answer,
      context: question.prompt,
    };
  }

  // Update learner profile via BKT & skill tracker
  const updatedProfile = recordConceptAttempt(profile, {
    conceptId: question.conceptId,
    skill: question.skill,
    level: question.level,
    subskill: question.subskill,
    isCorrect,
    now,
  });

  const newPL = updatedProfile.concepts[question.conceptId].pL;
  const plDelta = Math.round((newPL - oldPL) * 100) / 100;

  // Update SRS card
  const srsCard = createNewSrsCard(question.conceptId, question.skill, question.level, now);
  const srsResult = calculateNextReview(
    srsCard,
    isCorrect ? (newPL > 0.8 ? "easy" : "good") : "again",
    "recognition",
    now,
  );
  srsCard.intervalDays = srsResult.intervalDays;
  srsCard.easeFactor = srsResult.easeFactor;
  srsCard.repetitions = srsResult.repetitions;
  srsCard.dueAt = srsResult.dueAt;
  srsCard.lastReviewedAt = now;

  const graph = getContentGraph();
  const conceptNode = graph.get(question.conceptId);
  const relatedConceptIds = conceptNode ? conceptNode.relatedConceptIds : [];

  return {
    isCorrect,
    userAnswer,
    correctAnswer: question.answer,
    explanation: question.explanation,
    errorRecord,
    oldPL,
    newPL,
    plDelta,
    updatedProfile,
    srsCard,
    relatedConceptIds,
  };
}
