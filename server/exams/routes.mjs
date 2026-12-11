import { HttpError } from "../security.mjs";
import {
  adminSummary,
  auditAction,
  createBlueprint,
  createQuestion,
  getAdminBlueprint,
  getAdminQuestion,
  listAdminBlueprints,
  listAdminIndustries,
  listAudit,
  listQuestions,
  questionReviews,
  questionVersions,
  reviewQuestion,
  updateBlueprint,
  updateIndustry,
  updateQuestion,
} from "./admin.mjs";
import { explainQuestionWithAi, generateDraftQuestionWithAi } from "./ai.mjs";
import {
  achievementsList,
  attemptHistory,
  attemptView,
  catalog,
  checkAnswer,
  completeSection,
  computeReadiness,
  createAttempt,
  ensureAttemptCurrent,
  examAnalytics,
  getAttemptForUser,
  getBlueprint,
  latestStudyPlan,
  buildStudyPlan,
  parseJson,
  resultView,
  saveAnswer,
  saveFlag,
  storedReadiness,
  submitAttempt,
} from "./engine.mjs";

function asNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function requireAdmin(user) {
  if (!user || user.role !== "admin")
    throw new HttpError(403, "Administrator access is required.");
  return user;
}

function parseLanguage(value) {
  return value === "id" || value === "ja" ? value : "en";
}

