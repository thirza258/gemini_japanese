import {
  AIConversationResponseSchema,
  GeneratedExerciseSchema,
  SentenceProductionSchema,
  TutorExplanationSchema,
} from "@gemini-japanese/validation";
import type {
  GeneratedExercise,
  GeneratedConversationResponse,
} from "./provider.interface";
import type {
  SentenceProductionResponse,
  TutorExplanationResponse,
} from "@gemini-japanese/types";

export class AIValidationError extends Error {
  constructor(message: string, public details?: unknown) {
    super(message);
    this.name = "AIValidationError";
  }
}

/**
 * Validates AI-generated exercise output according to schema and Japanese content rules.
 */
export function validateExerciseOutput(raw: unknown): GeneratedExercise {
  const parsed = GeneratedExerciseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AIValidationError(
      "Exercise generation response failed schema validation",
      parsed.error.format()
    );
  }

  const { prompt, options, answer } = parsed.data;

  // Japanese content validation: must contain Japanese characters in prompt or options
  const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(
    prompt + options.join("")
  );
  if (!hasJapanese) {
    throw new AIValidationError(
      "Exercise content does not contain valid Japanese characters."
    );
  }

  // Answer must be one of the options
  if (!options.includes(answer)) {
    throw new AIValidationError(
      "Exercise answer does not match any of the provided options."
    );
  }

  // Duplicate check: options should be distinct
  const uniqueOptions = new Set(options);
  if (uniqueOptions.size !== options.length) {
    throw new AIValidationError("Exercise options must all be distinct.");
  }

  return parsed.data;
}

/**
 * Validates AI sentence evaluation output according to schema and sanity bounds.
 */
export function validateEvaluationOutput(raw: unknown): SentenceProductionResponse {
  const parsed = SentenceProductionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AIValidationError(
      "Sentence evaluation response failed schema validation",
      parsed.error.format()
    );
  }

  const data = parsed.data;
  if (data.naturalnessScore < 0 || data.naturalnessScore > 100) {
    throw new AIValidationError("Invalid naturalness score range.");
  }

  return data;
}

/**
 * Validates AI conversation turn response.
 */
export function validateConversationOutput(raw: unknown): GeneratedConversationResponse {
  const parsed = AIConversationResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AIValidationError(
      "Conversation response failed schema validation",
      parsed.error.format()
    );
  }
  return parsed.data;
}

/**
 * Validates grammar explanation output.
 */
export function validateGrammarExplanation(raw: unknown): TutorExplanationResponse {
  const parsed = TutorExplanationSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AIValidationError(
      "Grammar explanation failed schema validation",
      parsed.error.format()
    );
  }
  return parsed.data;
}
