/**
 * AI is an explanation and authoring assistant here—never the grader for
 * objective questions. Requests are only accepted for submitted attempts, and
 * generated questions enter the bank as drafts requiring human review.
 */
import { z } from "zod";
import { getOpenRouterModelCandidates } from "../openrouter-free-models.mjs";

const ExplanationSchema = z.object({
  summary: z.string().min(1),
  why_correct: z.string().min(1),
  why_others: z.array(z.string()).max(4).default([]),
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

function normalizeDraftQuestion(raw, fallbackTopic) {
  const source =
    raw && typeof raw === "object" && raw.question && typeof raw.question === "object"
      ? raw.question
      : raw;
  const optionsRaw = findModelValue(source, [
    "options",
    "choices",
    "answers",
    "answer_options",
    "answerOptions",
  ]);
  const options = Array.isArray(optionsRaw)
    ? optionsRaw.map(textValue).filter(Boolean).slice(0, 4)
    : [];
  const correctRaw = findModelValue(source, [
    "correct_option",
    "correctOption",
    "correct_index",
    "correctIndex",
    "answer_index",
    "answerIndex",
    "correct_answer",
    "correctAnswer",
    "correct",
  ]);
  let correctOption = Number(correctRaw);
  if (!Number.isInteger(correctOption) && typeof correctRaw === "string") {
    const byLabel = options.findIndex((option) => option === correctRaw.trim());
    if (byLabel >= 0) correctOption = byLabel;
  }
  if (!Number.isInteger(correctOption) || correctOption < 0 || correctOption > 3) {
    const letter = typeof correctRaw === "string" ? correctRaw.trim().toUpperCase() : "";
    if (/^[A-D]$/.test(letter)) correctOption = letter.charCodeAt(0) - 65;
  }
  const difficultyRaw = String(
    textValue(
      findModelValue(source, ["difficulty", "level", "difficulty_level"]),
    ) || "medium",
  ).toLowerCase();
  return {
    prompt: textValue(
      findModelValue(source, [
        "prompt",
        "question",
        "question_text",
        "questionText",
        "text",
      ]),
    ),
    options,
    correct_option: Number.isInteger(correctOption) ? correctOption : -1,
    explanation: textValue(
      findModelValue(source, [
        "explanation",
        "answer_explanation",
        "answerExplanation",
        "rationale",
        "reason",
      ]),
    ),
    topic:
      textValue(findModelValue(source, ["topic", "category", "skill"])) ||
      fallbackTopic ||
      "general",
    difficulty: ["easy", "medium", "hard"].includes(difficultyRaw)
      ? difficultyRaw
      : "medium",
    audio_script:
      textValue(
        findModelValue(source, [
          "audio_script",
          "audioScript",
          "listening_script",
          "listeningScript",
        ]),
      ) || null,
  };
}

function languageName(language) {
  if (language === "id") return "Indonesian";
  if (language === "ja") return "Japanese";
  return "English";
}

function normalizedKey(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findModelValue(value, aliases, depth = 0) {
  if (!value || typeof value !== "object" || depth > 4) return undefined;
  const wanted = new Set(aliases.map(normalizedKey));
  for (const [key, entry] of Object.entries(value)) {
    if (wanted.has(normalizedKey(key)) && entry !== undefined && entry !== null)
      return entry;
  }
  for (const entry of Object.values(value)) {
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const nested = findModelValue(entry, aliases, depth + 1);
      if (nested !== undefined) return nested;
    }
  }
  return undefined;
}

function textValue(value) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (Array.isArray(value))
    return value.map(textValue).filter(Boolean).join(" ");
  if (value && typeof value === "object") {
    for (const key of ["text", "explanation", "reason", "description", "value"]) {
      if (typeof value[key] === "string" && value[key].trim())
        return value[key].trim();
    }
  }
  return "";
}

function listValue(value) {
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean);
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n|;\s*/)
      .map((item) => item.replace(/^[-*\d.\s]+/, "").trim())
      .filter(Boolean);
  }
  if (value && typeof value === "object") {
    return Object.entries(value).map(([key, entry]) => {
      const text = textValue(entry);
      return text ? `${key}: ${text}` : "";
    }).filter(Boolean);
  }
  return [];
}

