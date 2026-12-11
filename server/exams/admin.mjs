import { randomUUID } from "node:crypto";
import { z } from "zod";
import { parseJson } from "./engine.mjs";

const QuestionInput = z.object({
  examType: z.enum(["JLPT", "JFT", "SSW"]),
  level: z.string().max(8).nullable().optional(),
  industryId: z.string().max(80).nullable().optional(),
  sectionType: z.string().min(2).max(60),
  topic: z.string().min(2).max(80),
  difficulty: z.enum(["easy", "medium", "hard"]),
  questionType: z.enum(["mcq", "ordering", "matching"]).default("mcq"),
  prompt: z.string().min(4).max(8000),
  options: z.array(z.string().min(1).max(500)).length(4),
  correctAnswer: z.union([z.string().min(1), z.array(z.string().min(1)).length(4)]),
  explanation: z.string().min(4).max(8000),
  passageId: z.string().max(120).nullable().optional(),
  audioScript: z.string().max(8000).nullable().optional(),
  audioUrl: z.string().max(2000).nullable().optional(),
  imageUrl: z.string().max(2000).nullable().optional(),
  source: z.string().min(3).max(500),
  reviewStatus: z.enum(["draft", "reviewed", "approved", "rejected"]).default("draft"),
});

const QuestionPatch = QuestionInput.partial().extend({
  changeNote: z.string().max(500).optional(),
});

const BlueprintInput = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{2,80}$/)
    .optional(),
  examType: z.enum(["JLPT", "JFT", "SSW"]),
  level: z.string().max(8).nullable().optional(),
  industryId: z.string().max(80).nullable().optional(),
  typeNumber: z.number().int().min(1).max(2).default(1),
  title: z.string().min(4).max(200),
  description: z.string().min(8).max(3000),
  durationMinutes: z.number().int().min(1).max(600),
  config: z.record(z.string(), z.unknown()).default({}),
  scoring: z.object({
    totalMax: z.number().int().min(1),
    passMark: z.number().int().min(0),
    estimated: z.boolean().default(true),
    officialFormat: z.boolean().default(false),
    sections: z
      .array(
        z.object({
          id: z.string().min(1).max(80),
          title: z.string().min(2).max(200),
          maxScore: z.number().int().min(1),
          minScore: z.number().int().min(0).default(0),
          types: z.array(z.string().min(1)).min(1),
        }),
      )
      .min(1),
  }),
  sections: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        title: z.string().min(2).max(200),
        sectionType: z.string().min(2).max(60),
        durationMinutes: z.number().int().min(0).max(600),
        composition: z
          .array(
            z.object({
              type: z.string().max(60).nullable().optional(),
              count: z.number().int().min(1).max(200),
              scope: z.enum(["shared", "industry"]).optional(),
              topic: z.string().max(80).optional(),
            }),
          )
          .min(1),
        instructions: z.string().max(2000).default(""),
      }),
    )
    .min(1),
  sourceUrl: z.string().max(2000).nullable().optional(),
  sourceRevisedAt: z.string().max(500).nullable().optional(),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

