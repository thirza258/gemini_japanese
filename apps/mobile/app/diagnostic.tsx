import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import {
  createInitialDiagnosticState,
  getNextDiagnosticQuestion,
  recordDiagnosticAnswer,
  computeDiagnosticResult,
} from "@gemini-japanese/japanese";
import { useLearnerStore } from "../src/store/useLearnerStore";

export default function DiagnosticScreen() {
  const router = useRouter();
  const setEstimatedJLPT = useLearnerStore((s) => s.setEstimatedJLPT);
  const updateSkillMastery = useLearnerStore((s) => s.updateSkillMastery);

  const [state, setState] = useState(createInitialDiagnosticState);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const currentQuestion = getNextDiagnosticQuestion(state);
  const result = state.isComplete ? computeDiagnosticResult(state.answers) : null;

  const handleSelectOption = (opt: string) => {
    if (showFeedback) return;
    setSelectedOption(opt);
  };

  const handleConfirmAnswer = () => {
    if (!selectedOption || !currentQuestion) return;
    setShowFeedback(true);
  };

  const handleNextQuestion = () => {
    if (!selectedOption || !currentQuestion) return;
    const nextState = recordDiagnosticAnswer(state, currentQuestion, selectedOption);
    setState(nextState);
    setSelectedOption(null);
    setShowFeedback(false);

    if (nextState.isComplete) {
      const finalResult = computeDiagnosticResult(nextState.answers);
      setEstimatedJLPT(finalResult.estimatedJLPT);
      for (const [skill, score] of Object.entries(finalResult.skillScores)) {
        updateSkillMastery(skill as any, score - 0.5);
      }
    }
  };

  if (state.isComplete && result) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.resultCard}>
          <Text style={styles.congrats}>Diagnostic Complete!</Text>
          <Text style={styles.estimatedHeader}>Your Estimated Starting Level:</Text>
          <Text style={styles.levelBig}>{result.estimatedJLPT}</Text>

          <View style={styles.divider} />

          <Text style={styles.breakdownTitle}>Skill Calibration Breakdown</Text>
          {Object.entries(result.skillScores).map(([skill, score]) => (
            <View key={skill} style={styles.skillRow}>
              <Text style={styles.skillName}>
                {skill.charAt(0).toUpperCase() + skill.slice(1)}
              </Text>
              <Text style={styles.skillScore}>{Math.round(score * 100)}%</Text>
            </View>
          ))}

          {result.weakSkills.length > 0 && (
            <View style={styles.weakBox}>
              <Text style={styles.weakLabel}>Focus Areas Detected:</Text>
              <Text style={styles.weakText}>
                {result.weakSkills.map((s) => s.toUpperCase()).join(", ")}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={styles.actionBtnText}>Go to Learning Dashboard</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (!currentQuestion) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={{ color: "#f8f9fa" }}>Loading assessment question...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Progress & Adaptive Level Indicator */}
      <View style={styles.progressHeader}>
        <Text style={styles.questionCount}>
          Question {state.answers.length + 1} of 8
        </Text>
        <View style={styles.currentLevelPill}>
          <Text style={styles.currentLevelText}>
            Current Difficulty: {currentQuestion.level} ({currentQuestion.skill})
          </Text>
        </View>
      </View>

      {/* Prompt Card */}
      <View style={styles.questionCard}>
        <Text style={styles.prompt}>{currentQuestion.prompt}</Text>
      </View>

      {/* Options */}
      <View style={styles.optionsList}>
        {currentQuestion.options.map((opt, idx) => {
          const isSelected = selectedOption === opt;
          const isCorrect = showFeedback && opt === currentQuestion.answer;
          const isWrong = showFeedback && isSelected && opt !== currentQuestion.answer;

          return (
            <TouchableOpacity
              key={idx}
              style={[
                styles.optionButton,
                isSelected && styles.optionSelected,
                isCorrect && styles.optionCorrect,
                isWrong && styles.optionWrong,
              ]}
              onPress={() => handleSelectOption(opt)}
              disabled={showFeedback}
            >
              <Text
                style={[
                  styles.optionText,
                  isSelected && styles.optionTextSelected,
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Feedback & Explanation */}
      {showFeedback && (
        <View style={styles.explanationBox}>
          <Text style={styles.explanationTitle}>
            {selectedOption === currentQuestion.answer ? "正解！ Correct" : "不正解 Incorrect"}
          </Text>
          <Text style={styles.explanationText}>
            {currentQuestion.explanation}
          </Text>
        </View>
      )}

      {/* Action Button */}
      {!showFeedback ? (
        <TouchableOpacity
          style={[styles.actionBtn, !selectedOption && styles.actionBtnDisabled]}
          disabled={!selectedOption}
          onPress={handleConfirmAnswer}
        >
          <Text style={styles.actionBtnText}>Submit Answer</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handleNextQuestion}
        >
          <Text style={styles.actionBtnText}>
            {state.answers.length >= 7 ? "See Results" : "Next Question ›"}
          </Text>
        </TouchableOpacity>
      )}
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
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  questionCount: {
    color: "#8e95a5",
    fontSize: 14,
    fontWeight: "600",
  },
  currentLevelPill: {
    backgroundColor: "#26293d",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e94560",
  },
  currentLevelText: {
    color: "#e94560",
    fontSize: 12,
    fontWeight: "700",
  },
  questionCard: {
    backgroundColor: "#1a1c29",
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
    marginBottom: 20,
  },
  prompt: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 26,
  },
  optionsList: {
    gap: 12,
    marginBottom: 20,
  },
  optionButton: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  optionSelected: {
    borderColor: "#e94560",
    backgroundColor: "#26293d",
  },
  optionCorrect: {
    borderColor: "#4ecca3",
    backgroundColor: "rgba(78, 204, 163, 0.15)",
  },
  optionWrong: {
    borderColor: "#e74c3c",
    backgroundColor: "rgba(231, 76, 60, 0.15)",
  },
  optionText: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "500",
  },
  optionTextSelected: {
    fontWeight: "700",
  },
  explanationBox: {
    backgroundColor: "#26293d",
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
  },
  explanationTitle: {
    color: "#f8f9fa",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
  },
  explanationText: {
    color: "#8e95a5",
    fontSize: 13,
    lineHeight: 18,
  },
  actionBtn: {
    backgroundColor: "#e94560",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  actionBtnText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  resultCard: {
    backgroundColor: "#1a1c29",
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
    alignItems: "center",
  },
  congrats: {
    color: "#4ecca3",
    fontSize: 16,
    fontWeight: "700",
  },
  estimatedHeader: {
    color: "#8e95a5",
    fontSize: 14,
    marginTop: 8,
  },
  levelBig: {
    color: "#e94560",
    fontSize: 64,
    fontWeight: "800",
    marginVertical: 10,
  },
  divider: {
    width: "100%",
    height: 1,
    backgroundColor: "#2d3248",
    marginVertical: 16,
  },
  breakdownTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
    alignSelf: "flex-start",
  },
  skillRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  skillName: {
    color: "#8e95a5",
    fontSize: 14,
  },
  skillScore: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "700",
  },
  weakBox: {
    width: "100%",
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 8,
    marginTop: 14,
    marginBottom: 16,
  },
  weakLabel: {
    color: "#f39c12",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  weakText: {
    color: "#f8f9fa",
    fontSize: 13,
    fontWeight: "600",
  },
});
