import type {
  CorrectionItem,
  Level,
  SentenceProductionResponse,
  SkillType,
  TutorExplanationResponse,
} from "@gemini-japanese/types";

export interface GenerateExerciseRequest {
  level: Level;
  skill: SkillType;
  topic?: string;
}

export interface GeneratedExercise {
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface EvaluateAnswerRequest {
  userSentence: string;
  targetContext: string;
  level: Level;
  expectedRegister?: "casual" | "polite" | "formal" | "business" | "keigo";
}

export interface GenerateConversationRequest {
  scenario: string;
  userLevel: Level;
  messages: { role: "user" | "assistant"; content: string }[];
}

export interface GeneratedConversationResponse {
  reply: string;
  corrections?: CorrectionItem[];
  naturalAlternative?: string;
  followUpPrompt?: string;
}

export interface ExplainGrammarRequest {
  grammarPoint: string;
  userLevel: Level;
  explanationLanguage?: "English" | "Indonesian" | "Japanese";
}

export interface JapaneseAIProvider {
  generateExercise(req: GenerateExerciseRequest): Promise<GeneratedExercise>;
  evaluateAnswer(req: EvaluateAnswerRequest): Promise<SentenceProductionResponse>;
  generateConversation(req: GenerateConversationRequest): Promise<GeneratedConversationResponse>;
  explainGrammar(req: ExplainGrammarRequest): Promise<TutorExplanationResponse>;
}