function audit(db, actorId, action, entity, entityId, details = null) {
  db.prepare(`
    INSERT INTO exam_audit_logs
      (actor_user_id, action, entity, entity_id, details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    actorId,
    action,
    entity,
    entityId,
    details ? JSON.stringify(details) : null,
    Date.now(),
  );
}

function normalizePrompt(prompt) {
  return String(prompt).replace(/\s+/g, " ").trim().toLowerCase();
}

function findDuplicate(db, { examType, level, sectionType, prompt }, excludeId = null) {
  const rows = db
    .prepare(
      `SELECT id, prompt FROM exam_questions
       WHERE exam_type = ? AND COALESCE(level, '') = ? AND section_type = ?
         AND deleted_at IS NULL`,
    )
    .all(examType, level || "", sectionType);
  const normalized = normalizePrompt(prompt);
  return (
    rows.find(
      (row) => row.id !== excludeId && normalizePrompt(row.prompt) === normalized,
    ) || null
  );
}

function questionSnapshot(row, options) {
  return {
    id: row.id,
    examType: row.exam_type,
    level: row.level,
    industryId: row.industry_id,
    sectionType: row.section_type,
    topic: row.topic,
    difficulty: row.difficulty,
    questionType: row.question_type,
    prompt: row.prompt,
    options,
    correctAnswer: parseJson(row.correct_answer, null),
    explanation: row.explanation,
    passageId: row.passage_id,
    audioScript: row.audio_script,
    audioUrl: row.audio_url,
    imageUrl: row.image_url,
    source: row.source,
    reviewStatus: row.review_status,
    version: row.version,
  };
}

function hydrateQuestion(db, row) {
  const options = db
    .prepare(
      "SELECT label FROM exam_question_options WHERE question_id = ? ORDER BY option_index",
    )
    .all(row.id)
    .map((option) => option.label);
  return {
    id: row.id,
    examType: row.exam_type,
    level: row.level,
    industryId: row.industry_id,
    sectionType: row.section_type,
    topic: row.topic,
    difficulty: row.difficulty,
    questionType: row.question_type,
    prompt: row.prompt,
    options,
    correctAnswer: parseJson(row.correct_answer, null),
    explanation: row.explanation,
    passageId: row.passage_id,
    audioScript: row.audio_script,
    audioUrl: row.audio_url,
    audioKind: row.audio_kind,
    imageUrl: row.image_url,
    source: row.source,
    reviewStatus: row.review_status,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function adminSummary(db) {
  const counts = db
    .prepare(
      `SELECT review_status, count(*) AS count FROM exam_questions
       WHERE deleted_at IS NULL GROUP BY review_status`,
    )
    .all();
  const byExam = db
    .prepare(
      `SELECT exam_type, count(*) AS count FROM exam_questions
       WHERE deleted_at IS NULL AND review_status = 'approved' GROUP BY exam_type`,
    )
    .all();
  return {
    questions: Object.fromEntries(counts.map((row) => [row.review_status, row.count])),
    approvedByExam: Object.fromEntries(byExam.map((row) => [row.exam_type, row.count])),
    blueprints: db.prepare("SELECT count(*) AS n FROM exam_blueprints").get().n,
    passages: db.prepare("SELECT count(*) AS n FROM exam_passages").get().n,
    industries: db.prepare("SELECT count(*) AS n FROM ssw_industries").get().n,
    attempts: db.prepare("SELECT count(*) AS n FROM exam_attempts").get().n,
    submitted: db
      .prepare("SELECT count(*) AS n FROM exam_attempts WHERE status = 'submitted'")
      .get().n,
    audioScripts: db
      .prepare(
        "SELECT count(*) AS n FROM exam_questions WHERE audio_script IS NOT NULL",
      )
      .get().n,
    recordings: db
      .prepare(
        "SELECT count(*) AS n FROM exam_questions WHERE audio_url IS NOT NULL",
      )
      .get().n,
    quality: {
      duplicatePrompts: db
        .prepare(
          `SELECT count(*) AS n FROM (
             SELECT lower(trim(prompt)) AS p FROM exam_questions
             WHERE deleted_at IS NULL
             GROUP BY exam_type, COALESCE(level, ''), section_type, p
             HAVING count(*) > 1
           )`,
        )
        .get().n,
      missingExplanations: db
        .prepare(
          "SELECT count(*) AS n FROM exam_questions WHERE deleted_at IS NULL AND trim(explanation) = ''",
        )
        .get().n,
      listeningWithoutAudio: db
        .prepare(
          `SELECT count(*) AS n FROM exam_questions
           WHERE deleted_at IS NULL AND section_type = 'listening'
             AND audio_script IS NULL AND audio_url IS NULL`,
        )
        .get().n,
      draftsAwaitingReview: db
        .prepare(
          "SELECT count(*) AS n FROM exam_questions WHERE deleted_at IS NULL AND review_status = 'draft'",
        )
        .get().n,
    },
    seed: db.prepare("SELECT * FROM exam_content_seed WHERE id = 'content'").get() || null,
    audit: listAudit(db, 8),
  };
}

export function listQuestions(
  db,
  {
    query = "",
    reviewStatus = "",
    examType = "",
    level = "",
    sectionType = "",
    industryId = "",
    page = 1,
    pageSize = 25,
  } = {},
) {
  const clauses = ["q.deleted_at IS NULL"];
  const params = [];
  if (query) {
    clauses.push("(q.prompt LIKE ? OR q.id LIKE ? OR q.topic LIKE ?)");
    const like = `%${query}%`;
    params.push(like, like, like);
  }
  if (reviewStatus) {
    clauses.push("q.review_status = ?");
    params.push(reviewStatus);
  }
  if (examType) {
    clauses.push("q.exam_type = ?");
    params.push(examType);
  }
  if (level) {
    clauses.push("q.level = ?");
    params.push(level);
  }
  if (sectionType) {
    clauses.push("q.section_type = ?");
    params.push(sectionType);
  }
  if (industryId) {
    clauses.push("q.industry_id = ?");
    params.push(industryId);
  }
  const where = clauses.join(" AND ");
  const total = db
    .prepare(`SELECT count(*) AS n FROM exam_questions q WHERE ${where}`)
    .get(...params).n;
  const size = Math.min(100, Math.max(1, Number(pageSize) || 25));
  const current = Math.max(1, Number(page) || 1);
  const rows = db
    .prepare(
      `SELECT q.* FROM exam_questions q WHERE ${where}
       ORDER BY q.updated_at DESC, q.id
       LIMIT ? OFFSET ?`,
    )
    .all(...params, size, (current - 1) * size);
  return {
    total,
    page: current,
    pageSize: size,
    questions: rows.map((row) => hydrateQuestion(db, row)),
  };
}

function validateQuestionAnswer(input) {
  if (new Set(input.options).size !== input.options.length)
    throw Object.assign(new Error("Question options must be distinct."), {
      status: 400,
    });
  if (input.questionType === "ordering") {
    if (
      !Array.isArray(input.correctAnswer) ||
      input.correctAnswer.some((part) => !input.options.includes(part))
    )
      throw Object.assign(
        new Error("An ordering answer must contain every option once."),
        { status: 400 },
      );
  } else if (
    Array.isArray(input.correctAnswer) ||
    !input.options.includes(input.correctAnswer)
  ) {
    throw Object.assign(new Error("The correct answer must be one of the options."), {
      status: 400,
    });
  }
}

export function createQuestion(db, actorId, raw, { aiDraft = false } = {}) {
  const parsed = QuestionInput.safeParse(raw);
  if (!parsed.success)
    throw Object.assign(new Error(parsed.error.issues[0]?.message || "Invalid question."), {
      status: 400,
    });
  const input = parsed.data;
  validateQuestionAnswer(input);
  if (findDuplicate(db, input))
    throw Object.assign(
      new Error("A question with this prompt already exists in this section and level."),
      { status: 409 },
    );
  const id = `admin-${randomUUID()}`;
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      INSERT INTO exam_questions
        (id, exam_type, level, industry_id, section_type, topic, difficulty,
         question_type, prompt, correct_answer, explanation, passage_id,
         audio_script, audio_url, audio_kind, image_url, source, review_status,
         version, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      id,
      input.examType,
      input.level || null,
      input.industryId || null,
      input.sectionType,
      input.topic,
      input.difficulty,
      input.questionType,
      input.prompt,
      JSON.stringify(input.correctAnswer),
      input.explanation,
      input.passageId || null,
      input.audioScript || null,
      input.audioUrl || null,
      input.audioUrl ? "recording" : input.audioScript ? "synthesized" : null,
      input.imageUrl || null,
      input.source,
      input.reviewStatus,
      now,
      now,
    );
    input.options.forEach((label, index) => {
      db.prepare(
        "INSERT INTO exam_question_options (question_id, option_index, label) VALUES (?, ?, ?)",
      ).run(id, index, label);
    });
    db.prepare(`
      INSERT INTO exam_question_versions
        (question_id, version, snapshot_json, changed_by, change_note, created_at)
      VALUES (?, 1, ?, ?, ?, ?)
    `).run(
      id,
      JSON.stringify({ ...input, id }),
      actorId,
      aiDraft ? "AI draft created; pending human review" : "Created in question bank",
      now,
    );
    if (input.reviewStatus !== "draft") {
      db.prepare(
        "INSERT INTO exam_reviews (question_id, reviewer_id, status, notes, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(id, actorId, input.reviewStatus, "Set at creation", now);
    }
    audit(db, actorId, "question.create", "exam_question", id, {
      reviewStatus: input.reviewStatus,
      aiDraft,
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return hydrateQuestion(
    db,
    db.prepare("SELECT * FROM exam_questions WHERE id = ?").get(id),
  );
}

export function updateQuestion(db, actorId, questionId, raw) {
  const parsed = QuestionPatch.safeParse(raw);
  if (!parsed.success)
    throw Object.assign(new Error(parsed.error.issues[0]?.message || "Invalid question."), {
      status: 400,
    });
  const existing = db
    .prepare("SELECT * FROM exam_questions WHERE id = ? AND deleted_at IS NULL")
    .get(questionId);
  if (!existing)
    throw Object.assign(new Error("This question could not be found."), {
      status: 404,
    });
  const existingOptions = db
    .prepare(
      "SELECT label FROM exam_question_options WHERE question_id = ? ORDER BY option_index",
    )
    .all(questionId)
    .map((row) => row.label);
  const snapshot = questionSnapshot(existing, existingOptions);
  const input = parsed.data;
  const merged = {
    examType: input.examType ?? existing.exam_type,
    level: input.level !== undefined ? input.level : existing.level,
    industryId:
      input.industryId !== undefined ? input.industryId : existing.industry_id,
    sectionType: input.sectionType ?? existing.section_type,
    topic: input.topic ?? existing.topic,
    difficulty: input.difficulty ?? existing.difficulty,
    questionType: input.questionType ?? existing.question_type,
    prompt: input.prompt ?? existing.prompt,
    options: input.options ?? existingOptions,
    correctAnswer:
      input.correctAnswer !== undefined
        ? input.correctAnswer
        : parseJson(existing.correct_answer, null),
    explanation: input.explanation ?? existing.explanation,
    passageId: input.passageId !== undefined ? input.passageId : existing.passage_id,
    audioScript:
      input.audioScript !== undefined ? input.audioScript : existing.audio_script,
    audioUrl: input.audioUrl !== undefined ? input.audioUrl : existing.audio_url,
    imageUrl: input.imageUrl !== undefined ? input.imageUrl : existing.image_url,
    source: input.source ?? existing.source,
    reviewStatus: input.reviewStatus ?? existing.review_status,
  };
  validateQuestionAnswer(merged);
  if (findDuplicate(db, merged, questionId))
    throw Object.assign(
      new Error("A question with this prompt already exists in this section and level."),
      { status: 409 },
    );
  const nextVersion = existing.version + 1;
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      UPDATE exam_questions SET
        exam_type = ?, level = ?, industry_id = ?, section_type = ?, topic = ?,
        difficulty = ?, question_type = ?, prompt = ?, correct_answer = ?,
        explanation = ?, passage_id = ?, audio_script = ?, audio_url = ?,
        audio_kind = ?, image_url = ?, source = ?, review_status = ?,
        version = ?, updated_at = ?
      WHERE id = ?
    `).run(
      merged.examType,
      merged.level || null,
      merged.industryId || null,
      merged.sectionType,
      merged.topic,
      merged.difficulty,
      merged.questionType,
      merged.prompt,
      JSON.stringify(merged.correctAnswer),
      merged.explanation,
      merged.passageId || null,
      merged.audioScript || null,
      merged.audioUrl || null,
      merged.audioUrl ? "recording" : merged.audioScript ? "synthesized" : null,
      merged.imageUrl || null,
      merged.source,
      merged.reviewStatus,
      nextVersion,
      now,
      questionId,
    );
    db.prepare("DELETE FROM exam_question_options WHERE question_id = ?").run(
      questionId,
    );
    merged.options.forEach((label, index) => {
      db.prepare(
        "INSERT INTO exam_question_options (question_id, option_index, label) VALUES (?, ?, ?)",
      ).run(questionId, index, label);
    });
    db.prepare(`
      INSERT INTO exam_question_versions
        (question_id, version, snapshot_json, changed_by, change_note, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      questionId,
      nextVersion,
      JSON.stringify({ ...merged, id: questionId }),
      actorId,
      input.changeNote || "Question updated",
      now,
    );
    if (input.reviewStatus && input.reviewStatus !== existing.review_status) {
      db.prepare(
        "INSERT INTO exam_reviews (question_id, reviewer_id, status, notes, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(
        questionId,
        actorId,
        input.reviewStatus,
        input.changeNote || "Status changed",
        now,
      );
    }
    audit(db, actorId, "question.update", "exam_question", questionId, {
      previousVersion: snapshot.version,
      nextVersion,
      reviewStatus: merged.reviewStatus,
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return hydrateQuestion(
    db,
    db.prepare("SELECT * FROM exam_questions WHERE id = ?").get(questionId),
  );
}

export function getAdminQuestion(db, questionId) {
  const row = db
    .prepare("SELECT * FROM exam_questions WHERE id = ? AND deleted_at IS NULL")
    .get(questionId);
  if (!row)
    throw Object.assign(new Error("This question could not be found."), {
      status: 404,
    });
  return hydrateQuestion(db, row);
}

export function reviewQuestion(db, actorId, questionId, status, notes = "") {
  if (!["reviewed", "approved", "rejected", "draft"].includes(status))
    throw Object.assign(new Error("Choose a valid review status."), { status: 400 });
  const existing = db
    .prepare("SELECT * FROM exam_questions WHERE id = ? AND deleted_at IS NULL")
    .get(questionId);
  if (!existing)
    throw Object.assign(new Error("This question could not be found."), {
      status: 404,
    });
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      "UPDATE exam_questions SET review_status = ?, updated_at = ? WHERE id = ?",
    ).run(status, now, questionId);
    db.prepare(
      "INSERT INTO exam_reviews (question_id, reviewer_id, status, notes, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(questionId, actorId, status, notes.slice(0, 2000), now);
    audit(db, actorId, "question.review", "exam_question", questionId, {
      status,
      notes,
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return hydrateQuestion(
    db,
    db.prepare("SELECT * FROM exam_questions WHERE id = ?").get(questionId),
  );
}

export function questionVersions(db, questionId) {
  return db
    .prepare(
      "SELECT version, snapshot_json, changed_by, change_note, created_at FROM exam_question_versions WHERE question_id = ? ORDER BY version DESC",
    )
    .all(questionId)
    .map((row) => ({
      version: row.version,
      snapshot: parseJson(row.snapshot_json, null),
      changedBy: row.changed_by,
      changeNote: row.change_note,
      createdAt: row.created_at,
    }));
}

export function questionReviews(db, questionId) {
  return db
    .prepare(
      "SELECT * FROM exam_reviews WHERE question_id = ? ORDER BY created_at DESC",
    )
    .all(questionId);
}

export function listAudit(db, limit = 50) {
  return db
    .prepare(
      "SELECT * FROM exam_audit_logs ORDER BY created_at DESC LIMIT ?",
    )
    .all(Math.min(200, Math.max(1, limit)))
    .map((row) => ({
      id: row.id,
      actorUserId: row.actor_user_id,
      action: row.action,
      entity: row.entity,
      entityId: row.entity_id,
      details: parseJson(row.details_json, null),
      createdAt: row.created_at,
    }));
}

function normalizeBlueprint(input) {
  const totalSectionMax = input.scoring.sections.reduce(
    (sum, section) => sum + section.maxScore,
    0,
  );
  if (totalSectionMax !== input.scoring.totalMax)
    throw Object.assign(
      new Error("The scoring section maximums must add up to the total maximum."),
      { status: 400 },
    );
  if (input.scoring.passMark > input.scoring.totalMax)
    throw Object.assign(new Error("The pass mark cannot exceed the total."), {
      status: 400,
    });
  const sectionIds = new Set(input.sections.map((section) => section.id));
  if (sectionIds.size !== input.sections.length)
    throw Object.assign(new Error("Blueprint section ids must be unique."), {
      status: 400,
    });
  return input;
}

export function createBlueprint(db, actorId, raw) {
  const parsed = BlueprintInput.safeParse(raw);
  if (!parsed.success)
    throw Object.assign(new Error(parsed.error.issues[0]?.message || "Invalid blueprint."), {
      status: 400,
    });
  const input = normalizeBlueprint(parsed.data);
  const id = input.id || `admin-${randomUUID()}`;
  if (db.prepare("SELECT 1 AS n FROM exam_blueprints WHERE id = ?").get(id))
    throw Object.assign(new Error("A blueprint with this id already exists."), {
      status: 409,
    });
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      INSERT INTO exam_blueprints
        (id, exam_type, level, industry_id, type_number, title, description,
         duration_minutes, config_json, scoring_json, version, source_url,
         source_revised_at, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
    `).run(
      id,
      input.examType,
      input.level || null,
      input.industryId || null,
      input.typeNumber,
      input.title,
      input.description,
      input.durationMinutes,
      JSON.stringify(input.config),
      JSON.stringify(input.scoring),
      input.sourceUrl || null,
      input.sourceRevisedAt || null,
      input.status,
      now,
      now,
    );
    insertSections(db, id, input.sections, input.scoring.sections);
    audit(db, actorId, "blueprint.create", "exam_blueprint", id, {
      title: input.title,
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getAdminBlueprint(db, id);
}

function insertSections(db, blueprintId, sections, scoringSections) {
  sections.forEach((section, index) => {
    db.prepare(`
      INSERT INTO exam_sections
        (id, blueprint_id, title, section_type, order_index, duration_minutes,
         composition_json, instructions, version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      section.id,
      blueprintId,
      section.title,
      section.sectionType,
      index,
      section.durationMinutes,
      JSON.stringify(section.composition),
      section.instructions || "",
    );
  });
  scoringSections.forEach((section, index) => {
    db.prepare(`
      INSERT INTO exam_scoring_sections
        (id, blueprint_id, title, max_score, min_score, types_json, order_index)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      section.id,
      blueprintId,
      section.title,
      section.maxScore,
      section.minScore,
      JSON.stringify(section.types),
      index,
    );
  });
}

export function updateBlueprint(db, actorId, blueprintId, raw) {
  const existing = db
    .prepare("SELECT * FROM exam_blueprints WHERE id = ?")
    .get(blueprintId);
  if (!existing)
    throw Object.assign(new Error("This blueprint could not be found."), {
      status: 404,
    });
  const parsed = BlueprintInput.safeParse({ ...raw, id: blueprintId });
  if (!parsed.success)
    throw Object.assign(new Error(parsed.error.issues[0]?.message || "Invalid blueprint."), {
      status: 400,
    });
  const input = normalizeBlueprint(parsed.data);
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      UPDATE exam_blueprints SET
        exam_type = ?, level = ?, industry_id = ?, type_number = ?, title = ?,
        description = ?, duration_minutes = ?, config_json = ?, scoring_json = ?,
        version = version + 1, source_url = ?, source_revised_at = ?, status = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      input.examType,
      input.level || null,
      input.industryId || null,
      input.typeNumber,
      input.title,
      input.description,
      input.durationMinutes,
      JSON.stringify(input.config),
      JSON.stringify(input.scoring),
      input.sourceUrl || null,
      input.sourceRevisedAt || null,
      input.status,
      now,
      blueprintId,
    );
    db.prepare("DELETE FROM exam_sections WHERE blueprint_id = ?").run(blueprintId);
    db.prepare("DELETE FROM exam_scoring_sections WHERE blueprint_id = ?").run(
      blueprintId,
    );
    insertSections(db, blueprintId, input.sections, input.scoring.sections);
    audit(db, actorId, "blueprint.update", "exam_blueprint", blueprintId, {
      previousVersion: existing.version,
      nextVersion: existing.version + 1,
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getAdminBlueprint(db, blueprintId);
}

export function getAdminBlueprint(db, blueprintId) {
  const row = db
    .prepare("SELECT * FROM exam_blueprints WHERE id = ?")
    .get(blueprintId);
  if (!row)
    throw Object.assign(new Error("This blueprint could not be found."), {
      status: 404,
    });
  return {
    id: row.id,
    examType: row.exam_type,
    level: row.level,
    industryId: row.industry_id,
    typeNumber: row.type_number,
    title: row.title,
    description: row.description,
    durationMinutes: row.duration_minutes,
    config: parseJson(row.config_json, {}),
    scoring: {
      ...parseJson(row.scoring_json, {}),
      sections: db
        .prepare(
          "SELECT * FROM exam_scoring_sections WHERE blueprint_id = ? ORDER BY order_index",
        )
        .all(blueprintId)
        .map((section) => ({
          id: section.id,
          title: section.title,
          maxScore: section.max_score,
          minScore: section.min_score,
          types: parseJson(section.types_json, []),
        })),
    },
    sections: db
      .prepare(
        "SELECT * FROM exam_sections WHERE blueprint_id = ? ORDER BY order_index",
      )
      .all(blueprintId)
      .map((section) => ({
        id: section.id,
        title: section.title,
        sectionType: section.section_type,
        durationMinutes: section.duration_minutes,
        composition: parseJson(section.composition_json, []),
        instructions: section.instructions,
      })),
    version: row.version,
    sourceUrl: row.source_url,
    sourceRevisedAt: row.source_revised_at,
    status: row.status,
    updatedAt: row.updated_at,
  };
}

export function listAdminBlueprints(db) {
  return db
    .prepare("SELECT id FROM exam_blueprints ORDER BY exam_type, level, title")
    .all()
    .map((row) => getAdminBlueprint(db, row.id));
}

export function auditAction(db, actorId, action, entity, entityId, details = null) {
  audit(db, actorId, action, entity, entityId, details);
}
export function listAdminIndustries(db) {
  return db
    .prepare("SELECT * FROM ssw_industries ORDER BY name")
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      nameJa: row.name_ja,
      description: row.description,
      type1: Boolean(row.type1),
      type2: Boolean(row.type2),
      languageRequirement: row.language_requirement,
      languageNote: row.language_note,
      examReference: row.exam_reference,
      status: row.status,
      competencies: db
        .prepare(
          "SELECT * FROM ssw_competencies WHERE industry_id = ? ORDER BY order_index",
        )
        .all(row.id)
        .map((competency) => ({
          id: competency.id,
          name: competency.name,
          topics: parseJson(competency.topics_json, []),
        })),
    }));
}

