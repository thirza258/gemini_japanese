import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { parseFurigana } from "@gemini-japanese/japanese";
import { useSettingsStore } from "../store/useSettingsStore";

interface FuriganaTextProps {
  text: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function FuriganaText({ text, size = "md" }: FuriganaTextProps) {
  const showFurigana = useSettingsStore((s) => s.showFurigana);
  const segments = parseFurigana(text);

  const getFontSizes = () => {
    switch (size) {
      case "sm":
        return { ruby: 9, base: 14 };
      case "lg":
        return { ruby: 12, base: 22 };
      case "xl":
        return { ruby: 14, base: 28 };
      case "md":
      default:
        return { ruby: 10, base: 17 };
    }
  };

  const { ruby: rubySize, base: baseSize } = getFontSizes();

  return (
    <View style={styles.container}>
      {segments.map((segment, idx) => (
        <View key={`${segment.base}-${idx}`} style={styles.segment}>
          {showFurigana && segment.ruby ? (
            <Text style={[styles.rubyText, { fontSize: rubySize }]}>
              {segment.ruby}
            </Text>
          ) : (
            // Placeholder to preserve vertical alignment when furigana is off
            <View style={{ height: showFurigana ? rubySize + 2 : 0 }} />
          )}
          <Text style={[styles.baseText, { fontSize: baseSize }]}>
            {segment.base}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
  },
  segment: {
    alignItems: "center",
    justifyContent: "flex-end",
  },
  rubyText: {
    color: "#e94560",
    fontWeight: "500",
    marginBottom: 1,
  },
  baseText: {
    color: "#f8f9fa",
    fontWeight: "600",
  },
});
