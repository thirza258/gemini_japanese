import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useSrsStore } from "../store/useSrsStore";

export interface WordLookupData {
  word: string;
  reading: string;
  meaning: string;
  grammarRole?: string;
  exampleSentence?: { jp: string; en: string };
  level?: string;
}

interface WordLookupModalProps {
  visible: boolean;
  data: WordLookupData | null;
  onClose: () => void;
  onAddedToReview?: () => void;
}

export function WordLookupModal({
  visible,
  data,
  onClose,
  onAddedToReview,
}: WordLookupModalProps) {
  const addSrsCard = useSrsStore((s) => s.addCard);

  if (!data) return null;

  const handleAddToReview = () => {
    addSrsCard({
      id: `word_${Date.now()}`,
      conceptId: `vocab_${data.word}`,
      skill: "vocabulary",
      level: (data.level as any) || "N5",
      modalitiesTested: ["recognition"],
    });
    if (onAddedToReview) onAddedToReview();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.word}>{data.word}</Text>
              <Text style={styles.reading}>{data.reading}</Text>
            </View>
            {data.level && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{data.level}</Text>
              </View>
            )}
          </View>

          <ScrollView style={styles.body}>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Meaning</Text>
              <Text style={styles.meaningText}>{data.meaning}</Text>
            </View>

            {data.grammarRole && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Grammar Role</Text>
                <Text style={styles.detailText}>{data.grammarRole}</Text>
              </View>
            )}

            {data.exampleSentence && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Example</Text>
                <Text style={styles.exampleJp}>{data.exampleSentence.jp}</Text>
                <Text style={styles.exampleEn}>{data.exampleSentence.en}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
            >
              <Text style={styles.cancelText}>Close</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={handleAddToReview}
            >
              <Text style={styles.saveText}>+ Add to Review</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#1a1c29",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "70%",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: "#2d3248",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#26293d",
    paddingBottom: 12,
  },
  word: {
    color: "#f8f9fa",
    fontSize: 28,
    fontWeight: "700",
  },
  reading: {
    color: "#e94560",
    fontSize: 16,
    marginTop: 2,
  },
  badge: {
    backgroundColor: "#26293d",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e94560",
  },
  badgeText: {
    color: "#e94560",
    fontWeight: "700",
    fontSize: 12,
  },
  body: {
    marginBottom: 16,
  },
  section: {
    marginBottom: 14,
  },
  sectionLabel: {
    color: "#8e95a5",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
    textTransform: "uppercase",
  },
  meaningText: {
    color: "#f8f9fa",
    fontSize: 18,
    fontWeight: "600",
  },
  detailText: {
    color: "#e1e4ea",
    fontSize: 15,
  },
  exampleJp: {
    color: "#f8f9fa",
    fontSize: 15,
    marginBottom: 2,
  },
  exampleEn: {
    color: "#8e95a5",
    fontSize: 13,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#26293d",
  },
  cancelText: {
    color: "#f8f9fa",
    fontWeight: "600",
    fontSize: 15,
  },
  saveButton: {
    backgroundColor: "#e94560",
  },
  saveText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
});
