import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "../src/store/useAuthStore";
import { useSyncStore } from "../src/store/useSyncStore";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

export default function RootLayout() {
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const loadQueue = useSyncStore((s) => s.loadQueue);

  useEffect(() => {
    restoreSession();
    loadQueue();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f111a" },
          headerTintColor: "#f8f9fa",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#0f111a" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding"
          options={{ title: "Welcome to Gemini Japanese", headerShown: false }}
        />
        <Stack.Screen
          name="diagnostic"
          options={{ title: "Adaptive JLPT Diagnostic" }}
        />
        <Stack.Screen
          name="srs/review"
          options={{ title: "Spaced Repetition Review" }}
        />
        <Stack.Screen
          name="reading/[id]"
          options={{ title: "Reading Room" }}
        />
        <Stack.Screen
          name="audio/listening"
          options={{ title: "Listening Comprehension" }}
        />
        <Stack.Screen
          name="audio/speaking"
          options={{ title: "Speaking Practice" }}
        />
        <Stack.Screen
          name="auth/login"
          options={{ title: "Sign In / Register", presentation: "modal" }}
        />
      </Stack>
    </QueryClientProvider>
  );
}
