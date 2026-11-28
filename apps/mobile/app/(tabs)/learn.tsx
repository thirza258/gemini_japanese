import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import type { Level } from "@gemini-japanese/types";
import {
  SAMPLE_KANJI_ITEMS,
  SAMPLE_VOCABULARY_ITEMS,
  SAMPLE_GRAMMAR_POINTS,
  SAMPLE_READINGS,
} from "@gemini-japanese/japanese";
import { FuriganaText } from "../../src/components/FuriganaText";
import { MultiDimensionalMastery } from "../../src/components/MasteryBar";

type LearnSection = "vocabulary" | "kanji" | "grammar" | "reading" | "listening";

export default function LearnScreen() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<LearnSection>("vocabulary");
  const [selectedLevel, setSelectedLevel] = useState<Level>("N5");

  const filteredVocab = SAMPLE_VOCABULARY_ITEMS.filter(
    (v) => v.level === selectedLevel
  );
  const filteredKanji = SAMPLE_KANJI_ITEMS.filter(
    (k) => k.level === selectedLevel
  );
  const filteredGrammar = SAMPLE_GRAMMAR_POINTS.filter(
    (g) => g.level === selectedLevel
  );
  const filteredReadings = SAMPLE_READINGS.filter(
    (r) => r.level === selectedLevel
  );

  return (
    <View style={styles.container}>
      {/* Sub-navigation tabs: Vocabulary, Kanji, Grammar, Reading, Listening */}
      <View style={styles.subTabBar}>
        {(["vocabulary", "kanji", "grammar", "reading", "listening"] as LearnSection[]).map(
          (sec) => (
            <TouchableOpacity
              key={sec}
              style={[
                styles.subTab,
                activeSection === sec && styles.subTabActive,
              ]}
              onPress={() => setActiveSection(sec)}
            >
              <Text
                style={[
                  styles.subTabText,
                  activeSection === sec && styles.subTabTextActive,
                ]}
              >
                {sec.charAt(0).toUpperCase() + sec.slice(1)}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {/* JLPT Level selector: N5 -> N1 */}
      <View style={styles.levelRow}>
        {(["N5", "N4", "N3", "N2", "N1"] as Level[]).map((lvl) => (
          <TouchableOpacity
            key={lvl}
            style={[
              styles.levelChip,
              selectedLevel === lvl && styles.levelChipActive,
            ]}
            onPress={() => setSelectedLevel(lvl)}
          >
            <Text
              style={[
                styles.levelChipText,
                selectedLevel === lvl && styles.levelChipTextActive,
              ]}
            >
              {lvl}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Vocabulary Section */}
        {activeSection === "vocabulary" && (
          <View>
            <Text style={styles.sectionHeading}>
              {selectedLevel} Vocabulary ({filteredVocab.length})
            </Text>
            {filteredVocab.map((v) => (
              <View key={v.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View>
                    <Text style={styles.wordTitle}>{v.word}</Text>
                    <Text style={styles.readingSub}>{v.reading}</Text>
                  </View>
                  <Text style={styles.meaningText}>{v.meaning}</Text>
                </View>

                {v.exampleSentence && (
                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleJp}>{v.exampleSentence.jp}</Text>
                    <Text style={styles.exampleEn}>{v.exampleSentence.en}</Text>
                  </View>
                )}

                <MultiDimensionalMastery mastery={v.mastery} />
              </View>
            ))}
          </View>
        )}

        {/* Kanji Section */}
        {activeSection === "kanji" && (
          <View>
            <Text style={styles.sectionHeading}>
              {selectedLevel} Kanji ({filteredKanji.length})
            </Text>
            {filteredKanji.map((k) => (
              <View key={k.id} style={styles.card}>
                <View style={styles.kanjiHeader}>
                  <View style={styles.kanjiBox}>
                    <Text style={styles.kanjiChar}>{k.kanji}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 16 }}>
                    <Text style={styles.meaningText}>{k.meaning}</Text>
                    <Text style={styles.readingLabel}>
                      On: <Text style={styles.readingVal}>{k.onReadings.join(", ")}</Text>
                    </Text>
                    <Text style={styles.readingLabel}>
                      Kun: <Text style={styles.readingVal}>{k.kunReadings.join(", ")}</Text>
                    </Text>
                    {k.strokeCount && (
                      <Text style={styles.strokeText}>Strokes: {k.strokeCount}</Text>
                    )}
                  </View>
                </View>

                <View style={styles.kanjiVocab}>
                  <Text style={styles.kanjiVocabTitle}>Compound Vocabulary</Text>
                  {k.vocabulary.map((w, idx) => (
                    <View key={idx} style={styles.kanjiVocabRow}>
                      <Text style={styles.kvWord}>{w.word}</Text>
                      <Text style={styles.kvReading}>({w.reading})</Text>
                      <Text style={styles.kvMeaning}>{w.meaning}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Grammar Section */}
        {activeSection === "grammar" && (
          <View>
            <Text style={styles.sectionHeading}>
              {selectedLevel} Grammar Patterns ({filteredGrammar.length})
            </Text>
            {filteredGrammar.map((g) => (
              <View key={g.id} style={styles.card}>
                <Text style={styles.patternTitle}>{g.pattern}</Text>
                <Text style={styles.grammarMeaning}>{g.meaning}</Text>

                <View style={styles.formationBox}>
                  <Text style={styles.formationLabel}>Formation:</Text>
                  <Text style={styles.formationText}>{g.formation}</Text>
                </View>

                {g.nuance && (
                  <View style={styles.nuanceBox}>
                    <Text style={styles.nuanceLabel}>Nuance & Usage:</Text>
                    <Text style={styles.nuanceText}>{g.nuance}</Text>
                  </View>
                )}

                <View style={styles.examplesList}>
                  <Text style={styles.exampleHeader}>Examples:</Text>
                  {g.examples.map((ex, idx) => (
                    <View key={idx} style={styles.grammarExample}>
                      <FuriganaText text={ex.reading || ex.jp} size="sm" />
                      <Text style={styles.grammarExEn}>{ex.en}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Reading Section */}
        {activeSection === "reading" && (
          <View>
            <Text style={styles.sectionHeading}>
              {selectedLevel} Reading Passages ({filteredReadings.length})
            </Text>
            {filteredReadings.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={styles.readingCard}
                onPress={() => router.push(`/reading/${r.id}`)}
              >
                <View>
                  <Text style={styles.readingTitle}>{r.title}</Text>
                  <Text style={styles.readingSnippet} numberOfLines={2}>
                    {r.translation}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Listening Section */}
        {activeSection === "listening" && (
          <View>
            <Text style={styles.sectionHeading}>
              {selectedLevel} Audio & Listening Practice
            </Text>
            <TouchableOpacity
              style={styles.listeningActionCard}
              onPress={() => router.push("/audio/listening")}
            >
              <Text style={{ fontSize: 32, marginBottom: 8 }}>🎧</Text>
              <Text style={styles.listeningActionTitle}>Listening Practice Room</Text>
              <Text style={styles.listeningActionDesc}>
                Variable speeds (0.5x to 1.5x), dictation, shadowing, and interactive transcript controls.
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f111a",
  },
  subTabBar: {
    flexDirection: "row",
    backgroundColor: "#1a1c29",
    borderBottomWidth: 1,
    borderBottomColor: "#2d3248",
  },
  subTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  subTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#e94560",
  },
  subTabText: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "600",
  },
  subTabTextActive: {
    color: "#e94560",
    fontWeight: "700",
  },
  levelRow: {
    flexDirection: "row",
    padding: 12,
    gap: 8,
    backgroundColor: "#131522",
  },
  levelChip: {
    flex: 1,
    backgroundColor: "#1a1c29",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  levelChipActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  levelChipText: {
    color: "#8e95a5",
    fontWeight: "700",
    fontSize: 13,
  },
  levelChipTextActive: {
    color: "#ffffff",
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionHeading: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  wordTitle: {
    color: "#f8f9fa",
    fontSize: 22,
    fontWeight: "700",
  },
  readingSub: {
    color: "#e94560",
    fontSize: 14,
    marginTop: 2,
  },
  meaningText: {
    color: "#4ecca3",
    fontSize: 15,
    fontWeight: "600",
  },
  exampleBox: {
    backgroundColor: "#26293d",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  exampleJp: {
    color: "#f8f9fa",
    fontSize: 14,
    marginBottom: 2,
  },
  exampleEn: {
    color: "#8e95a5",
    fontSize: 12,
  },
  kanjiHeader: {
    flexDirection: "row",
    marginBottom: 12,
  },
  kanjiBox: {
    width: 68,
    height: 68,
    backgroundColor: "#26293d",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e94560",
  },
  kanjiChar: {
    color: "#f8f9fa",
    fontSize: 36,
    fontWeight: "700",
  },
  readingLabel: {
    color: "#8e95a5",
    fontSize: 13,
    marginTop: 2,
  },
  readingVal: {
    color: "#f8f9fa",
    fontWeight: "600",
  },
  strokeText: {
    color: "#8e95a5",
    fontSize: 11,
    marginTop: 2,
  },
  kanjiVocab: {
    borderTopWidth: 1,
    borderTopColor: "#26293d",
    paddingTop: 10,
  },
  kanjiVocabTitle: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  kanjiVocabRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    gap: 6,
  },
  kvWord: {
    color: "#f8f9fa",
    fontWeight: "700",
    fontSize: 14,
  },
  kvReading: {
    color: "#e94560",
    fontSize: 12,
  },
  kvMeaning: {
    color: "#8e95a5",
    fontSize: 12,
    flex: 1,
    textAlign: "right",
  },
  patternTitle: {
    color: "#e94560",
    fontSize: 20,
    fontWeight: "700",
  },
  grammarMeaning: {
    color: "#4ecca3",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 4,
  },
  formationBox: {
    backgroundColor: "#26293d",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  formationLabel: {
    color: "#8e95a5",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  formationText: {
    color: "#f8f9fa",
    fontSize: 13,
    fontWeight: "500",
  },
  nuanceBox: {
    backgroundColor: "#1f2233",
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#f39c12",
  },
  nuanceLabel: {
    color: "#f39c12",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 2,
  },
  nuanceText: {
    color: "#e1e4ea",
    fontSize: 13,
    lineHeight: 18,
  },
  examplesList: {
    marginTop: 12,
  },
  exampleHeader: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  grammarExample: {
    marginBottom: 8,
  },
  grammarExEn: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 2,
  },
  readingCard: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  readingTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  readingSnippet: {
    color: "#8e95a5",
    fontSize: 13,
    maxWidth: 280,
  },
  chevron: {
    color: "#8e95a5",
    fontSize: 22,
    fontWeight: "700",
  },
  listeningActionCard: {
    backgroundColor: "#1a1c29",
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  listeningActionTitle: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  listeningActionDesc: {
    color: "#8e95a5",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
});
