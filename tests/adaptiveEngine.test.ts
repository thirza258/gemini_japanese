import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createInitialLearnerProfile,
  updateBKT,
  recordConceptAttempt,
  calculateEstimatedJlptLevel,
} from "../src/data/adaptive/learnerModel";
import {
  selectAdaptiveQuestion,
  evaluateAdaptiveAnswer,
} from "../src/data/adaptive/adaptiveEngine";
import {
  inferErrorType,
  generateErrorAnalytics,
  type LearnerErrorRecord,
} from "../src/data/adaptive/errorTaxonomy";
import {
  calculateNextReview,
  createNewSrsCard,
  filterDueCards,
} from "../src/data/adaptive/srsEngine";
import {
  getContentGraph,
  getConceptConnectedMaterial,
} from "../src/data/adaptive/contentGraph";
import {
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnosticAssessment,
} from "../src/data/adaptive/diagnosticAssessment";
import { generateStudyPlan } from "../src/data/adaptive/learningPlanner";

test("Bayesian Knowledge Tracing (BKT) updates mastery probability appropriately", () => {
  const initialPL = 0.25;

  // Correct answer increases mastery
  const afterCorrect = updateBKT(initialPL, true);
  assert.ok(afterCorrect > initialPL, `Expected ${afterCorrect} > ${initialPL}`);

  // Second correct answer increases mastery further
  const afterSecondCorrect = updateBKT(afterCorrect, true);
  assert.ok(afterSecondCorrect > afterCorrect, `Expected ${afterSecondCorrect} > ${afterCorrect}`);

  // Incorrect answer decreases mastery
  const afterIncorrect = updateBKT(initialPL, false);
  assert.ok(afterIncorrect < initialPL, `Expected ${afterIncorrect} < ${initialPL}`);

  // Bounded within realistic probabilities
  assert.ok(afterIncorrect >= 0.01 && afterSecondCorrect <= 0.99);
});

test("Learner Profile models multidimensional skills independently rather than a single static level", () => {
  const profile = createInitialLearnerProfile("N4");
  assert.equal(profile.overallLevel, "N4");

  // Simulate multiple successful grammar exercises
  let updated = profile;
  for (let i = 0; i < 6; i++) {
    updated = recordConceptAttempt(updated, {
      conceptId: "concept-n3-grammar-test",
      skill: "grammar",
      level: "N3",
      subskill: "conditionals",
      isCorrect: true,
    });
  }

  // Simulate missed kanji exercises
  for (let i = 0; i < 4; i++) {
    updated = recordConceptAttempt(updated, {
      conceptId: "concept-n4-kanji-test",
      skill: "kanji",
      level: "N4",
      subskill: "production",
      isCorrect: false,
    });
  }

  // Grammar score should be noticeably higher than kanji score
  assert.ok(
    updated.skills.grammar.score > updated.skills.kanji.score,
    `Grammar score (${updated.skills.grammar.score}) should exceed Kanji score (${updated.skills.kanji.score})`,
  );

  // Weakness detection should identify kanji/production
  assert.ok(
    updated.weaknesses.some((w) => w.skill === "kanji"),
    "Weaknesses should include kanji",
  );

  const estimated = calculateEstimatedJlptLevel(updated.skills);
  assert.ok(estimated.score >= 0 && estimated.score <= 1);
});

test("Error taxonomy accurately infers error categories and generates diagnostic summaries", () => {
  // Grammar error inference
  const particleError = inferErrorType({
    skill: "grammar",
    concept: "concept-n5-particle-ni",
    correctAnswer: "に",
    userAnswer: "で",
    questionPrompt: "学校 _____ 行きます。",
  });
  assert.equal(particleError, "particle");

  const conditionalError = inferErrorType({
    skill: "grammar",
    concept: "concept-n3-conditional-ba",
    correctAnswer: "行けば",
    userAnswer: "行ったら",
    questionPrompt: "薬を飲めば治ります。",
  });
  assert.equal(conditionalError, "conditional");

  // Error analytics generation over attempts window
  const errors: LearnerErrorRecord[] = [
    {
      id: "err-1",
      timestamp: Date.now() - 3000,
      skill: "grammar",
      level: "N3",
      concept: "concept-n3-conditional-ba",
      errorType: "conditional",
      severity: "medium",
    },
    {
      id: "err-2",
      timestamp: Date.now() - 2000,
      skill: "grammar",
      level: "N3",
      concept: "concept-n3-conditional-tara",
      errorType: "conditional",
      severity: "high",
    },
    {
      id: "err-3",
      timestamp: Date.now() - 1000,
      skill: "grammar",
      level: "N3",
      concept: "concept-n3-particle-ni",
      errorType: "particle",
      severity: "low",
    },
  ];

  const analysis = generateErrorAnalytics(errors, 30);
  assert.equal(analysis.primaryWeaknessSkill, "grammar");
  assert.equal(analysis.primaryErrorType, "conditional");
  assert.ok(analysis.summaryText.includes("conditional"));
  assert.ok(analysis.recommendedFocus.length > 0);
});

