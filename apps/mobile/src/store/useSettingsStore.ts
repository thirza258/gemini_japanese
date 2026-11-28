import { create } from "zustand";
import type { Level } from "@gemini-japanese/types";
import type { NotificationFrequency } from "@gemini-japanese/config";

interface SettingsState {
  showFurigana: boolean;
  audioSpeed: number;
  notificationFrequency: NotificationFrequency;
  explanationLanguage: "English" | "Indonesian" | "Japanese";
  targetJLPT: Level;
  highContrast: boolean;
  dynamicTextScale: number;

  toggleFurigana: () => void;
  setShowFurigana: (show: boolean) => void;
  setAudioSpeed: (speed: number) => void;
  setNotificationFrequency: (freq: NotificationFrequency) => void;
  setExplanationLanguage: (lang: "English" | "Indonesian" | "Japanese") => void;
  setTargetJLPT: (lvl: Level) => void;
  setHighContrast: (enabled: boolean) => void;
  setDynamicTextScale: (scale: number) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  showFurigana: true,
  audioSpeed: 1.0,
  notificationFrequency: "daily",
  explanationLanguage: "English",
  targetJLPT: "N3",
  highContrast: false,
  dynamicTextScale: 1.0,

  toggleFurigana: () => set((state) => ({ showFurigana: !state.showFurigana })),
  setShowFurigana: (show) => set({ showFurigana: show }),
  setAudioSpeed: (speed) => set({ audioSpeed: speed }),
  setNotificationFrequency: (freq) => set({ notificationFrequency: freq }),
  setExplanationLanguage: (lang) => set({ explanationLanguage: lang }),
  setTargetJLPT: (lvl) => set({ targetJLPT: lvl }),
  setHighContrast: (enabled) => set({ highContrast: enabled }),
  setDynamicTextScale: (scale) => set({ dynamicTextScale: scale }),
}));