function normalizeExplanation(raw, question) {
  const source =
    raw && typeof raw === "object" && raw.explanation && typeof raw.explanation === "object"
      ? raw.explanation
      : raw;
  const direct = typeof source === "string" ? source : "";
  const whyCorrect =
    textValue(
      findModelValue(source, [
        "why_correct",
        "whyCorrect",
        "why_the_correct_answer",
        "correct_answer_explanation",
        "correctExplanation",
        "correct_reason",
        "correctReason",
        "why",
      ]),
    ) || question.explanation || direct;
  const summary =
    textValue(
      findModelValue(source, [
        "summary",
        "overview",
        "answer_summary",
        "conclusion",
        "short_explanation",
      ]),
    ) ||
    whyCorrect.slice(0, 220) ||
    "See the explanation below.";
  const whyOthers = listValue(
    findModelValue(source, [
      "why_others",
      "whyOthers",
      "why_other_options",
      "why_incorrect",
      "whyIncorrect",
      "incorrect_answers",
      "incorrectAnswers",
      "distractors",
    ]),
  ).slice(0, 4);
  return {
    summary,
    why_correct: whyCorrect || question.explanation || "Review the correct option in context.",
    why_others: whyOthers,
    grammar: textValue(
      findModelValue(source, [
        "grammar",
        "grammar_rule",
        "grammarRule",
        "usage",
        "rule",
      ]),
    ),
    vocabulary: listValue(
      findModelValue(source, [
        "vocabulary",
        "vocab",
        "words",
        "key_vocabulary",
        "keyVocabulary",
      ]),
    ).slice(0, 8),
    example: textValue(
      findModelValue(source, [
        "example",
        "example_sentence",
        "exampleSentence",
        "example_jp",
        "exampleJp",
      ]),
    ),
    next_step: textValue(
      findModelValue(source, [
        "next_step",
        "nextStep",
        "study_tip",
        "studyTip",
        "recommendation",
        "advice",
      ]),
    ),
  };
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

async function callOpenRouterModel({
  authorization,
  model,
  system,
  prompt,
}) {
  const endpoint =
    process.env.OPENROUTER_ENDPOINT ||
    "https://openrouter.ai/api/v1/chat/completions";
  const attemptTimeout = Math.min(
    30_000,
    Math.max(
      5_000,
      Number(process.env.OPENROUTER_ATTEMPT_TIMEOUT_MS) || 18_000,
    ),
  );
  const signal = AbortSignal.timeout(attemptTimeout);
  const request = (useJsonFormat) =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authorization,
        "HTTP-Referer": "https://hira.nevatal.id",
        "X-OpenRouter-Title": "Gemini Japanese Examinations",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        ...(useJsonFormat ? { response_format: { type: "json_object" } } : {}),
        temperature: 0.2,
        max_tokens: 1600,
      }),
      signal,
    });

  let response = await request(true);
  let detail = "";
  if (!response.ok) {
    detail = await response.text().catch(() => "");
    // Some free models reject response_format even though they can return
    // JSON when the prompt asks for it.
    if (
      (response.status === 400 || response.status === 422) &&
      /response[_ ]format|json/i.test(detail)
    ) {
      response = await request(false);
      detail = response.ok ? "" : await response.text().catch(() => "");
    }
  }
  if (!response.ok) {
    throw Object.assign(
      new Error(
        response.status === 401 || response.status === 403
          ? "OpenRouter rejected the API key."
          : response.status === 402
            ? "OpenRouter reported an exhausted credit balance."
            : "This OpenRouter model could not complete the request.",
      ),
      {
        status: 503,
        statusCode: response.status,
        model,
        detail: detail.slice(0, 300),
      },
    );
  }
  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content || "";
  if (!text)
    throw Object.assign(
      new Error("The OpenRouter model returned an empty response."),
      { status: 503, model },
    );
  return { text, provider: "openrouter", model };
}

async function callOpenRouterWithRotation({
  authorization,
  configuredModel,
  system,
  prompt,
}) {
  const candidates = getOpenRouterModelCandidates(configuredModel);
  const attempts = Math.min(
    candidates.length,
    Math.min(
      8,
      Math.max(1, Number(process.env.OPENROUTER_MAX_MODEL_ATTEMPTS) || 3),
    ),
  );
  const failures = [];
  for (const model of candidates.slice(0, attempts)) {
    try {
      return await callOpenRouterModel({
        authorization,
        model,
        system,
        prompt,
      });
    } catch (error) {
      failures.push({
        model,
        message: error?.message || "unknown error",
        statusCode: error?.statusCode || 0,
      });
      // An invalid key will fail for every model; stop early.
      if (error?.statusCode === 401 || error?.statusCode === 403) break;
    }
  }
  throw Object.assign(
    new Error(
      "All attempted OpenRouter free models were unavailable. Please try again shortly.",
    ),
    {
      status: 503,
      detail: failures
        .map((failure) => `${failure.model}: ${failure.statusCode || "network"}`)
        .join(" | ")
        .slice(0, 800),
    },
  );
}

async function generateJson(options) {
  const authorization =
    options.authorization ||
    (options.openRouterKey ? `Bearer ${options.openRouterKey}` : "");
  let result;
  if (authorization) {
    try {
      result = await callOpenRouterWithRotation({
        authorization,
        configuredModel: options.openRouterModel,
        system: options.system,
        prompt: options.prompt,
      });
    } catch (error) {
      if (!options.geminiKey) throw error;
      // Gemini remains only a last-resort fallback when OpenRouter fails.
      result = await callGemini({
        apiKey: options.geminiKey,
        model: options.geminiModel,
        system: options.system,
        prompt: options.prompt,
        signal: AbortSignal.timeout(45_000),
      });
    }
  } else if (options.geminiKey) {
    result = await callGemini({
      apiKey: options.geminiKey,
      model: options.geminiModel,
      system: options.system,
      prompt: options.prompt,
      signal: AbortSignal.timeout(45_000),
    });
  } else {
    throw Object.assign(
      new Error(
        "No OpenRouter API key is configured. Add OPENROUTER_API_KEY on the server or an OpenRouter key in Translator settings.",
      ),
      { status: 503 },
    );
  }
  let parsed;
  try {
    let cleaned = String(result.text)
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace > 0 || (firstBrace === 0 && lastBrace < cleaned.length - 1)) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }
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
  const normalized = normalizeExplanation(generated.json, question);
  const parsed = ExplanationSchema.safeParse(normalized);
  if (!parsed.success)
    throw Object.assign(
      new Error("The AI explanation did not match the expected format. Please try again."),
      {
        status: 502,
        detail: `${parsed.error.message}\n${JSON.stringify(generated.json).slice(0, 1200)}`,
      },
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
  const normalizedDraft = normalizeDraftQuestion(
    generated.json,
    topic || "general",
  );
  const parsed = DraftQuestionSchema.safeParse(normalizedDraft);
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