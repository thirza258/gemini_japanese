import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_MODEL } from "../src/utils/crypto";
import {
  calculateMoraCount,
  evaluateSpeakingAnalysis,
  explainConceptWithTutor,
  evaluateSentenceProduction,
} from "../src/ai_handler/tutor";

test("free OpenRouter model is configured by default", () => {
  assert.ok(
    DEFAULT_MODEL.includes(":free") || DEFAULT_MODEL === "openrouter/free",
    `Expected DEFAULT_MODEL (${DEFAULT_MODEL}) to be a free model ending in :free or openrouter/free`,
  );
});

test("Japanese mora calculation accurately accounts for small kana and geminates", () => {
  // ひらがな = ひ・ら・が・な = 4 morae
  assert.equal(calculateMoraCount("ひらがな"), 4);

  // きょうと (京都) = きょ・う・と = 3 morae (small ょ combines with き)
  assert.equal(calculateMoraCount("きょうと"), 3);

  // がっこう (学校) = が・っ・こ・う = 4 morae (sokuon っ counts as 1 mora)
  assert.equal(calculateMoraCount("がっこう"), 4);

  // コーヒー = コ・ー・ヒ・ー = 4 morae (long vowel mark ー counts as 1 mora)
  assert.equal(calculateMoraCount("コーヒー"), 4);
});

test("Speaking analysis computes speech rate in mora/sec and evaluates fluency tiers", () => {
  const text = "私は二年間日本語を勉強しています。"; // ~20 morae
  const analysis = evaluateSpeakingAnalysis({
    transcript: text,
    targetText: text,
    durationSeconds: 4.0, // 20 / 4 = 5.0 mora/sec (natural benchmark)
  });

  assert.ok(analysis.moraCount > 10);
  assert.ok(analysis.speechRateMoraPerSec >= 4.0 && analysis.speechRateMoraPerSec <= 6.5);
  assert.ok(analysis.fluencyScore >= 85);
  assert.ok(["A+", "A", "B+"].includes(analysis.fluencyTier));
  assert.ok(analysis.feedback.includes("mora/sec"));
});

test("AI Tutor explanation provides structured output with Japanese-to-Japanese paraphrasing", async () => {
  const result = await explainConceptWithTutor({
    concept: "〜わけではない",
    learnerLevel: "N2",
  });

  assert.ok(result.grammar_point.length > 0);
  assert.ok(result.meaning.length > 0);
  assert.ok(result.simple_japanese.length > 0, "Should include simple Japanese paraphrase (簡単な日本語)");
  assert.ok(result.breakdown.length > 0);
  assert.ok(result.examples.length > 0);
  assert.ok(result.challenge_prompt.length > 0);
});

test("Sentence production evaluates student Japanese and offers natural phrasing", async () => {
  const result = await evaluateSentenceProduction({
    prompt: "I have been studying Japanese for two years.",
    userJapanese: "私は二年間日本語を勉強しています。",
    level: "N3",
  });

  assert.ok(typeof result.isCorrect === "boolean");
  assert.ok(result.naturalnessScore >= 0 && result.naturalnessScore <= 100);
  assert.ok(result.naturalSentence.length > 0);
  assert.ok(result.feedback.length > 0);
});
