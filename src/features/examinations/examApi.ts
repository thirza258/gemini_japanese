import { apiRequest } from "../../auth/api";
import { getStoredApiKey } from "../../utils/crypto";
import type {
  AiExplanation,
  AdminQuestion,
  AdminSummary,
  Answer,
  Attempt,
  AuditEntry,
  Catalog,
  ExamAnalytics,
  ExamBlueprint,
  ExamResult,
  AttemptHistoryItem,
  ReadinessEvidence,
  StudyPlan,
} from "./types";

async function aiHeaders(): Promise<Record<string, string>> {
  try {
    const key = await getStoredApiKey();
    return key ? { Authorization: `Bearer ${key}` } : {};
  } catch {
    return {};
  }
}

export const examApi = {
  getCatalog: () => apiRequest<Catalog>("/api/exams/catalog"),
  getBlueprint: (id: string) =>
    apiRequest<{ blueprint: ExamBlueprint }>(
      `/api/exams/blueprints/${encodeURIComponent(id)}`,
    ),
  startAttempt: (
    blueprintId: string,
    mode: string,
    options: { sectionId?: string; topic?: string } = {},
  ) =>
    apiRequest<{ attempt: Attempt; resumed: boolean }>("/api/exams/attempts", {
      method: "POST",
      body: JSON.stringify({ blueprintId, mode, ...options }),
    }),
  getAttempt: (id: string) =>
    apiRequest<{ attempt: Attempt }>(
      `/api/exams/attempts/${encodeURIComponent(id)}`,
    ),
  saveAnswer: (
    attemptId: string,
    payload: {
      questionId: string;
      answer: Answer;
      flagged?: boolean;
      timeSpentMs?: number;
    },
  ) =>
    apiRequest<{ saved: number; attempt: Attempt }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/answers`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    ),
  saveAnswers: (
    attemptId: string,
    answers: {
      questionId: string;
      answer: Answer;
      flagged?: boolean;
      timeSpentMs?: number;
    }[],
  ) =>
    apiRequest<{ saved: number; attempt: Attempt }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/answers`,
      {
        method: "PATCH",
        body: JSON.stringify({ answers }),
      },
    ),
  setFlag: (attemptId: string, questionId: string, flagged: boolean) =>
    apiRequest<{ flagged: boolean }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/flag`,
      { method: "POST", body: JSON.stringify({ flagged }) },
    ),
  checkQuestion: (attemptId: string, questionId: string) =>
    apiRequest<{
      correct: boolean;
      correctAnswer: string | string[];
      explanation: string;
      yourAnswer: string | string[] | null;
    }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/check`,
      { method: "POST", body: "{}" },
    ),
  completeSection: (attemptId: string, sectionId: string) =>
    apiRequest<{
      completedSectionId: string;
      nextSectionId: string | null;
      readyToSubmit: boolean;
      attempt: Attempt;
    }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/sections/${encodeURIComponent(sectionId)}/complete`,
      { method: "POST", body: "{}" },
    ),
  submit: (attemptId: string, reason: "manual" | "time_expired" = "manual") =>
    apiRequest<{ alreadySubmitted: boolean; result: ExamResult }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/submit`,
      { method: "POST", body: JSON.stringify({ reason }) },
    ),
  getResult: (attemptId: string) =>
    apiRequest<{ result: ExamResult }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/results`,
    ),
  getHistory: (limit = 50) =>
    apiRequest<{ attempts: AttemptHistoryItem[] }>(
      `/api/exams/attempts?limit=${limit}`,
    ),
  getAnalytics: () => apiRequest<ExamAnalytics>("/api/exams/analytics"),
  getReadiness: (blueprintId: string) =>
    apiRequest<{ readiness: ReadinessEvidence | null }>(
      `/api/exams/readiness/${encodeURIComponent(blueprintId)}`,
    ),
  getStudyPlan: (blueprintId?: string) =>
    apiRequest<{ plan: StudyPlan | null }>(
      `/api/exams/study-plan${blueprintId ? `?blueprintId=${encodeURIComponent(blueprintId)}` : ""}`,
    ),
  generateStudyPlan: (
    blueprintId: string,
    targetDate: string,
    minutesPerDay: number,
  ) =>
    apiRequest<{ plan: StudyPlan }>("/api/exams/study-plan", {
      method: "POST",
      body: JSON.stringify({ blueprintId, targetDate, minutesPerDay }),
    }),
  async explainQuestion(
    attemptId: string,
    questionId: string,
    language: "en" | "id" | "ja",
  ) {
    const headers = await aiHeaders();
    return apiRequest<{
      cached: boolean;
      provider: string;
      explanation: AiExplanation;
    }>(
      `/api/exams/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/explain`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ language }),
      },
    );
  },
  getAchievements: () =>
    apiRequest<{
      available: { key: string; title: string; description: string }[];
      earned: { key: string; title: string; description: string; earnedAt: number }[];
    }>("/api/exams/achievements"),
};

export const examAdminApi = {
  summary: () => apiRequest<AdminSummary>("/api/exams/admin/summary"),
  questions: (params: Record<string, string | number> = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)]),
    ).toString();
    return apiRequest<{
      total: number;
      page: number;
      pageSize: number;
      questions: AdminQuestion[];
    }>(`/api/exams/admin/questions${query ? `?${query}` : ""}`);
  },
  question: (id: string) =>
    apiRequest<{
      question: AdminQuestion;
      versions: {
        version: number;
        changedBy: string | null;
        changeNote: string | null;
        createdAt: number;
      }[];
      reviews: {
        id: number;
        status: string;
        notes: string;
        reviewer_id: string | null;
        created_at: number;
      }[];
    }>(`/api/exams/admin/questions/${encodeURIComponent(id)}`),
  updateQuestion: (id: string, patch: Record<string, unknown>) =>
    apiRequest<{ question: AdminQuestion }>(
      `/api/exams/admin/questions/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(patch) },
    ),
  createQuestion: (question: Record<string, unknown>) =>
    apiRequest<{ question: AdminQuestion }>("/api/exams/admin/questions", {
      method: "POST",
      body: JSON.stringify(question),
    }),
  reviewQuestion: (id: string, status: string, notes = "") =>
    apiRequest<{ question: AdminQuestion }>(
      `/api/exams/admin/questions/${encodeURIComponent(id)}/review`,
      { method: "POST", body: JSON.stringify({ status, notes }) },
    ),
  archiveQuestion: (id: string) =>
    apiRequest<{ archived: boolean }>(
      `/api/exams/admin/questions/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
  generateQuestion: async (payload: Record<string, unknown>) => {
    const headers = await aiHeaders();
    return apiRequest<{ question: AdminQuestion; provider: string }>(
      "/api/exams/admin/questions/generate",
      { method: "POST", headers, body: JSON.stringify(payload) },
    );
  },
  blueprints: () =>
    apiRequest<{ blueprints: ExamBlueprint[] }>("/api/exams/admin/blueprints"),
  blueprint: (id: string) =>
    apiRequest<{ blueprint: ExamBlueprint }>(
      `/api/exams/admin/blueprints/${encodeURIComponent(id)}`,
    ),
  createBlueprint: (blueprint: Record<string, unknown>) =>
    apiRequest<{ blueprint: ExamBlueprint }>("/api/exams/admin/blueprints", {
      method: "POST",
      body: JSON.stringify(blueprint),
    }),
  saveBlueprint: (id: string, blueprint: Partial<ExamBlueprint>) =>
    apiRequest<{ blueprint: ExamBlueprint }>(
      `/api/exams/admin/blueprints/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(blueprint) },
    ),
  audit: (limit = 50) =>
    apiRequest<{ audit: AuditEntry[] }>(`/api/exams/admin/audit?limit=${limit}`),
  passages: () =>
    apiRequest<{
      passages: {
        id: string;
        title: string;
        examType: string;
        level: string | null;
        text: string;
        translation: string | null;
        reviewStatus: string;
        updatedAt: number;
      }[];
    }>("/api/exams/admin/passages"),
  createPassage: (passage: Record<string, unknown>) =>
    apiRequest<{ passage: Record<string, unknown> }>(
      "/api/exams/admin/passages",
      { method: "POST", body: JSON.stringify(passage) },
    ),
  industries: () =>
    apiRequest<{
      industries: {
        id: string;
        name: string;
        nameJa: string;
        description: string;
        type1: boolean;
        type2: boolean;
        languageRequirement: string;
        languageNote: string | null;
        examReference: string;
        status: string;
        competencies: { id: string; name: string; topics: string[] }[];
      }[];
    }>("/api/exams/admin/industries"),
  updateIndustry: (id: string, patch: Record<string, unknown>) =>
    apiRequest<{
      industry: {
        id: string;
        name: string;
        languageRequirement: string;
        languageNote: string | null;
        type1: boolean;
        type2: boolean;
        status: string;
      };
    }>(`/api/exams/admin/industries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
};