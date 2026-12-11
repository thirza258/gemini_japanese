import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../server/app.mjs";
import { buildJftBlueprint, buildJlptBlueprints } from "../server/exams/content/blueprints.mjs";
import { buildListeningQuestions } from "../server/exams/content/listening.mjs";
import { buildSswQuestions } from "../server/exams/content/ssw.mjs";
import { SSW_INDUSTRIES } from "../server/exams/content/industries.mjs";

const password = "test-only-long-passphrase";

async function fixture(context, options = {}) {
  const directory = await mkdtemp(join(tmpdir(), "gemini-exam-test-"));
  const filename = join(directory, "exams.sqlite");
  let server;
  let base;
  async function start() {
    server = createApp({ databasePath: filename, ...options });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  }
  async function stop() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await start();
  context.after(async () => {
    await stop();
    await rm(directory, { recursive: true, force: true });
  });
  const request = async (
    path,
    { method = "GET", body, cookie, accountId, origin, extraHeaders } = {},
  ) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        Origin: origin ?? base,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(accountId ? { "X-Account-Id": accountId } : {}),
        ...extraHeaders,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    return {
      status: response.status,
      data,
      cookie: response.headers.get("set-cookie")?.split(";")[0],
    };
  };
  const register = async (email) => {
    const response = await request("/api/auth/register", {
      method: "POST",
      body: { email, password },
    });
    assert.equal(response.status, 201, JSON.stringify(response.data));
    return {
      cookie: response.cookie,
      accountId: response.data.user.id,
      user: response.data.user,
    };
  };
  const openDb = () => new DatabaseSync(filename);
  return {
    request,
    register,
    openDb,
    filename,
    restart: async () => {
      await stop();
      await start();
    },
  };
}

function attemptRows(db, attemptId) {
  return db
    .prepare(
      "SELECT * FROM exam_attempt_questions WHERE attempt_id = ? ORDER BY order_index",
    )
    .all(attemptId)
    .map((row) => ({
      ...row,
      snapshot: JSON.parse(row.snapshot_json),
      correct: JSON.parse(row.correct_snapshot),
    }));
}

function answerFor(row, { wrong = false } = {}) {
  const { snapshot, correct } = row;
  if (snapshot.questionType === "ordering") {
    const correctOrder = correct.answer.map((label) =>
      snapshot.options.indexOf(label),
    );
    if (!wrong) return { order: correctOrder };
    const reversed = [...correctOrder].reverse();
    return {
      order:
        reversed.join(",") === correctOrder.join(",")
          ? [...correctOrder.slice(1), correctOrder[0]]
          : reversed,
    };
  }
  const correctIndex = snapshot.options.indexOf(correct.answer);
  assert.notEqual(correctIndex, -1, `missing correct option for ${snapshot.questionId}`);
  return {
    optionIndex: wrong
      ? snapshot.options.findIndex((_, index) => index !== correctIndex)
      : correctIndex,
  };
}

