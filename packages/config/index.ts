import type { Level, RegisterLevel } from "@gemini-japanese/types";

export const LEVELS: readonly Level[] = ["N5", "N4", "N3", "N2", "N1"] as const;

export const AUDIO_SPEEDS = [0.5, 0.75, 1.0, 1.25, 1.5] as const;

export const NOTIFICATION_FREQUENCIES = [
  "daily",
  "3x_week",
  "weekly",
  "off",
] as const;

export type NotificationFrequency = (typeof NOTIFICATION_FREQUENCIES)[number];

export const CONVERSATION_SCENARIOS = [
  {
    id: "convenience_store",
    titleJp: "コンビニ",
    titleEn: "Convenience Store",
    level: "N5",
    description: "Buying bento, paying, requesting heated items and point cards.",
    initialAiMessage: "いらっしゃいませ！温めますか？",
  },
  {
    id: "restaurant",
    titleJp: "レストラン",
    titleEn: "Restaurant",
    level: "N5",
    description: "Ordering food, asking for recommendations, asking for the bill.",
    initialAiMessage: "いらっしゃいませ。何名様ですか？",
  },
  {
    id: "station",
    titleJp: "駅",
    titleEn: "Train Station",
    level: "N4",
    description: "Asking for directions, ticket buying, platform transfers.",
    initialAiMessage: "ご案内いたします。どちらまで行かれますか？",
  },
  {
    id: "hotel",
    titleJp: "ホテル",
    titleEn: "Hotel",
    level: "N4",
    description: "Checking in, luggage storage, asking about breakfast.",
    initialAiMessage: "いらっしゃいませ、ご予約のお名前をいただけますでしょうか？",
  },
  {
    id: "casual_chat",
    titleJp: "友達との会話",
    titleEn: "Casual Friend Chat",
    level: "N4",
    description: "Weekend plans, favorite food, hobbies, casual speech.",
    initialAiMessage: "おっ、ひさしぶり！今週末なんか予定ある？",
  },
  {
    id: "travel",
    titleJp: "旅行",
    titleEn: "Travel & Sightseeing",
    level: "N3",
    description: "Asking for local attractions, bus timetables, souvenirs.",
    initialAiMessage: "京都観光へようこそ！本日はどこへ行かれますか？",
  },
  {
    id: "university",
    titleJp: "大学",
    titleEn: "University",
    level: "N3",
    description: "Discussing classes, assignments, and professor meetings.",
    initialAiMessage: "来週のゼミの発表準備、進んでる？",
  },
  {
    id: "hospital",
    titleJp: "病院",
    titleEn: "Clinic / Hospital",
    level: "N3",
    description: "Describing symptoms, taking prescriptions, medical advice.",
    initialAiMessage: "今日はどうされましたか？どこか痛みますか？",
  },
  {
    id: "company",
    titleJp: "会社",
    titleEn: "Office & Business",
    level: "N2",
    description: "Status reports, polite workplace requests, scheduling meetings.",
    initialAiMessage: "お疲れ様です。本日の進捗状況を伺ってもよろしいですか？",
  },
  {
    id: "interview",
    titleJp: "面接",
    titleEn: "Job Interview",
    level: "N1",
    description: "Keigo self-introduction, career motivations, handling formal questions.",
    initialAiMessage: "本日はお時間をいただきありがとうございます。簡単に自己紹介をお願いできますか？",
  },
] as const;

export const REGISTER_LEVELS: readonly RegisterLevel[] = [
  "casual",
  "polite",
  "formal",
  "business",
  "keigo",
] as const;

export const DEFAULT_FREE_MODELS = [
  "openrouter/free",
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "cohere/north-mini-code:free",
  "liquid/lfm-2.5-2.6b:free",
  "recursive/flint-v1.0:free",
  "dots-studio/dots-3-note-preview:free",
] as const;

export const DEFAULT_MODEL = "openrouter/free";
