import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../src/store/useAuthStore";

export default function LoginScreen() {
  const router = useRouter();
  const { login, register, isLoading, error, clearError } = useAuthStore();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);

  const handleSubmit = async () => {
    clearError();
    if (!email || !password) {
      Alert.alert("Missing Fields", "Please enter both email and password.");
      return;
    }

    if (isRegisterMode) {
      const res = await register(email, password);
      if (res.success && res.recoveryCode) {
        setRecoveryCode(res.recoveryCode);
      } else if (res.success) {
        router.back();
      }
    } else {
      const success = await login(email, password);
      if (success) {
        router.back();
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {isRegisterMode ? "Create an Account" : "Sign In to Gemini Japanese"}
        </Text>
        <Text style={styles.subtitle}>
          Sync your progress, SRS schedules, and custom vocabulary across devices.
        </Text>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {recoveryCode ? (
          <View style={styles.recoveryBox}>
            <Text style={styles.recoveryTitle}>Account Created Successfully!</Text>
            <Text style={styles.recoverySub}>
              Save this single-use recovery code safely to reset your password if forgotten:
            </Text>
            <Text style={styles.codeText}>{recoveryCode}</Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => router.back()}
            >
              <Text style={styles.primaryBtnText}>Continue to App</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="e.g. learner@example.com"
              placeholderTextColor="#8e95a5"
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>Password (min 10 characters)</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••••••"
              placeholderTextColor="#8e95a5"
              secureTextEntry
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {isRegisterMode ? "Register Account" : "Sign In"}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() => {
                clearError();
                setIsRegisterMode(!isRegisterMode);
              }}
            >
              <Text style={styles.switchBtnText}>
                {isRegisterMode
                  ? "Already have an account? Sign In"
                  : "Need an account? Register"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f111a",
    padding: 20,
    justifyContent: "center",
  },
  card: {
    backgroundColor: "#1a1c29",
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2d3248",
  },
  title: {
    color: "#f8f9fa",
    fontSize: 22,
    fontWeight: "700",
  },
  subtitle: {
    color: "#8e95a5",
    fontSize: 13,
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 18,
  },
  errorBox: {
    backgroundColor: "rgba(231, 76, 60, 0.15)",
    borderWidth: 1,
    borderColor: "#e74c3c",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: "#e74c3c",
    fontSize: 13,
  },
  form: {
    gap: 14,
  },
  label: {
    color: "#8e95a5",
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#0f111a",
    color: "#f8f9fa",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d3248",
    fontSize: 15,
  },
  primaryBtn: {
    backgroundColor: "#e94560",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  switchBtn: {
    alignItems: "center",
    marginTop: 10,
  },
  switchBtnText: {
    color: "#4ecca3",
    fontSize: 13,
    fontWeight: "600",
  },
  recoveryBox: {
    alignItems: "center",
    marginTop: 10,
  },
  recoveryTitle: {
    color: "#4ecca3",
    fontSize: 18,
    fontWeight: "700",
  },
  recoverySub: {
    color: "#8e95a5",
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 18,
  },
  codeText: {
    backgroundColor: "#0f111a",
    color: "#e94560",
    fontSize: 18,
    fontWeight: "800",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e94560",
    marginBottom: 20,
    letterSpacing: 2,
  },
});