async function submitFullMock(
  api,
  auth,
  blueprintId,
  {
    mode = "full-mock",
    sectionOption = {},
    wrongListening = false,
    afterStart = null,
  } = {},
) {
  const started = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId, mode, ...sectionOption },
  });
  assert.equal(started.status, 201, JSON.stringify(started.data));
  const attemptId = started.data.attempt.id;
  if (afterStart) await afterStart(attemptId);
  for (;;) {
    const current = await api.request(`/api/exams/attempts/${attemptId}`, {
      cookie: auth.cookie,
    });
    assert.equal(current.status, 200);
    if (current.data.attempt.resultAvailable) break;
    const section = current.data.attempt.sections.find(
      (item) => item.id === current.data.attempt.currentSectionId,
    );
    assert.ok(section, "no current section");
    const db = api.openDb();
    const rows = attemptRows(db, attemptId).filter(
      (row) => row.section_id === section.id,
    );
    db.close();
    const listening = section.sectionType === "listening";
    const answers = rows.map((row, index) => ({
      questionId: row.snapshot.questionId,
      answer: answerFor(row, {
        wrong: wrongListening && listening && index >= 3,
      }),
    }));
    const saved = await api.request(`/api/exams/attempts/${attemptId}/answers`, {
      method: "PATCH",
      cookie: auth.cookie,
      body: { answers },
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    const completed = await api.request(
      `/api/exams/attempts/${attemptId}/sections/${section.id}/complete`,
      { method: "POST", cookie: auth.cookie, body: {} },
    );
    assert.equal(completed.status, 200, JSON.stringify(completed.data));
    if (completed.data.readyToSubmit) break;
  }
  const submitted = await api.request(`/api/exams/attempts/${attemptId}/submit`, {
    method: "POST",
    cookie: auth.cookie,
    body: {},
  });
  assert.equal(submitted.status, 200, JSON.stringify(submitted.data));
  return { attemptId, result: submitted.data.result };
}

test("JLPT blueprints use official timings, 180-point totals and correct scoring sections", () => {
  const blueprints = buildJlptBlueprints();
  assert.equal(blueprints.length, 5);
  const expectedDurations = { N5: 90, N4: 115, N3: 140, N2: 155, N1: 165 };
  for (const blueprint of blueprints) {
    assert.equal(blueprint.durationMinutes, expectedDurations[blueprint.level]);
    assert.equal(
      blueprint.sections.reduce((sum, section) => sum + section.durationMinutes, 0),
      expectedDurations[blueprint.level],
    );
    assert.equal(blueprint.scoring.totalMax, 180);
    assert.equal(
      blueprint.scoring.sections.reduce((sum, section) => sum + section.maxScore, 0),
      180,
    );
    const expectedSections = ["N5", "N4"].includes(blueprint.level) ? 2 : 3;
    assert.equal(blueprint.scoring.sections.length, expectedSections);
    if (["N1", "N2", "N3"].includes(blueprint.level)) {
      for (const section of blueprint.scoring.sections) {
        assert.equal(section.maxScore, 60);
        assert.equal(section.minScore, 19);
      }
    }
    if (blueprint.level === "N5") {
      assert.equal(blueprint.scoring.passMark, 80);
      assert.deepEqual(
        blueprint.scoring.sections.map((section) => section.minScore),
        [38, 19],
      );
    }
    if (blueprint.level === "N1") assert.equal(blueprint.scoring.passMark, 100);
  }
});

test("visual SSW items reference same-origin assets that exist", () => {
  const questions = buildSswQuestions(SSW_INDUSTRIES);
  const visual = questions.filter((question) => question.imageUrl);
  assert.ok(visual.length >= 3);
  for (const question of visual) {
    assert.match(question.imageUrl, /^\/exam-media\//);
    assert.ok(existsSync(`public${question.imageUrl}`), question.imageUrl);
  }
});

test("JFT-Basic follows the published whole-paper timing model", () => {
  const blueprint = buildJftBlueprint();
  assert.equal(blueprint.durationMinutes, 60);
  assert.equal(blueprint.config.sectionTiming, false);
  assert.equal(blueprint.config.strictSections, true);
  assert.equal(blueprint.sections.length, 4);
  assert.equal(blueprint.scoring.totalMax, 250);
  assert.equal(blueprint.scoring.passMark, 200);
});

test("every seeded listening item has a script, four distinct options and a keyed answer", () => {
  const questions = buildListeningQuestions();
  assert.equal(questions.length, 50);
  for (const question of questions) {
    assert.ok(question.audioScript && question.audioScript.length > 0);
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes(question.correctAnswer));
    assert.ok(question.explanation.length > 0);
    assert.equal(question.questionType, "mcq");
  }
});

test("catalog exposes JLPT, JFT-Basic and SSW without leaking answer keys", async (context) => {
  const api = await fixture(context);
  const response = await api.request("/api/exams/catalog");
  assert.equal(response.status, 200);
  assert.equal(response.data.blueprints.jlpt.length, 5);
  assert.equal(response.data.blueprints.jft.length, 1);
  assert.ok(response.data.blueprints.ssw.length >= 16);
  assert.equal(response.data.industries.length, 16);
  const food = response.data.industries.find((item) => item.id === "food-service");
  assert.ok(food);
  assert.ok(food.blueprintId);
  assert.ok(food.type2BlueprintId);
  assert.match(food.languageRequirement, /JFT-Basic|JLPT N4/);
  const auto = response.data.industries.find(
    (item) => item.id === "automobile-transportation",
  );
  assert.match(auto.languageRequirement, /N3/);
  const serialized = JSON.stringify(response.data);
  assert.ok(!serialized.includes('"correctAnswer"'));
  assert.ok(!serialized.includes('"correct_answer"'));
  assert.ok(!serialized.includes('"explanation"'));
});

test("full N5 lifecycle hides answers, persists across refresh, grades and is idempotent", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("n5@example.test");
  const second = await api.register("other@example.test");

  const started = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId: "jlpt-n5-mock", mode: "full-mock" },
  });
  assert.equal(started.status, 201);
  const attemptId = started.data.attempt.id;
  assert.equal(started.data.attempt.totalQuestions, 46);

  const resumed = await api.request(`/api/exams/attempts/${attemptId}`, {
    cookie: auth.cookie,
  });
  assert.equal(resumed.status, 200);
  assert.equal(resumed.data.attempt.status, "active");
  assert.equal(resumed.data.attempt.totalQuestions, 46);
  assert.ok(resumed.data.attempt.remainingSeconds > 0);
  const serialized = JSON.stringify(resumed.data);
  assert.ok(!serialized.includes('"correctAnswer"'));
  assert.ok(!serialized.includes('"explanation"'));
  assert.ok(!serialized.includes('"correctSnapshot"'));

  const grammarQuestion = resumed.data.attempt.questions.find(
    (question) => question.sectionId === "grammar-reading",
  );
  const locked = await api.request(`/api/exams/attempts/${attemptId}/answers`, {
    method: "PATCH",
    cookie: auth.cookie,
    body: {
      questionId: grammarQuestion.questionId,
      answer: { optionIndex: 0 },
    },
  });
  assert.equal(locked.status, 403);

  const vocabularyQuestion = resumed.data.attempt.questions.find(
    (question) => question.sectionId === "vocabulary",
  );
  const invalid = await api.request(`/api/exams/attempts/${attemptId}/answers`, {
    method: "PATCH",
    cookie: auth.cookie,
    body: {
      questionId: vocabularyQuestion.questionId,
      answer: { optionIndex: 99 },
    },
  });
  assert.equal(invalid.status, 400);
  const flagged = await api.request(
    `/api/exams/attempts/${attemptId}/questions/${vocabularyQuestion.questionId}/flag`,
    { method: "POST", cookie: auth.cookie, body: { flagged: true } },
  );
  assert.equal(flagged.status, 200);
  assert.equal(flagged.data.flagged, true);
  const flaggedView = await api.request(`/api/exams/attempts/${attemptId}`, {
    cookie: auth.cookie,
  });
  assert.equal(
    flaggedView.data.attempt.questions.find(
      (question) => question.questionId === vocabularyQuestion.questionId,
    ).flagged,
    true,
  );

  let result;
  let submittedAttemptId = attemptId;
  for (;;) {
    const current = await api.request(`/api/exams/attempts/${attemptId}`, {
      cookie: auth.cookie,
    });
    if (current.data.attempt.resultAvailable) break;
    const sectionId = current.data.attempt.currentSectionId;
    const db = api.openDb();
    const rows = attemptRows(db, attemptId).filter(
      (row) => row.section_id === sectionId,
    );
    db.close();
    const saved = await api.request(`/api/exams/attempts/${attemptId}/answers`, {
      method: "PATCH",
      cookie: auth.cookie,
      body: {
        answers: rows.map((row) => ({
          questionId: row.snapshot.questionId,
          answer: answerFor(row),
        })),
      },
    });
    assert.equal(saved.status, 200);
    const completed = await api.request(
      `/api/exams/attempts/${attemptId}/sections/${sectionId}/complete`,
      { method: "POST", cookie: auth.cookie, body: {} },
    );
    assert.equal(completed.status, 200);
    if (completed.data.readyToSubmit) {
      const submitted = await api.request(
        `/api/exams/attempts/${attemptId}/submit`,
        { method: "POST", cookie: auth.cookie, body: {} },
      );
      assert.equal(submitted.status, 200);
      result = submitted.data.result;
      submittedAttemptId = attemptId;
      break;
    }
  }

  assert.equal(result.totalScore, 180);
  assert.equal(result.maxScore, 180);
  assert.equal(result.passed, true);
  assert.equal(result.estimated, true);
  assert.equal(result.officialFormat, false);
  assert.equal(result.scoringSections.length, 2);
  assert.ok(result.questions.every((question) => question.explanation));
  assert.ok(result.questions.some((question) => question.audioScript));
  assert.ok(result.certificate.disclaimer.includes("not an official"));

  const duplicate = await api.request(
    `/api/exams/attempts/${submittedAttemptId}/submit`,
    { method: "POST", cookie: auth.cookie, body: {} },
  );
  assert.equal(duplicate.status, 200);
  assert.equal(duplicate.data.alreadySubmitted, true);
  assert.equal(duplicate.data.result.totalScore, 180);

  const forbidden = await api.request(
    `/api/exams/attempts/${attemptId}/results`,
    { cookie: second.cookie },
  );
  assert.equal(forbidden.status, 404);

  const initialView = await api.request(`/api/exams/attempts/${attemptId}`, {
    cookie: auth.cookie,
  });
  assert.equal(initialView.data.attempt.status, "submitted");
  assert.equal(initialView.data.attempt.questions.length, 0);
});

