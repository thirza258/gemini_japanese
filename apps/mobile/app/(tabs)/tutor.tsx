import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { CONVERSATION_SCENARIOS } from "@gemini-japanese/config";
import { createAIProvider } from "@gemini-japanese/ai";
import { evaluateJapaneseInput } from "@gemini-japanese/japanese";
import { useLearnerStore } from "../../src/store/useLearnerStore";
import { useSettingsStore } from "../../src/store/useSettingsStore";
import type { CorrectionItem } from "@gemini-japanese/types";

type TutorMode = "chat" | "scenario" | "explain" | "correct";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  corrections?: CorrectionItem[];
  naturalAlternative?: string;
}

export default function TutorScreen() {
  const [activeMode, setActiveMode] = useState<TutorMode>("chat");
  const profile = useLearnerStore((s) => s.profile);
  const explanationLanguage = useSettingsStore((s) => s.explanationLanguage);

  // Chat & Scenario state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-0",
      role: "assistant",
      content: "こんにちは！今日は何について話しますか？質問や練習したいことがあればどうぞ。",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [selectedScenario, setSelectedScenario] = useState<string>("convenience_store");
  const [isLoading, setIsLoading] = useState(false);

  // Explain mode state
  const [explainQuery, setExplainQuery] = useState("〜ながら");
  const [explainResult, setExplainResult] = useState<any>(null);

  // Correct mode state
  const [sentenceToCorrect, setSentenceToCorrect] = useState("昨日、映画を見ましたです。");
  const [correctionResult, setCorrectionResult] = useState<any>(null);

  const aiProvider = createAIProvider("mock");

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: inputText,
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setIsLoading(true);

    try {
      const response = await aiProvider.generateConversation({
        scenario: selectedScenario,
        userLevel: profile.estimatedJLPT,
        messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
      });

      setMessages([
        ...newMessages,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: response.reply,
          corrections: response.corrections,
          naturalAlternative: response.naturalAlternative,
        },
      ]);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartScenario = (scenarioId: string) => {
    const sc = CONVERSATION_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;

    setSelectedScenario(scenarioId);
    setMessages([
      {
        id: `sc-start-${Date.now()}`,
        role: "assistant",
        content: `【${sc.titleJp} - ${sc.titleEn}】\n${sc.initialAiMessage}`,
      },
    ]);
  };

  const handleExplain = async () => {
    if (!explainQuery.trim()) return;
    setIsLoading(true);
    try {
      const result = await aiProvider.explainGrammar({
        grammarPoint: explainQuery,
        userLevel: profile.estimatedJLPT,
        explanationLanguage,
      });
      setExplainResult(result);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCorrect = () => {
    if (!sentenceToCorrect.trim()) return;
    const res = evaluateJapaneseInput(sentenceToCorrect);
    setCorrectionResult(res);
  };

  return (
    <View style={styles.container}>
      {/* 4 AI Tutor Sub-Modes (PRD Section 4) */}
      <View style={styles.tabBar}>
        {(
          [
            { key: "chat", label: "Chat" },
            { key: "scenario", label: "Scenario" },
            { key: "explain", label: "Explain" },
            { key: "correct", label: "Correct" },
          ] as { key: TutorMode; label: string }[]
        ).map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabBtn, activeMode === t.key && styles.tabBtnActive]}
            onPress={() => setActiveMode(t.key)}
          >
            <Text
              style={[
                styles.tabBtnText,
                activeMode === t.key && styles.tabBtnTextActive,
              ]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Mode 1: Free Chat & Mode 2: Scenario Roleplay */}
      {(activeMode === "chat" || activeMode === "scenario") && (
        <View style={{ flex: 1 }}>
          {activeMode === "scenario" && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.scenarioScroller}
              contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}
            >
              {CONVERSATION_SCENARIOS.map((sc) => (
                <TouchableOpacity
                  key={sc.id}
                  style={[
                    styles.scenarioPill,
                    selectedScenario === sc.id && styles.scenarioPillActive,
                  ]}
                  onPress={() => handleStartScenario(sc.id)}
                >
                  <Text
                    style={[
                      styles.scenarioPillText,
                      selectedScenario === sc.id && styles.scenarioPillTextActive,
                    ]}
                  >
                    {sc.titleJp} ({sc.level})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <ScrollView style={styles.chatScroll} contentContainerStyle={styles.chatContent}>
            {messages.map((m) => (
              <View
                key={m.id}
                style={[
                  styles.msgBubble,
                  m.role === "user" ? styles.msgBubbleUser : styles.msgBubbleAi,
                ]}
              >
                <Text
                  style={[
                    styles.msgText,
                    m.role === "user" ? styles.msgTextUser : styles.msgTextAi,
                  ]}
                >
                  {m.content}
                </Text>

                {/* Inline Japanese Correction (PRD Section 14) */}
                {m.corrections && m.corrections.length > 0 && (
                  <View style={styles.bubbleCorrectionBox}>
                    <Text style={styles.correctionHeading}>Tutor Feedback:</Text>
                    {m.corrections.map((c, i) => (
                      <View key={i} style={styles.bubbleCorrItem}>
                        <Text style={styles.bubbleCorrOriginal}>
                          ❌ {c.original} → ✅ {c.corrected}
                        </Text>
                        <Text style={styles.bubbleCorrExp}>{c.explanation}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}

            {isLoading && (
              <View style={[styles.msgBubble, styles.msgBubbleAi]}>
                <ActivityIndicator size="small" color="#e94560" />
              </View>
            )}
          </ScrollView>

          {/* Input Box */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.chatInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type in Japanese..."
              placeholderTextColor="#8e95a5"
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleSendMessage}
              disabled={isLoading || !inputText.trim()}
            >
              <Text style={styles.sendBtnText}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Mode 3: Explain Japanese */}
      {activeMode === "explain" && (
        <ScrollView style={styles.explainScroll} contentContainerStyle={styles.explainContent}>
          <Text style={styles.sectionTitle}>Deep Grammar & Nuance Explanation</Text>
          <Text style={styles.sectionSubtitle}>
            Break down patterns, nuance differences, and natural usage.
          </Text>

          <View style={styles.queryRow}>
            <TextInput
              style={styles.queryInput}
              value={explainQuery}
              onChangeText={setExplainQuery}
              placeholder="e.g. 〜ながら, 〜そう vs 〜よう"
              placeholderTextColor="#8e95a5"
            />
            <TouchableOpacity style={styles.queryBtn} onPress={handleExplain}>
              <Text style={styles.queryBtnText}>Explain</Text>
            </TouchableOpacity>
          </View>

          {explainResult && (
            <View style={styles.explainResultCard}>
              <Text style={styles.explainHeader}>{explainResult.grammar_point}</Text>
              <Text style={styles.explainMeaning}>{explainResult.meaning}</Text>

              <View style={styles.explainSection}>
                <Text style={styles.explainLabel}>Simple Japanese Explanation:</Text>
                <Text style={styles.explainBody}>{explainResult.simple_japanese}</Text>
              </View>

              <View style={styles.explainSection}>
                <Text style={styles.explainLabel}>Breakdown:</Text>
                {explainResult.breakdown.map((b: any, idx: number) => (
                  <Text key={idx} style={styles.breakdownItem}>
                    • {b.part} — {b.role}
                  </Text>
                ))}
              </View>

              <View style={styles.explainSection}>
                <Text style={styles.explainLabel}>Common Mistake:</Text>
                <Text style={styles.mistakeText}>⚠️ {explainResult.common_mistake}</Text>
              </View>

              <View style={styles.explainSection}>
                <Text style={styles.explainLabel}>Challenge Prompt:</Text>
                <Text style={styles.challengeText}>🎯 {explainResult.challenge_prompt}</Text>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Mode 4: Correct My Japanese */}
      {activeMode === "correct" && (
        <ScrollView style={styles.explainScroll} contentContainerStyle={styles.explainContent}>
          <Text style={styles.sectionTitle}>Japanese Correction Engine</Text>
          <Text style={styles.sectionSubtitle}>
            Distinguishes between "Grammatically correct" and "Natural Japanese".
          </Text>

          <TextInput
            style={styles.correctInput}
            value={sentenceToCorrect}
            onChangeText={setSentenceToCorrect}
            placeholder="Enter your Japanese sentence..."
            placeholderTextColor="#8e95a5"
            multiline
          />

          <TouchableOpacity style={styles.correctBtn} onPress={handleCorrect}>
            <Text style={styles.correctBtnText}>Analyze & Correct</Text>
          </TouchableOpacity>

          {correctionResult && (
            <View style={styles.correctionResultCard}>
              <View style={styles.corrHeaderRow}>
                <Text style={styles.corrResultTitle}>Analysis Summary</Text>
                <Text style={styles.naturalScore}>
                  Naturalness: {correctionResult.overallNaturalness}%
                </Text>
              </View>

              {correctionResult.corrections.length === 0 ? (
                <Text style={styles.allClearText}>
                  🎉 No errors detected! Natural and grammatically sound.
                </Text>
              ) : (
                correctionResult.corrections.map((c: CorrectionItem, idx: number) => (
                  <View key={idx} style={styles.cardItem}>
                    <View style={styles.badgeRow}>
                      <View style={styles.categoryBadge}>
                        <Text style={styles.categoryText}>{c.category.toUpperCase()}</Text>
                      </View>
                      <Text style={styles.distinctionText}>
                        {c.isGrammaticallyCorrect
                          ? "⚠️ Grammatically Valid, but Unnatural"
                          : "❌ Grammatical Error"}
                      </Text>
                    </View>

                    <Text style={styles.changeOriginal}>"{c.original}"</Text>
                    {c.corrected ? (
                      <Text style={styles.changeCorrected}>→ "{c.corrected}"</Text>
                    ) : null}

                    <Text style={styles.cExplanation}>{c.explanation}</Text>
                    {c.nuanceTips && (
                      <Text style={styles.cNuance}>Tip: {c.nuanceTips}</Text>
                    )}
                  </View>
                ))
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f111a",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#1a1c29",
    borderBottomWidth: 1,
    borderBottomColor: "#2d3248",
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  tabBtnActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#e94560",
  },
  tabBtnText: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
  },
  tabBtnTextActive: {
    color: "#e94560",
    fontWeight: "700",
  },
  scenarioScroller: {
    backgroundColor: "#131522",
    paddingVertical: 10,
    maxHeight: 52,
  },
  scenarioPill: {
    backgroundColor: "#1a1c29",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  scenarioPillActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  scenarioPillText: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "600",
  },
  scenarioPillTextActive: {
    color: "#ffffff",
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    gap: 12,
  },
  msgBubble: {
    maxWidth: "85%",
    padding: 14,
    borderRadius: 14,
  },
  msgBubbleUser: {
    alignSelf: "flex-end",
    backgroundColor: "#e94560",
    borderBottomRightRadius: 2,
  },
  msgBubbleAi: {
    alignSelf: "flex-start",
    backgroundColor: "#1a1c29",
    borderWidth: 1,
    borderColor: "#2d3248",
    borderBottomLeftRadius: 2,
  },
  msgText: {
    fontSize: 15,
    lineHeight: 22,
  },
  msgTextUser: {
    color: "#ffffff",
  },
  msgTextAi: {
    color: "#f8f9fa",
  },
  bubbleCorrectionBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#2d3248",
  },
  correctionHeading: {
    color: "#f39c12",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 4,
  },
  bubbleCorrItem: {
    marginBottom: 6,
  },
  bubbleCorrOriginal: {
    color: "#f8f9fa",
    fontSize: 12,
    fontWeight: "600",
  },
  bubbleCorrExp: {
    color: "#8e95a5",
    fontSize: 11,
    marginTop: 2,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#1a1c29",
    borderTopWidth: 1,
    borderTopColor: "#2d3248",
    gap: 8,
  },
  chatInput: {
    flex: 1,
    backgroundColor: "#0f111a",
    color: "#f8f9fa",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    fontSize: 15,
  },
  sendBtn: {
    backgroundColor: "#e94560",
    paddingHorizontal: 18,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  explainScroll: {
    flex: 1,
  },
  explainContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "700",
  },
  sectionSubtitle: {
    color: "#8e95a5",
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  queryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  queryInput: {
    flex: 1,
    backgroundColor: "#1a1c29",
    color: "#f8f9fa",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d3248",
    fontSize: 15,
  },
  queryBtn: {
    backgroundColor: "#e94560",
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  queryBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  explainResultCard: {
    backgroundColor: "#1a1c29",
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  explainHeader: {
    color: "#e94560",
    fontSize: 24,
    fontWeight: "700",
  },
  explainMeaning: {
    color: "#4ecca3",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
    marginBottom: 14,
  },
  explainSection: {
    marginBottom: 12,
  },
  explainLabel: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  explainBody: {
    color: "#f8f9fa",
    fontSize: 14,
    lineHeight: 20,
  },
  breakdownItem: {
    color: "#f8f9fa",
    fontSize: 13,
    marginBottom: 2,
  },
  mistakeText: {
    color: "#f39c12",
    fontSize: 13,
  },
  challengeText: {
    color: "#4ecca3",
    fontSize: 13,
  },
  correctInput: {
    backgroundColor: "#1a1c29",
    color: "#f8f9fa",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2d3248",
    fontSize: 16,
    minHeight: 90,
    textAlignVertical: "top",
    marginBottom: 12,
  },
  correctBtn: {
    backgroundColor: "#e94560",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 16,
  },
  correctBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  correctionResultCard: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  corrHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  corrResultTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
  },
  naturalScore: {
    color: "#4ecca3",
    fontSize: 14,
    fontWeight: "700",
  },
  allClearText: {
    color: "#4ecca3",
    fontSize: 14,
    paddingVertical: 8,
  },
  cardItem: {
    backgroundColor: "#26293d",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  categoryBadge: {
    backgroundColor: "#e94560",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  categoryText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
  distinctionText: {
    color: "#f39c12",
    fontSize: 11,
    fontWeight: "600",
  },
  changeOriginal: {
    color: "#e74c3c",
    fontSize: 14,
    fontWeight: "600",
  },
  changeCorrected: {
    color: "#4ecca3",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 2,
  },
  cExplanation: {
    color: "#f8f9fa",
    fontSize: 13,
    marginTop: 6,
  },
  cNuance: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 4,
  },
});
