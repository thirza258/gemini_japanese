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
import { evaluateJapaneseInput } from "@gemini-japanese/japanese";
import { FuriganaText } from "../../src/components/FuriganaText";

type PracticeMode =
  | "conversation"
  | "speaking"
  | "translation"
  | "sentence_builder"
  | "jlpt_practice";

export default function PracticeScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<PracticeMode>("translation");

  // Translation practice state
  const [translationDirection, setTranslationDirection] = useState<"en_to_ja" | "ja_to_en">("en_to_ja");
  const [userInput, setUserInput] = useState("");
  const [translationResult, setTranslationResult] = useState<any>(null);

  // Sentence builder state
  const sampleScramble = ["学校", "に", "明日", "行きます", "は"];
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);

  const handleCheckSentence = () => {
    if (!userInput.trim()) return;
    const evaluation = evaluateJapaneseInput(userInput);
    setTranslationResult(evaluation);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Modes Navigation */}
      <View style={styles.navGrid}>
        <TouchableOpacity
          style={[styles.navBtn, mode === "translation" && styles.navBtnActive]}
          onPress={() => setMode("translation")}
        >
          <Text style={styles.navBtnIcon}>🌐</Text>
          <Text style={styles.navBtnText}>Translation</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navBtn, mode === "sentence_builder" && styles.navBtnActive]}
          onPress={() => setMode("sentence_builder")}
        >
          <Text style={styles.navBtnIcon}>🧱</Text>
          <Text style={styles.navBtnText}>Sentence Builder</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navBtn, mode === "speaking" && styles.navBtnActive]}
          onPress={() => router.push("/audio/speaking")}
        >
          <Text style={styles.navBtnIcon}>🎙️</Text>
          <Text style={styles.navBtnText}>Speaking (Mic)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navBtn, mode === "jlpt_practice" && styles.navBtnActive]}
          onPress={() => router.push("/diagnostic")}
        >
          <Text style={styles.navBtnIcon}>📝</Text>
          <Text style={styles.navBtnText}>JLPT Test</Text>
        </TouchableOpacity>
      </View>

      {/* Translation Practice Mode (PRD Section 22) */}
      {mode === "translation" && (
        <View style={styles.sectionCard}>
          <View style={styles.directionToggle}>
            <TouchableOpacity
              style={[
                styles.dirBtn,
                translationDirection === "en_to_ja" && styles.dirBtnActive,
              ]}
              onPress={() => {
                setTranslationDirection("en_to_ja");
                setTranslationResult(null);
                setUserInput("");
              }}
            >
              <Text style={styles.dirBtnText}>English → Japanese (Production)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.dirBtn,
                translationDirection === "ja_to_en" && styles.dirBtnActive,
              ]}
              onPress={() => {
                setTranslationDirection("ja_to_en");
                setTranslationResult(null);
                setUserInput("");
              }}
            >
              <Text style={styles.dirBtnText}>Japanese → English</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.promptBox}>
            <Text style={styles.promptLabel}>Prompt Sentence:</Text>
            {translationDirection === "en_to_ja" ? (
              <Text style={styles.promptText}>"I went to Tokyo yesterday."</Text>
            ) : (
              <FuriganaText text="昨日[きのう]、東京[とうきょう]へ行[い]きました。" size="lg" />
            )}
          </View>

          <Text style={styles.inputLabel}>
            {translationDirection === "en_to_ja"
              ? "Type your Japanese translation:"
              : "Type your English translation:"}
          </Text>
          <TextInput
            style={styles.textInput}
            value={userInput}
            onChangeText={setUserInput}
            placeholder={
              translationDirection === "en_to_ja"
                ? "例: 昨日、東京に行きました。"
                : "e.g. Yesterday, I went to Tokyo."
            }
            placeholderTextColor="#8e95a5"
            multiline
          />

          <TouchableOpacity
            style={styles.checkButton}
            onPress={handleCheckSentence}
          >
            <Text style={styles.checkButtonText}>Evaluate Translation</Text>
          </TouchableOpacity>

          {translationResult && (
            <View style={styles.resultBox}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>
                  {translationResult.isAccurate ? "✅ Grammatically Sound" : "⚠️ Needs Adjustment"}
                </Text>
                <Text style={styles.scoreText}>
                  Naturalness: {translationResult.overallNaturalness}%
                </Text>
              </View>

              {translationResult.corrections.length === 0 ? (
                <Text style={styles.successText}>
                  素晴らしい！ Natural sentence structure and correct particles.
                </Text>
              ) : (
                translationResult.corrections.map((corr: any, idx: number) => (
                  <View key={idx} style={styles.correctionItem}>
                    <Text style={styles.corrCategory}>[{corr.category.toUpperCase()}]</Text>
                    <Text style={styles.corrExplanation}>{corr.explanation}</Text>
                    {corr.nuanceTips && (
                      <Text style={styles.corrNuance}>Tip: {corr.nuanceTips}</Text>
                    )}
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      )}

      {/* Sentence Builder Mode */}
      {mode === "sentence_builder" && (
        <View style={styles.sectionCard}>
          <Text style={styles.cardHeading}>Sentence Builder</Text>
          <Text style={styles.cardSub}>
            Construct the sentence: "I will go to school tomorrow."
          </Text>

          {/* Constructed Area */}
          <View style={styles.constructedArea}>
            {selectedTokens.length === 0 ? (
              <Text style={styles.emptyConstructed}>Tap words below to build sentence</Text>
            ) : (
              selectedTokens.map((token, i) => (
                <TouchableOpacity
                  key={`tok-${i}`}
                  style={styles.tokenPillActive}
                  onPress={() =>
                    setSelectedTokens(selectedTokens.filter((_, idx) => idx !== i))
                  }
                >
                  <Text style={styles.tokenTextActive}>{token}</Text>
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* Scrambled Word Pool */}
          <View style={styles.tokenPool}>
            {sampleScramble.map((token, i) => (
              <TouchableOpacity
                key={`pool-${i}`}
                style={styles.tokenPill}
                onPress={() => setSelectedTokens([...selectedTokens, token])}
              >
                <Text style={styles.tokenText}>{token}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => setSelectedTokens([])}
          >
            <Text style={styles.clearBtnText}>Reset</Text>
          </TouchableOpacity>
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
  navGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  navBtn: {
    width: "48%",
    backgroundColor: "#1a1c29",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  navBtnActive: {
    borderColor: "#e94560",
    backgroundColor: "#26293d",
  },
  navBtnIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  navBtnText: {
    color: "#f8f9fa",
    fontSize: 13,
    fontWeight: "700",
  },
  sectionCard: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  directionToggle: {
    flexDirection: "row",
    backgroundColor: "#26293d",
    borderRadius: 8,
    padding: 4,
    marginBottom: 14,
  },
  dirBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 6,
  },
  dirBtnActive: {
    backgroundColor: "#e94560",
  },
  dirBtnText: {
    color: "#f8f9fa",
    fontSize: 12,
    fontWeight: "700",
  },
  promptBox: {
    backgroundColor: "#26293d",
    padding: 14,
    borderRadius: 10,
    marginBottom: 14,
  },
  promptLabel: {
    color: "#8e95a5",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  promptText: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "600",
  },
  inputLabel: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: "#0f111a",
    color: "#f8f9fa",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d3248",
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 14,
  },
  checkButton: {
    backgroundColor: "#e94560",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  checkButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  resultBox: {
    marginTop: 16,
    backgroundColor: "#26293d",
    padding: 14,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#4ecca3",
  },
  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  resultTitle: {
    color: "#f8f9fa",
    fontSize: 15,
    fontWeight: "700",
  },
  scoreText: {
    color: "#4ecca3",
    fontWeight: "700",
    fontSize: 13,
  },
  successText: {
    color: "#4ecca3",
    fontSize: 13,
  },
  correctionItem: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#1a1c29",
  },
  corrCategory: {
    color: "#e94560",
    fontSize: 11,
    fontWeight: "700",
  },
  corrExplanation: {
    color: "#f8f9fa",
    fontSize: 13,
    marginTop: 2,
  },
  corrNuance: {
    color: "#f39c12",
    fontSize: 12,
    marginTop: 2,
  },
  cardHeading: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "700",
  },
  cardSub: {
    color: "#8e95a5",
    fontSize: 13,
    marginBottom: 16,
    marginTop: 4,
  },
  constructedArea: {
    minHeight: 80,
    backgroundColor: "#0f111a",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d3248",
    padding: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  emptyConstructed: {
    color: "#8e95a5",
    fontSize: 13,
    fontStyle: "italic",
  },
  tokenPool: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  tokenPill: {
    backgroundColor: "#26293d",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  tokenText: {
    color: "#f8f9fa",
    fontSize: 15,
    fontWeight: "600",
  },
  tokenPillActive: {
    backgroundColor: "#e94560",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tokenTextActive: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  clearBtn: {
    alignSelf: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: "#26293d",
  },
  clearBtnText: {
    color: "#8e95a5",
    fontWeight: "600",
    fontSize: 12,
  },
});