test("N2 scores 180 points and a high total still fails a sectional minimum", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("n2@example.test");
  const { result } = await submitFullMock(api, auth, "jlpt-n2-mock", {
    wrongListening: true,
  });
  assert.equal(result.maxScore, 180);
  assert.equal(result.totalScore, 138);
  assert.equal(result.passed, false);
  assert.ok(result.totalScore >= result.passMark);
  const listening = result.scoringSections.find(
    (section) => section.id === "listening",
  );
  assert.equal(listening.score, 18);
  assert.ok(listening.score < listening.minScore);
  assert.equal(listening.passed, false);
  assert.equal(result.scoringSections.length, 3);
  assert.match(
    result.certificate.disclaimer,
    /not an official JLPT/,
  );
});

test("blueprint edits and archival after starting do not rewrite the attempt's grading", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("snapshot-blueprint@example.test");
  const { result } = await submitFullMock(api, auth, "jlpt-n5-mock", {
    afterStart: async () => {
      const db = api.openDb();
      db.prepare(
        "UPDATE exam_blueprints SET status = 'archived', title = 'Changed after start', scoring_json = ? WHERE id = 'jlpt-n5-mock'",
      ).run(
        JSON.stringify({
          totalMax: 100,
          passMark: 100,
          estimated: true,
          officialFormat: false,
          sections: [
            {
              id: "changed",
              title: "Changed",
              maxScore: 100,
              minScore: 100,
              types: ["vocabulary"],
            },
          ],
        }),
      );
      db.close();
    },
  });
  assert.equal(result.title, "JLPT N5 Full Mock Examination");
  assert.equal(result.maxScore, 180);
  assert.equal(result.passMark, 80);
  assert.equal(result.totalScore, 180);
  assert.equal(result.passed, true);
  assert.equal(result.scoringSections.length, 2);
});

