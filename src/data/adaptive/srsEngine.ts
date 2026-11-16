import type { Level } from "../curriculum";
import type { SkillType } from "./learnerModel";

export type SrsRating = "again" | "hard" | "good" | "easy";

export type SrsModality =
  | "recognition"
  | "production"
  | "sentence_completion"
  | "reading"
  | "listening";

export interface SrsCard {
  id: string; // concept or item ID
  conceptId: string;
  skill: SkillType;
  level: Level;
  modalitiesTested: SrsModality[];
  intervalDays: number;
  easeFactor: number; // typically 1.3 to 3.0
  repetitions: number;
  dueAt: number; // timestamp
  lastReviewedAt: number;
  lapses: number;
}

export interface SrsScheduleResult {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  dueAt: number;
  lapses: number;
}

/**
 * SuperMemo SM-2 algorithm customized for concept-level language mastery.
 */
export function calculateNextReview(
  card: SrsCard,
  rating: SrsRating,
  modality: SrsModality = "recognition",
  now: number = Date.now(),
): SrsScheduleResult {
  if (!card.modalitiesTested.includes(modality)) {
    card.modalitiesTested.push(modality);
  }
  let { intervalDays, easeFactor, repetitions, lapses } = card;

  switch (rating) {
    case "again": {
      // Failed recall - reset streak
      repetitions = 0;
      intervalDays = 0.01; // ~15 minutes
      easeFactor = Math.max(1.3, easeFactor - 0.2);
      lapses += 1;
      break;
    }
    case "hard": {
      // Successful but with high effort
      repetitions = repetitions > 0 ? repetitions + 1 : 1;
      intervalDays = repetitions === 1 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
      easeFactor = Math.max(1.3, easeFactor - 0.15);
      break;
    }
    case "good": {
      // Standard successful recall
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 3;
      } else {
        intervalDays = Math.round(intervalDays * easeFactor);
      }
      repetitions += 1;
      break;
    }
    case "easy": {
      // Very easy recall
      if (repetitions === 0) {
        intervalDays = 3;
      } else if (repetitions === 1) {
        intervalDays = 7;
      } else {
        intervalDays = Math.round(intervalDays * easeFactor * 1.3);
      }
      repetitions += 1;
      easeFactor = Math.min(3.0, easeFactor + 0.15);
      break;
    }
  }

  // Progressive milestone intervals cap
  // 1d -> 3d -> 7d -> 14d -> 30d -> 60d -> 120d
  const maxIntervalDays = 180;
  intervalDays = Math.min(maxIntervalDays, intervalDays);

  const dueAt = now + Math.round(intervalDays * 24 * 60 * 60 * 1000);

  return {
    intervalDays,
    easeFactor: Math.round(easeFactor * 100) / 100,
    repetitions,
    dueAt,
    lapses,
  };
}

export function createNewSrsCard(
  conceptId: string,
  skill: SkillType,
  level: Level,
  now: number = Date.now(),
): SrsCard {
  return {
    id: `srs-${conceptId}`,
    conceptId,
    skill,
    level,
    modalitiesTested: [],
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    dueAt: now,
    lastReviewedAt: now,
    lapses: 0,
  };
}

export function filterDueCards(cards: SrsCard[], now: number = Date.now()): SrsCard[] {
  return cards
    .filter((card) => card.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

export function getUpcomingReviewSchedule(
  cards: SrsCard[],
  now: number = Date.now(),
): { today: number; tomorrow: number; thisWeek: number; later: number } {
  const oneDay = 24 * 60 * 60 * 1000;
  const endOfToday = now + oneDay;
  const endOfTomorrow = now + 2 * oneDay;
  const endOfWeek = now + 7 * oneDay;

  let today = 0;
  let tomorrow = 0;
  let thisWeek = 0;
  let later = 0;

  for (const card of cards) {
    if (card.dueAt <= endOfToday) today++;
    else if (card.dueAt <= endOfTomorrow) tomorrow++;
    else if (card.dueAt <= endOfWeek) thisWeek++;
    else later++;
  }

  return { today, tomorrow, thisWeek, later };
}
