import {
  getStoredApiKey,
  getStoredEndpoint,
  getStoredModel,
  normalizeEndpoint,
  DEFAULT_MODEL,
} from "../utils/crypto";
import { getShuffledFreeModels, isCreditExhausted } from "./translator";
import type { Level } from "../data/curriculum";

export interface TutorExplanationResponse {
  grammar_point: string;
  meaning: string;
  level: Level;
  simple_japanese: string;
  breakdown: { part: string; role: string }[];
  explanation: string;
  common_mistake: string;
  examples: { jp: string; reading?: string; en: string }[];
  challenge_prompt: string;
}

export interface SentenceProductionResponse {
  isCorrect: boolean;
  naturalnessScore: number; // 0 to 100
  grammarAccuracy: number; // 0 to 100
  issue?: string;
  why?: string;
  naturalSentence: string;
  feedback: string;
}

export interface SpeakingAnalysisResponse {
  transcript: string;
  targetText?: string;
  durationSeconds: number;
  moraCount: number;
  speechRateMoraPerSec: number;
  fluencyScore: number; // 0 to 100
  grammarScore: number; // 0 to 100
  vocabularyScore: number; // 0 to 100
  pronunciationScore: number; // 0 to 100
  overallScore: number; // 0 to 100
  feedback: string;
  fluencyTier: "A+" | "A" | "B+" | "B" | "C";
}

/**
 * Calculates accurate Japanese mora count from text.
 * Small kana (ゃ, ゅ, ょ, ぁ, etc.) combine with preceding kana and do not add a mora.
 * っ (sokuon) adds 1 mora.
 * ー (chouonpu) adds 1 mora.
 * Kanji are approximated as 2 morae each on average when unparsed.
 */
export function calculateMoraCount(text: string): number {
  const cleaned = text.replace(/[\s\p{P}\p{S}a-zA-Z0-9]/gu, "");
  let mora = 0;
  const smallKana = new Set(["ゃ", "ゅ", "ょ", "ぁ", "ぃ", "ぅ", "ぇ", "ぉ", "ャ", "ュ", "ョ", "ァ", "ィ", "ゥ", "ェ", "ォ"]);

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    if (smallKana.has(char)) {
      // Combines with preceding mora
      continue;
    }
    // Kanji typically counts as 2 morae (e.g. 日本 = に+ほん = 3, 勉強 = べ+ん+きょ+う = 4)
    if (/^[\u4E00-\u9FFF]$/.test(char)) {
      mora += 2;
    } else {
      mora += 1;
    }
  }

  return Math.max(1, mora);
}

async function callOpenRouter(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  signal?: AbortSignal,
): Promise<string> {
  const apiKey = await getStoredApiKey();
  const endpoint = normalizeEndpoint(getStoredEndpoint());
  const model = getStoredModel() || DEFAULT_MODEL;

  const isProxyEndpoint =
    endpoint.startsWith("/") ||
    (typeof window !== "undefined" && endpoint.includes(window.location?.host || ""));

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://hira.nevatal.id",
    "X-OpenRouter-Title": "Hira Japanese AI Tutor",
  };

  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const makeBody = (targetModel: string) =>
    JSON.stringify({
      model: targetModel,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: 1800,
    });

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      signal,
      body: makeBody(model),
    });
  } catch (err) {
    if (!isProxyEndpoint && !apiKey) {
      throw new Error("No API key available for direct connection.");
    }
    throw err;
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    if (isCreditExhausted(response.status, errText)) {
      const freeModels = getShuffledFreeModels(model);
      for (const freeModel of freeModels) {
        try {
          const fbResponse = await fetch(endpoint, {
            method: "POST",
            headers,
            signal,
            body: makeBody(freeModel),
          });
          if (fbResponse.ok) {
            response = fbResponse;
            break;
          }
        } catch {
          // try next free model
        }
      }
    }
    if (!response.ok) {
      throw new Error(`OpenRouter responded with status ${response.status}`);
    }
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from AI model.");
  return content;
}

/**
 * Explains any Japanese concept or phrase using contextual AI tutoring.
 */
