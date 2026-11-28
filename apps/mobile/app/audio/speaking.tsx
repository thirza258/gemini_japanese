import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import {
  calculateMoraCount,
  calculateSpeechRate,
  evaluateFluencyTier,
  evaluateJapaneseInput,
} from "@gemini-japanese/japanese";
import { FuriganaText } from "../../src/components/FuriganaText";

export default function SpeakingScreen() {
  const [isRecording, setIsRecording] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [recordedDuration, setRecordedDuration] = useState<number>(0);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const targetSentence = {
    promptEn: "I went to Tokyo yesterday.",
    targetJp: "昨日[きのう]、東京[とうきょう]へ行[い]きました。",
    plainText: "昨日、東京へ行きました。",
  };

  const handleToggleRecording = () => {
    if (!isRecording) {
      // Start recording
      setIsRecording(true);
      setAnalysisResult(null);
      setRecordedDuration(0);
      const startTime = Date.now();

      // Simulated recording timer
      (window as any).__speakingStartTime = startTime;
    } else {
      // Stop recording
      setIsRecording(false);
      setIsEvaluating(true);

      const elapsedMs = Date.now() - ((window as any).__speakingStartTime || Date.now() - 2500);
      const elapsedSeconds = Math.max(1, Math.round(elapsedMs / 100) / 10);
      setRecordedDuration(elapsedSeconds);

      setTimeout(() => {
        // Run speech and mora evaluation pipeline
        const userTranscript = "昨日、東京に行きました。";
        const moraCount = calculateMoraCount(userTranscript);
        const speechRate = calculateSpeechRate(moraCount, elapsedSeconds);
        const fluencyTier = evaluateFluencyTier(speechRate);
        const evaluation = evaluateJapaneseInput(userTranscript);

        setAnalysisResult({
          transcript: userTranscript,
          moraCount,
          durationSeconds: elapsedSeconds,
          speechRate,
          fluencyTier,
          evaluation,
        });

        setIsEvaluating(false);
      }, 900);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Target Phrase Card */}
      <View style={styles.targetCard}>
        <Text style={styles.targetHeading}>Speak This Sentence</Text>
        <Text style={styles.targetEn}>{targetSentence.promptEn}</Text>

        <View style={styles.targetJpBox}>
          <FuriganaText text={targetSentence.targetJp} size="xl" />
        </View>
      </View>

      {/* Record Controls */}
      <View style={styles.recordSection}>
        <TouchableOpacity
          style={[styles.micBtn, isRecording && styles.micBtnRecording]}
          onPress={handleToggleRecording}
          disabled={isEvaluating}
        >
          <Text style={styles.micIcon}>{isRecording ? "⏹" : "🎤"}</Text>
        </TouchableOpacity>

        <Text style={styles.micStatus}>
          {isRecording
            ? "Listening... Speak in Japanese now"
            : isEvaluating
            ? "Evaluating speech rhythm..."
            : "Tap microphone to speak"}
        </Text>
      </View>

      {isEvaluating && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#e94560" />
          <Text style={styles.loadingText}>Analyzing morae and speech rate...</Text>
        </View>
      )}

      {/* Analysis Results (PRD Section 20 & 21) */}
      {analysisResult && (
        <View style={styles.resultCard}>
          <Text style={styles.resultHeader}>Speech Analysis</Text>

          {/* Transcript */}
          <View style={styles.transcriptBox}>
            <Text style={styles.metaLabel}>Transcript (STT):</Text>
            <Text style={styles.transcriptText}>{analysisResult.transcript}</Text>
          </View>

          {/* Mora & Fluency Metrics */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricVal}>{analysisResult.moraCount}</Text>
              <Text style={styles.metricLabel}>Mora Count</Text>
            </View>

            <View style={styles.metricItem}>
              <Text style={styles.metricVal}>{analysisResult.speechRate}</Text>
              <Text style={styles.metricLabel}>Mora / sec</Text>
            </View>

            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: "#4ecca3" }]}>
                {analysisResult.fluencyTier}
              </Text>
              <Text style={styles.metricLabel}>Fluency Tier</Text>
            </View>
          </View>

          {/* Grammar & Naturalness Evaluation */}
          <View style={styles.feedbackBox}>
            <Text style={styles.feedbackTitle}>Grammar & Naturalness</Text>
            <Text style={styles.naturalScore}>
              Naturalness: {analysisResult.evaluation.overallNaturalness}%
            </Text>

            {analysisResult.evaluation.corrections.length === 0 ? (
              <Text style={styles.goodJob}>
                ✨ Excellent pronunciation rhythm and accurate particles!
              </Text>
            ) : (
              analysisResult.evaluation.corrections.map((c: any, i: number) => (
                <View key={i} style={styles.corrItem}>
                  <Text style={styles.corrOriginal}>Original: {c.original}</Text>
                  <Text style={styles.corrFixed}>Recommended: {c.corrected}</Text>
                  <Text style={styles.corrReason}>Reason: {c.explanation}</Text>
                </View>
              ))
            )}
          </View>
        </View>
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
  targetCard: {
    backgroundColor: "#1a1c29",
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
    alignItems: "center",
    marginBottom: 20,
  },
  targetHeading: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  targetEn: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  targetJpBox: {
    paddingVertical: 10,
  },
  recordSection: {
    alignItems: "center",
    marginVertical: 20,
  },
  micBtn: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#e94560",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#e94560",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  micBtnRecording: {
    backgroundColor: "#e74c3c",
    transform: [{ scale: 1.08 }],
  },
  micIcon: {
    fontSize: 36,
  },
  micStatus: {
    color: "#8e95a5",
    fontSize: 14,
    marginTop: 12,
    fontWeight: "500",
  },
  loadingBox: {
    alignItems: "center",
    marginVertical: 16,
  },
  loadingText: {
    color: "#8e95a5",
    fontSize: 13,
    marginTop: 8,
  },
  resultCard: {
    backgroundColor: "#1a1c29",
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  resultHeader: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 14,
  },
  transcriptBox: {
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 8,
    marginBottom: 14,
  },
  metaLabel: {
    color: "#8e95a5",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  transcriptText: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "600",
  },
  metricsGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  metricItem: {
    flex: 1,
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  metricVal: {
    color: "#f8f9fa",
    fontSize: 22,
    fontWeight: "800",
  },
  metricLabel: {
    color: "#8e95a5",
    fontSize: 11,
    marginTop: 4,
  },
  feedbackBox: {
    backgroundColor: "#26293d",
    padding: 14,
    borderRadius: 10,
  },
  feedbackTitle: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "700",
  },
  naturalScore: {
    color: "#4ecca3",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
    marginBottom: 8,
  },
  goodJob: {
    color: "#4ecca3",
    fontSize: 13,
    lineHeight: 18,
  },
  corrItem: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#1a1c29",
    paddingTop: 8,
  },
  corrOriginal: {
    color: "#e74c3c",
    fontSize: 13,
  },
  corrFixed: {
    color: "#4ecca3",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2,
  },
  corrReason: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 2,
  },
});
