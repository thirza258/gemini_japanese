/**
 * AI is an explanation and authoring assistant here—never the grader for
 * objective questions. Requests are only accepted for submitted attempts, and
 * generated questions enter the bank as drafts requiring human review.
 */
import { z } from "zod";

const ExplanationSchema = z.object({
  summary: z.string().min(1),
  why_correct: z.string().min(1),
  why_others: z.array(z.string()).min(1).max(4),
  grammar: z.string().default(""),
  vocabulary: z.array(z.string()).default([]),
  example: z.string().default(""),
  next_step: z.string().default(""),
});

const DraftQuestionSchema = z.object({
  prompt: z.string().min(4),
  options: z.array(z.string().min(1)).length(4),
  correct_option: z.number().int().min(0).max(3),
  explanation: z.string().min(4),
  topic: z.string().min(2).max(80),
  difficulty: z.enum(["easy", "medium", "hard"]),
  audio_script: z.string().max(8000).optional().nullable(),
});

const MODEL_JSON_NOTE =
  "Return only valid JSON. Do not wrap it in markdown fences or commentary.";

function languageName(language) {
  if (language === "id") return "Indonesian";
  if (language === "ja") return "Japanese";
  return "English";
}

async function callGemini({ apiKey, model, system, prompt, signal }) {
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: model || process.env.GEMINI_MODEL || "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      temperature: 0.2,
      maxOutputTokens: 1600,
      abortSignal: signal,
    },
  });
  return {
    text: response.text || "",
    provider: "gemini",
  };
}

async function callOpenRouter({ authorization, model, system, prompt, signal }) {
  const endpoint =
    process.env.OPENROUTER_ENDPOINT ||
    "https://openrouter.ai/api/v1/chat/completions";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authorization,
      "HTTP-Referer": "https://hira.nevatal.id",
      "X-OpenRouter-Title": "Gemini Japanese Examinations",
    },
    body: JSON.stringify({
      model: model || process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: 1600,
    }),
    signal,
  });
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw Object.assign(
      new Error(
        response.status === 402 || response.status === 401
          ? "The configured AI provider rejected the request. Check the API key or credits."
          : "The AI provider could not complete this explanation.",
      ),
      { status: 502, detail: message.slice(0, 300) },
    );
  }
  const data = await response.json();
  return {
    text: data?.choices?.[0]?.message?.content || "",
    provider: "openrouter",
  };
}

async function generateJson(options) {
  const signal = AbortSignal.timeout(45_000);
  let result;
  if (options.geminiKey) {
    result = await callGemini({
      apiKey: options.geminiKey,
      model: options.geminiModel,
      system: options.system,
      prompt: options.prompt,
      signal,
    });
  } else {
    const authorization =
      options.authorization ||
      (options.openRouterKey ? `Bearer ${options.openRouterKey}` : "");
    if (!authorization)
      throw Object.assign(
        new Error(
          "No AI provider is configured. Add GEMINI_API_KEY on the server or an OpenRouter key in Translator settings.",
        ),
        { status: 503 },
      );
    result = await callOpenRouter({
      authorization,
      model: options.openRouterModel,
      system: options.system,
      prompt: options.prompt,
      signal,
    });
  }
  let parsed;
  try {
    const cleaned = String(result.text)
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    parsed = JSON.parse(cleaned);
  } catch {
    throw Object.assign(
      new Error("The AI provider returned an unreadable response. Please try again."),
      { status: 502 },
    );
  }
  return { ...result, json: parsed };
}