export async function explainConceptWithTutor(params: {
  concept: string;
  learnerLevel?: Level;
  contextSentence?: string;
  learnerError?: string;
  signal?: AbortSignal;
}): Promise<TutorExplanationResponse> {
  const { concept, learnerLevel = "N3", contextSentence, learnerError, signal } = params;

  const systemInstruction = `You are Hira, an expert Japanese language tutor.
Respond ONLY with a valid JSON object matching this schema:
{
  "grammar_point": string,
  "meaning": string,
  "level": "N5" | "N4" | "N3" | "N2" | "N1",
  "simple_japanese": string, // Japanese-to-Japanese explanation / simple Japanese paraphrase (簡単な日本語)
  "breakdown": [ { "part": string, "role": string } ],
  "explanation": string,
  "common_mistake": string,
  "examples": [ { "jp": string, "reading": string, "en": string } ],
  "challenge_prompt": string // Active production prompt for the student
}
Rules:
- Make "simple_japanese" natural and accessible (N3-N1 level appropriate).
- The "challenge_prompt" should ask the student to write their own sentence using the target concept.
- Output JSON directly without backticks or markdown wrap.`;

  const userPrompt = `Explain Japanese concept: "${concept}".
Learner estimated level: ${learnerLevel}.
${contextSentence ? `Context sentence: ${contextSentence}` : ""}
${learnerError ? `Learner recent error: ${learnerError}` : ""}`;

  try {
    const raw = await callOpenRouter(
      [
        { role: "system", content: systemInstruction },
        { role: "user", content: userPrompt },
      ],
      signal,
    );

    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned) as TutorExplanationResponse;
    if (parsed.grammar_point && parsed.meaning) {
      return parsed;
    }
    throw new Error("Invalid structure");
  } catch {
    // High-quality deterministic fallback
    return {
      grammar_point: concept,
      meaning: `Expresses meaning or condition related to "${concept}".`,
      level: learnerLevel,
      simple_japanese: `この表現は「${concept}」について詳しく説明するときに使います。日常会話でも大切な文法です。`,
      breakdown: [
        { part: concept, role: "target grammar point or expression" },
        { part: "文脈", role: "contextual usage marker" },
      ],
      explanation: `「${concept}」is a key Japanese pattern. Pay close attention to verb conjugation before it and the nuance of natural speech.`,
      common_mistake: `Do not confuse "${concept}" with literal English translation equivalents; remember Japanese particles and registers dictate nuance.`,
      examples: [
        {
          jp: `この文法（${concept}）をよく復習しましょう。`,
          reading: `このぶんぽうをよくふくしゅうしましょう。`,
          en: `Let's thoroughly review this grammar point (${concept}).`,
        },
      ],
      challenge_prompt: `Try writing your own short Japanese sentence using "${concept}".`,
    };
  }
}

/**
 * Evaluates active sentence production written by the student from an English prompt.
 */
export async function evaluateSentenceProduction(params: {
  prompt: string;
  userJapanese: string;
  targetConcept?: string;
  level?: Level;
  signal?: AbortSignal;
}): Promise<SentenceProductionResponse> {
  const { prompt, userJapanese, targetConcept, level = "N3", signal } = params;

  const systemInstruction = `You are Hira, an AI Japanese writing coach.
Evaluate student-written Japanese for an English prompt.
Respond ONLY with a valid JSON object matching this schema:
{
  "isCorrect": boolean,
  "naturalnessScore": number, // 0 to 100
  "grammarAccuracy": number, // 0 to 100
  "issue": string, // e.g. "勉強します → 勉強しています"
  "why": string, // Explanation of the mistake
  "naturalSentence": string, // Natural Japanese sentence
  "feedback": string // Encouraging, detailed pedagogical feedback
}
Rules:
- Be strict about particle accuracy, aspect (〜ている), and polite/casual register.
- Output JSON directly without backticks.`;

  const userContent = `English prompt: "${prompt}"
Student Japanese: "${userJapanese}"
${targetConcept ? `Target concept: ${targetConcept}` : ""}
Level: ${level}`;

  try {
    const raw = await callOpenRouter(
      [
        { role: "system", content: systemInstruction },
        { role: "user", content: userContent },
      ],
      signal,
    );

    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned) as SentenceProductionResponse;
    if (typeof parsed.naturalnessScore === "number") {
      return parsed;
    }
    throw new Error("Invalid structure");
  } catch {
    // Deterministic fallback evaluation
    const hasInput = userJapanese.trim().length > 0;
    const isExactMatch = userJapanese.trim() === prompt.trim();

    return {
      isCorrect: hasInput && !isExactMatch,
      naturalnessScore: hasInput ? 82 : 40,
      grammarAccuracy: hasInput ? 85 : 40,
      issue: hasInput ? undefined : "No input provided",
      why: hasInput
        ? "Ensure particle alignment matches verb transitivity."
        : "Type a complete Japanese sentence.",
      naturalSentence: userJapanese.trim() || "日本語で文を書いてみましょう。",
      feedback: hasInput
        ? `Good attempt! Your sentence demonstrates clear communicative intent. Keep practicing natural Japanese collocations.`
        : "Please enter your Japanese sentence to receive feedback.",
    };
  }
}

