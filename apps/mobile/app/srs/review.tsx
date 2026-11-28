import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSrsStore } from "../../src/store/useSrsStore";
import { useSyncStore } from "../../src/store/useSyncStore";
import { useLearnerStore } from "../../src/store/useLearnerStore";
import { SrsCardView } from "../../src/components/SrsCardView";
import type { SrsRating } from "@gemini-japanese/types";
import { SAMPLE_VOCABULARY_ITEMS, SAMPLE_KANJI_ITEMS } from "@gemini-japanese/japanese";

export default function SrsReviewScreen() {
  const router = useRouter();
  const { reviewQueue, currentIndex, answerCard, loadCards } = useSrsStore();
  const enqueueAction = useSyncStore((s) => s.enqueueAction);
  const recordStudySession = useLearnerStore((s) => s.recordStudySession);

  useEffect(() => {
    loadCards();
  }, []);

  const activeCard = reviewQueue[currentIndex];
  const isComplete = !activeCard || currentIndex >= reviewQueue.length;

  const handleRate = (rating: SrsRating) => {
    if (!activeCard) return;

    answerCard(activeCard.id, rating);
    enqueueAction({
      entity: "srs",
      action: "update",
      data: { id: activeCard.id, rating, timestamp: Date.now() },
    });

    recordStudySession(1, rating === "again" ? 2 : 10);
  };

  if (isComplete) {
    return (
      <View style={styles.container}>
        <View style={styles.completeCard}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>🎉</Text>
          <Text style={styles.completeTitle}>Review Session Finished!</Text>
          <Text style={styles.completeSub}>
            All due cards have been scheduled with SM-2 spaced repetition.
          </Text>

          <TouchableOpacity
            style={styles.returnBtn}
            onPress={() => router.back()}
          >
            <Text style={styles.returnBtnText}>Return to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Lookup details for card
  const vocabMatch = SAMPLE_VOCABULARY_ITEMS.find(
    (v) => v.id === activeCard.conceptId
  );
  const kanjiMatch = SAMPLE_KANJI_ITEMS.find(
    (k) => k.id === activeCard.conceptId
  );

  const title = vocabMatch?.word || kanjiMatch?.kanji || activeCard.conceptId;
  const meaning = vocabMatch?.meaning || kanjiMatch?.meaning || "Meaning";
  const furigana = vocabMatch ? `${vocabMatch.word}[${vocabMatch.reading}]` : undefined;
  const exampleSentence = vocabMatch?.exampleSentence;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.progressCounter}>
          Card {currentIndex + 1} of {reviewQueue.length}
        </Text>
      </View>

      <SrsCardView
        card={activeCard}
        title={title}
        furiganaText={furigana}
        meaning={meaning}
        exampleSentence={exampleSentence}
        onRate={handleRate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f111a",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  progressCounter: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
  },
  completeCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },
  completeTitle: {
    color: "#f8f9fa",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  completeSub: {
    color: "#8e95a5",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
    lineHeight: 20,
  },
  returnBtn: {
    backgroundColor: "#e94560",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 10,
  },
  returnBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
