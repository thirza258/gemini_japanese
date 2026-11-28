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
import { evaluateJapaneseInput } from "@gemini-japanese/japanese";

export class MockJapaneseAIProvider implements JapaneseAIProvider {
  async generateExercise(req: GenerateExerciseRequest): Promise<GeneratedExercise> {
    return {
      prompt: `[${req.level} ${req.skill}] 次の文の（　）に入る最も適当なものはどれですか。毎日図書館（　）勉強します。`,
      options: ["で", "に", "を", "へ"],
      answer: "で",
      explanation: "Location of an action is marked by particle で (図書館で勉強する).",
    };
  }

  async evaluateAnswer(req: EvaluateAnswerRequest): Promise<SentenceProductionResponse> {
    const evaluation = evaluateJapaneseInput(req.userSentence, req.expectedRegister || "polite");
    const isCorrect = evaluation.isAccurate && evaluation.corrections.length === 0;

    let issue: string | undefined;
    let why: string | undefined;
    let naturalSentence = req.userSentence;

    if (evaluation.corrections.length > 0) {
      const topIssue = evaluation.corrections[0];
      issue = topIssue.explanation;
      why = topIssue.nuanceTips || "Check particle usage and register.";
      naturalSentence = req.userSentence.replace(topIssue.original, topIssue.corrected);
    }

    return {
      isCorrect,
      naturalnessScore: evaluation.overallNaturalness,
      grammarAccuracy: isCorrect ? 95 : 60,
      issue,
      why,
      naturalSentence,
      feedback: isCorrect
        ? "とても自然な日本語です！文法も合っています。"
        : `少し不自然な点があります: ${issue || "語彙や助詞を確認しましょう。"}`,
    };
  }

  async generateConversation(
    req: GenerateConversationRequest
  ): Promise<GeneratedConversationResponse> {
    const lastUserMsg = [...req.messages].reverse().find((m) => m.role === "user")?.content || "";
    const evaluation = evaluateJapaneseInput(lastUserMsg);

    return {
      reply: `はい、承知いたしました！「${lastUserMsg.slice(0, 15)}...」についてですね。次はどうなさいますか？`,
      corrections: evaluation.corrections,
      naturalAlternative: evaluation.corrections.length > 0 ? "もう少し自然に表現すると良いですね。" : undefined,
      followUpPrompt: "もっと詳しく教えていただけますか？",
    };
  }

  async explainGrammar(req: ExplainGrammarRequest): Promise<TutorExplanationResponse> {
    return {
      grammar_point: req.grammarPoint,
      meaning: `${req.grammarPoint} represents an important Japanese pattern.`,
      level: req.userLevel,
      simple_japanese: `この文法は「${req.grammarPoint}」という意味を表します。`,
      breakdown: [
        { part: req.grammarPoint, role: "grammar pattern" },
      ],
      explanation: `Detailed explanation for ${req.grammarPoint} targeted at ${req.userLevel} learners.`,
      common_mistake: "Confusing particle attachments or casual vs polite registers.",
      examples: [
        {
          jp: `例文：${req.grammarPoint}を使って話しましょう。`,
          reading: "れいぶん：つかってはなしましょう。",
          en: "Example sentence using the pattern.",
        },
      ],
      challenge_prompt: `「${req.grammarPoint}」を使って文を作ってみましょう！`,
    };
  }
}
