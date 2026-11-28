import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseFurigana,
  stripFurigana,
  calculateMoraCount,
  calculateSpeechRate,
  evaluateFluencyTier,
  calculateNextReview,
  sortSrsQueue,
  updateVocabularyMastery,
  evaluateJapaneseInput,
  createInitialDiagnosticState,
  getNextDiagnosticQuestion,
  recordDiagnosticAnswer,
  computeDiagnosticResult,
} from "@gemini-japanese/japanese";
import {
  validateExerciseOutput,
  validateEvaluationOutput,
  validateConversationOutput,
  validateGrammarExplanation,
  AIValidationError,
  MockJapaneseAIProvider,
} from "@gemini-japanese/ai";
import { notificationManager } from "../apps/mobile/src/storage/notificationManager";
import { mobileStorage } from "../apps/mobile/src/storage/localStorage";
import type { SrsCard } from "@gemini-japanese/types";

test("Furigana Engine accurately parses bracket ruby and strips annotations", () => {
  const text = "今日[きょう]は学校[がっこう]に行[い]きます。";
  const segments = parseFurigana(text);

  assert.equal(segments.length, 6);
  assert.equal(segments[0].base, "今日");
  assert.equal(segments[0].ruby, "きょう");
  assert.equal(segments[1].base, "は");
  assert.equal(segments[1].ruby, undefined);
  assert.equal(segments[2].base, "学校");
  assert.equal(segments[2].ruby, "がっこう");

  const plain = stripFurigana(text);
  assert.equal(plain, "今日は学校に行きます。");
});

test("Mora calculation accurately accounts for Japanese small kana, sokuon, and evaluates fluency tiers", () => {
  // きょう (kyo-u) = 2 morae
  assert.equal(calculateMoraCount("きょう"), 2);
  // がっこう (ga-k-ko-u) = 4 morae
  assert.equal(calculateMoraCount("がっこう"), 4);
  // お茶を飲みます (o [1] + cha [2] + o [1] + no [2] + mi [1] + ma [1] + su [1]) = 9 morae
  assert.equal(calculateMoraCount("お茶を飲みます"), 9);

  const rateFast = calculateSpeechRate(20, 3.0); // 6.7 mora/sec
  assert.equal(evaluateFluencyTier(rateFast), "A+");

  const rateComfortable = calculateSpeechRate(12, 3.0); // 4.0 mora/sec
  assert.equal(evaluateFluencyTier(rateComfortable), "B+");

  const rateHesitant = calculateSpeechRate(4, 2.5); // 1.6 mora/sec
  assert.equal(evaluateFluencyTier(rateHesitant), "C");
});

test("SRS SM-2 scheduler updates intervals, lapses, and sorts review queue by priority", () => {
  const initialCard: SrsCard = {
    id: "card-1",
    conceptId: "vocab-taberu",
    skill: "vocabulary",
    level: "N5",
    modalitiesTested: ["recognition"],
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 1,
    lapses: 0,
    dueAt: Date.now() - 1000,
    lastReviewedAt: Date.now() - 86400_000,
  };

  // Good response advances repetitions and interval
  const goodResult = calculateNextReview(initialCard, "good");
  assert.equal(goodResult.repetitions, 2);
  assert.equal(goodResult.intervalDays, 3);
  assert.equal(goodResult.lapses, 0);

  // Again response resets repetitions and records lapse
  const againResult = calculateNextReview(initialCard, "again");
  assert.equal(againResult.repetitions, 0);
  assert.equal(againResult.intervalDays, 0.01);
  assert.equal(againResult.lapses, 1);
  assert.ok(againResult.easeFactor < 2.5);

  // Queue prioritization: Failed items and weak items come first
  const cards: SrsCard[] = [
    { ...initialCard, id: "c-normal", dueAt: Date.now() - 500, repetitions: 3, lapses: 0, easeFactor: 2.5 },
    { ...initialCard, id: "c-failed", dueAt: Date.now() - 500, repetitions: 0, lapses: 2, easeFactor: 2.1 },
    { ...initialCard, id: "c-future", dueAt: Date.now() + 100_000, repetitions: 1, lapses: 0, easeFactor: 2.5 },
  ];

  const sorted = sortSrsQueue(cards);
  assert.equal(sorted[0].id, "c-failed", "Failed items must be prioritized first");
  assert.equal(sorted[2].id, "c-future", "Future due items must be prioritized last");
});

test("Vocabulary system maintains 4-dimensional mastery independently", () => {
  const initialMastery = {
    meaning: 1.0,
    reading: 0.8,
    listening: 0.6,
    production: 0.5,
  };

  const afterListeningSuccess = updateVocabularyMastery(initialMastery, "listening", true);
  assert.equal(afterListeningSuccess.listening, 0.75);
  assert.equal(afterListeningSuccess.production, 0.5, "Production mastery must not change on listening exercise");

  const afterProductionFail = updateVocabularyMastery(afterListeningSuccess, "production", false);
  assert.equal(afterProductionFail.production, 0.3);
});

test("Japanese Correction System distinguishes grammatically correct from unnatural Japanese", () => {
  // Case 1: Grammatical error (ましたです)
  const res1 = evaluateJapaneseInput("昨日、映画を見ましたです。");
  assert.equal(res1.isAccurate, false);
  assert.ok(res1.corrections.some((c) => c.category === "grammar"));

  // Case 2: Grammatically correct but unnatural (anata overuse)
  const res2 = evaluateJapaneseInput("あなたは本を読みますか。あなたは明日どこへ行きますか。");
  const naturalnessIssue = res2.corrections.find((c) => c.category === "naturalness");
  assert.ok(naturalnessIssue);
  assert.equal(naturalnessIssue.isGrammaticallyCorrect, true, "Should recognize as syntactically valid");
  assert.equal(naturalnessIssue.isNatural, false, "Should flag as unnatural in Japanese discourse");

  // Case 3: Directional particle error (東京を行く)
  const res3 = evaluateJapaneseInput("明日、東京を行きます。");
  assert.ok(res3.corrections.some((c) => c.category === "particle"));
});