test("an attempt survives a server restart and reload", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("resume@example.test");
  const start = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId: "jlpt-n4-mock", mode: "full-mock" },
  });
  assert.equal(start.status, 201);
  const attemptId = start.data.attempt.id;
  const question = start.data.attempt.questions[0];
  const saved = await api.request(`/api/exams/attempts/${attemptId}/answers`, {
    method: "PATCH",
    cookie: auth.cookie,
    body: { questionId: question.questionId, answer: { optionIndex: 1 } },
  });
  assert.equal(saved.status, 200);

  await api.restart();

  const resumed = await api.request(`/api/exams/attempts/${attemptId}`, {
    cookie: auth.cookie,
  });
  assert.equal(resumed.status, 200);
  assert.equal(resumed.data.attempt.id, attemptId);
  assert.equal(resumed.data.attempt.status, "active");
  assert.equal(resumed.data.attempt.answeredCount, 1);
  assert.deepEqual(
    resumed.data.attempt.questions[0].answer,
    { optionIndex: 1 },
  );
});

test("server timers advance a strict section and then submit on expiry", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("timer@example.test");
  const start = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId: "jlpt-n5-mock", mode: "full-mock" },
  });
  assert.equal(start.status, 201);
  const attemptId = start.data.attempt.id;
  const db = api.openDb();
  const now = Date.now();
  db.prepare(
    "UPDATE exam_attempt_sections SET started_at = ? WHERE attempt_id = ? AND section_id = 'vocabulary'",
  ).run(now - 21 * 60_000, attemptId);
  db.close();

  const advanced = await api.request(`/api/exams/attempts/${attemptId}`, {
    cookie: auth.cookie,
  });
  assert.equal(advanced.status, 200);
  assert.equal(advanced.data.attempt.status, "active");
  assert.equal(advanced.data.attempt.currentSectionId, "grammar-reading");
  assert.ok(advanced.data.attempt.remainingSeconds > 0);

  const db2 = api.openDb();
  db2.prepare("UPDATE exam_attempts SET expires_at = ? WHERE id = ?").run(
    Date.now() - 1000,
    attemptId,
  );
  db2.close();

  const expired = await api.request(`/api/exams/attempts/${attemptId}`, {
    cookie: auth.cookie,
  });
  assert.equal(expired.status, 200);
  assert.equal(expired.data.attempt.status, "submitted");
  assert.equal(expired.data.attempt.resultAvailable, true);

  const result = await api.request(
    `/api/exams/attempts/${attemptId}/results`,
    { cookie: auth.cookie },
  );
  assert.equal(result.status, 200);
  assert.equal(result.data.result.totalScore, 0);
});

