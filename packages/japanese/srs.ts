import type {
  SrsCard,
  SrsRating,
  SrsModality,
  SrsScheduleResult,
  VocabularyMastery,
} from "@gemini-japanese/types";

/**
 * SuperMemo SM-2 algorithm customized for Japanese language concepts.
 */
export function calculateNextReview(
  card: SrsCard,
  rating: SrsRating,
  modality: SrsModality = "recognition",
  now: number = Date.now()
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
      repetitions = repetitions > 0 ? repetitions + 1 : 1;
      intervalDays =
        repetitions === 1 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
      easeFactor = Math.max(1.3, easeFactor - 0.15);
      break;
    }
    case "good": {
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

/**
 * Prioritizes the study review queue in accordance with PRD:
 * 1. Failed items (lapses > 0 and low repetitions)
 * 2. Weak items (easeFactor < 2.0 or low mastery)
 * 3. Due reviews (dueAt <= now)
 * 4. New items (repetitions === 0)
 */
export function sortSrsQueue(cards: SrsCard[], now: number = Date.now()): SrsCard[] {
  return [...cards].sort((a, b) => {
    const aDue = a.dueAt <= now;
    const bDue = b.dueAt <= now;

    // Both due or both not due
    if (aDue && !bDue) return -1;
    if (!aDue && bDue) return 1;

    // 1. Failed items first
    const aFailed = a.lapses > 0 && a.repetitions === 0;
    const bFailed = b.lapses > 0 && b.repetitions === 0;
    if (aFailed && !bFailed) return -1;
    if (!aFailed && bFailed) return 1;

    // 2. Weak items next (lower ease factor)
    if (Math.abs(a.easeFactor - b.easeFactor) > 0.1) {
      return a.easeFactor - b.easeFactor;
    }

    // 3. Due dates (earliest due first)
    if (a.dueAt !== b.dueAt) {
      return a.dueAt - b.dueAt;
    }

    // 4. New items
    return a.repetitions - b.repetitions;
  });
}

/**
 * Updates 4-dimensional mastery for a vocabulary item based on exercise modality.
 */
export function updateVocabularyMastery(
  current: VocabularyMastery,
  modality: "meaning" | "reading" | "listening" | "production",
  success: boolean
): VocabularyMastery {
  const delta = success ? 0.15 : -0.2;
  const next = { ...current };
  next[modality] = Math.max(0, Math.min(1, Math.round((next[modality] + delta) * 100) / 100));
  return next;
}