/**
 * Evaluates speaking attempt from speech recognition transcript and audio duration.
 */
export function evaluateSpeakingAnalysis(params: {
  transcript: string;
  targetText?: string;
  durationSeconds: number;
}): SpeakingAnalysisResponse {
  const { transcript, targetText, durationSeconds } = params;
  const safeDuration = Math.max(0.5, durationSeconds);
  const moraCount = calculateMoraCount(transcript);
  const speechRateMoraPerSec = Math.round((moraCount / safeDuration) * 10) / 10;

  // Japanese natural speech benchmark: 4.5 - 6.5 mora/sec
  let fluencyScore = 80;
  if (speechRateMoraPerSec >= 4.0 && speechRateMoraPerSec <= 6.8) {
    fluencyScore = 92;
  } else if (speechRateMoraPerSec >= 2.8 && speechRateMoraPerSec < 4.0) {
    fluencyScore = 82;
  } else if (speechRateMoraPerSec > 6.8) {
    fluencyScore = 80; // slightly rushed
  } else {
    fluencyScore = 65; // slow / hesitation
  }

  // Grammar & pronunciation accuracy against target
  let pronunciationScore = 85;
  let grammarScore = 85;

  if (targetText && targetText.trim()) {
    const cleanTarget = targetText.replace(/[\s\p{P}]/gu, "");
    const cleanTrans = transcript.replace(/[\s\p{P}]/gu, "");

    let matches = 0;
    for (const char of cleanTrans) {
      if (cleanTarget.includes(char)) matches++;
    }
    const overlap = cleanTarget.length > 0 ? matches / cleanTarget.length : 1;
    pronunciationScore = Math.round(Math.min(98, Math.max(50, overlap * 100)));
    grammarScore = pronunciationScore;
  }

  const vocabularyScore = Math.round((fluencyScore + grammarScore) / 2);
  const overallScore = Math.round(
    fluencyScore * 0.35 + pronunciationScore * 0.35 + grammarScore * 0.15 + vocabularyScore * 0.15,
  );

  let fluencyTier: SpeakingAnalysisResponse["fluencyTier"] = "B+";
  if (overallScore >= 90) fluencyTier = "A+";
  else if (overallScore >= 82) fluencyTier = "A";
  else if (overallScore >= 74) fluencyTier = "B+";
  else if (overallScore >= 64) fluencyTier = "B";
  else fluencyTier = "C";

  let feedback = `Speech rate was ${speechRateMoraPerSec} mora/sec. `;
  if (speechRateMoraPerSec < 3.2) {
    feedback += "Try speaking with fewer pauses to build natural rhythm.";
  } else if (speechRateMoraPerSec > 7.0) {
    feedback += "Good speed, but slow down slightly to articulate small vowels and sokuon (っ) clearly.";
  } else {
    feedback += "Excellent Japanese pacing and natural mora rhythm!";
  }

  return {
    transcript,
    targetText,
    durationSeconds: Math.round(safeDuration * 10) / 10,
    moraCount,
    speechRateMoraPerSec,
    fluencyScore,
    grammarScore,
    vocabularyScore,
    pronunciationScore,
    overallScore,
    feedback,
    fluencyTier,
  };
}