test("question edits after submission do not rewrite a completed result snapshot", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("snapshot@example.test");
  const { attemptId, result } = await submitFullMock(api, auth, "jlpt-n5-mock");
  const firstQuestion = result.questions[0];

  const db = api.openDb();
  db.prepare(
    "UPDATE exam_questions SET prompt = ?, correct_answer = ?, explanation = ?, version = version + 1, updated_at = ? WHERE id = ?",
  ).run(
    "This question was edited after the attempt.",
    JSON.stringify("a deliberately different answer"),
    "This explanation changed after completion.",
    Date.now(),
    firstQuestion.questionId,
  );
  db.close();

  const after = await api.request(
    `/api/exams/attempts/${attemptId}/results`,
    { cookie: auth.cookie },
  );
  assert.equal(after.status, 200);
  assert.equal(after.data.result.totalScore, result.totalScore);
  const sameQuestion = after.data.result.questions.find(
    (question) => question.questionId === firstQuestion.questionId,
  );
  assert.equal(sameQuestion.prompt, firstQuestion.prompt);
  assert.equal(sameQuestion.explanation, firstQuestion.explanation);
  assert.deepEqual(sameQuestion.correctAnswer, firstQuestion.correctAnswer);
});

test("practice feedback is only available when the mode allows it", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("practice@example.test");
  const practice = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: {
      blueprintId: "jlpt-n5-mock",
      mode: "topic-practice",
      topic: "kanji-reading",
    },
  });
  assert.equal(practice.status, 201);
  const practiceId = practice.data.attempt.id;
  const practiceQuestion = practice.data.attempt.questions[0];
  const db = api.openDb();
  const row = attemptRows(db, practiceId).find(
    (item) => item.snapshot.questionId === practiceQuestion.questionId,
  );
  db.close();
  const saved = await api.request(
    `/api/exams/attempts/${practiceId}/answers`,
    {
      method: "PATCH",
      cookie: auth.cookie,
      body: {
        questionId: practiceQuestion.questionId,
        answer: answerFor(row),
      },
    },
  );
  assert.equal(saved.status, 200);
  const checked = await api.request(
    `/api/exams/attempts/${practiceId}/questions/${practiceQuestion.questionId}/check`,
    { method: "POST", cookie: auth.cookie, body: {} },
  );
  assert.equal(checked.status, 200);
  assert.equal(checked.data.correct, true);
  assert.ok(checked.data.explanation);

  const exam = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId: "jlpt-n4-mock", mode: "full-mock" },
  });
  assert.equal(exam.status, 201);
  const examQuestion = exam.data.attempt.questions[0];
  const noFeedback = await api.request(
    `/api/exams/attempts/${exam.data.attempt.id}/questions/${examQuestion.questionId}/check`,
    { method: "POST", cookie: auth.cookie, body: {} },
  );
  assert.equal(noFeedback.status, 403);
});

test("JFT-Basic is an independent 250-point preparation track", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("jft@example.test");
  const { result } = await submitFullMock(api, auth, "jft-basic-mock");
  assert.equal(result.examType, "JFT");
  assert.equal(result.maxScore, 250);
  assert.equal(result.totalScore, 250);
  assert.equal(result.passed, true);
  assert.equal(result.scoringSections.length, 1);
  assert.equal(result.scoringSections[0].maxScore, 250);
  assert.equal(result.timedSections.length, 4);
  assert.match(result.scoringDisclaimer, /simulated/i);
});

