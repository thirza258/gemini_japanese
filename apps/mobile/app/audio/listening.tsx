import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { AUDIO_SPEEDS } from "@gemini-japanese/config";
import { useSettingsStore } from "../../src/store/useSettingsStore";
import { FuriganaText } from "../../src/components/FuriganaText";

export default function ListeningScreen() {
  const { audioSpeed, setAudioSpeed } = useSettingsStore();

  const [isPlaying, setIsPlaying] = useState(false);
  const [transcriptMode, setTranscriptMode] = useState<
    "hidden" | "japanese" | "full"
  >("hidden");
  const [activeTab, setActiveTab] = useState<"comprehension" | "shadowing" | "dictation">("comprehension");

  const sampleDialogue = {
    title: "駅でのアナウンス (Train Station Announcement)",
    level: "N4",
    audioText: "次[つぎ]は、新宿[しんじゅく]、新宿[しんじゅく]です。中央線[ちゅうおうせん]、山手線[やまのてせん]はお乗[の]り換[か]えです。お降[お]りの際[さい]は、足元[あしもと]にご注意[ちゅうい]ください。",
    translation: "Next is Shinjuku, Shinjuku. Passengers for the Chuo Line and Yamanote Line, please transfer. When alighting, please watch your step.",
    question: "何線に乗り換えることができますか。(Which lines can you transfer to?)",
    options: ["中央線と山手線", "総武線と銀座線", "東西線と千代田線", "日比谷線と丸ノ内線"],
    answer: "中央線と山手線",
  };

  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Audio Mode Tabs */}
      <View style={styles.modeTabBar}>
        {(["comprehension", "shadowing", "dictation"] as const).map((mode) => (
          <TouchableOpacity
            key={mode}
            style={[styles.modeTab, activeTab === mode && styles.modeTabActive]}
            onPress={() => setActiveTab(mode)}
          >
            <Text
              style={[
                styles.modeTabText,
                activeTab === mode && styles.modeTabTextActive,
              ]}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Audio Player Card */}
      <View style={styles.playerCard}>
        <Text style={styles.audioTitle}>{sampleDialogue.title}</Text>
        <Text style={styles.audioLevel}>JLPT {sampleDialogue.level}</Text>

        {/* Play/Pause Button */}
        <TouchableOpacity style={styles.playButton} onPress={togglePlayback}>
          <Text style={styles.playIcon}>{isPlaying ? "⏸" : "▶"}</Text>
          <Text style={styles.playText}>
            {isPlaying ? "Playing Audio..." : "Play Audio"}
          </Text>
        </TouchableOpacity>

        {/* Variable Speed Controls (PRD Section 19: 0.5x to 1.5x) */}
        <View style={styles.speedSection}>
          <Text style={styles.speedLabel}>Playback Speed:</Text>
          <View style={styles.speedRow}>
            {AUDIO_SPEEDS.map((spd) => (
              <TouchableOpacity
                key={spd}
                style={[
                  styles.speedChip,
                  audioSpeed === spd && styles.speedChipActive,
                ]}
                onPress={() => setAudioSpeed(spd)}
              >
                <Text
                  style={[
                    styles.speedText,
                    audioSpeed === spd && styles.speedTextActive,
                  ]}
                >
                  {spd}x
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Transcript Visibility Controls (PRD Section 19) */}
        <View style={styles.transcriptControls}>
          <Text style={styles.transcriptLabel}>Transcript Display:</Text>
          <View style={styles.transcriptBtnRow}>
            <TouchableOpacity
              style={[
                styles.transcriptBtn,
                transcriptMode === "hidden" && styles.transcriptBtnActive,
              ]}
              onPress={() => setTranscriptMode("hidden")}
            >
              <Text style={styles.transcriptBtnText}>Hide</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.transcriptBtn,
                transcriptMode === "japanese" && styles.transcriptBtnActive,
              ]}
              onPress={() => setTranscriptMode("japanese")}
            >
              <Text style={styles.transcriptBtnText}>Japanese</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.transcriptBtn,
                transcriptMode === "full" && styles.transcriptBtnActive,
              ]}
              onPress={() => setTranscriptMode("full")}
            >
              <Text style={styles.transcriptBtnText}>JA + EN</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Transcript Display Area */}
      {transcriptMode !== "hidden" && (
        <View style={styles.transcriptBox}>
          <Text style={styles.tBoxTitle}>Audio Transcript</Text>
          <FuriganaText text={sampleDialogue.audioText} size="md" />

          {transcriptMode === "full" && (
            <View style={styles.translationContainer}>
              <Text style={styles.tBoxEnLabel}>Translation:</Text>
              <Text style={styles.tBoxEnText}>{sampleDialogue.translation}</Text>
            </View>
          )}
        </View>
      )}

      {/* Comprehension Quiz */}
      {activeTab === "comprehension" && (
        <View style={styles.quizCard}>
          <Text style={styles.quizHeading}>Comprehension Question</Text>
          <Text style={styles.quizPrompt}>{sampleDialogue.question}</Text>

          <View style={styles.optionsList}>
            {sampleDialogue.options.map((opt, idx) => {
              const isSelected = selectedOption === opt;
              const isCorrect = isSelected && opt === sampleDialogue.answer;
              const isWrong = isSelected && opt !== sampleDialogue.answer;

              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.optionBtn,
                    isSelected && styles.optionBtnSelected,
                    isCorrect && styles.optionCorrect,
                    isWrong && styles.optionWrong,
                  ]}
                  onPress={() => setSelectedOption(opt)}
                >
                  <Text style={styles.optionText}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Shadowing Mode Instructions */}
      {activeTab === "shadowing" && (
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Shadowing Exercise</Text>
          <Text style={styles.infoDesc}>
            Listen closely to the Japanese audio and speak aloud with a 0.5-second delay to train natural pitch, rhythm, and pauses.
          </Text>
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
  modeTabBar: {
    flexDirection: "row",
    backgroundColor: "#1a1c29",
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  modeTabActive: {
    backgroundColor: "#e94560",
  },
  modeTabText: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
  },
  modeTabTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  playerCard: {
    backgroundColor: "#1a1c29",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d3248",
    marginBottom: 16,
  },
  audioTitle: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "700",
  },
  audioLevel: {
    color: "#e94560",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
    marginBottom: 20,
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e94560",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 30,
    gap: 10,
    marginBottom: 20,
  },
  playIcon: {
    fontSize: 18,
    color: "#ffffff",
  },
  playText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  speedSection: {
    width: "100%",
    marginBottom: 16,
  },
  speedLabel: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  speedRow: {
    flexDirection: "row",
    gap: 8,
  },
  speedChip: {
    flex: 1,
    backgroundColor: "#26293d",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  speedChipActive: {
    backgroundColor: "#4ecca3",
  },
  speedText: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "700",
  },
  speedTextActive: {
    color: "#0f111a",
  },
  transcriptControls: {
    width: "100%",
  },
  transcriptLabel: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  transcriptBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  transcriptBtn: {
    flex: 1,
    backgroundColor: "#26293d",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  transcriptBtnActive: {
    backgroundColor: "#e94560",
  },
  transcriptBtnText: {
    color: "#f8f9fa",
    fontSize: 12,
    fontWeight: "600",
  },
  transcriptBox: {
    backgroundColor: "#1a1c29",
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
    marginBottom: 16,
  },
  tBoxTitle: {
    color: "#e94560",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 12,
  },
  translationContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#26293d",
  },
  tBoxEnLabel: {
    color: "#8e95a5",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  tBoxEnText: {
    color: "#e1e4ea",
    fontSize: 14,
    lineHeight: 20,
  },
  quizCard: {
    backgroundColor: "#1a1c29",
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  quizHeading: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
  },
  quizPrompt: {
    color: "#e1e4ea",
    fontSize: 15,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
  },
  optionBtn: {
    backgroundColor: "#26293d",
    padding: 14,
    borderRadius: 10,
  },
  optionBtnSelected: {
    borderWidth: 1,
    borderColor: "#e94560",
  },
  optionCorrect: {
    borderColor: "#4ecca3",
    borderWidth: 1,
    backgroundColor: "rgba(78, 204, 163, 0.15)",
  },
  optionWrong: {
    borderColor: "#e74c3c",
    borderWidth: 1,
    backgroundColor: "rgba(231, 76, 60, 0.15)",
  },
  optionText: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "500",
  },
  infoCard: {
    backgroundColor: "#1a1c29",
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  infoTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  infoDesc: {
    color: "#8e95a5",
    fontSize: 13,
    lineHeight: 20,
  },
});
