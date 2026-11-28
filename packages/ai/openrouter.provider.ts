import type {
  JapaneseAIProvider,
  GenerateExerciseRequest,
  GeneratedExercise,
  EvaluateAnswerRequest,
  GenerateConversationRequest,
  GeneratedConversationResponse,
  ExplainGrammarRequest,
} from "./provider.interface";
import type {
  SentenceProductionResponse,
  TutorExplanationResponse,
} from "@gemini-japanese/types";
import {
  validateConversationOutput,
  validateEvaluationOutput,
  validateExerciseOutput,
  validateGrammarExplanation,
} from "./validator";
import { MockJapaneseAIProvider } from "./mock.provider";

export interface OpenRouterConfig {
  baseUrl: string;
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
}

export class OpenRouterJapaneseProvider implements JapaneseAIProvider {
  private fallback = new MockJapaneseAIProvider();

  constructor(private config: OpenRouterConfig) {}

  private async callChatApi(messages: { role: string; content: string }[]): Promise<any> {
    const endpoint = `${this.config.baseUrl}/api/openrouter/chat/completions`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.config.apiKey) {
      headers["Authorization"] = `Bearer ${this.config.apiKey}`;
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: this.config.model || "openrouter/free",
        messages,
        response_format: { type: "json_object" },
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(this.config.timeoutMs || 25_000),
    });

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Empty model completion");
    }

    return JSON.parse(content);
  }

  async generateExercise(req: GenerateExerciseRequest): Promise<GeneratedExercise> {
    try {
      const messages = [
        {
          role: "system",
          content:
            "You are an expert Japanese teacher. Generate a single multiple-choice JLPT question in JSON format with keys: prompt, options (array of 4 choices), answer (matching one option exactly), explanation. Output ONLY valid JSON.",
        },
        {
          role: "user",
          content: `Generate an exercise for JLPT Level ${req.level}, skill: ${req.skill}${
            req.topic ? `, topic: ${req.topic}` : ""
          }.`,
        },
      ];

      const raw = await this.callChatApi(messages);
      return validateExerciseOutput(raw);
    } catch {
      return this.fallback.generateExercise(req);
    }
  }

  async evaluateAnswer(req: EvaluateAnswerRequest): Promise<SentenceProductionResponse> {
    try {
      const messages = [
        {
          role: "system",
          content:
            "You are an expert Japanese language evaluator. Evaluate the student's Japanese sentence for grammar accuracy, naturalness, and politeness register. Return a JSON object with: isCorrect (boolean), naturalnessScore (0-100), grammarAccuracy (0-100), issue (string or null), why (string or null), naturalSentence (string), feedback (string). Output ONLY valid JSON.",
        },
        {
          role: "user",
          content: `Target context: "${req.targetContext}". Expected level: ${req.level}. Register: ${req.expectedRegister || "polite"}. Student sentence: "${req.userSentence}".`,
        },
      ];

      const raw = await this.callChatApi(messages);
      return validateEvaluationOutput(raw);
    } catch {
      return this.fallback.evaluateAnswer(req);
    }
  }

  async generateConversation(
    req: GenerateConversationRequest
  ): Promise<GeneratedConversationResponse> {
    try {
      const messages = [
        {
          role: "system",
          content: `You are an AI Japanese tutor roleplaying in the scenario "${req.scenario}". User JLPT level: ${req.userLevel}. Keep your Japanese natural and appropriate for this level. Correct mistakes gently. Return JSON with keys: reply (string in Japanese), corrections (array of {original, corrected, category, isGrammaticallyCorrect, isNatural, naturalnessScore, explanation, nuanceTips}), naturalAlternative (optional string), followUpPrompt (optional question to keep conversation flowing). Output ONLY valid JSON.`,
        },
        ...req.messages,
      ];

      const raw = await this.callChatApi(messages);
      return validateConversationOutput(raw);
    } catch {
      return this.fallback.generateConversation(req);
    }
  }

  async explainGrammar(req: ExplainGrammarRequest): Promise<TutorExplanationResponse> {
    try {
      const messages = [
        {
          role: "system",
          content: `You are a Japanese grammar master. Explain the requested grammar point for a ${req.userLevel} learner in ${req.explanationLanguage || "English"}. Return JSON with: grammar_point, meaning, level, simple_japanese, breakdown (array of {part, role}), explanation, common_mistake, examples (array of {jp, reading, en}), challenge_prompt. Output ONLY valid JSON.`,
        },
        {
          role: "user",
          content: `Explain grammar point: ${req.grammarPoint}.`,
        },
      ];

      const raw = await this.callChatApi(messages);
      return validateGrammarExplanation(raw);
    } catch {
      return this.fallback.explainGrammar(req);
    }
  }
}