test("SSW practice records its language requirement without pretending to certify eligibility", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("ssw@example.test");
  const { result } = await submitFullMock(api, auth, "ssw-food-service-mock");
  assert.equal(result.examType, "SSW");
  assert.ok(result.eligibility);
  assert.equal(result.eligibility.languageQualified, false);
  assert.equal(result.eligibility.status, "language-requirement-not-evidenced");
  assert.equal(result.eligibility.skillsSimulationPassed, true);
  assert.equal(result.eligibility.eligibleForSsw, false);
  assert.match(result.eligibility.disclaimer, /does not grant SSW status/);

  const type2 = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId: "ssw-food-service-type2-mock", mode: "full-mock" },
  });
  assert.equal(type2.status, 201, JSON.stringify(type2.data));
  assert.match(type2.data.attempt.modeLabel, /Full mock/);
});

test("an N3 SSW field does not accept an N4 language result as sufficient", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("ssw-n3@example.test");
  await submitFullMock(api, auth, "jlpt-n4-mock");
  const { result } = await submitFullMock(
    api,
    auth,
    "ssw-automobile-transportation-mock",
  );
  assert.equal(result.eligibility.requiredJlptLevel, "N3");
  assert.equal(result.eligibility.languageQualified, false);
  assert.equal(result.eligibility.status, "language-requirement-not-evidenced");
  assert.equal(result.eligibility.eligibleForSsw, false);
});

test("analytics and a personalised study plan use submitted evidence", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("plan@example.test");
  await submitFullMock(api, auth, "jlpt-n5-mock");

  const analytics = await api.request("/api/exams/analytics", {
    cookie: auth.cookie,
  });
  assert.equal(analytics.status, 200);
  assert.equal(analytics.data.attempts, 1);
  assert.equal(analytics.data.passed, 1);
  assert.ok(analytics.data.topics.length > 0);
  assert.ok(analytics.data.readiness.length > 0);
  assert.ok(analytics.data.scoreHistory.length > 0);
  assert.ok(analytics.data.achievements.some((item) => item.key === "first-exam"));

  const target = new Date();
  target.setDate(target.getDate() + 30);
  const targetDate = target.toISOString().slice(0, 10);
  const plan = await api.request("/api/exams/study-plan", {
    method: "POST",
    cookie: auth.cookie,
    body: {
      blueprintId: "jlpt-n5-mock",
      targetDate,
      minutesPerDay: 45,
    },
  });
  assert.equal(plan.status, 201, JSON.stringify(plan.data));
  assert.equal(plan.data.plan.blueprintId, "jlpt-n5-mock");
  assert.ok(plan.data.plan.days.length > 0);
  assert.ok(plan.data.plan.summary.basis.length > 0);
  for (const day of plan.data.plan.days) {
    assert.ok(day.tasks.length > 0);
    assert.equal(day.minutes, 45);
    assert.ok(
      day.tasks.reduce((sum, task) => sum + task.minutes, 0) <= day.minutes,
    );
  }

  const stored = await api.request(
    "/api/exams/study-plan?blueprintId=jlpt-n5-mock",
    { cookie: auth.cookie },
  );
  assert.equal(stored.status, 200);
  assert.equal(stored.data.plan.blueprintId, "jlpt-n5-mock");
});

