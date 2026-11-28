import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SAMPLE_READINGS } from "@gemini-japanese/japanese";
import { FuriganaText } from "../../src/components/FuriganaText";
import { WordLookupModal, type WordLookupData } from "../../src/components/WordLookupModal";
import { useSettingsStore } from "../../src/store/useSettingsStore";

export default function ReadingRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const article = SAMPLE_READINGS.find((r) => r.id === id) || SAMPLE_READINGS[0];

  const showFurigana = useSettingsStore((s) => s.showFurigana);
  const toggleFurigana = useSettingsStore((s) => s.toggleFurigana);

  const [lookupData, setLookupData] = useState<WordLookupData | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});

  const handleWordTap = (vocab: { word: string; reading: string; meaning: string }) => {
    setLookupData({
      word: vocab.word,
      reading: vocab.reading,
      meaning: vocab.meaning,
      level: article.level,
    });
    setModalVisible(true);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{article.title}</Text>
          <Text style={styles.levelBadge}>JLPT {article.level} Reading</Text>
        </View>

        <TouchableOpacity
          style={[styles.toggleBtn, showFurigana && styles.toggleBtnActive]}
          onPress={toggleFurigana}
        >
          <Text style={styles.toggleBtnText}>
            {showFurigana ? "振仮名 ON" : "振仮名 OFF"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Reading Text with Furigana */}
      <View style={styles.passageCard}>
        <FuriganaText text={article.text} size="lg" />
      </View>

      {/* Tap Word to Inspect Dictionary Assistance (PRD Section 18) */}
      <View style={styles.vocabSection}>
        <Text style={styles.vocabSectionTitle}>
          Tap any word for dictionary & breakdown:
        </Text>
        <View style={styles.chipRow}>
          {article.vocabulary.map((v, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.vocabChip}
              onPress={() => handleWordTap(v)}
            >
              <Text style={styles.vocabWord}>{v.word}</Text>
              <Text style={styles.vocabReading}>({v.reading})</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* English Translation Accordion */}
      <View style={styles.translationCard}>
        <Text style={styles.translationHeading}>English Translation</Text>
        <Text style={styles.translationBody}>{article.translation}</Text>
      </View>

      {/* Comprehension Questions */}
      {article.questions.length > 0 && (
        <View style={styles.questionsCard}>
          <Text style={styles.questionsTitle}>Comprehension Check</Text>
          {article.questions.map((q, qIdx) => (
            <View key={qIdx} style={styles.questionBlock}>
              <Text style={styles.questionPrompt}>{q.prompt}</Text>
              <View style={styles.optionsList}>
                {q.options.map((opt, optIdx) => {
                  const isSelected = selectedAnswers[qIdx] === opt;
                  const isAnswered = selectedAnswers[qIdx] !== undefined;
                  const isCorrect = isAnswered && opt === q.answer;

                  return (
                    <TouchableOpacity
                      key={optIdx}
                      style={[
                        styles.optionBtn,
                        isSelected && styles.optionSelected,
                        isCorrect && styles.optionCorrect,
                      ]}
                      onPress={() =>
                        setSelectedAnswers({ ...selectedAnswers, [qIdx]: opt })
                      }
                    >
                      <Text style={styles.optionText}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Dictionary Inspector Modal */}
      <WordLookupModal
        visible={modalVisible}
        data={lookupData}
        onClose={() => setModalVisible(false)}
      />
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  title: {
    color: "#f8f9fa",
    fontSize: 22,
    fontWeight: "700",
  },
  levelBadge: {
    color: "#e94560",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  toggleBtn: {
    backgroundColor: "#1a1c29",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  toggleBtnActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  toggleBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  passageCard: {
    backgroundColor: "#1a1c29",
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
    marginBottom: 16,
    lineHeight: 32,
  },
  vocabSection: {
    marginBottom: 16,
  },
  vocabSectionTitle: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  vocabChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1c29",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2d3248",
    gap: 4,
  },
  vocabWord: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "700",
  },
  vocabReading: {
    color: "#e94560",
    fontSize: 12,
  },
  translationCard: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2d3248",
    marginBottom: 16,
  },
  translationHeading: {
    color: "#4ecca3",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 6,
  },
  translationBody: {
    color: "#e1e4ea",
    fontSize: 14,
    lineHeight: 20,
  },
  questionsCard: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  questionsTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  questionBlock: {
    marginBottom: 16,
  },
  questionPrompt: {
    color: "#f8f9fa",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 8,
  },
  optionsList: {
    gap: 8,
  },
  optionBtn: {
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  optionSelected: {
    borderColor: "#e94560",
  },
  optionCorrect: {
    borderColor: "#4ecca3",
    backgroundColor: "rgba(78, 204, 163, 0.15)",
  },
  optionText: {
    color: "#f8f9fa",
    fontSize: 14,
  },
});
