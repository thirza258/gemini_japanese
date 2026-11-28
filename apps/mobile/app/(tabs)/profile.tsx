import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../src/store/useAuthStore";
import { useSettingsStore } from "../../src/store/useSettingsStore";
import { useSyncStore } from "../../src/store/useSyncStore";
import type { NotificationFrequency } from "@gemini-japanese/config";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const {
    showFurigana,
    toggleFurigana,
    notificationFrequency,
    setNotificationFrequency,
    explanationLanguage,
    setExplanationLanguage,
    targetJLPT,
    setTargetJLPT,
  } = useSettingsStore();

  const { isSyncing, pendingQueue, synchronize } = useSyncStore();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Account Info Card */}
      <View style={styles.card}>
        <View style={styles.accountRow}>
          <View style={styles.avatar}>
            <Text style={{ fontSize: 24 }}>{isAuthenticated ? "👤" : "👥"}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.userName}>
              {isAuthenticated ? user?.email : "Guest Mode"}
            </Text>
            <Text style={styles.userStatus}>
              {isAuthenticated
                ? "Synchronized with Gemini Cloud"
                : "Local storage only"}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.authBtn}
            onPress={() => (isAuthenticated ? logout() : router.push("/auth/login"))}
          >
            <Text style={styles.authBtnText}>
              {isAuthenticated ? "Sign Out" : "Sign In"}
            </Text>
          </TouchableOpacity>
        </View>

        {isAuthenticated && (
          <View style={styles.syncRow}>
            <Text style={styles.syncText}>
              Pending Changes: {pendingQueue.length}
            </Text>
            <TouchableOpacity
              style={styles.syncBtn}
              onPress={() => synchronize()}
              disabled={isSyncing}
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.syncBtnText}>Sync Now</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Target JLPT Setting */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>JLPT Target Level</Text>
        <View style={styles.optionsRow}>
          {(["N5", "N4", "N3", "N2", "N1"] as const).map((lvl) => (
            <TouchableOpacity
              key={lvl}
              style={[
                styles.optionChip,
                targetJLPT === lvl && styles.optionChipActive,
              ]}
              onPress={() => setTargetJLPT(lvl)}
            >
              <Text
                style={[
                  styles.optionText,
                  targetJLPT === lvl && styles.optionTextActive,
                ]}
              >
                {lvl}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Reading & Furigana Settings (PRD Section 6) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Reading Preferences</Text>
        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingLabel}>Show Furigana (振仮名)</Text>
            <Text style={styles.settingSub}>
              Toggle ruby readings above Kanji characters
            </Text>
          </View>
          <Switch
            value={showFurigana}
            onValueChange={toggleFurigana}
            trackColor={{ false: "#26293d", true: "#e94560" }}
          />
        </View>
      </View>

      {/* Explanation Language (PRD Section 5) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Explanation Language</Text>
        <View style={styles.optionsRow}>
          {(["English", "Indonesian", "Japanese"] as const).map((lang) => (
            <TouchableOpacity
              key={lang}
              style={[
                styles.optionChip,
                explanationLanguage === lang && styles.optionChipActive,
              ]}
              onPress={() => setExplanationLanguage(lang)}
            >
              <Text
                style={[
                  styles.optionText,
                  explanationLanguage === lang && styles.optionTextActive,
                ]}
              >
                {lang}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Push Notifications (PRD Section 31) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Review Reminders</Text>
        <Text style={styles.settingSub}>
          Notification prompt: "復習の時間です！ (Time to review!)"
        </Text>
        <View style={[styles.optionsRow, { marginTop: 10 }]}>
          {(["daily", "3x_week", "weekly", "off"] as NotificationFrequency[]).map(
            (freq) => (
              <TouchableOpacity
                key={freq}
                style={[
                  styles.optionChip,
                  notificationFrequency === freq && styles.optionChipActive,
                ]}
                onPress={() => setNotificationFrequency(freq)}
              >
                <Text
                  style={[
                    styles.optionText,
                    notificationFrequency === freq && styles.optionTextActive,
                  ]}
                >
                  {freq === "daily"
                    ? "Daily"
                    : freq === "3x_week"
                    ? "3x/Wk"
                    : freq === "weekly"
                    ? "Weekly"
                    : "Off"}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>
      </View>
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
  card: {
    backgroundColor: "#1a1c29",
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#26293d",
    alignItems: "center",
    justifyContent: "center",
  },
  userName: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
  },
  userStatus: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 2,
  },
  authBtn: {
    backgroundColor: "#26293d",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e94560",
  },
  authBtnText: {
    color: "#e94560",
    fontWeight: "700",
    fontSize: 13,
  },
  syncRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#26293d",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  syncText: {
    color: "#8e95a5",
    fontSize: 13,
  },
  syncBtn: {
    backgroundColor: "#e94560",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  syncBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 12,
  },
  sectionTitle: {
    color: "#f8f9fa",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  settingLabel: {
    color: "#f8f9fa",
    fontSize: 14,
    fontWeight: "600",
  },
  settingSub: {
    color: "#8e95a5",
    fontSize: 12,
    marginTop: 2,
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  optionChip: {
    flex: 1,
    minWidth: 60,
    backgroundColor: "#26293d",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  optionChipActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  optionText: {
    color: "#8e95a5",
    fontWeight: "600",
    fontSize: 13,
  },
  optionTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
});