test("Spaced repetition engine (SRS) schedules concepts progressively", () => {
  const card = createNewSrsCard("concept-n3-test", "grammar", "N3", 1000000);

  // First good recall: interval 1 day
  const review1 = calculateNextReview(card, "good", "recognition", 1000000);
  assert.equal(review1.intervalDays, 1);
  assert.equal(review1.repetitions, 1);

  // Second good recall: interval 3 days
  const card2 = { ...card, ...review1 };
  const review2 = calculateNextReview(card2, "good", "recognition", 1000000 + 86400000);
  assert.equal(review2.intervalDays, 3);
  assert.equal(review2.repetitions, 2);

  // Lapse ("again"): interval resets to short recall, repetitions reset
  const card3 = { ...card2, ...review2 };
  const lapse = calculateNextReview(card3, "again", "recognition", 1000000 + 400000000);
  assert.equal(lapse.repetitions, 0);
  assert.ok(lapse.intervalDays < 1);
  assert.equal(lapse.lapses, 1);

  // Due card filtering
  const dueCards = filterDueCards([card, card2, card3], 1000000 + 500000000);
  assert.ok(dueCards.length > 0);
});

test("Content Graph indexes curriculum concepts and finds connected learning material", () => {
  const graph = getContentGraph();
  assert.ok(graph.size > 20, "Content graph should contain indexed concepts across curriculum");

  // Search for particle concept
  const particleMaterial = getConceptConnectedMaterial("particle-に-N5");
  assert.ok(particleMaterial !== null, "Should find connected material for particle に");
  assert.equal(particleMaterial?.concept.skill, "grammar");
  assert.ok(particleMaterial?.questions.length > 0, "Should have associated questions");
  assert.ok(particleMaterial?.examples.length > 0, "Should have usage examples");
});

test("Adaptive Question Engine selects optimal questions matching learner state and grades answers", () => {
  const profile = createInitialLearnerProfile("N5");
  const question = selectAdaptiveQuestion(profile, { targetLevel: "N5" });

  assert.ok(question !== null, "Should select a candidate question");
  assert.equal(question?.level, "N5");
  assert.ok(question?.options.length >= 2, "Options should be provided");
  assert.ok(question?.options.includes(question.answer), "Correct answer must be among options");

  // Submit correct answer
  const evalResult = evaluateAdaptiveAnswer(profile, question!, question!.answer);
  assert.equal(evalResult.isCorrect, true);
  assert.ok(evalResult.newPL >= evalResult.oldPL, "Mastery probability should increase on correct answer");
  assert.equal(evalResult.errorRecord, undefined);

  // Submit incorrect answer on clone
  const wrongOption = question!.options.find((o) => o !== question!.answer) || "wrong";
  const evalWrong = evaluateAdaptiveAnswer(profile, question!, wrongOption);
  assert.equal(evalWrong.isCorrect, false);
  assert.ok(evalWrong.errorRecord !== undefined, "Error record should be generated on mistake");
});

test("Diagnostic placement assessment accurately calculates starting level and calibrates profile", () => {
  assert.ok(DIAGNOSTIC_QUESTIONS.length >= 15);

  // Simulate student who knows N5 and N4 answers, but misses N3+
  const answers: Record<string, string> = {};
  for (const q of DIAGNOSTIC_QUESTIONS) {
    if (q.level === "N5" || q.level === "N4") {
      answers[q.id] = q.answer;
    } else {
      answers[q.id] = "wrong_choice";
    }
  }

  const result = evaluateDiagnosticAssessment(answers);
  assert.ok(result.score >= 6);
  assert.equal(result.estimatedLevel, "N4");
  assert.equal(result.calibratedProfile.overallLevel, "N4");
  assert.ok(result.calibratedProfile.skills.grammar.score > 0);
});

test("Learning Planner performs gap analysis and generates weekly study schedule", () => {
  const profile = createInitialLearnerProfile("N4");
  const plan = generateStudyPlan(profile, "jlpt_n3", "2026-12-06");

  assert.equal(plan.goal, "jlpt_n3");
  assert.ok(plan.daysRemaining > 0);
  assert.ok(plan.gaps.length > 0);

  // Gaps should be identified for N3
  const grammarGap = plan.gaps.find((g) => g.skill === "grammar");
  assert.ok(grammarGap !== undefined);
  assert.ok(grammarGap!.targetScore >= 0.75);

  // Weekly schedule contains 7 days
  assert.equal(plan.weeklySchedule.length, 7);
  assert.equal(plan.weeklySchedule[0].dayName, "Monday");
  assert.ok(plan.weeklySchedule[0].tasks.length > 0);
});
