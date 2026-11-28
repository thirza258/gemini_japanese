import { create } from "zustand";
import type {
  SrsCard,
  SrsModality,
  SrsRating,
} from "@gemini-japanese/types";
import { calculateNextReview, sortSrsQueue } from "@gemini-japanese/japanese";

const SAMPLE_INITIAL_CARDS: SrsCard[] = [
  {
    id: "srs-shoku",
    conceptId: "kanji-shoku",
    skill: "kanji",
    level: "N5",
    modalitiesTested: ["recognition"],
    intervalDays: 0,
    easeFactor: 2.1,
    repetitions: 1,
    lapses: 1,
    dueAt: Date.now() - 3600_000, // Due 1 hour ago (failed item)
    lastReviewedAt: Date.now() - 86400_000,
  },
  {
    id: "srs-taberu",
    conceptId: "vocab-taberu",
    skill: "vocabulary",
    level: "N5",
    modalitiesTested: ["recognition", "reading"],
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 2,
    lapses: 0,
    dueAt: Date.now() - 7200_000, // Due
    lastReviewedAt: Date.now() - 86400_000,
  },
  {
    id: "srs-nomu",
    conceptId: "vocab-nomu",
    skill: "vocabulary",
    level: "N5",
    modalitiesTested: ["recognition"],
    intervalDays: 3,
    easeFactor: 2.5,
    repetitions: 3,
    lapses: 0,
    dueAt: Date.now() + 86400_000, // Due tomorrow
    lastReviewedAt: Date.now(),
  },
  {
    id: "srs-gakkou",
    conceptId: "vocab-gakkou",
    skill: "vocabulary",
    level: "N5",
    modalitiesTested: [],
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0, // New item
    lapses: 0,
    dueAt: Date.now(),
    lastReviewedAt: 0,
  },
];

interface SrsStoreState {
  cards: SrsCard[];
  reviewQueue: SrsCard[];
  currentIndex: number;
  completedCount: number;

  loadCards: () => void;
  answerCard: (cardId: string, rating: SrsRating, modality?: SrsModality) => void;
  nextCard: () => void;
  addCard: (card: Omit<SrsCard, "intervalDays" | "easeFactor" | "repetitions" | "lapses" | "dueAt" | "lastReviewedAt">) => void;
}

export const useSrsStore = create<SrsStoreState>((set, get) => ({
  cards: SAMPLE_INITIAL_CARDS,
  reviewQueue: sortSrsQueue(SAMPLE_INITIAL_CARDS),
  currentIndex: 0,
  completedCount: 0,

  loadCards: () => {
    const queue = sortSrsQueue(get().cards);
    set({ reviewQueue: queue, currentIndex: 0, completedCount: 0 });
  },

  answerCard: (cardId, rating, modality = "recognition") => {
    const state = get();
    const card = state.cards.find((c) => c.id === cardId);
    if (!card) return;

    const scheduled = calculateNextReview(card, rating, modality);
    const updatedCard: SrsCard = {
      ...card,
      ...scheduled,
      lastReviewedAt: Date.now(),
    };

    const newCards = state.cards.map((c) => (c.id === cardId ? updatedCard : c));

    // If failed (again), keep in the current session's queue near the end
    let updatedQueue = [...state.reviewQueue];
    if (rating === "again") {
      updatedQueue.push(updatedCard);
    }

    set({
      cards: newCards,
      reviewQueue: updatedQueue,
      currentIndex: state.currentIndex + 1,
      completedCount: state.completedCount + 1,
    });
  },

  nextCard: () =>
    set((state) => ({
      currentIndex: Math.min(state.currentIndex + 1, state.reviewQueue.length),
    })),

  addCard: (cardData) => {
    const newCard: SrsCard = {
      ...cardData,
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueAt: Date.now(),
      lastReviewedAt: 0,
    };
    set((state) => {
      const cards = [...state.cards, newCard];
      return {
        cards,
        reviewQueue: sortSrsQueue(cards),
      };
    });
  },
}));
