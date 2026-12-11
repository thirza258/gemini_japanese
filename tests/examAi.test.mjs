import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_FREE_MODELS,
  getOpenRouterModelCandidates,
  getShuffledFreeModels,
} from "../server/openrouter-free-models.mjs";
import { explainQuestionWithAi } from "../server/exams/ai.mjs";

test("OpenRouter free-model rotation keeps every model and uses a random order", () => {
  const shuffled = getShuffledFreeModels();
  assert.equal(shuffled.length, DEFAULT_FREE_MODELS.length);
  assert.deepEqual(
    [...shuffled].sort(),
    [...DEFAULT_FREE_MODELS].sort(),
  );
  assert.equal(new Set(shuffled).size, shuffled.length);
});

test("a configured OpenRouter model is tried before shuffled free models", () => {
  const candidates = getOpenRouterModelCandidates("custom/model");
  assert.equal(candidates[0], "custom/model");
  assert.equal(candidates.length, DEFAULT_FREE_MODELS.length + 1);
  assert.equal(new Set(candidates).size, candidates.length);
  assert.ok(
    candidates
      .slice(1)
      .every((model) => model.endsWith(":free") || model === "openrouter/free"),
  );
});

test("exam explanations fall through shuffled OpenRouter models on failure", async (context) => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  context.after(() => {
    globalThis.fetch = originalFetch;
  });
  globalThis.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    calls.push(body.model);
    if (calls.length === 1) {
      return new Response(JSON.stringify({ error: { message: "insufficient credits" } }), {
        status: 402,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (calls.length === 2) {
      return new Response("model busy", { status: 429 });
    }
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: "The particle marks the object.",
                why_correct: "を marks the direct object of 勉強します.",
                why_others: ["が marks the subject.", "に marks a time or target."],
                grammar: "Noun + を + transitive verb.",
                vocabulary: ["勉強 — べんきょう — study"],
                example: "毎日、日本語を勉強します。",
                next_step: "Review object particles.",
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const result = await explainQuestionWithAi({
    question: {
      sectionType: "vocabulary",
      topic: "particles",
      prompt: "わたしは毎日、日本語___勉強します。",
      options: [
        { index: 0, label: "を" },
        { index: 1, label: "が" },
        { index: 2, label: "に" },
        { index: 3, label: "で" },
      ],
      correctAnswer: "を",
      yourAnswer: "が",
      explanation: "「勉強します」の対象には「を」を使います。",
      passage: null,
      audioScript: null,
    },
    result: { title: "JLPT N5", examType: "JLPT", level: "N5" },
    language: "en",
    openRouterKey: "test-openrouter-key",
  });

  assert.equal(result.provider, "openrouter");
  assert.equal(result.language, "en");
  assert.equal(result.explanation.why_others.length, 2);
  assert.equal(calls.length, 3);
  assert.equal(new Set(calls).size, 3);
  assert.ok(calls.every((model) => model.endsWith(":free") || model === "openrouter/free"));
});