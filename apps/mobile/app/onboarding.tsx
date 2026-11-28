import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useLearnerStore } from "../src/store/useLearnerStore";
import type { Level } from "@gemini-japanese/types";

export default function OnboardingScreen() {
  const router = useRouter();
  const setOnboardingData = useLearnerStore((s) => s.setOnboardingData);

  const [level, setLevel] = useState<Level>("N5");
  const [goals, setGoals] = useState<string[]>(["JLPT", "Conversation"]);
  const [nativeLanguage, setNativeLanguage] = useState("English");
  const [explanationLanguage, setExplanationLanguage] = useState<
    "English" | "Indonesian" | "Japanese"
  >("English");

  const availableLevels = [
    { label: "Complete Beginner", val: "N5" as Level },
    { label: "Hiragana / Katakana", val: "N5" as Level },
    { label: "JLPT N5 (Basic)", val: "N5" as Level },
    { label: "JLPT N4 (Elementary)", val: "N4" as Level },
    { label: "JLPT N3 (Intermediate)", val: "N3" as Level },
    { label: "JLPT N2 (Upper Intermediate)", val: "N2" as Level },
    { label: "JLPT N1 (Advanced)", val: "N1" as Level },
  ];

  const availableGoals = [
    "JLPT",
    "Conversation",
    "Anime/Manga",
    "Travel",
    "Work",
    "University",
    "Reading",
  ];

  const toggleGoal = (g: string) => {
    if (goals.includes(g)) {
      setGoals(goals.filter((item) => item !== g));
    } else {
      setGoals([...goals, g]);
    }
  };

  const handleFinish = () => {
    setOnboardingData({
      level,
      goals,
      nativeLanguage,
      explanationLanguage,
    });
    router.replace("/(tabs)");
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>ようこそ！ Welcome to Gemini Japanese</Text>
        <Text style={styles.subtitle}>
          Personalize your Japanese learning journey.
        </Text>
      </View>

      {/* 1. Current Level */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Current Japanese Level</Text>
        <View style={styles.optionsList}>
          {availableLevels.map((lvl, idx) => (
            <TouchableOpacity
              key={idx}
              style={[
                styles.optionBtn,
                level === lvl.val && styles.optionBtnActive,
              ]}
              onPress={() => setLevel(lvl.val)}
            >
              <Text
                style={[
                  styles.optionBtnText,
                  level === lvl.val && styles.optionBtnTextActive,
                ]}
              >
                {lvl.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 2. Primary Goals */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Primary Goals</Text>
        <View style={styles.chipRow}>
          {availableGoals.map((g) => (
            <TouchableOpacity
              key={g}
              style={[styles.goalChip, goals.includes(g) && styles.goalChipActive]}
              onPress={() => toggleGoal(g)}
            >
              <Text
                style={[
                  styles.goalChipText,
                  goals.includes(g) && styles.goalChipTextActive,
                ]}
              >
                {goals.includes(g) ? "✓ " : ""}{g}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 3. Native Language */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. Native Language</Text>
        <TextInput
          style={styles.textInput}
          value={nativeLanguage}
          onChangeText={setNativeLanguage}
          placeholder="e.g. English, Indonesian, Spanish..."
          placeholderTextColor="#8e95a5"
        />
      </View>

      {/* 4. Preferred Explanation Language */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>4. Explanation Language</Text>
        <View style={styles.row}>
          {(["English", "Indonesian", "Japanese"] as const).map((lang) => (
            <TouchableOpacity
              key={lang}
              style={[
                styles.flexOption,
                explanationLanguage === lang && styles.flexOptionActive,
              ]}
              onPress={() => setExplanationLanguage(lang)}
            >
              <Text
                style={[
                  styles.optionBtnText,
                  explanationLanguage === lang && styles.optionBtnTextActive,
                ]}
              >
                {lang}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.submitBtn} onPress={handleFinish}>
        <Text style={styles.submitBtnText}>Start Learning</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f111a",
  },
  content: {
    padding: 20,
    paddingTop: 50,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    color: "#f8f9fa",
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    color: "#8e95a5",
    fontSize: 14,
    marginTop: 6,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
  },
  optionsList: {
    gap: 8,
  },
  optionBtn: {
    backgroundColor: "#1a1c29",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  optionBtnActive: {
    borderColor: "#e94560",
    backgroundColor: "#26293d",
  },
  optionBtnText: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "500",
  },
  optionBtnTextActive: {
    color: "#e94560",
    fontWeight: "700",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  goalChip: {
    backgroundColor: "#1a1c29",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  goalChipActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  goalChipText: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
  },
  goalChipTextActive: {
    color: "#ffffff",
  },
  textInput: {
    backgroundColor: "#1a1c29",
    color: "#f8f9fa",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d3248",
    fontSize: 15,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  flexOption: {
    flex: 1,
    backgroundColor: "#1a1c29",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  flexOptionActive: {
    borderColor: "#e94560",
    backgroundColor: "#26293d",
  },
  submitBtn: {
    backgroundColor: "#e94560",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  submitBtnText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
});