function questionContext(question, result, language) {
  return [
    `Target language for the explanation: ${languageName(language)}.`,
    `Examination: ${result.title} (${result.examType}${result.level ? ` ${result.level}` : ""}).`,
    `Section: ${question.sectionType}. Topic: ${question.topic}.`,
    `Question: ${question.prompt}`,
    question.passage ? `Passage:\n${question.passage.text}` : "",
    question.audioScript ? `Listening script:\n${question.audioScript}` : "",
    `Options: ${question.options.map((option, index) => `${index + 1}. ${option.label}`).join(" | ")}`,
    `Correct answer: ${JSON.stringify(question.correctAnswer)}`,
    `Student answer: ${JSON.stringify(question.yourAnswer)}`,
    `Existing authored explanation: ${question.explanation}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function explainQuestionWithAi({
  question,
  result,
  language = "en",
  geminiKey,
  geminiModel,
  openRouterKey,
  openRouterModel,
  authorization,
}) {
  const system = [
    "You are a careful Japanese-language examination tutor.",
    "Explain the item after submission. Do not change the answer key.",
    "Be concrete, concise and level-appropriate. Explain every distractor.",
    "For listening, point out the cue in the script that answers the question.",
    MODEL_JSON_NOTE,
  ].join(" ");
  const prompt = [
    questionContext(question, result, language),
    "",
    "Return JSON with:",
    '{"summary":"one sentence overview","why_correct":"why the key is right","why_others":["why each other option is wrong"],"grammar":"relevant grammar rule or empty string","vocabulary":["word — reading — meaning"],"example":"one natural example sentence with translation","next_step":"one specific study recommendation"}',
  ].join("\n");
  const generated = await generateJson({
    geminiKey,
    geminiModel,
    openRouterKey,
    openRouterModel,
    authorization,
    system,
    prompt,
  });
  const parsed = ExplanationSchema.safeParse(generated.json);
  if (!parsed.success)
    throw Object.assign(
      new Error("The AI explanation did not match the expected format. Please try again."),
      { status: 502, detail: parsed.error.message },
    );
  return {
    explanation: parsed.data,
    provider: generated.provider,
    language: language === "id" || language === "ja" ? language : "en",
  };
}

const ALLOWED_SECTIONS = new Set([
  "vocabulary",
  "grammar",
  "reading",
  "listening",
  "script-vocabulary",
  "conversation",
  "workplace-japanese",
  "technical-skills",
  "safety",
]);

export async function generateDraftQuestionWithAi({
  examType,
  level,
  industry,
  sectionType,
  topic,
  difficulty = "medium",
  geminiKey,
  geminiModel,
  openRouterKey,
  openRouterModel,
  authorization,
}) {
  if (!ALLOWED_SECTIONS.has(sectionType))
    throw Object.assign(new Error("Choose a valid question section."), {
      status: 400,
    });
  const system = [
    "You author Japanese examination practice items.",
    "Do not copy official examination questions or copyrighted text.",
    "Write natural Japanese, exactly four distinct options and one defensible answer.",
    "The explanation must justify the key and rule out the distractors.",
    MODEL_JSON_NOTE,
  ].join(" ");
  const prompt = [
    `Create one ${difficulty} ${examType} practice question.`,
    level ? `Target level: ${level}.` : "",
    industry ? `SSW industry: ${industry}.` : "",
    `Section: ${sectionType}. Topic: ${topic || "general"}.`,
    "For listening, include an audio_script field with a natural two-speaker exchange and put the question in prompt.",
    "Return JSON:",
    '{"prompt":"...","options":["...","...","...","..."],"correct_option":0,"explanation":"...","topic":"kebab-case-topic","difficulty":"easy|medium|hard","audio_script":"optional"}',
  ]
    .filter(Boolean)
    .join("\n");
  const generated = await generateJson({
    geminiKey,
    geminiModel,
    openRouterKey,
    openRouterModel,
    authorization,
    system,
    prompt,
  });
  const parsed = DraftQuestionSchema.safeParse(generated.json);
  if (!parsed.success)
    throw Object.assign(
      new Error("The generated question did not pass schema validation."),
      { status: 502, detail: parsed.error.message },
    );
  const draft = parsed.data;
  if (new Set(draft.options).size !== 4)
    throw Object.assign(new Error("The generated options were not distinct."), {
      status: 502,
    });
  return {
    question: {
      examType,
      level: level || null,
      industryId: industry || null,
      sectionType,
      topic: draft.topic,
      difficulty: draft.difficulty,
      questionType: "mcq",
      prompt: draft.prompt,
      options: draft.options,
      correctAnswer: draft.options[draft.correct_option],
      explanation: draft.explanation,
      audioScript: draft.audio_script || null,
      audioKind: draft.audio_script ? "synthesized" : null,
      source: `AI draft (${generated.provider}); requires human review`,
      reviewStatus: "draft",
    },
    provider: generated.provider,
  };
}