import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { VocabularyMastery } from "@gemini-japanese/types";

interface MasteryBarProps {
  label: string;
  score: number; // 0 to 1
  color?: string;
}

export function SingleMasteryBar({
  label,
  score,
  color = "#4ecca3",
}: MasteryBarProps) {
  const percentage = Math.round(Math.max(0, Math.min(1, score)) * 100);

  return (
    <View style={styles.singleContainer}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.percentage}>{percentage}%</Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${percentage}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

interface MultiDimensionalMasteryProps {
  mastery: VocabularyMastery;
}

export function MultiDimensionalMastery({
  mastery,
}: MultiDimensionalMasteryProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>4-Dimensional Mastery</Text>
      <SingleMasteryBar label="Meaning (意味)" score={mastery.meaning} color="#4ecca3" />
      <SingleMasteryBar label="Reading (読み)" score={mastery.reading} color="#3498db" />
      <SingleMasteryBar label="Listening (聴解)" score={mastery.listening} color="#f39c12" />
      <SingleMasteryBar label="Production (産出)" score={mastery.production} color="#e94560" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2d3248",
    marginVertical: 8,
  },
  title: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 12,
  },
  singleContainer: {
    marginBottom: 10,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  label: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "500",
  },
  percentage: {
    color: "#f8f9fa",
    fontSize: 12,
    fontWeight: "700",
  },
  track: {
    height: 8,
    backgroundColor: "#26293d",
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 4,
  },
});