export function createExaminationApi({
  db,
  json,
  readBody,
  rateLimit,
  currentUser,
  requireUser,
  jsonBodyLimit = 1_500_000,
  geminiKey = "",
  geminiModel = "",
  openRouterKey = "",
  openRouterModel = "",
}) {
  async function handle(req, res, url) {
    const path = url.pathname;
    if (!path.startsWith("/api/exams")) return false;
    const method = req.method;
    const user = currentUser(req);

    if (path === "/api/exams/catalog" && method === "GET") {
      json(res, 200, catalog(db, user?.id || null));
      return true;
    }

    const blueprintMatch = path.match(/^\/api\/exams\/blueprints\/([^/]+)$/);
    if (blueprintMatch && method === "GET") {
      const blueprint = getBlueprint(db, decodeURIComponent(blueprintMatch[1]));
      if (!blueprint) throw new HttpError(404, "This examination was not found.");
      json(res, 200, { blueprint });
      return true;
    }

    if (path === "/api/exams/modes" && method === "GET") {
      json(res, 200, catalog(db, user?.id || null).modes);
      return true;
    }

    if (path === "/api/exams/achievements" && method === "GET") {
      const account = requireUser(req);
      json(res, 200, {
        available: achievementsList(),
        earned: examAnalytics(db, account.id).achievements,
      });
      return true;
    }

    if (path === "/api/exams/analytics" && method === "GET") {
      const account = requireUser(req);
      json(res, 200, examAnalytics(db, account.id));
      return true;
    }

    if (path === "/api/exams/attempts" && method === "GET") {
      const account = requireUser(req);
      json(res, 200, {
        attempts: attemptHistory(db, account.id, {
          limit: asNumber(url.searchParams.get("limit"), 50),
        }),
      });
      return true;
    }

    if (path === "/api/exams/attempts" && method === "POST") {
      const account = requireUser(req);
      rateLimit(`exam-start:${account.id}`, 20, 60_000);
      const body = await readBody(req, 16_000);
      if (typeof body?.blueprintId !== "string")
        throw new HttpError(400, "Choose an examination to start.");
      if (typeof body?.mode !== "string")
        throw new HttpError(400, "Choose an examination mode.");
      const result = createAttempt(db, account, body.blueprintId, body.mode, {
        sectionId: body.sectionId,
        topic: body.topic,
      });
      json(res, result.resumed ? 200 : 201, {
        attempt: attemptView(db, account.id, result.attempt.id),
        resumed: result.resumed,
      });
      return true;
    }

    const attemptMatch = path.match(/^\/api\/exams\/attempts\/([^/]+)$/);
    if (attemptMatch && method === "GET") {
      const account = requireUser(req);
      json(res, 200, { attempt: attemptView(db, account.id, attemptMatch[1]) });
      return true;
    }

    const answersMatch = path.match(/^\/api\/exams\/attempts\/([^/]+)\/answers$/);
    if (answersMatch && (method === "PATCH" || method === "POST")) {
      const account = requireUser(req);
      rateLimit(`exam-answer:${account.id}`, 240, 60_000);
      ensureAttemptCurrent(db, answersMatch[1]);
      getAttemptForUser(db, account.id, answersMatch[1]);
      const body = await readBody(req, jsonBodyLimit);
      const updates = Array.isArray(body?.answers)
        ? body.answers
        : [
            {
              questionId: body?.questionId,
              answer: body?.answer,
              flagged: body?.flagged,
              timeSpentMs: body?.timeSpentMs,
            },
          ];
      if (!updates.length || updates.length > 100)
        throw new HttpError(400, "Send between one and one hundred answers.");
      for (const update of updates) {
        if (typeof update?.questionId !== "string")
          throw new HttpError(400, "An answer is missing its question id.");
        saveAnswer(db, account.id, answersMatch[1], update.questionId, update.answer, {
          flagged: update.flagged,
          timeSpentMs: update.timeSpentMs,
        });
      }
      json(res, 200, {
        saved: updates.length,
        attempt: attemptView(db, account.id, answersMatch[1]),
      });
      return true;
    }

    const checkMatch = path.match(
      /^\/api\/exams\/attempts\/([^/]+)\/questions\/([^/]+)\/check$/,
    );
    if (checkMatch && method === "POST") {
      const account = requireUser(req);
      rateLimit(`exam-check:${account.id}`, 120, 60_000);
      ensureAttemptCurrent(db, checkMatch[1]);
      json(
        res,
        200,
        checkAnswer(
          db,
          account.id,
          checkMatch[1],
          decodeURIComponent(checkMatch[2]),
        ),
      );
      return true;
    }

    const flagMatch = path.match(
      /^\/api\/exams\/attempts\/([^/]+)\/questions\/([^/]+)\/flag$/,
    );
    if (flagMatch && method === "POST") {
      const account = requireUser(req);
      rateLimit(`exam-flag:${account.id}`, 120, 60_000);
      ensureAttemptCurrent(db, flagMatch[1]);
      const body = await readBody(req, 8000);
      json(
        res,
        200,
        saveFlag(
          db,
          account.id,
          flagMatch[1],
          decodeURIComponent(flagMatch[2]),
          Boolean(body?.flagged),
        ),
      );
      return true;
    }

    const sectionMatch = path.match(
      /^\/api\/exams\/attempts\/([^/]+)\/sections\/([^/]+)\/complete$/,
    );
    if (sectionMatch && method === "POST") {
      const account = requireUser(req);
      ensureAttemptCurrent(db, sectionMatch[1]);
      const result = completeSection(
        db,
        account.id,
        sectionMatch[1],
        decodeURIComponent(sectionMatch[2]),
      );
      json(res, 200, {
        ...result,
        attempt: attemptView(db, account.id, sectionMatch[1]),
      });
      return true;
    }

    const submitMatch = path.match(/^\/api\/exams\/attempts\/([^/]+)\/submit$/);
    if (submitMatch && method === "POST") {
      const account = requireUser(req);
      rateLimit(`exam-submit:${account.id}`, 12, 60_000);
      getAttemptForUser(db, account.id, submitMatch[1]);
      const body = await readBody(req, 8000).catch(() => ({}));
      const submission = submitAttempt(db, submitMatch[1], {
        reason: body?.reason === "time_expired" ? "time_expired" : "manual",
      });
      json(res, 200, {
        alreadySubmitted: submission.alreadySubmitted,
        result: submission.result,
      });
      return true;
    }

    const resultMatch = path.match(/^\/api\/exams\/attempts\/([^/]+)\/results$/);
    if (resultMatch && method === "GET") {
      const account = requireUser(req);
      json(res, 200, { result: resultView(db, account.id, resultMatch[1]) });
      return true;
    }

    const explainMatch = path.match(
      /^\/api\/exams\/attempts\/([^/]+)\/questions\/([^/]+)\/explain$/,
    );
    if (explainMatch && method === "POST") {
      const account = requireUser(req);
      rateLimit(`exam-ai:${account.id}`, 20, 60_000);
      const attemptId = explainMatch[1];
      const questionId = decodeURIComponent(explainMatch[2]);
      const body = await readBody(req, 8000);
      const language = parseLanguage(body?.language);
      const result = resultView(db, account.id, attemptId);
      const question = result.questions.find(
        (item) => item.questionId === questionId,
      );
      if (!question)
        throw new HttpError(404, "This question is not part of the result.");
      const cached = db
        .prepare(
          "SELECT explanation_json, provider FROM exam_ai_explanations WHERE attempt_id = ? AND question_id = ? AND language = ?",
        )
        .get(attemptId, questionId, language);
      if (cached) {
        json(res, 200, {
          cached: true,
          provider: cached.provider,
          explanation: parseJson(cached.explanation_json, null),
        });
        return true;
      }
      const generated = await explainQuestionWithAi({
        question,
        result,
        language,
        geminiKey,
        geminiModel,
        openRouterKey,
        openRouterModel,
        authorization: req.headers.authorization || "",
      });
      db.prepare(`
        INSERT INTO exam_ai_explanations
          (attempt_id, question_id, language, explanation_json, provider, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(attempt_id, question_id, language) DO UPDATE SET
          explanation_json = excluded.explanation_json,
          provider = excluded.provider,
          created_at = excluded.created_at
      `).run(
        attemptId,
        questionId,
        language,
        JSON.stringify(generated.explanation),
        generated.provider,
        Date.now(),
      );
      json(res, 200, {
        cached: false,
        provider: generated.provider,
        explanation: generated.explanation,
      });
      return true;
    }

    if (path === "/api/exams/study-plan" && method === "GET") {
      const account = requireUser(req);
      json(res, 200, {
        plan: latestStudyPlan(
          db,
          account.id,
          url.searchParams.get("blueprintId") || null,
        ),
      });
      return true;
    }

    if (path === "/api/exams/study-plan" && method === "POST") {
      const account = requireUser(req);
      rateLimit(`exam-plan:${account.id}`, 20, 60_000);
      const body = await readBody(req, 16_000);
      if (typeof body?.blueprintId !== "string")
        throw new HttpError(400, "Choose an examination for the study plan.");
      const plan = buildStudyPlan(db, account.id, body.blueprintId, {
        targetDate: body.targetDate,
        minutesPerDay: body.minutesPerDay,
      });
      json(res, 201, { plan });
      return true;
    }

    const readinessMatch = path.match(
      /^\/api\/exams\/readiness\/([^/]+)$/,
    );
    if (readinessMatch && method === "GET") {
      const account = requireUser(req);
      const blueprintId = decodeURIComponent(readinessMatch[1]);
      const readiness =
        storedReadiness(db, account.id, blueprintId) ||
        computeReadiness(db, account.id, blueprintId);
      json(res, 200, { readiness });
      return true;
    }

    // ---------------------------------------------------------------- admin
    if (path.startsWith("/api/exams/admin/")) {
      const admin = requireAdmin(user);
      if (path === "/api/exams/admin/summary" && method === "GET") {
        json(res, 200, adminSummary(db));
        return true;
      }
      if (path === "/api/exams/admin/questions" && method === "GET") {
        json(
          res,
          200,
          listQuestions(db, {
            query: url.searchParams.get("query") || "",
            reviewStatus: url.searchParams.get("status") || "",
            examType: url.searchParams.get("examType") || "",
            level: url.searchParams.get("level") || "",
            sectionType: url.searchParams.get("sectionType") || "",
            industryId: url.searchParams.get("industryId") || "",
            page: asNumber(url.searchParams.get("page"), 1),
            pageSize: asNumber(url.searchParams.get("pageSize"), 25),
          }),
        );
        return true;
      }
      if (path === "/api/exams/admin/questions" && method === "POST") {
        const body = await readBody(req, jsonBodyLimit);
        json(res, 201, { question: createQuestion(db, admin.id, body) });
        return true;
      }
      if (path === "/api/exams/admin/questions/generate" && method === "POST") {
        rateLimit(`exam-ai-generate:${admin.id}`, 20, 60 * 60_000);
        const body = await readBody(req, 16_000);
        const generated = await generateDraftQuestionWithAi({
          examType: body?.examType,
          level: body?.examType === "JFT" ? null : body?.level,
          industry: body?.examType === "SSW" ? body?.industryId : null,
          sectionType: body?.sectionType,
          topic: body?.topic,
          difficulty: body?.difficulty,
          geminiKey,
          geminiModel,
          openRouterKey,
          openRouterModel,
          authorization: req.headers.authorization || "",
        });
        const question = createQuestion(db, admin.id, generated.question, {
          aiDraft: true,
        });
        auditAction(db, admin.id, "question.ai-generate", "exam_question", question.id, {
          provider: generated.provider,
        });
        json(res, 201, { question, provider: generated.provider });
        return true;
      }
      const adminQuestionMatch = path.match(
        /^\/api\/exams\/admin\/questions\/([^/]+)$/,
      );
      if (adminQuestionMatch && method === "GET") {
        const questionId = decodeURIComponent(adminQuestionMatch[1]);
        const question = getAdminQuestion(db, questionId);
        json(res, 200, {
          question,
          versions: questionVersions(db, questionId),
          reviews: questionReviews(db, questionId),
        });
        return true;
      }
      if (adminQuestionMatch && method === "PATCH") {
        const body = await readBody(req, jsonBodyLimit);
        json(res, 200, {
          question: updateQuestion(
            db,
            admin.id,
            decodeURIComponent(adminQuestionMatch[1]),
            body,
          ),
        });
        return true;
      }
      if (adminQuestionMatch && method === "DELETE") {
        const questionId = decodeURIComponent(adminQuestionMatch[1]);
        const existing = db
          .prepare("SELECT * FROM exam_questions WHERE id = ?")
          .get(questionId);
        if (!existing) throw new HttpError(404, "This question was not found.");
        db.prepare(
          "UPDATE exam_questions SET deleted_at = ?, updated_at = ? WHERE id = ?",
        ).run(Date.now(), Date.now(), questionId);
        auditAction(db, admin.id, "question.archive", "exam_question", questionId);
        json(res, 200, { archived: true });
        return true;
      }
      const reviewMatch = path.match(
        /^\/api\/exams\/admin\/questions\/([^/]+)\/review$/,
      );
      if (reviewMatch && method === "POST") {
        const body = await readBody(req, 8000);
        json(res, 200, {
          question: reviewQuestion(
            db,
            admin.id,
            decodeURIComponent(reviewMatch[1]),
            body?.status,
            body?.notes || "",
          ),
        });
        return true;
      }
      const versionsMatch = path.match(
        /^\/api\/exams\/admin\/questions\/([^/]+)\/versions$/,
      );
      if (versionsMatch && method === "GET") {
        const questionId = decodeURIComponent(versionsMatch[1]);
        json(res, 200, {
          versions: questionVersions(db, questionId),
          reviews: questionReviews(db, questionId),
        });
        return true;
      }
      if (path === "/api/exams/admin/blueprints" && method === "GET") {
        json(res, 200, { blueprints: listAdminBlueprints(db) });
        return true;
      }
      if (path === "/api/exams/admin/blueprints" && method === "POST") {
        const body = await readBody(req, jsonBodyLimit);
        json(res, 201, { blueprint: createBlueprint(db, admin.id, body) });
        return true;
      }
      const adminBlueprintMatch = path.match(
        /^\/api\/exams\/admin\/blueprints\/([^/]+)$/,
      );
      if (adminBlueprintMatch && method === "GET") {
        json(res, 200, {
          blueprint: getAdminBlueprint(
            db,
            decodeURIComponent(adminBlueprintMatch[1]),
          ),
        });
        return true;
      }
      if (adminBlueprintMatch && method === "PUT") {
        const body = await readBody(req, jsonBodyLimit);
        json(res, 200, {
          blueprint: updateBlueprint(
            db,
            admin.id,
            decodeURIComponent(adminBlueprintMatch[1]),
            body,
          ),
        });
        return true;
      }
      if (path === "/api/exams/admin/industries" && method === "GET") {
        json(res, 200, { industries: listAdminIndustries(db) });
        return true;
      }
      const industryMatch = path.match(
        /^\/api\/exams\/admin\/industries\/([^/]+)$/,
      );
      if (industryMatch && method === "PATCH") {
        const body = await readBody(req, 16_000);
        json(res, 200, {
          industry: updateIndustry(
            db,
            admin.id,
            decodeURIComponent(industryMatch[1]),
            body,
          ),
        });
        return true;
      }
      if (path === "/api/exams/admin/audit" && method === "GET") {
        json(res, 200, {
          audit: listAudit(db, asNumber(url.searchParams.get("limit"), 50)),
        });
        return true;
      }
      if (path === "/api/exams/admin/passages" && method === "GET") {
        json(res, 200, {
          passages: db
            .prepare("SELECT * FROM exam_passages ORDER BY updated_at DESC LIMIT 200")
            .all()
            .map((row) => ({
              id: row.id,
              examType: row.exam_type,
              level: row.level,
              industryId: row.industry_id,
              title: row.title,
              text: row.text,
              translation: row.translation,
              source: row.source,
              reviewStatus: row.review_status,
              version: row.version,
              updatedAt: row.updated_at,
            })),
        });
        return true;
      }
      if (path === "/api/exams/admin/passages" && method === "POST") {
        const body = await readBody(req, jsonBodyLimit);
        if (
          typeof body?.id !== "string" ||
          typeof body?.title !== "string" ||
          typeof body?.text !== "string" ||
          typeof body?.examType !== "string"
        )
          throw new HttpError(400, "A passage needs an id, exam type, title and text.");
        if (
          db.prepare("SELECT 1 AS n FROM exam_passages WHERE id = ?").get(body.id)
        )
          throw new HttpError(409, "A passage with this id already exists.");
        const now = Date.now();
        db.prepare(`
          INSERT INTO exam_passages
            (id, exam_type, level, industry_id, title, text, translation,
             source, review_status, version, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        `).run(
          body.id,
          body.examType,
          body.level || null,
          body.industryId || null,
          body.title,
          body.text,
          body.translation || null,
          body.source || "Administrator-authored passage",
          body.reviewStatus || "draft",
          now,
          now,
        );
        auditAction(db, admin.id, "passage.create", "exam_passage", body.id);
        json(res, 201, { passage: { ...body, id: body.id } });
        return true;
      }
      throw new HttpError(404, "This administrator endpoint does not exist.");
    }

    throw new HttpError(404, "This examination endpoint does not exist.");
  }

  return { handle };
}