export function updateIndustry(db, actorId, industryId, body) {
  const existing = db
    .prepare("SELECT * FROM ssw_industries WHERE id = ?")
    .get(industryId);
  if (!existing)
    throw Object.assign(new Error("This SSW field could not be found."), {
      status: 404,
    });
  const languageRequirement =
    typeof body?.languageRequirement === "string"
      ? body.languageRequirement.trim().slice(0, 500)
      : existing.language_requirement;
  if (!languageRequirement)
    throw Object.assign(new Error("A language requirement is required."), {
      status: 400,
    });
  const languageNote =
    body?.languageNote === undefined
      ? existing.language_note
      : typeof body.languageNote === "string"
        ? body.languageNote.trim().slice(0, 2000)
        : null;
  const description =
    typeof body?.description === "string"
      ? body.description.trim().slice(0, 2000)
      : existing.description;
  const type1 =
    typeof body?.type1 === "boolean" ? (body.type1 ? 1 : 0) : existing.type1;
  const type2 =
    typeof body?.type2 === "boolean" ? (body.type2 ? 1 : 0) : existing.type2;
  const status = ["active", "archived"].includes(body?.status)
    ? body.status
    : existing.status;
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      UPDATE ssw_industries SET
        description = ?, type1 = ?, type2 = ?, language_requirement = ?,
        language_note = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(
      description,
      type1,
      type2,
      languageRequirement,
      languageNote,
      status,
      now,
      industryId,
    );
    audit(db, actorId, "industry.update", "ssw_industry", industryId, {
      type1: Boolean(type1),
      type2: Boolean(type2),
      languageRequirement,
      status,
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return listAdminIndustries(db).find((industry) => industry.id === industryId);
}
