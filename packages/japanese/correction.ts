import type {
  CorrectionItem,
  MistakeSeverity,
  RegisterLevel,
} from "@gemini-japanese/types";

/**
 * Common Japanese error patterns rulebook for fast offline evaluation and instant client feedback.
 */
export interface ErrorPatternRule {
  id: string;
  category: MistakeSeverity;
  matchRegex: RegExp;
  fix: (match: RegExpExecArray, fullText: string) => string;
  explanation: string;
  isGrammaticallyCorrect: boolean;
  isNatural: boolean;
  naturalnessScore: number;
  nuanceTips?: string;
}

export const JAPANESE_ERROR_RULES: ErrorPatternRule[] = [
  {
    id: "mashita-desu",
    category: "grammar",
    matchRegex: /ましたです/g,
    fix: () => "ました",
    explanation:
      "「〜ましたです」is redundant.「〜ました」already includes polite past inflection.",
    isGrammaticallyCorrect: false,
    isNatural: false,
    naturalnessScore: 20,
    nuanceTips: "Use either「見ました」or「見たのです」depending on emphasis.",
  },
  {
    id: "deshita-desu",
    category: "grammar",
    matchRegex: /でしたです/g,
    fix: () => "でした",
    explanation:
      "「〜でしたです」is grammatically incorrect.「〜でした」is already the polite past form of だ/です.",
    isGrammaticallyCorrect: false,
    isNatural: false,
    naturalnessScore: 20,
  },
  {
    id: "taberu-mashita",
    category: "grammar",
    matchRegex: /食べるました/g,
    fix: () => "食べました",
    explanation:
      "Polite past of 一段 verb 食べる attaches to the stem (食べ) -> 食べました.",
    isGrammaticallyCorrect: false,
    isNatural: false,
    naturalnessScore: 10,
  },
  {
    id: "gohan-o-nomu",
    category: "vocabulary",
    matchRegex: /ご飯を飲/g,
    fix: () => "ご飯を食",
    explanation:
      "Rice/meals (ご飯) are eaten (食べる), not drunk (飲む).",
    isGrammaticallyCorrect: true, // syntactically valid SVO, but semantically wrong word
    isNatural: false,
    naturalnessScore: 15,
    nuanceTips: "Use 食べる for solid foods, 飲む for liquids.",
  },
  {
    id: "kirei-i",
    category: "grammar",
    matchRegex: /きれい([いイ])/g,
    fix: () => "きれいな",
    explanation:
      "きれい is a な-adjective (形容動詞), despite ending in い sound (綺麗). Use きれいな before nouns.",
    isGrammaticallyCorrect: false,
    isNatural: false,
    naturalnessScore: 25,
  },
  {
    id: "anata-overuse",
    category: "naturalness",
    matchRegex: /あなたは/g,
    fix: () => "",
    explanation:
      "Frequent use of「あなた」sounds distant, textbook-like, or accusatory in natural Japanese. Use the person's name + さん or omit the subject.",
    isGrammaticallyCorrect: true,
    isNatural: false,
    naturalnessScore: 50,
    nuanceTips: "In natural Japanese, subjects are usually omitted when obvious from context.",
  },
  {
    id: "watashi-wa-overuse",
    category: "naturalness",
    matchRegex: /私は.*私は/g,
    fix: (_match, full) => full.replace(/私は/, ""),
    explanation:
      "Repeatedly saying「私は」in the same passage sounds unnatural. Once the topic is established, drop 私は.",
    isGrammaticallyCorrect: true,
    isNatural: false,
    naturalnessScore: 60,
  },
  {
    id: "particle-ni-iku",
    category: "particle",
    matchRegex: /([東京|大阪|学校|駅|家])を(行[きく]|来[るき]|帰[るり])/g,
    fix: (m) => `${m[1]}へ${m[2]}`,
    explanation:
      "Destinations for directional motion verbs (行く/来る/帰る) take に or へ, not を.",
    isGrammaticallyCorrect: false,
    isNatural: false,
    naturalnessScore: 20,
    nuanceTips: "に marks destination/arrival point; へ marks general direction.",
  },
];

/**
 * Evaluates student input Japanese for common learner errors, naturalness, and politeness register.
 */
export function evaluateJapaneseInput(
  text: string,
  targetRegister: RegisterLevel = "polite"
): {
  corrections: CorrectionItem[];
  isAccurate: boolean;
  overallNaturalness: number;
} {
  const corrections: CorrectionItem[] = [];

  for (const rule of JAPANESE_ERROR_RULES) {
    const regex = new RegExp(rule.matchRegex.source, rule.matchRegex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const fixed = rule.fix(match, text);
      corrections.push({
        original: match[0],
        corrected: fixed,
        category: rule.category,
        isGrammaticallyCorrect: rule.isGrammaticallyCorrect,
        isNatural: rule.isNatural,
        naturalnessScore: rule.naturalnessScore,
        explanation: rule.explanation,
        nuanceTips: rule.nuanceTips,
      });
    }
  }

  // Check register mismatch
  if (targetRegister === "polite" && /だ$|る$|ない$|た$/g.test(text.trim())) {
    if (!text.endsWith("です") && !text.endsWith("ます") && !text.endsWith("でした") && !text.endsWith("ました")) {
      corrections.push({
        original: text,
        corrected: `${text} (Polite: 〜です / 〜ます)`,
        category: "register",
        isGrammaticallyCorrect: true,
        isNatural: false,
        naturalnessScore: 65,
        explanation:
          "Sentence ends in casual/plain form, but polite register (丁寧語) was requested.",
        nuanceTips: "Conjugate the final predicate with です / ます for polite conversation.",
      });
    }
  }

  const isAccurate = corrections.every((c) => c.isGrammaticallyCorrect);
  const naturalnessScores = corrections.map((c) => c.naturalnessScore);
  const overallNaturalness =
    naturalnessScores.length > 0
      ? Math.round(
          naturalnessScores.reduce((sum, s) => sum + s, 0) / naturalnessScores.length
        )
      : 95;

  return {
    corrections,
    isAccurate,
    overallNaturalness,
  };
}
