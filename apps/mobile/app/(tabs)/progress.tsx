import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useLearnerStore } from "../../src/store/useLearnerStore";
import { SingleMasteryBar } from "../../src/components/MasteryBar";
import type { SkillType } from "@gemini-japanese/types";

export default function ProgressScreen() {
  const profile = useLearnerStore((s) => s.profile);
  const trends = useLearnerStore((s) => s.recentTrends);

  const skills: { key: SkillType; label: string; score: number }[] = [
    { key: "grammar", label: "Grammar (文法)", score: profile.grammarMastery },
    { key: "vocabulary", label: "Vocabulary (語彙)", score: profile.vocabularyMastery },
    { key: "kanji", label: "Kanji (漢字)", score: profile.kanjiMastery },
    { key: "reading", label: "Reading (読解)", score: profile.readingMastery },
    { key: "listening", label: "Listening (聴解)", score: profile.listeningMastery },
    { key: "speaking", label: "Speaking (会話)", score: profile.speakingMastery },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* JLPT Readiness Card */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>Estimated JLPT Level</Text>
        <View style={styles.levelRow}>
          <Text style={styles.bigLevel}>{profile.estimatedJLPT}</Text>
          <View style={{ marginLeft: 16 }}>
            <Text style={styles.targetLabel}>Target: {profile.targetJLPT || "N2"}</Text>
            <Text style={styles.readyPercentage}>
              Current Level Readiness: ~{Math.round((profile.grammarMastery + profile.vocabularyMastery + profile.kanjiMastery) / 3 * 100)}%
            </Text>
          </View>
        </View>
      </View>

      {/* Multidimensional Skill Mastery */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>Multi-Dimensional Skill Mastery</Text>
        <Text style={styles.cardSub}>
          Calculated via Bayesian Knowledge Tracing (BKT).
        </Text>

        <View style={{ marginTop: 12 }}>
          {skills.map((s) => (
            <SingleMasteryBar
              key={s.key}
              label={s.label}
              score={s.score}
              color={
                s.score >= 0.7
                  ? "#4ecca3"
                  : s.score >= 0.4
                  ? "#f39c12"
                  : "#e94560"
              }
            />
          ))}
        </View>
      </View>

      {/* 30-Day Trends */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>Last 30 Days Trend</Text>
        <View style={styles.trendGrid}>
          {Object.entries(trends).map(([skill, trend]) => (
            <View key={skill} style={styles.trendItem}>
              <Text style={styles.trendSkill}>
                {skill.charAt(0).toUpperCase() + skill.slice(1)}
              </Text>
              <Text
                style={[
                  styles.trendArrow,
                  trend === "up" && styles.trendUp,
                  trend === "neutral" && styles.trendNeutral,
                  trend === "down" && styles.trendDown,
                ]}
              >
                {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Study Stats */}
      <View style={styles.statsCard}>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{profile.currentStreak}</Text>
          <Text style={styles.statLabel}>Day Streak</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{profile.totalStudyMinutes}m</Text>
          <Text style={styles.statLabel}>Study Time</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{profile.xp}</Text>
          <Text style={styles.statLabel}>Total XP</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f111a",
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: "#1a1c29",
    padding: 18,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  cardHeader: {
    color: "#f8f9fa",
    fontSize: 17,
    fontWeight: "700",
  },
  cardSub: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 2,
  },
  levelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  bigLevel: {
    color: "#e94560",
    fontSize: 48,
    fontWeight: "800",
  },
  targetLabel: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "600",
  },
  readyPercentage: {
    color: "#4ecca3",
    fontSize: 13,
    fontWeight: "500",
    marginTop: 4,
  },
  trendGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 14,
  },
  trendItem: {
    width: "47%",
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  trendSkill: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "500",
  },
  trendArrow: {
    fontSize: 20,
    fontWeight: "700",
  },
  trendUp: {
    color: "#4ecca3",
  },
  trendNeutral: {
    color: "#f39c12",
  },
  trendDown: {
    color: "#e74c3c",
  },
  statsCard: {
    backgroundColor: "#1a1c29",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-around",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  statBox: {
    alignItems: "center",
  },
  statVal: {
    color: "#f8f9fa",
    fontSize: 24,
    fontWeight: "700",
  },
  statLabel: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: "80%",
    backgroundColor: "#2d3248",
    alignSelf: "center",
  },
});
