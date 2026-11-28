import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import type { SrsCard, SrsRating } from "@gemini-japanese/types";
import { FuriganaText } from "./FuriganaText";

interface SrsCardViewProps {
  card: SrsCard;
  title: string;
  furiganaText?: string;
  meaning: string;
  exampleSentence?: { jp: string; en: string };
  onRate: (rating: SrsRating) => void;
}

export function SrsCardView({
  card,
  title,
  furiganaText,
  meaning,
  exampleSentence,
  onRate,
}: SrsCardViewProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  const handleRate = (rating: SrsRating) => {
    setIsRevealed(false);
    onRate(rating);
  };

  return (
    <View style={styles.container}>
      <View style={styles.badgeRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{card.level}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{card.skill.toUpperCase()}</Text>
        </View>
        <Text style={styles.stats}>
          Rep: {card.repetitions} | Ease: {card.easeFactor.toFixed(1)}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.cardBody}
        activeOpacity={0.8}
        onPress={() => setIsRevealed(!isRevealed)}
      >
        <View style={styles.promptArea}>
          {furiganaText ? (
            <FuriganaText text={furiganaText} size="xl" />
          ) : (
            <Text style={styles.titleText}>{title}</Text>
          )}
        </View>

        {!isRevealed ? (
          <View style={styles.tapPrompt}>
            <Text style={styles.tapPromptText}>Tap to reveal answer</Text>
          </View>
        ) : (
          <View style={styles.answerArea}>
            <View style={styles.divider} />
            <Text style={styles.meaningText}>{meaning}</Text>

            {exampleSentence && (
              <View style={styles.exampleBox}>
                <Text style={styles.exampleJp}>{exampleSentence.jp}</Text>
                <Text style={styles.exampleEn}>{exampleSentence.en}</Text>
              </View>
            )}
          </View>
        )}
      </TouchableOpacity>

      {isRevealed && (
        <View style={styles.ratingRow}>
          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: "#e74c3c" }]}
            onPress={() => handleRate("again")}
          >
            <Text style={styles.rateTitle}>Again</Text>
            <Text style={styles.rateSubtitle}>15m</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: "#e67e22" }]}
            onPress={() => handleRate("hard")}
          >
            <Text style={styles.rateTitle}>Hard</Text>
            <Text style={styles.rateSubtitle}>1d</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: "#3498db" }]}
            onPress={() => handleRate("good")}
          >
            <Text style={styles.rateTitle}>Good</Text>
            <Text style={styles.rateSubtitle}>3d</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: "#2ecc71" }]}
            onPress={() => handleRate("easy")}
          >
            <Text style={styles.rateTitle}>Easy</Text>
            <Text style={styles.rateSubtitle}>7d</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    justifyContent: "space-between",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  badge: {
    backgroundColor: "#26293d",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    color: "#e94560",
    fontSize: 12,
    fontWeight: "700",
  },
  stats: {
    color: "#8e95a5",
    fontSize: 12,
    marginLeft: "auto",
  },
  cardBody: {
    flex: 1,
    backgroundColor: "#1a1c29",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#2d3248",
    justifyContent: "center",
    alignItems: "center",
  },
  promptArea: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
  },
  titleText: {
    color: "#f8f9fa",
    fontSize: 36,
    fontWeight: "700",
  },
  tapPrompt: {
    marginTop: 30,
    backgroundColor: "#26293d",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tapPromptText: {
    color: "#8e95a5",
    fontSize: 14,
    fontWeight: "500",
  },
  answerArea: {
    width: "100%",
    alignItems: "center",
  },
  divider: {
    width: "80%",
    height: 1,
    backgroundColor: "#2d3248",
    marginVertical: 20,
  },
  meaningText: {
    color: "#4ecca3",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 16,
  },
  exampleBox: {
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 8,
    width: "100%",
  },
  exampleJp: {
    color: "#f8f9fa",
    fontSize: 14,
    marginBottom: 4,
  },
  exampleEn: {
    color: "#8e95a5",
    fontSize: 12,
  },
  ratingRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  rateButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  rateTitle: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  rateSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 11,
    marginTop: 2,
  },
});