test("administrator roles gate the review workflow and preserve versions", async (context) => {
  const api = await fixture(context, { adminEmails: ["admin@example.test"] });
  const admin = await api.register("admin@example.test");
  const learner = await api.register("learner@example.test");
  assert.equal(admin.user.role, "admin");
  assert.equal(learner.user.role, "student");

  assert.equal(
    (await api.request("/api/exams/admin/summary", { cookie: learner.cookie }))
      .status,
    403,
  );
  const summary = await api.request("/api/exams/admin/summary", {
    cookie: admin.cookie,
  });
  assert.equal(summary.status, 200);
  assert.ok(summary.data.questions.approved > 500);

  const created = await api.request("/api/exams/admin/questions", {
    method: "POST",
    cookie: admin.cookie,
    body: {
      examType: "JLPT",
      level: "N5",
      sectionType: "grammar",
      topic: "particles",
      difficulty: "easy",
      questionType: "mcq",
      prompt: "わたしは明日、図書館___勉強します。",
      options: ["で", "を", "に", "が"],
      correctAnswer: "で",
      explanation: "動作が行われる場所には「で」を使います。",
      source: "Test-authored item",
      reviewStatus: "draft",
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const questionId = created.data.question.id;
  assert.equal(created.data.question.version, 1);

  const updated = await api.request(
    `/api/exams/admin/questions/${questionId}`,
    {
      method: "PATCH",
      cookie: admin.cookie,
      body: {
        prompt: "わたしは明日、図書館___勉強しています。",
        changeNote: "Aspect changed",
      },
    },
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.data.question.version, 2);

  const reviewed = await api.request(
    `/api/exams/admin/questions/${questionId}/review`,
    {
      method: "POST",
      cookie: admin.cookie,
      body: { status: "approved", notes: "Checked by a human reviewer." },
    },
  );
  assert.equal(reviewed.status, 200);
  assert.equal(reviewed.data.question.reviewStatus, "approved");

  const versions = await api.request(
    `/api/exams/admin/questions/${questionId}/versions`,
    { cookie: admin.cookie },
  );
  assert.equal(versions.status, 200);
  assert.equal(versions.data.versions.length, 2);
  assert.ok(versions.data.reviews.length >= 1);

  const audit = await api.request("/api/exams/admin/audit", {
    cookie: admin.cookie,
  });
  assert.equal(audit.status, 200);
  assert.ok(
    audit.data.audit.some(
      (entry) => entry.action === "question.update" && entry.entityId === questionId,
    ),
    JSON.stringify(audit.data),
  );

  const blueprintList = await api.request("/api/exams/admin/blueprints", {
    cookie: admin.cookie,
  });
  assert.equal(blueprintList.status, 200);
  const n5Blueprint = blueprintList.data.blueprints.find(
    (blueprint) => blueprint.id === "jlpt-n5-mock",
  );
  const copied = await api.request("/api/exams/admin/blueprints", {
    method: "POST",
    cookie: admin.cookie,
    body: {
      ...n5Blueprint,
      id: "custom-n5-test",
      title: "Custom N5 Test",
      status: "draft",
    },
  });
  assert.equal(copied.status, 201, JSON.stringify(copied.data));
  assert.equal(copied.data.blueprint.status, "draft");
  assert.equal(copied.data.blueprint.sections.length, 3);

  const aiWithoutProvider = await api.request(
    "/api/exams/admin/questions/generate",
    {
      method: "POST",
      cookie: admin.cookie,
      body: {
        examType: "JLPT",
        level: "N5",
        sectionType: "grammar",
        topic: "particles",
      },
    },
  );
  assert.equal(aiWithoutProvider.status, 503);
});

test("administrators can update SSW field language requirements", async (context) => {
  const api = await fixture(context, { adminEmails: ["fields@example.test"] });
  const admin = await api.register("fields@example.test");
  const industries = await api.request("/api/exams/admin/industries", {
    cookie: admin.cookie,
  });
  assert.equal(industries.status, 200);
  const nursing = industries.data.industries.find(
    (industry) => industry.id === "nursing-care",
  );
  assert.ok(nursing);
  const updated = await api.request(
    "/api/exams/admin/industries/nursing-care",
    {
      method: "PATCH",
      cookie: admin.cookie,
      body: {
        languageRequirement:
          "JFT-Basic or JLPT N4 or higher, subject to current official guidance",
        languageNote: "Updated in the admin test.",
        type1: true,
        type2: true,
        status: "active",
      },
    },
  );
  assert.equal(updated.status, 200, JSON.stringify(updated.data));
  assert.match(updated.data.industry.languageRequirement, /current official/);
  const publicCatalog = await api.request("/api/exams/catalog");
  const publicNursing = publicCatalog.data.industries.find(
    (industry) => industry.id === "nursing-care",
  );
  assert.match(publicNursing.languageRequirement, /current official/);
});

test("review mode is predictable before there are mistakes to review", async (context) => {
  const api = await fixture(context);
  const auth = await api.register("review@example.test");
  const response = await api.request("/api/exams/attempts", {
    method: "POST",
    cookie: auth.cookie,
    body: { blueprintId: "jlpt-n5-mock", mode: "review" },
  });
  assert.equal(response.status, 409);
  assert.match(response.data.error, /no incorrect questions/i);
});