test("Adaptive JLPT placement test dynamically branches based on answers and estimates level", () => {
  let state = createInitialDiagnosticState();
  assert.equal(state.currentLevel, "N4", "Starts at N4 to balance up and down");

  // Answer first question correctly -> difficulty steps up to N3
  const q1 = getNextDiagnosticQuestion(state);
  assert.ok(q1);
  state = recordDiagnosticAnswer(state, q1, q1.answer);
  assert.equal(state.currentLevel, "N3");

  // Answer second question correctly -> difficulty steps up to N2
  const q2 = getNextDiagnosticQuestion(state);
  assert.ok(q2);
  state = recordDiagnosticAnswer(state, q2, q2.answer);
  assert.equal(state.currentLevel, "N2");

  // Answer third question incorrectly -> difficulty steps down to N3
  const q3 = getNextDiagnosticQuestion(state);
  assert.ok(q3);
  state = recordDiagnosticAnswer(state, q3, "wrong-answer");
  assert.equal(state.currentLevel, "N3");

  // Complete 8 questions to finish diagnostic
  while (!state.isComplete) {
    const q = getNextDiagnosticQuestion(state);
    if (!q) break;
    state = recordDiagnosticAnswer(state, q, q.answer);
  }

  assert.equal(state.isComplete, true);
  const result = computeDiagnosticResult(state.answers);
  assert.ok(["N5", "N4", "N3", "N2", "N1"].includes(result.estimatedJLPT));
  assert.ok(result.skillScores.grammar !== undefined);
  assert.ok(result.skillScores.vocabulary !== undefined);
});

test("AI Content Generation validation enforces schema, Japanese characters, and prevents duplicates", () => {
  // Valid exercise
  const validRaw = {
    prompt: "毎朝、パン（　）食べます。",
    options: ["を", "に", "で", "へ"],
    answer: "を",
    explanation: "Object marker を.",
  };
  const validated = validateExerciseOutput(validRaw);
  assert.equal(validated.answer, "を");

  // Missing Japanese characters throws error
  assert.throws(
    () =>
      validateExerciseOutput({
        prompt: "Choose the correct answer",
        options: ["A", "B", "C", "D"],
        answer: "A",
        explanation: "No Japanese text",
      }),
    AIValidationError
  );

  // Duplicate options throws error
  assert.throws(
    () =>
      validateExerciseOutput({
        prompt: "パン（　）食べる",
        options: ["を", "に", "を", "へ"],
        answer: "を",
        explanation: "Duplicate options",
      }),
    AIValidationError
  );

  // Answer not in options throws error
  assert.throws(
    () =>
      validateExerciseOutput({
        prompt: "パン（　）食べる",
        options: ["に", "で", "へ", "と"],
        answer: "を",
        explanation: "Answer missing from options",
      }),
    AIValidationError
  );
});

test("Mock AI Provider generates schema-valid outputs without network dependency", async () => {
  const provider = new MockJapaneseAIProvider();

  const exercise = await provider.generateExercise({
    level: "N4",
    skill: "grammar",
  });
  assert.ok(exercise.prompt.includes("N4"));
  assert.ok(exercise.options.includes(exercise.answer));

  const evaluation = await provider.evaluateAnswer({
    userSentence: "昨日、映画を見ましたです。",
    targetContext: "talking about yesterday",
    level: "N5",
  });
  assert.equal(evaluation.isCorrect, false);
  assert.ok(evaluation.issue?.includes("ましたです"));

  const conversation = await provider.generateConversation({
    scenario: "convenience_store",
    userLevel: "N5",
    messages: [{ role: "user", content: "お弁当を温めてください。" }],
  });
  assert.ok(conversation.reply.length > 0);

  const grammar = await provider.explainGrammar({
    grammarPoint: "〜ながら",
    userLevel: "N5",
  });
  assert.equal(grammar.grammar_point, "〜ながら");
  assert.ok(grammar.breakdown.length > 0);
});

test("Local Notification Manager formats reminders in user's selected language", () => {
  const jp = notificationManager.getReminderContent(12, "Japanese");
  assert.ok(jp.title.includes("復習の時間です"));
  assert.ok(jp.body.includes("12個の単語"));

  const en = notificationManager.getReminderContent(8, "English");
  assert.ok(en.body.includes("8 items due"));

  const id = notificationManager.getReminderContent(5, "Indonesian");
  assert.ok(id.body.includes("5 kata"));
});

test("Mobile Local Storage persists and retrieves structured entities and sync queue", async () => {
  await mobileStorage.saveVocabulary({
    id: "vocab-test",
    word: "勉強",
    reading: "べんきょう",
    meaning: "study",
    level: "N5",
    mastery: { meaning: 1.0, reading: 1.0, listening: 0.8, production: 0.7 },
  });

  const retrieved = await mobileStorage.getVocabulary("vocab-test");
  assert.ok(retrieved);
  assert.equal(retrieved.word, "勉強");

  await mobileStorage.enqueueSync({
    entity: "vocabulary",
    action: "create",
    data: { id: "vocab-test", word: "勉強" },
  });

  const queue = await mobileStorage.getSyncQueue();
  assert.ok(queue.length > 0);
  assert.equal(queue[0].entity, "vocabulary");

  await mobileStorage.clearSyncQueue();
  const emptyQueue = await mobileStorage.getSyncQueue();
  assert.equal(emptyQueue.length, 0);
});
