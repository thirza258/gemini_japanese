import React from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useLearnerStore } from "../../src/store/useLearnerStore";
import { useSrsStore } from "../../src/store/useSrsStore";
import { useSettingsStore } from "../../src/store/useSettingsStore";

export default function HomeScreen() {
  const router = useRouter();
  const profile = useLearnerStore((s) => s.profile);
  const dailyPlan = useLearnerStore((s) => s.dailyPlan);
  const reviewQueue = useSrsStore((s) => s.reviewQueue);
  const showFurigana = useSettingsStore((s) => s.showFurigana);
  const toggleFurigana = useSettingsStore((s) => s.toggleFurigana);

  const dueReviewsCount = reviewQueue.filter(
    (c) => c.dueAt <= Date.now() || c.repetitions === 0
  ).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Header / Streak Bar */}
      <View style={styles.headerCard}>
        <View>
          <Text style={styles.greeting}>おかえりなさい！</Text>
          <Text style={styles.subGreeting}>
            Level {profile.estimatedJLPT} • Target {profile.targetJLPT || "N2"}
          </Text>
        </View>
        <View style={styles.statsBadge}>
          <Text style={styles.streakText}>🔥 {profile.currentStreak} Days</Text>
          <Text style={styles.xpText}>⭐ {profile.xp} XP</Text>
        </View>
      </View>

      {/* Quick Furigana Toggle Bar */}
      <View style={styles.toggleBar}>
        <Text style={styles.toggleLabel}>Furigana Display:</Text>
        <TouchableOpacity
          style={[styles.toggleBtn, showFurigana && styles.toggleBtnActive]}
          onPress={toggleFurigana}
        >
          <Text
            style={[
              styles.toggleBtnText,
              showFurigana && styles.toggleBtnTextActive,
            ]}
          >
            {showFurigana ? "振仮名 ON" : "振仮名 OFF"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Diagnostic Assessment Banner */}
      <TouchableOpacity
        style={styles.diagnosticBanner}
        onPress={() => router.push("/diagnostic")}
      >
        <View style={styles.bannerIcon}>
          <Text style={{ fontSize: 24 }}>🧭</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Adaptive JLPT Diagnostic</Text>
          <Text style={styles.bannerSubtitle}>
            Determine your level in 8 adaptive questions
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>

      {/* Spaced Repetition Due Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Spaced Repetition Review</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{dueReviewsCount} Due</Text>
          </View>
        </View>
        <Text style={styles.cardDescription}>
          Failed items and due cards scheduled with SM-2 algorithm.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push("/srs/review")}
        >
          <Text style={styles.primaryButtonText}>Start Review Session</Text>
        </TouchableOpacity>
      </View>

      {/* Adaptive Daily Session Plan */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Today's Adaptive Session</Text>
          <Text style={styles.cardSubtitle}>{dailyPlan.totalMinutes} min</Text>
        </View>
        <Text style={styles.cardDescription}>
          Customized dynamically to target your weakest skill areas.
        </Text>

        <View style={styles.planList}>
          {dailyPlan.segments.map((seg, idx) => (
            <View key={idx} style={styles.planItem}>
              <View style={styles.planDot} />
              <Text style={styles.planItemTitle}>
                {seg.type === "srs_review" && "Spaced Repetition Review"}
                {seg.type === "grammar" && "Grammar Pattern Mastery"}
                {seg.type === "listening" && "Listening Comprehension"}
                {seg.type === "conversation" && "AI Situation Roleplay"}
                {seg.type === "kanji" && "Kanji Practice"}
              </Text>
              <Text style={styles.planItemTime}>{seg.minutes}m</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Recommended Practice & Weak Points */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Targeted Weak Areas</Text>
        <Text style={styles.cardDescription}>
          Based on your recent mistakes and Bayesian Knowledge Tracing.
        </Text>

        <View style={styles.chipContainer}>
          {profile.weakGrammar.map((g, i) => (
            <View key={`g-${i}`} style={styles.chip}>
              <Text style={styles.chipTag}>Grammar</Text>
              <Text style={styles.chipText}>{g}</Text>
            </View>
          ))}
          {profile.weakVocabulary.map((v, i) => (
            <View key={`v-${i}`} style={styles.chip}>
              <Text style={styles.chipTag}>Vocab</Text>
              <Text style={styles.chipText}>{v}</Text>
            </View>
          ))}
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
  headerCard: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  greeting: {
    color: "#f8f9fa",
    fontSize: 20,
    fontWeight: "700",
  },
  subGreeting: {
    color: "#8e95a5",
    fontSize: 13,
    marginTop: 2,
  },
  statsBadge: {
    alignItems: "flex-end",
  },
  streakText: {
    color: "#f39c12",
    fontWeight: "700",
    fontSize: 14,
  },
  xpText: {
    color: "#4ecca3",
    fontWeight: "700",
    fontSize: 13,
    marginTop: 2,
  },
  toggleBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1a1c29",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  toggleLabel: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "500",
  },
  toggleBtn: {
    backgroundColor: "#26293d",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: "#e94560",
  },
  toggleBtnText: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "700",
  },
  toggleBtnTextActive: {
    color: "#ffffff",
  },
  diagnosticBanner: {
    backgroundColor: "#26293d",
    padding: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e94560",
  },
  bannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1a1c29",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerTitle: {
    color: "#f8f9fa",
    fontSize: 15,
    fontWeight: "700",
  },
  bannerSubtitle: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 2,
  },
  chevron: {
    color: "#8e95a5",
    fontSize: 22,
    fontWeight: "700",
  },
  card: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  cardTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
  },
  cardSubtitle: {
    color: "#4ecca3",
    fontSize: 13,
    fontWeight: "600",
  },
  countBadge: {
    backgroundColor: "#e94560",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  countText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
  cardDescription: {
    color: "#8e95a5",
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 18,
  },
  primaryButton: {
    backgroundColor: "#e94560",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  planList: {
    marginTop: 6,
  },
  planItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#26293d",
  },
  planDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4ecca3",
    marginRight: 10,
  },
  planItemTitle: {
    color: "#f8f9fa",
    fontSize: 13,
    flex: 1,
  },
  planItemTime: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "600",
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#26293d",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  chipTag: {
    color: "#e94560",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  chipText: {
    color: "#f8f9fa",
    fontSize: 13,
    fontWeight: "500",
  },
});
