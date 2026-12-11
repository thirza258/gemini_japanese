import { randomUUID } from "node:crypto";
import { EXAM_MODES } from "./content/blueprints.mjs";

const ACTIVE = "active";
const TERMINAL = new Set(["submitted", "expired", "abandoned"]);

export const MODE_LABELS = Object.fromEntries(
  Object.entries(EXAM_MODES).map(([key, value]) => [key, value.label]),
);

export function parseJson(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function hashedRank(seed, value) {
  let hash = 2166136261;
  const text = `${seed}:${value}`;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function sortedByHash(seed, items, key = (item) => item.id) {
  return items
    .map((item) => ({ item, rank: hashedRank(seed, key(item)) }))
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.item);
}

function localIsoDate(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00`);
  date.setDate(date.getDate() + days);
  return localIsoDate(date);
}

function daysBetween(start, end) {
  const a = new Date(`${start}T00:00:00`);
  const b = new Date(`${end}T00:00:00`);
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

export function examTypeName(type) {
  if (type === "JLPT") return "JLPT";
  if (type === "JFT") return "JFT-Basic";
  return "SSW";
}

export function getBlueprint(db, id) {
  const row = db
    .prepare("SELECT * FROM exam_blueprints WHERE id = ? AND status = 'published'")
    .get(id);
  if (!row) return null;
  const sections = db
    .prepare("SELECT * FROM exam_sections WHERE blueprint_id = ? ORDER BY order_index")
    .all(id)
    .map((section) => ({
      id: section.id,
      title: section.title,
      sectionType: section.section_type,
      orderIndex: section.order_index,
      durationMinutes: section.duration_minutes,
      composition: parseJson(section.composition_json, []),
      instructions: section.instructions,
    }));
  const scoringSections = db
    .prepare(
      "SELECT * FROM exam_scoring_sections WHERE blueprint_id = ? ORDER BY order_index",
    )
    .all(id)
    .map((section) => ({
      id: section.id,
      title: section.title,
      maxScore: section.max_score,
      minScore: section.min_score,
      types: parseJson(section.types_json, []),
      orderIndex: section.order_index,
    }));
  const industry = row.industry_id
    ? db.prepare("SELECT * FROM ssw_industries WHERE id = ?").get(row.industry_id)
    : null;
  if (row.exam_type === "SSW" && industry && industry.status !== "active")
    return null;
  const questionParams = [row.exam_type];
  let questionClause = "exam_type = ? AND deleted_at IS NULL AND review_status = 'approved'";
  if (row.exam_type === "JLPT") {
    questionClause += " AND level = ?";
    questionParams.push(row.level);
  } else if (row.exam_type === "SSW") {
    questionClause += " AND (industry_id = ? OR industry_id IS NULL)";
    questionParams.push(row.industry_id);
  }
  const questionStats = db
    .prepare(
      `SELECT topic, section_type, count(*) AS count
       FROM exam_questions WHERE ${questionClause}
       GROUP BY topic, section_type ORDER BY section_type, topic`,
    )
    .all(...questionParams);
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
      sections: scoringSections,
    },
    version: row.version,
    sourceUrl: row.source_url,
    sourceRevisedAt: row.source_revised_at,
    status: row.status,
    industry,
    sections,
    topics: questionStats.map((item) => ({
      topic: item.topic,
      sectionType: item.section_type,
      count: item.count,
    })),
    questionCount: questionStats.reduce((sum, item) => sum + item.count, 0),
  };
}

export function listBlueprints(db, { examType = null, level = null, industryId = null } = {}) {
  const clauses = ["status = 'published'"];
  const params = [];
  if (examType) {
    clauses.push("exam_type = ?");
    params.push(examType);
  }
  if (level) {
    clauses.push("level = ?");
    params.push(level);
  }
  if (industryId) {
    clauses.push("industry_id = ?");
    params.push(industryId);
  }
  const rows = db
    .prepare(
      `SELECT id FROM exam_blueprints WHERE ${clauses.join(" AND ")} ORDER BY exam_type, level DESC, title`,
    )
    .all(...params);
  return rows
    .map((row) => getBlueprint(db, row.id))
    .filter((blueprint) => Boolean(blueprint));
}

export function listIndustries(db) {
  const industries = db
    .prepare("SELECT * FROM ssw_industries WHERE status = 'active' ORDER BY name")
    .all();
  return industries.map((industry) => ({
    id: industry.id,
    name: industry.name,
    nameJa: industry.name_ja,
    description: industry.description,
    type1: Boolean(industry.type1),
    type2: Boolean(industry.type2),
    type2Note: null,
    languageRequirement: industry.language_requirement,
    languageNote: industry.language_note,
    examReference: industry.exam_reference,
    competencies: db
      .prepare(
        "SELECT * FROM ssw_competencies WHERE industry_id = ? ORDER BY order_index",
      )
      .all(industry.id)
      .map((competency) => ({
        id: competency.id,
        name: competency.name,
        topics: parseJson(competency.topics_json, []),
      })),
    blueprintId: `ssw-${industry.id}-mock`,
    type2BlueprintId: industry.type2
      ? `ssw-${industry.id}-type2-mock`
      : null,
  }));
}

export function getQuestionRows(db, blueprint, composition, { exclude = [] } = {}) {
  const clauses = [
    "q.deleted_at IS NULL",
    "q.review_status = 'approved'",
    "(q.passage_id IS NULL OR p.review_status = 'approved')",
    "q.exam_type = ?",
  ];
  const params = [blueprint.examType];
  if (blueprint.examType === "JLPT") {
    clauses.push("q.level = ?");
    params.push(blueprint.level);
  }
  if (blueprint.examType === "SSW") {
    if (composition.scope === "industry") {
      clauses.push("q.industry_id = ?");
      params.push(blueprint.industryId);
    } else if (composition.scope === "shared") {
      clauses.push("q.industry_id IS NULL");
    } else {
      clauses.push("(q.industry_id = ? OR q.industry_id IS NULL)");
      params.push(blueprint.industryId);
    }
  }
  if (composition.type) {
    clauses.push("q.section_type = ?");
    params.push(composition.type);
  }
  if (composition.topic) {
    clauses.push("q.topic = ?");
    params.push(composition.topic);
  }
  if (exclude.length) {
    clauses.push(`q.id NOT IN (${exclude.map(() => "?").join(",")})`);
    params.push(...exclude);
  }
  const rows = db
    .prepare(
      `SELECT q.*, p.title AS passage_title, p.text AS passage_text,
              p.translation AS passage_translation
       FROM exam_questions q
       LEFT JOIN exam_passages p ON p.id = q.passage_id
       WHERE ${clauses.join(" AND ")}`,
    )
    .all(...params);
  return rows.map((row) => ({
    id: row.id,
    examType: row.exam_type,
    level: row.level,
    industryId: row.industry_id,
    sectionType: row.section_type,
    topic: row.topic,
    difficulty: row.difficulty,
    questionType: row.question_type,
    prompt: row.prompt,
    correctAnswer: parseJson(row.correct_answer, null),
    explanation: row.explanation,
    passage: row.passage_id
      ? {
          id: row.passage_id,
          title: row.passage_title,
          text: row.passage_text,
          translation: row.passage_translation,
        }
      : null,
    audioScript: row.audio_script,
    audioUrl: row.audio_url,
    audioKind: row.audio_kind,
    imageUrl: row.image_url,
    source: row.source,
    reviewStatus: row.review_status,
    version: row.version,
    options: db
      .prepare(
        "SELECT label FROM exam_question_options WHERE question_id = ? ORDER BY option_index",
      )
      .all(row.id)
      .map((option) => option.label),
  }));
}

function topicAccuracyForUser(db, userId, blueprintId = null) {
  const params = [userId];
  let blueprintClause = "";
  if (blueprintId) {
    blueprintClause = "AND a.blueprint_id = ?";
    params.push(blueprintId);
  }
  const rows = db
    .prepare(
      `SELECT aq.section_id, aq.snapshot_json, ans.is_correct
       FROM exam_answers ans
       JOIN exam_attempt_questions aq
         ON aq.attempt_id = ans.attempt_id AND aq.question_id = ans.question_id
       JOIN exam_attempts a ON a.id = ans.attempt_id
       WHERE a.user_id = ? AND a.status = 'submitted' AND ans.is_correct IS NOT NULL
       ${blueprintClause}`,
    )
    .all(...params);
  const topics = new Map();
  for (const row of rows) {
    const snapshot = parseJson(row.snapshot_json, {});
    const topic = snapshot.topic || "general";
    const current = topics.get(topic) || { correct: 0, total: 0 };
    current.total += 1;
    if (row.is_correct) current.correct += 1;
    topics.set(topic, current);
  }
  return topics;
}

function incorrectQuestionIds(db, userId, blueprint = null) {
  const params = [userId];
  let clause = "";
  if (blueprint?.examType === "JLPT") {
    clause = "AND q.exam_type = 'JLPT' AND q.level = ?";
    params.push(blueprint.level);
  } else if (blueprint?.examType === "JFT") {
    clause = "AND q.exam_type = 'JFT'";
  } else if (blueprint?.examType === "SSW") {
    clause = "AND q.exam_type = 'SSW' AND (q.industry_id = ? OR q.industry_id IS NULL)";
    params.push(blueprint.industryId);
  }
  return new Set(
    db
      .prepare(
        `SELECT DISTINCT ans.question_id
         FROM exam_answers ans
         JOIN exam_attempts a ON a.id = ans.attempt_id
         JOIN exam_questions q ON q.id = ans.question_id
         WHERE a.user_id = ? AND a.status = 'submitted' AND ans.is_correct = 0
         ${clause}`,
      )
      .all(...params)
      .map((row) => row.question_id),
  );
}

function selectForComposition(
  db,
  blueprint,
  composition,
  {
    count,
    seed,
    userId,
    mode,
    exclude,
    topic,
    weakTopics = new Map(),
  },
) {
  let rows = getQuestionRows(db, blueprint, {
    ...composition,
    topic: topic || composition.topic || null,
  }, { exclude });
  if (mode === "review") {
    const incorrect = incorrectQuestionIds(db, userId, blueprint);
    rows = rows.filter((row) => incorrect.has(row.id));
  }
  if (!rows.length) return [];
  if (rows[0].sectionType === "reading" || rows.some((row) => row.passage)) {
    const groups = new Map();
    for (const row of rows) {
      const key = row.passage?.id || row.id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const ordered = sortedByHash(seed, [...groups.entries()], ([key]) => key);
    const selected = [];
    for (const [, group] of ordered) {
      for (const question of group) {
        if (selected.length >= count) return selected;
        selected.push(question);
      }
    }
    return selected;
  }
  if (mode === "adaptive") {
    return rows
      .map((row) => {
        const stats = weakTopics.get(row.topic);
        const accuracy = stats && stats.total ? stats.correct / stats.total : 0.35;
        return { row, score: accuracy + hashedRank(seed, row.id) / 2 ** 40 };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, count)
      .map((entry) => entry.row);
  }
  return sortedByHash(seed, rows).slice(0, count);
}

export function selectQuestionsForPlan(db, blueprint, plan, { userId, seed, mode }) {
  const selected = [];
  const exclude = [];
  const weakTopics = topicAccuracyForUser(db, userId, blueprint.id);
  for (const section of plan.sections) {
    for (const composition of section.composition) {
      const count = composition.count || 1;
      const rows = selectForComposition(db, blueprint, composition, {
        count,
        seed: `${seed}:${section.id}:${composition.type}`,
        userId,
        mode,
        exclude,
        topic: plan.topic || null,
        weakTopics,
      });
      for (const row of rows) {
        if (exclude.includes(row.id)) continue;
        exclude.push(row.id);
        selected.push({ ...row, sectionId: section.id });
      }
      if (
        mode === "full-mock" &&
        rows.length < count &&
        composition.type !== "reading"
      ) {
        throw Object.assign(
          new Error(
            `The ${blueprint.title} bank is missing ${composition.type} questions.`,
          ),
          { status: 503 },
        );
      }
    }
  }
  if (mode === "review" && selected.length === 0) {
    throw Object.assign(
      new Error("There are no incorrect questions to review yet."),
      { status: 409 },
    );
  }
  return selected;
}

function sectionPlanFromBlueprint(blueprint) {
  return blueprint.sections.map((section) => ({ ...section }));
}

function distributeCounts(types, total) {
  const base = Math.floor(total / types.length);
  const remainder = total % types.length;
  return types.map((type, index) => ({
    type,
    count: base + (index < remainder ? 1 : 0),
  }));
}

function mixedTypeComposition(allTypes, total, ssw) {
  if (ssw) {
    const counts =
      total <= 10
        ? [3, 2, 3, 2]
        : total <= 15
          ? [4, 4, 4, 3]
          : [6, 4, 5, 5];
    return allTypes.map((type, index) => ({
      type,
      count: counts[index] ?? 1,
    }));
  }
  return distributeCounts(allTypes, total);
}

export function resolveModePlan(blueprint, mode, options = {}) {
  const modeConfig = EXAM_MODES[mode];
  if (!modeConfig)
    throw Object.assign(new Error("This examination mode is not supported."), {
      status: 400,
    });
  const available = blueprint.config.modes || Object.keys(EXAM_MODES);
  if (!available.includes(mode))
    throw Object.assign(
      new Error(`This examination does not offer ${modeConfig.label}.`),
      { status: 400 },
    );
  const isJft = blueprint.examType === "JFT";
  const isSsw = blueprint.examType === "SSW";
  const allTypes = isJft
    ? ["script-vocabulary", "conversation", "listening", "reading"]
    : isSsw
      ? ["workplace-japanese", "technical-skills", "safety", "listening"]
      : ["vocabulary", "grammar", "reading", "listening"];
  const common = {
    mode,
    strictSections: false,
    sectionTiming: false,
    overallTiming: false,
    feedback: modeConfig.feedback || blueprint.config.feedback,
    allowReference: blueprint.config.allowReference === true && mode !== "full-mock",
    audioReplays:
      mode === "full-mock"
        ? blueprint.config.audioReplays ?? 0
        : Math.max(2, blueprint.config.audioReplays ?? 0),
    transcript: blueprint.config.transcript || "after-submit",
    estimatedScoring:
      blueprint.config.estimatedScoring !== false &&
      blueprint.scoring.estimated !== false,
    officialFormat: Boolean(
      blueprint.config.officialFormat || blueprint.scoring.officialFormat,
    ),
    interface: blueprint.config.interface || "standard",
    scoringDisclaimer: blueprint.config.scoringDisclaimer || "",
    sectionId: options.sectionId || null,
    topic: options.topic || null,
  };

  if (mode === "full-mock") {
    return {
      ...common,
      strictSections: blueprint.config.strictSections !== false,
      sectionTiming: blueprint.config.sectionTiming !== false,
      overallTiming: true,
      durationMinutes: blueprint.durationMinutes,
      sections: sectionPlanFromBlueprint(blueprint),
    };
  }
  if (mode === "section-practice") {
    const section = blueprint.sections.find((item) => item.id === options.sectionId);
    if (!section)
      throw Object.assign(new Error("Choose a valid examination section."), {
        status: 400,
      });
    const durationMinutes =
      section.durationMinutes ||
      Math.max(10, Math.round(blueprint.durationMinutes / blueprint.sections.length));
    return {
      ...common,
      overallTiming: true,
      durationMinutes,
      sections: [{ ...section, durationMinutes, orderIndex: 0 }],
    };
  }
  if (mode === "topic-practice") {
    if (!options.topic || typeof options.topic !== "string")
      throw Object.assign(new Error("Choose a valid practice topic."), {
        status: 400,
      });
    return {
      ...common,
      feedback: "immediate",
      durationMinutes: null,
      sections: [
        {
          id: "topic-practice",
          title: `Topic practice · ${options.topic.replaceAll("-", " ")}`,
          sectionType: "topic-practice",
          orderIndex: 0,
          durationMinutes: null,
          composition: [{ type: null, count: 10, topic: options.topic }],
          instructions: "Choose an answer, then read the explanation before continuing.",
        },
      ],
    };
  }
  if (mode === "timed-practice") {
    return {
      ...common,
      overallTiming: true,
      durationMinutes: blueprint.durationMinutes,
      sections: sectionPlanFromBlueprint(blueprint),
    };
  }
  if (mode === "untimed-practice") {
    return {
      ...common,
      feedback: "immediate",
      durationMinutes: null,
      sections: sectionPlanFromBlueprint(blueprint),
    };
  }
  if (mode === "adaptive") {
    return {
      ...common,
      overallTiming: true,
      durationMinutes: 25,
      sections: [
        {
          id: "adaptive",
          title: "Adaptive examination",
          sectionType: "adaptive",
          orderIndex: 0,
          durationMinutes: 25,
          composition: mixedTypeComposition(allTypes, 15, isSsw),
          instructions:
            "Questions are weighted toward topics you have found difficult. You can change answers until you submit.",
        },
      ],
    };
  }
  if (mode === "diagnostic") {
    return {
      ...common,
      overallTiming: true,
      durationMinutes: 30,
      sections: [
        {
          id: "diagnostic",
          title: "Diagnostic examination",
          sectionType: "diagnostic",
          orderIndex: 0,
          durationMinutes: 30,
          composition: mixedTypeComposition(allTypes, 20, isSsw),
          instructions:
            "A mixed paper used to establish current proficiency. Results will be used in your readiness evidence.",
        },
      ],
    };
  }
  if (mode === "review") {
    return {
      ...common,
      durationMinutes: null,
      sections: [
        {
          id: "review",
          title: "Review examination",
          sectionType: "review",
          orderIndex: 0,
          durationMinutes: null,
          composition: allTypes.map((type) => ({ type, count: 5 })),
          instructions:
            "These are questions you previously answered incorrectly. Take your time and read every explanation.",
        },
      ],
    };
  }
  if (mode === "daily-challenge" || mode === "weekly-challenge") {
    const weekly = mode === "weekly-challenge";
    const count = weekly ? 20 : 10;
    return {
      ...common,
      overallTiming: true,
      durationMinutes: weekly ? 30 : 15,
      sections: [
        {
          id: mode,
          title: weekly ? "Weekly challenge" : "Daily challenge",
          sectionType: mode,
          orderIndex: 0,
          durationMinutes: weekly ? 30 : 15,
          composition: mixedTypeComposition(allTypes, count, isSsw),
          instructions: weekly
            ? "Twenty mixed questions. Your result counts toward challenge achievements."
            : "Ten mixed questions selected for today. Your result counts toward challenge achievements.",
        },
      ],
    };
  }
  throw Object.assign(new Error("This examination mode is not supported."), {
    status: 400,
  });
}

function snapshotForAttempt(row) {
  return {
    questionId: row.id,
    examType: row.examType,
    level: row.level,
    industryId: row.industryId,
    sectionType: row.sectionType,
    topic: row.topic,
    difficulty: row.difficulty,
    questionType: row.questionType,
    prompt: row.prompt,
    options: row.options,
    passage: row.passage
      ? {
          id: row.passage.id,
          title: row.passage.title,
          text: row.passage.text,
          translation: row.passage.translation || null,
        }
      : null,
    audioScript: row.audioScript || null,
    audioUrl: row.audioUrl || null,
    audioKind: row.audioKind || null,
    imageUrl: row.imageUrl || null,
    source: row.source,
    version: row.version,
  };
}

export function findActiveAttempt(db, userId, blueprintId) {
  return (
    db
      .prepare(
        "SELECT * FROM exam_attempts WHERE user_id = ? AND blueprint_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
      )
      .get(userId, blueprintId) || null
  );
}

export function createAttempt(db, user, blueprintId, mode, options = {}) {
  const blueprint = getBlueprint(db, blueprintId);
  if (!blueprint)
    throw Object.assign(new Error("This examination could not be found."), {
      status: 404,
    });
  const existing = findActiveAttempt(db, user.id, blueprintId);
  if (existing) return { attempt: existing, resumed: true };
  const plan = resolveModePlan(blueprint, mode, options);
  const seed =
    options.seed ||
    (mode === "daily-challenge" || mode === "weekly-challenge"
      ? `${mode}:${mode === "weekly-challenge" ? weekStart(Date.now()) : localIsoDate()}`
      : randomUUID());
  const selected = selectQuestionsForPlan(db, blueprint, plan, {
    userId: user.id,
    seed,
    mode,
  });
  if (!selected.length)
    throw Object.assign(new Error("No questions are available for this examination."), {
      status: 503,
    });
  const attemptsWithSections = plan.sections.filter(
    (section) => selected.some((row) => row.sectionId === section.id),
  );
  const totalDuration = plan.durationMinutes;
  const blueprintSnapshot = {
    id: blueprint.id,
    title: blueprint.title,
    examType: blueprint.examType,
    level: blueprint.level,
    industryId: blueprint.industryId,
    typeNumber: blueprint.typeNumber,
    industry: blueprint.industry
      ? {
          id: blueprint.industry.id,
          name: blueprint.industry.name,
          nameJa: blueprint.industry.name_ja,
        }
      : null,
    scoring: blueprint.scoring,
    config: {
      scoringDisclaimer: blueprint.config.scoringDisclaimer || "",
      languageRequirement: blueprint.config.languageRequirement || "",
      estimatedScoring: blueprint.config.estimatedScoring !== false,
      officialFormat: Boolean(blueprint.config.officialFormat),
    },
    sourceUrl: blueprint.sourceUrl,
    sourceRevisedAt: blueprint.sourceRevisedAt,
  };
  const now = Date.now();
  const attemptId = randomUUID();
  const expiresAt =
    plan.overallTiming && totalDuration
      ? now + totalDuration * 60_000
      : null;

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      INSERT INTO exam_attempts
        (id, user_id, blueprint_id, mode, status, started_at, expires_at,
         current_section_index, config_json, last_seen_at, created_at)
      VALUES (?, ?, ?, ?, 'active', ?, ?, 0, ?, ?, ?)
    `).run(
      attemptId,
      user.id,
      blueprintId,
      mode,
      now,
      expiresAt,
      JSON.stringify({
        ...plan,
        seed,
        totalQuestions: selected.length,
        blueprintSnapshot,
      }),
      now,
      now,
    );
    const insertSection = db.prepare(`
      INSERT INTO exam_attempt_sections
        (attempt_id, section_id, title, section_type, order_index,
         duration_minutes, started_at, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
    `);
    attemptsWithSections.forEach((section, index) => {
      insertSection.run(
        attemptId,
        section.id,
        section.title,
        section.sectionType,
        section.orderIndex,
        section.durationMinutes || 0,
        plan.sectionTiming ? (index === 0 ? now : null) : now,
      );
    });
    const insertQuestion = db.prepare(`
      INSERT INTO exam_attempt_questions
        (id, attempt_id, question_id, section_id, order_index, snapshot_json,
         correct_snapshot, points)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    selected.forEach((row, index) => {
      insertQuestion.run(
        randomUUID(),
        attemptId,
        row.id,
        row.sectionId,
        index,
        JSON.stringify(snapshotForAttempt(row)),
        JSON.stringify({
          answer: row.correctAnswer,
          explanation: row.explanation,
          passageTranslation: row.passage?.translation || null,
        }),
      );
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return {
    attempt: db.prepare("SELECT * FROM exam_attempts WHERE id = ?").get(attemptId),
    resumed: false,
  };
}

export function getAttemptSections(db, attemptId) {
  return db
    .prepare(
      "SELECT * FROM exam_attempt_sections WHERE attempt_id = ? ORDER BY order_index",
    )
    .all(attemptId);
}

export function currentSection(attempt, sections) {
  return (
    sections.find((section) => section.order_index === attempt.current_section_index) ||
    sections[0] ||
    null
  );
}

export function attemptDeadline(attempt, sections) {
  const config = parseJson(attempt.config_json, {});
  const now = Date.now();
  let deadline = attempt.expires_at || null;
  if (config.sectionTiming) {
    const section = currentSection(attempt, sections);
    if (section?.started_at) {
      const sectionDeadline =
        section.started_at + (section.duration_minutes || 0) * 60_000;
      deadline = deadline ? Math.min(deadline, sectionDeadline) : sectionDeadline;
    }
  }
  if (attempt.status !== ACTIVE) return { deadline: null, remainingSeconds: 0, serverNow: now };
  return {
    deadline,
    remainingSeconds: deadline
      ? Math.max(0, Math.ceil((deadline - now) / 1000))
      : null,
    serverNow: now,
  };
}

function markSectionComplete(db, attemptId, sectionId, completedAt) {
  db.prepare(
    "UPDATE exam_attempt_sections SET completed_at = ? WHERE attempt_id = ? AND section_id = ? AND completed_at IS NULL",
  ).run(completedAt, attemptId, sectionId);
}

export function ensureAttemptCurrent(db, attemptId, { autoSubmit = true } = {}) {
  for (let guard = 0; guard < 60; guard += 1) {
    const attempt = db
      .prepare("SELECT * FROM exam_attempts WHERE id = ?")
      .get(attemptId);
    if (!attempt || attempt.status !== ACTIVE) return attempt;
    const sections = getAttemptSections(db, attemptId);
    const now = Date.now();
    if (attempt.expires_at && now >= attempt.expires_at && autoSubmit) {
      submitAttempt(db, attemptId, { reason: "time_expired" });
      return db.prepare("SELECT * FROM exam_attempts WHERE id = ?").get(attemptId);
    }
    const config = parseJson(attempt.config_json, {});
    if (!config.sectionTiming) {
      db.prepare("UPDATE exam_attempts SET last_seen_at = ? WHERE id = ?").run(
        now,
        attemptId,
      );
      return attempt;
    }
    const section = currentSection(attempt, sections);
    if (!section) {
      if (autoSubmit) submitAttempt(db, attemptId, { reason: "time_expired" });
      return db.prepare("SELECT * FROM exam_attempts WHERE id = ?").get(attemptId);
    }
    if (!section.started_at) {
      db.prepare(
        "UPDATE exam_attempt_sections SET started_at = ? WHERE attempt_id = ? AND section_id = ?",
      ).run(now, attemptId, section.section_id);
      db.prepare("UPDATE exam_attempts SET last_seen_at = ? WHERE id = ?").run(
        now,
        attemptId,
      );
      return db.prepare("SELECT * FROM exam_attempts WHERE id = ?").get(attemptId);
    }
    const sectionEnds =
      section.started_at + (section.duration_minutes || 0) * 60_000;
    if (now < sectionEnds) {
      db.prepare("UPDATE exam_attempts SET last_seen_at = ? WHERE id = ?").run(
        now,
        attemptId,
      );
      return attempt;
    }
    // Section time has elapsed. Complete it and start the next section at the
    // authoritative boundary, even if the browser was closed in between.
    markSectionComplete(db, attemptId, section.section_id, sectionEnds);
    const nextIndex = attempt.current_section_index + 1;
    const next = sections.find((item) => item.order_index === nextIndex);
    db.prepare(
      "UPDATE exam_attempts SET current_section_index = ?, last_seen_at = ? WHERE id = ?",
    ).run(nextIndex, now, attemptId);
    if (!next) {
      if (autoSubmit) submitAttempt(db, attemptId, { reason: "time_expired" });
      return db.prepare("SELECT * FROM exam_attempts WHERE id = ?").get(attemptId);
    }
    db.prepare(
      "UPDATE exam_attempt_sections SET started_at = ? WHERE attempt_id = ? AND section_id = ?",
    ).run(sectionEnds, attemptId, next.section_id);
  }
  return db.prepare("SELECT * FROM exam_attempts WHERE id = ?").get(attemptId);
}

export function getAttemptForUser(db, userId, attemptId) {
  const attempt = db
    .prepare("SELECT * FROM exam_attempts WHERE id = ? AND user_id = ?")
    .get(attemptId, userId);
  if (!attempt)
    throw Object.assign(new Error("This examination attempt could not be found."), {
      status: 404,
    });
  return attempt;
}

export function attemptQuestions(db, attemptId) {
  return db
    .prepare(
      "SELECT * FROM exam_attempt_questions WHERE attempt_id = ? ORDER BY order_index",
    )
    .all(attemptId)
    .map((row) => ({
      ...row,
      snapshot: parseJson(row.snapshot_json, {}),
      correct: parseJson(row.correct_snapshot, {}),
    }));
}

export function attemptAnswers(db, attemptId) {
  const map = new Map();
  for (const row of db
    .prepare("SELECT * FROM exam_answers WHERE attempt_id = ?")
    .all(attemptId)) {
    map.set(row.question_id, {
      answer: parseJson(row.answer_json, null),
      isCorrect: row.is_correct === null ? null : Boolean(row.is_correct),
      timeSpentMs: row.time_spent_ms,
      answeredAt: row.answered_at,
      updatedAt: row.updated_at,
    });
  }
  return map;
}

export function attemptFlags(db, attemptId) {
  return new Set(
    db
      .prepare("SELECT question_id FROM exam_attempt_flags WHERE attempt_id = ?")
      .all(attemptId)
      .map((row) => row.question_id),
  );
}

function answerLabels(snapshot, answer) {
  if (!answer) return null;
  if (Array.isArray(answer.order)) {
    return answer.order
      .map((index) => snapshot.options?.[index])
      .filter((value) => value !== undefined);
  }
  if (Number.isInteger(answer.optionIndex)) {
    const value = snapshot.options?.[answer.optionIndex];
    return value === undefined ? null : value;
  }
  return null;
}

export function publicQuestion(row, answer, flagged, config) {
  const snapshot = row.snapshot;
  return {
    attemptQuestionId: row.id,
    questionId: snapshot.questionId,
    sectionId: row.section_id,
    orderIndex: row.order_index,
    questionType: snapshot.questionType,
    topic: snapshot.topic,
    difficulty: snapshot.difficulty,
    prompt: snapshot.prompt,
    options: (snapshot.options || []).map((label, index) => ({ index, label })),
    passage: snapshot.passage
      ? {
          id: snapshot.passage.id,
          title: snapshot.passage.title,
          text: snapshot.passage.text,
          translation: config.allowReference ? snapshot.passage.translation : null,
        }
      : null,
    audioScript:
      snapshot.sectionType === "listening"
        ? snapshot.audioScript || null
        : null,
    audioUrl: snapshot.audioUrl || null,
    audioKind: snapshot.audioKind || null,
    imageUrl: snapshot.imageUrl || null,
    source: snapshot.source,
    flagged,
    answer: answer ? answer.answer : null,
  };
}

export function attemptView(db, userId, attemptId) {
  let attempt = ensureAttemptCurrent(db, attemptId);
  if (!attempt || attempt.user_id !== userId)
    throw Object.assign(new Error("This examination attempt could not be found."), {
      status: 404,
    });
  const sections = getAttemptSections(db, attemptId);
  const questions = attemptQuestions(db, attemptId);
  const answers = attemptAnswers(db, attemptId);
  const flags = attemptFlags(db, attemptId);
  const config = parseJson(attempt.config_json, {});
  const clock = attemptDeadline(attempt, sections);
  const current = currentSection(attempt, sections);
  const sectionStats = sections.map((section) => {
    const sectionQuestions = questions.filter(
      (question) => question.section_id === section.section_id,
    );
    const answered = sectionQuestions.filter((question) =>
      answers.has(question.question_id),
    ).length;
    return {
      id: section.section_id,
      title: section.title,
      sectionType: section.section_type,
      orderIndex: section.order_index,
      durationMinutes: section.duration_minutes,
      startedAt: section.started_at,
      completedAt: section.completed_at,
      questionCount: sectionQuestions.length,
      answeredCount: answered,
      locked:
        Boolean(config.strictSections) &&
        Boolean(section.completed_at) &&
        section.section_id !== current?.section_id,
      deadline: section.started_at
        ? section.started_at + (section.duration_minutes || 0) * 60_000
        : null,
    };
  });
  const submitted = attempt.status !== ACTIVE;
  const blueprintSnapshot = config.blueprintSnapshot || null;
  return {
    id: attempt.id,
    blueprintId: attempt.blueprint_id,
    title: blueprintSnapshot?.title || null,
    examType: blueprintSnapshot?.examType || null,
    level: blueprintSnapshot?.level || null,
    industry: blueprintSnapshot?.industry || null,
    mode: attempt.mode,
    modeLabel: MODE_LABELS[attempt.mode] || attempt.mode,
    status: attempt.status,
    startedAt: attempt.started_at,
    submittedAt: attempt.submitted_at,
    serverNow: clock.serverNow,
    deadline: clock.deadline,
    remainingSeconds: clock.remainingSeconds,
    currentSectionIndex: attempt.current_section_index,
    currentSectionId: current?.section_id || null,
    strictSections: Boolean(config.strictSections),
    sectionTiming: Boolean(config.sectionTiming),
    feedback: config.feedback || "after-submit",
    allowReference: Boolean(config.allowReference),
    estimatedScoring: config.estimatedScoring !== false,
    officialFormat: Boolean(config.officialFormat),
    scoringDisclaimer: config.scoringDisclaimer || "",
    interface: config.interface || "standard",
    audioReplays: Number.isInteger(config.audioReplays) ? config.audioReplays : 0,
    transcriptPolicy: config.transcript || "after-submit",
    totalQuestions: questions.length,
    answeredCount: answers.size,
    flaggedCount: flags.size,
    sections: sectionStats,
    questions: submitted
      ? []
      : questions.map((question) =>
          publicQuestion(
            question,
            answers.get(question.question_id),
            flags.has(question.question_id),
            config,
          ),
        ),
    resultAvailable: submitted,
  };
}

export function completeSection(db, userId, attemptId, sectionId) {
  const attempt = getAttemptForUser(db, userId, attemptId);
  if (attempt.status !== ACTIVE)
    throw Object.assign(new Error("This examination has already been submitted."), {
      status: 409,
    });
  const sections = getAttemptSections(db, attemptId);
  const config = parseJson(attempt.config_json, {});
  const section = sections.find((item) => item.section_id === sectionId);
  if (!section)
    throw Object.assign(new Error("This section does not belong to the attempt."), {
      status: 404,
    });
  const current = currentSection(attempt, sections);
  if (config.strictSections && current?.section_id !== sectionId)
    throw Object.assign(new Error("This section is no longer open."), {
      status: 409,
    });
  const now = Date.now();
  markSectionComplete(db, attemptId, sectionId, now);
  if (config.strictSections) {
    const nextIndex = attempt.current_section_index + 1;
    const next = sections.find((item) => item.order_index === nextIndex);
    db.prepare(
      "UPDATE exam_attempts SET current_section_index = ?, last_seen_at = ? WHERE id = ?",
    ).run(nextIndex, now, attemptId);
    if (next) {
      db.prepare(
        "UPDATE exam_attempt_sections SET started_at = ? WHERE attempt_id = ? AND section_id = ? AND started_at IS NULL",
      ).run(now, attemptId, next.section_id);
    }
    return {
      completedSectionId: sectionId,
      nextSectionId: next?.section_id || null,
      readyToSubmit: !next,
    };
  }
  return {
    completedSectionId: sectionId,
    nextSectionId: null,
    readyToSubmit: false,
  };
}

export function validateAnswer(db, attempt, question, answer) {
  const snapshot = question.snapshot;
  if (!answer || typeof answer !== "object")
    throw Object.assign(new Error("Choose an answer before saving."), {
      status: 400,
    });
  if (snapshot.questionType === "ordering") {
    if (
      !Array.isArray(answer.order) ||
      answer.order.length !== snapshot.options.length ||
      new Set(answer.order).size !== answer.order.length ||
      answer.order.some(
        (index) =>
          !Number.isInteger(index) || index < 0 || index >= snapshot.options.length,
      )
    )
      throw Object.assign(new Error("Arrange every fragment once."), {
        status: 400,
      });
    return { order: answer.order };
  }
  if (
    !Number.isInteger(answer.optionIndex) ||
    answer.optionIndex < 0 ||
    answer.optionIndex >= snapshot.options.length
  )
    throw Object.assign(new Error("Choose one of the available answers."), {
      status: 400,
    });
  return { optionIndex: answer.optionIndex };
}

export function saveAnswer(db, userId, attemptId, questionId, answer, options = {}) {
  const attempt = getAttemptForUser(db, userId, attemptId);
  if (attempt.status !== ACTIVE)
    throw Object.assign(new Error("This examination has already been submitted."), {
      status: 409,
    });
  const question = db
    .prepare(
      "SELECT * FROM exam_attempt_questions WHERE attempt_id = ? AND question_id = ?",
    )
    .get(attemptId, questionId);
  if (!question)
    throw Object.assign(new Error("This question does not belong to the attempt."), {
      status: 404,
    });
  const config = parseJson(attempt.config_json, {});
  const sections = getAttemptSections(db, attemptId);
  const current = currentSection(attempt, sections);
  if (config.strictSections && question.section_id !== current?.section_id)
    throw Object.assign(
      new Error("You cannot change answers in a completed or locked section."),
      { status: 403 },
    );
  const parsedSnapshot = parseJson(question.snapshot_json, {});
  const cleanAnswer = validateAnswer(
    db,
    attempt,
    { snapshot: parsedSnapshot },
    answer,
  );
  const timeSpent = Number.isFinite(options.timeSpentMs)
    ? Math.min(3_600_000, Math.max(0, Math.round(options.timeSpentMs)))
    : 0;
  const now = Date.now();
  db.prepare(`
    INSERT INTO exam_answers
      (attempt_id, question_id, answer_json, is_correct, points_awarded,
       time_spent_ms, answered_at, updated_at)
    VALUES (?, ?, ?, NULL, NULL, ?, ?, ?)
    ON CONFLICT(attempt_id, question_id) DO UPDATE SET
      answer_json = excluded.answer_json,
      time_spent_ms = excluded.time_spent_ms,
      updated_at = excluded.updated_at
  `).run(attemptId, questionId, JSON.stringify(cleanAnswer), timeSpent, now, now);
  if (typeof options.flagged === "boolean") {
    if (options.flagged)
      db.prepare(
        "INSERT INTO exam_attempt_flags (attempt_id, question_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
      ).run(attemptId, questionId, now);
    else
      db.prepare(
        "DELETE FROM exam_attempt_flags WHERE attempt_id = ? AND question_id = ?",
      ).run(attemptId, questionId);
  }
  return {
    saved: true,
    answeredCount: db
      .prepare("SELECT count(*) AS n FROM exam_answers WHERE attempt_id = ?")
      .get(attemptId).n,
    flagged: Boolean(
      db
        .prepare(
          "SELECT 1 AS n FROM exam_attempt_flags WHERE attempt_id = ? AND question_id = ?",
        )
        .get(attemptId, questionId),
    ),
  };
}

export function saveFlag(db, userId, attemptId, questionId, flagged) {
  const attempt = getAttemptForUser(db, userId, attemptId);
  if (attempt.status !== ACTIVE)
    throw Object.assign(new Error("This examination has already been submitted."), {
      status: 409,
    });
  const question = db
    .prepare(
      "SELECT * FROM exam_attempt_questions WHERE attempt_id = ? AND question_id = ?",
    )
    .get(attemptId, questionId);
  if (!question)
    throw Object.assign(new Error("This question does not belong to the attempt."), {
      status: 404,
    });
  const config = parseJson(attempt.config_json, {});
  const current = currentSection(attempt, getAttemptSections(db, attemptId));
  if (config.strictSections && question.section_id !== current?.section_id)
    throw Object.assign(
      new Error("This section is no longer open."),
      { status: 403 },
    );
  if (flagged)
    db.prepare(
      "INSERT INTO exam_attempt_flags (attempt_id, question_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
    ).run(attemptId, questionId, Date.now());
  else
    db.prepare(
      "DELETE FROM exam_attempt_flags WHERE attempt_id = ? AND question_id = ?",
    ).run(attemptId, questionId);
  return { flagged: Boolean(flagged) };
}

export function checkAnswer(db, userId, attemptId, questionId) {
  const attempt = getAttemptForUser(db, userId, attemptId);
  const config = parseJson(attempt.config_json, {});
  if (config.feedback !== "immediate")
    throw Object.assign(
      new Error("Explanations are available after this examination is submitted."),
      { status: 403 },
    );
  const question = db
    .prepare(
      "SELECT * FROM exam_attempt_questions WHERE attempt_id = ? AND question_id = ?",
    )
    .get(attemptId, questionId);
  if (!question)
    throw Object.assign(new Error("This question does not belong to the attempt."), {
      status: 404,
    });
  const answer = db
    .prepare("SELECT answer_json FROM exam_answers WHERE attempt_id = ? AND question_id = ?")
    .get(attemptId, questionId);
  if (!answer)
    throw Object.assign(new Error("Choose an answer first."), { status: 400 });
  const snapshot = parseJson(question.snapshot_json, {});
  const correct = parseJson(question.correct_snapshot, {});
  const parsedAnswer = parseJson(answer.answer_json, null);
  const graded = gradeAnswer(snapshot, correct.answer, parsedAnswer);
  return {
    correct: graded.correct,
    correctAnswer:
      snapshot.questionType === "ordering"
        ? correct.answer
        : correct.answer,
    explanation: correct.explanation,
    yourAnswer: answerLabels(snapshot, parsedAnswer),
  };
}

export function gradeAnswer(snapshot, correctAnswer, answer) {
  if (!answer) return { correct: false, selected: null };
  if (snapshot.questionType === "ordering") {
    const selected = Array.isArray(answer.order)
      ? answer.order.map((index) => snapshot.options[index])
      : [];
    return {
      correct:
        Array.isArray(correctAnswer) &&
        selected.length === correctAnswer.length &&
        selected.every((value, index) => value === correctAnswer[index]),
      selected,
    };
  }
  const selected = Number.isInteger(answer.optionIndex)
    ? snapshot.options[answer.optionIndex] ?? null
    : null;
  return { correct: selected !== null && selected === correctAnswer, selected };
}

function scoreSection(questions, scoringSection, answers) {
  const relevant = questions.filter((question) =>
    scoringSection.types.includes(question.snapshot.sectionType),
  );
  const correct = relevant.filter((question) => {
    const answer = answers.get(question.question_id);
    if (!answer) return false;
    return gradeAnswer(
      question.snapshot,
      question.correct.answer,
      answer.answer,
    ).correct;
  }).length;
  const score = relevant.length
    ? Math.round((correct / relevant.length) * scoringSection.maxScore)
    : 0;
  return {
    id: scoringSection.id,
    title: scoringSection.title,
    correctCount: correct,
    questionCount: relevant.length,
    score,
    maxScore: scoringSection.maxScore,
    minScore: scoringSection.minScore,
    passed: score >= scoringSection.minScore,
  };
}

function timedSectionResults(db, attemptId, sections, questions, answers) {
  return sections.map((section) => {
    const relevant = questions.filter(
      (question) => question.section_id === section.section_id,
    );
    const correct = relevant.filter((question) => {
      const answer = answers.get(question.question_id);
      return (
        answer &&
        gradeAnswer(question.snapshot, question.correct.answer, answer.answer)
          .correct
      );
    }).length;
    return {
      id: section.section_id,
      title: section.title,
      sectionType: section.section_type,
      correctCount: correct,
      questionCount: relevant.length,
      score: relevant.length ? Math.round((correct / relevant.length) * 100) : 0,
      maxScore: 100,
      minScore: 0,
      passed: relevant.length ? correct / relevant.length >= 0.6 : false,
    };
  });
}

function topicBreakdown(questions, answers) {
  const topics = new Map();
  for (const question of questions) {
    const topic = question.snapshot.topic || "general";
    const current = topics.get(topic) || {
      topic,
      sectionType: question.snapshot.sectionType,
      correct: 0,
      total: 0,
    };
    current.total += 1;
    const answer = answers.get(question.question_id);
    if (
      answer &&
      gradeAnswer(question.snapshot, question.correct.answer, answer.answer)
        .correct
    )
      current.correct += 1;
    topics.set(topic, current);
  }
  return [...topics.values()]
    .map((item) => ({
      ...item,
      accuracy: item.total ? Math.round((item.correct / item.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || a.topic.localeCompare(b.topic));
}

export function computeReadiness(db, userId, blueprintId) {
  const blueprint = getBlueprint(db, blueprintId);
  if (!blueprint) return null;
  const attempts = db
    .prepare(
      `SELECT r.*, a.created_at AS attempt_created
       FROM exam_results r JOIN exam_attempts a ON a.id = r.attempt_id
       WHERE a.user_id = ? AND a.blueprint_id = ? AND a.status = 'submitted'
       ORDER BY a.submitted_at DESC LIMIT 8`,
    )
    .all(userId, blueprintId);
  const topicStats = topicAccuracyForUser(db, userId, blueprintId);
  const topicEvidence = [...topicStats.entries()]
    .map(([topic, stats]) => ({
      topic,
      correct: stats.correct,
      total: stats.total,
      accuracy: stats.total ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);
  if (!attempts.length) {
    return {
      readiness: null,
      evidenceCount: 0,
      basis: "No submitted attempt for this examination yet.",
      sections: [],
      topics: topicEvidence,
      weakTopics: topicEvidence.filter((topic) => topic.total >= 2 && topic.accuracy < 60),
      updatedAt: Date.now(),
    };
  }
  const sectionTotals = new Map();
  attempts.forEach((result, attemptIndex) => {
    const weight = 1 / (1 + attemptIndex * 0.35);
    for (const section of parseJson(result.scoring_sections_json, [])) {
      const current = sectionTotals.get(section.id) || {
        id: section.id,
        title: section.title,
        weighted: 0,
        weight: 0,
        latest: 0,
        minScore: section.minScore,
        maxScore: section.maxScore,
      };
      current.weighted += (section.score / section.maxScore) * weight;
      current.weight += weight;
      if (attemptIndex === 0)
        current.latest = Math.round((section.score / section.maxScore) * 100);
      sectionTotals.set(section.id, current);
    }
  });
  const sections = [...sectionTotals.values()].map((section) => ({
    id: section.id,
    title: section.title,
    readiness: Math.round((section.weighted / section.weight) * 100),
    latestPercent: section.latest,
    minScore: section.minScore,
    maxScore: section.maxScore,
  }));
  const totalMax = sections.reduce(
    (sum, section) =>
      sum +
      (blueprint.scoring.sections.find((item) => item.id === section.id)?.maxScore ||
        0),
    0,
  );
  const weighted = sections.reduce((sum, section) => {
    const max =
      blueprint.scoring.sections.find((item) => item.id === section.id)?.maxScore ||
      1;
    return sum + section.readiness * (max / (totalMax || 1));
  }, 0);
  const weakTopics = topicEvidence.filter(
    (topic) => topic.total >= 2 && topic.accuracy < 60,
  );
  const readiness = Math.round(weighted);
  const evidence = {
    readiness,
    evidenceCount: attempts.length,
    basis: `Calculated from ${attempts.length} submitted ${
      attempts.length === 1 ? "attempt" : "attempts"
    }, weighted toward recent results and ${topicEvidence.length} recorded topics.`,
    sections,
    topics: topicEvidence,
    weakTopics,
    updatedAt: Date.now(),
  };
  db.prepare(`
    INSERT INTO exam_readiness
      (user_id, blueprint_id, readiness, evidence_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, blueprint_id) DO UPDATE SET
      readiness = excluded.readiness,
      evidence_json = excluded.evidence_json,
      updated_at = excluded.updated_at
  `).run(userId, blueprintId, readiness, JSON.stringify(evidence), Date.now());
  return evidence;
}

export function storedReadiness(db, userId, blueprintId) {
  const row = db
    .prepare(
      "SELECT * FROM exam_readiness WHERE user_id = ? AND blueprint_id = ?",
    )
    .get(userId, blueprintId);
  return row ? parseJson(row.evidence_json, null) : computeReadiness(db, userId, blueprintId);
}

function sswEligibility(db, userId, blueprint, result) {
  if (blueprint.examType !== "SSW") return null;
  const evidence = db
    .prepare(`
      SELECT a.blueprint_id, r.passed, b.exam_type, b.level, a.submitted_at
      FROM exam_results r
      JOIN exam_attempts a ON a.id = r.attempt_id
      JOIN exam_blueprints b ON b.id = a.blueprint_id
      WHERE a.user_id = ? AND a.status = 'submitted' AND r.passed = 1
        AND b.exam_type IN ('JLPT', 'JFT')
      ORDER BY a.submitted_at DESC
    `)
    .all(userId);
  const jlptLevels = new Set(["N4", "N3", "N2", "N1"]);
  const currentIndustry = db
    .prepare("SELECT language_requirement FROM ssw_industries WHERE id = ?")
    .get(blueprint.industryId);
  const languageRequirement =
    currentIndustry?.language_requirement ||
    blueprint.config.languageRequirement ||
    "";
  const requirementMatch = languageRequirement.match(/\bN([1-4])\b/);
  const requiredJlptLevel = requirementMatch
    ? `N${requirementMatch[1]}`
    : "N4";
  const acceptedLevels = {
    N4: new Set(["N4", "N3", "N2", "N1"]),
    N3: new Set(["N3", "N2", "N1"]),
    N2: new Set(["N2", "N1"]),
    N1: new Set(["N1"]),
  }[requiredJlptLevel];
  const languageEvidence = evidence.find((item) => {
    if (item.exam_type === "JFT") return requiredJlptLevel === "N4";
    if (!jlptLevels.has(item.level)) return false;
    return acceptedLevels.has(item.level);
  });
  return {
    languageRequirement,
    requiredJlptLevel,
    languageEvidence: languageEvidence
      ? {
          type: languageEvidence.exam_type,
          level: languageEvidence.level,
          blueprintId: languageEvidence.blueprint_id,
          passed: true,
        }
      : null,
    languageQualified: Boolean(languageEvidence),
    skillsSimulationPassed: result.passed,
    eligibleForSsw: Boolean(languageEvidence && result.passed),
    status: languageEvidence
      ? result.passed
        ? "practice-requirements-met"
        : "skills-practice-below-threshold"
      : "language-requirement-not-evidenced",
    disclaimer:
      "Completing this practice simulation does not grant SSW status or substitute for the official skills test. Verify language and skills requirements with the official SSW portal.",
  };
}

const ACHIEVEMENTS = {
  "first-exam": {
    title: "First step",
    description: "Submit your first examination attempt.",
  },
  "n5-beginner": {
    title: "N5 Beginner",
    description: "Complete an N5 diagnostic examination.",
  },
  "n4-explorer": {
    title: "N4 Explorer",
    description: "Complete five N4 mock or diagnostic examinations.",
  },
  "n3-challenger": {
    title: "N3 Challenger",
    description: "Achieve a simulated N3 pass.",
  },
  "n2-advanced": {
    title: "N2 Advanced",
    description: "Complete a full N2 mock examination.",
  },
  "n1-mastery": {
    title: "N1 Mastery",
    description: "Achieve a simulated N1 pass.",
  },
  "listening-specialist": {
    title: "Listening Specialist",
    description: "Reach 90% accuracy across at least 20 listening answers.",
  },
  "ssw-ready": {
    title: "SSW Ready",
    description: "Complete a target-field SSW skills simulation.",
  },
};

function award(db, userId, key, earnedAt = Date.now()) {
  db.prepare(
    "INSERT INTO exam_achievements (user_id, achievement_key, earned_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
  ).run(userId, key, earnedAt);
}

export function computeAchievements(db, userId) {
  const attempts = db
    .prepare(`
      SELECT a.*, r.passed, r.scoring_sections_json, r.topic_breakdown_json
      FROM exam_attempts a LEFT JOIN exam_results r ON r.attempt_id = a.id
      WHERE a.user_id = ? AND a.status = 'submitted'
      ORDER BY a.submitted_at DESC
    `)
    .all(userId);
  if (!attempts.length) return [];
  award(db, userId, "first-exam", attempts.at(-1).submitted_at || Date.now());
  for (const attempt of attempts) {
    const blueprint = db
      .prepare("SELECT * FROM exam_blueprints WHERE id = ?")
      .get(attempt.blueprint_id);
    if (!blueprint) continue;
    const key = blueprint.level?.toLowerCase();
    if (attempt.mode === "diagnostic" && key === "n5")
      award(db, userId, "n5-beginner", attempt.submitted_at);
    if (attempt.mode === "full-mock" && key === "n2")
      award(db, userId, "n2-advanced", attempt.submitted_at);
    if (attempt.passed && key === "n3")
      award(db, userId, "n3-challenger", attempt.submitted_at);
    if (attempt.passed && key === "n1")
      award(db, userId, "n1-mastery", attempt.submitted_at);
    if (blueprint.exam_type === "SSW")
      award(db, userId, "ssw-ready", attempt.submitted_at);
  }
  const n4Count = attempts.filter(
    (attempt) =>
      attempt.blueprint_id.includes("n4") &&
      (attempt.mode === "full-mock" || attempt.mode === "diagnostic"),
  ).length;
  if (n4Count >= 5)
    award(db, userId, "n4-explorer", attempts[n4Count - 1].submitted_at);
  const listening = db
    .prepare(`
      SELECT aq.snapshot_json, ans.is_correct
      FROM exam_answers ans
      JOIN exam_attempt_questions aq
        ON aq.attempt_id = ans.attempt_id AND aq.question_id = ans.question_id
      JOIN exam_attempts a ON a.id = ans.attempt_id
      WHERE a.user_id = ? AND a.status = 'submitted' AND ans.is_correct IS NOT NULL
    `)
    .all(userId)
    .filter((row) => {
      const snapshot = parseJson(row.snapshot_json, {});
      return snapshot.sectionType === "listening" || snapshot.topic?.includes("listening");
    });
  if (
    listening.length >= 20 &&
    listening.filter((row) => row.is_correct).length / listening.length >= 0.9
  )
    award(db, userId, "listening-specialist", Date.now());
  return db
    .prepare(
      "SELECT achievement_key, earned_at FROM exam_achievements WHERE user_id = ? ORDER BY earned_at DESC",
    )
    .all(userId)
    .map((row) => ({
      key: row.achievement_key,
      earnedAt: row.earned_at,
      ...(ACHIEVEMENTS[row.achievement_key] || {
        title: row.achievement_key,
        description: "",
      }),
    }));
}

export function submitAttempt(db, attemptId, { reason = "manual" } = {}) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const attempt = db
      .prepare("SELECT * FROM exam_attempts WHERE id = ?")
      .get(attemptId);
    if (!attempt) {
      db.exec("ROLLBACK");
      throw Object.assign(new Error("This examination attempt could not be found."), {
        status: 404,
      });
    }
    if (TERMINAL.has(attempt.status)) {
      db.exec("COMMIT");
      return {
        alreadySubmitted: true,
        status: attempt.status,
        result: resultView(db, attempt.user_id, attemptId),
      };
    }
    const liveBlueprint = getBlueprint(db, attempt.blueprint_id);
    const config = parseJson(attempt.config_json, {});
    const snapshot = config.blueprintSnapshot || null;
    const blueprint = snapshot
      ? {
          ...snapshot,
          config: snapshot.config || {},
          scoring: snapshot.scoring,
          industry: snapshot.industry,
        }
      : liveBlueprint;
    if (!blueprint || !blueprint.scoring) {
      db.exec("ROLLBACK");
      throw Object.assign(new Error("The examination blueprint is unavailable."), {
        status: 503,
      });
    }
    const sections = getAttemptSections(db, attemptId);
    const questions = attemptQuestions(db, attemptId);
    const answers = attemptAnswers(db, attemptId);
    const now = Date.now();
    if (config.sectionTiming) {
      const current = currentSection(attempt, sections);
      if (current) markSectionComplete(db, attemptId, current.section_id, now);
    } else {
      db.prepare(
        "UPDATE exam_attempt_sections SET completed_at = COALESCE(completed_at, ?) WHERE attempt_id = ?",
      ).run(now, attemptId);
    }
    const scoringSections = blueprint.scoring.sections.map((section) =>
      scoreSection(questions, section, answers),
    );
    const totalScore = scoringSections.reduce(
      (sum, section) => sum + section.score,
      0,
    );
    const maxScore = scoringSections.reduce(
      (sum, section) => sum + section.maxScore,
      0,
    );
    const passed =
      totalScore >= blueprint.scoring.passMark &&
      scoringSections.every((section) => section.passed);
    const timedSections = timedSectionResults(
      db,
      attemptId,
      sections,
      questions,
      answers,
    );
    const topics = topicBreakdown(questions, answers);
    const baseResult = {
      totalScore,
      maxScore,
      passMark: blueprint.scoring.passMark,
      passed,
      estimated: config.estimatedScoring !== false,
      officialFormat: Boolean(config.officialFormat),
      scoringSections,
      timedSections,
      topicBreakdown: topics,
    };
    for (const question of questions) {
      const answer = answers.get(question.question_id);
      if (!answer) {
        db.prepare(
          "UPDATE exam_answers SET is_correct = 0, points_awarded = 0, updated_at = ? WHERE attempt_id = ? AND question_id = ?",
        ).run(now, attemptId, question.question_id);
        continue;
      }
      const graded = gradeAnswer(
        question.snapshot,
        question.correct.answer,
        answer.answer,
      );
      db.prepare(
        "UPDATE exam_answers SET is_correct = ?, points_awarded = ?, updated_at = ? WHERE attempt_id = ? AND question_id = ?",
      ).run(
        graded.correct ? 1 : 0,
        graded.correct ? 1 : 0,
        now,
        attemptId,
        question.question_id,
      );
    }
    const eligibility = sswEligibility(db, attempt.user_id, blueprint, baseResult);
    db.prepare(
      "UPDATE exam_attempts SET status = 'submitted', submitted_at = ?, duration_ms = ? WHERE id = ?",
    ).run(now, now - attempt.started_at, attemptId);
    db.prepare(`
      INSERT INTO exam_results
        (attempt_id, total_score, max_score, pass_mark, passed, estimated,
         official_format, scoring_sections_json, timed_sections_json,
         topic_breakdown_json, eligibility_json, readiness_json, scored_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
      ON CONFLICT(attempt_id) DO UPDATE SET
        total_score = excluded.total_score,
        max_score = excluded.max_score,
        pass_mark = excluded.pass_mark,
        passed = excluded.passed,
        estimated = excluded.estimated,
        official_format = excluded.official_format,
        scoring_sections_json = excluded.scoring_sections_json,
        timed_sections_json = excluded.timed_sections_json,
        topic_breakdown_json = excluded.topic_breakdown_json,
        eligibility_json = excluded.eligibility_json,
        scored_at = excluded.scored_at
    `).run(
      attemptId,
      totalScore,
      maxScore,
      blueprint.scoring.passMark,
      passed ? 1 : 0,
      config.estimatedScoring !== false ? 1 : 0,
      config.officialFormat ? 1 : 0,
      JSON.stringify(scoringSections),
      JSON.stringify(timedSections),
      JSON.stringify(topics),
      eligibility ? JSON.stringify(eligibility) : null,
      now,
    );
    db.prepare(
      "DELETE FROM exam_section_results WHERE attempt_id = ?",
    ).run(attemptId);
    const insertSectionResult = db.prepare(`
      INSERT INTO exam_section_results
        (attempt_id, scope, section_id, title, correct_count, question_count,
         score, max_score, min_score, passed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const section of timedSections) {
      insertSectionResult.run(
        attemptId,
        "timed",
        section.id,
        section.title,
        section.correctCount,
        section.questionCount,
        section.score,
        section.maxScore,
        section.minScore,
        section.passed ? 1 : 0,
      );
    }
    for (const section of scoringSections) {
      insertSectionResult.run(
        attemptId,
        "scoring",
        section.id,
        section.title,
        section.correctCount,
        section.questionCount,
        section.score,
        section.maxScore,
        section.minScore,
        section.passed ? 1 : 0,
      );
    }
    db.exec("COMMIT");
    const readiness = computeReadiness(db, attempt.user_id, attempt.blueprint_id);
    db.prepare("UPDATE exam_results SET readiness_json = ? WHERE attempt_id = ?").run(
      JSON.stringify(readiness),
      attemptId,
    );
    computeAchievements(db, attempt.user_id);
    return {
      alreadySubmitted: false,
      status: "submitted",
      result: resultView(db, attempt.user_id, attemptId),
      reason,
    };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* The transaction may already have committed. */
    }
    throw error;
  }
}

export function resultView(db, userId, attemptId) {
  const attempt = ensureAttemptCurrent(db, attemptId);
  if (!attempt || attempt.user_id !== userId)
    throw Object.assign(new Error("This examination attempt could not be found."), {
      status: 404,
    });
  if (attempt.status !== "submitted")
    throw Object.assign(new Error("This examination has not been submitted yet."), {
      status: 409,
    });
  const config = parseJson(attempt.config_json, {});
  const snapshot = config.blueprintSnapshot || null;
  const liveBlueprint = getBlueprint(db, attempt.blueprint_id);
  const blueprint = snapshot
    ? {
        ...snapshot,
        config: snapshot.config || {},
        scoring: snapshot.scoring,
        industry: snapshot.industry,
      }
    : liveBlueprint;
  const row = db
    .prepare("SELECT * FROM exam_results WHERE attempt_id = ?")
    .get(attemptId);
  if (!row)
    throw Object.assign(new Error("The result could not be found."), {
      status: 404,
    });
  if (!blueprint)
    throw Object.assign(new Error("The examination blueprint is unavailable."), {
      status: 503,
    });
  const questions = attemptQuestions(db, attemptId);
  const answers = attemptAnswers(db, attemptId);
  const questionViews = questions.map((question) => {
    const answer = answers.get(question.question_id);
    const graded = gradeAnswer(
      question.snapshot,
      question.correct.answer,
      answer?.answer || null,
    );
    return {
      questionId: question.snapshot.questionId,
      attemptQuestionId: question.id,
      sectionId: question.section_id,
      questionType: question.snapshot.questionType,
      sectionType: question.snapshot.sectionType,
      topic: question.snapshot.topic,
      difficulty: question.snapshot.difficulty,
      prompt: question.snapshot.prompt,
      options: (question.snapshot.options || []).map((label, index) => ({
        index,
        label,
      })),
      passage: question.snapshot.passage
        ? {
            id: question.snapshot.passage.id,
            title: question.snapshot.passage.title,
            text: question.snapshot.passage.text,
            translation:
              question.correct.passageTranslation ||
              question.snapshot.passage.translation ||
              null,
          }
        : null,
      audioScript: question.snapshot.audioScript || null,
      audioUrl: question.snapshot.audioUrl || null,
      audioKind: question.snapshot.audioKind || null,
      imageUrl: question.snapshot.imageUrl || null,
      yourAnswer: graded.selected,
      correctAnswer: question.correct.answer,
      correct: graded.correct,
      answered: Boolean(answer),
      explanation: question.correct.explanation,
      source: question.snapshot.source,
      aiExplanationAvailable: true,
    };
  });
  return {
    attemptId,
    blueprintId: blueprint.id,
    title: blueprint.title,
    examType: blueprint.examType,
    level: blueprint.level,
    industryId: blueprint.industryId,
    industry: blueprint.industry
      ? {
          id: blueprint.industry.id,
          name: blueprint.industry.name,
          nameJa: blueprint.industry.name_ja,
        }
      : null,
    mode: attempt.mode,
    modeLabel: MODE_LABELS[attempt.mode] || attempt.mode,
    startedAt: attempt.started_at,
    submittedAt: attempt.submitted_at,
    durationMs: attempt.duration_ms,
    status: attempt.status,
    totalScore: row.total_score,
    maxScore: row.max_score,
    passMark: row.pass_mark,
    passed: Boolean(row.passed),
    estimated: Boolean(row.estimated),
    officialFormat: Boolean(row.official_format),
    scoringDisclaimer: config.scoringDisclaimer || "",
    scoringSections: parseJson(row.scoring_sections_json, []),
    timedSections: parseJson(row.timed_sections_json, []),
    topicBreakdown: parseJson(row.topic_breakdown_json, []),
    eligibility: parseJson(row.eligibility_json, null),
    readiness: parseJson(row.readiness_json, null),
    achievements: computeAchievements(db, userId),
    questions: questionViews,
    certificate: {
      kind: "simulated-practice-report",
      title: "Gemini Japanese simulated examination report",
      disclaimer:
        "This is a practice record generated by Gemini Japanese. It is not an official JLPT, JFT-Basic or SSW qualification and cannot be used as proof of one.",
    },
  };
}

export function attemptHistory(db, userId, { limit = 50 } = {}) {
  const rows = db
    .prepare(`
      SELECT a.*, r.total_score, r.max_score, r.pass_mark, r.passed,
             r.estimated, r.scoring_sections_json, r.topic_breakdown_json,
             b.title, b.exam_type, b.level, b.industry_id
      FROM exam_attempts a
      JOIN exam_blueprints b ON b.id = a.blueprint_id
      LEFT JOIN exam_results r ON r.attempt_id = a.id
      WHERE a.user_id = ?
      ORDER BY a.created_at DESC
      LIMIT ?
    `)
    .all(userId, Math.min(200, Math.max(1, limit)));
  return rows.map((row) => ({
    id: row.id,
    blueprintId: row.blueprint_id,
    examType: row.exam_type,
    level: row.level,
    industryId: row.industry_id,
    title: row.title,
    mode: row.mode,
    modeLabel: MODE_LABELS[row.mode] || row.mode,
    status: row.status,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    durationMs: row.duration_ms,
    totalScore: row.total_score,
    maxScore: row.max_score,
    passMark: row.pass_mark,
    passed: row.passed === null ? null : Boolean(row.passed),
    estimated: row.estimated === null ? null : Boolean(row.estimated),
    scoringSections: parseJson(row.scoring_sections_json, []),
    topicBreakdown: parseJson(row.topic_breakdown_json, []),
  }));
}

export function examAnalytics(db, userId) {
  const attempts = attemptHistory(db, userId, { limit: 200 }).filter(
    (attempt) => attempt.status === "submitted",
  );
  const topics = new Map();
  const sections = new Map();
  const weeks = new Map();
  const dates = new Set();
  for (const attempt of attempts) {
    dates.add(localIsoDate(new Date(attempt.submittedAt)));
    for (const topic of attempt.topicBreakdown || []) {
      const current = topics.get(topic.topic) || {
        topic: topic.topic,
        correct: 0,
        total: 0,
      };
      current.correct += topic.correct;
      current.total += topic.total;
      topics.set(topic.topic, current);
    }
    for (const section of attempt.scoringSections || []) {
      const current = sections.get(section.title) || {
        section: section.title,
        correct: 0,
        total: 0,
      };
      current.correct += section.correctCount;
      current.total += section.questionCount;
      sections.set(section.title, current);
    }
    const week = weekStart(attempt.submittedAt);
    const entries = weeks.get(week) || [];
    entries.push(attempt);
    weeks.set(week, entries);
  }
  const topicRows = [...topics.values()]
    .map((topic) => ({
      ...topic,
      accuracy: topic.total ? Math.round((topic.correct / topic.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);
  const sectionRows = [...sections.values()].map((section) => ({
    ...section,
    accuracy: section.total
      ? Math.round((section.correct / section.total) * 100)
      : 0,
  }));
  const trend = [...weeks.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, entries]) => ({
      week,
      attempts: entries.length,
      averagePercent: Math.round(
        entries.reduce(
          (sum, attempt) =>
            sum +
            (attempt.maxScore ? (attempt.totalScore / attempt.maxScore) * 100 : 0),
          0,
        ) / entries.length,
      ),
    }));
  const scoreHistory = [...attempts]
    .sort((a, b) => a.submittedAt - b.submittedAt)
    .map((attempt) => ({
      date: localIsoDate(new Date(attempt.submittedAt)),
      percent: attempt.maxScore
        ? Math.round((attempt.totalScore / attempt.maxScore) * 100)
        : 0,
      score: attempt.totalScore,
      maxScore: attempt.maxScore,
      title: attempt.title,
      passed: attempt.passed,
    }));
  let streak = 0;
  let cursor = new Date();
  for (;;) {
    const key = localIsoDate(cursor);
    if (!dates.has(key)) break;
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  const readiness = db
    .prepare("SELECT * FROM exam_readiness WHERE user_id = ? ORDER BY updated_at DESC")
    .all(userId)
    .map((row) => ({
      blueprintId: row.blueprint_id,
      readiness: row.readiness,
      evidence: parseJson(row.evidence_json, null),
      updatedAt: row.updated_at,
    }));
  const answerTiming = db
    .prepare(`
      SELECT count(*) AS answered,
             avg(ans.time_spent_ms) AS average_ms,
             sum(CASE WHEN ans.time_spent_ms > 0 THEN 1 ELSE 0 END) AS measured
      FROM exam_answers ans
      JOIN exam_attempts a ON a.id = ans.attempt_id
      WHERE a.user_id = ? AND a.status = 'submitted'
    `)
    .get(userId);
  const attemptTiming = db
    .prepare(`
      SELECT count(*) AS attempts, avg(duration_ms) AS average_ms
      FROM exam_attempts
      WHERE user_id = ? AND status = 'submitted' AND duration_ms IS NOT NULL
    `)
    .get(userId);
  const personalBest = [...attempts]
    .filter((attempt) => attempt.maxScore)
    .sort(
      (a, b) =>
        b.totalScore / b.maxScore - a.totalScore / a.maxScore ||
        b.submittedAt - a.submittedAt,
    )[0];
  return {
    attempts: attempts.length,
    passed: attempts.filter((attempt) => attempt.passed).length,
    personalBest: personalBest
      ? {
          percent: Math.round((personalBest.totalScore / personalBest.maxScore) * 100),
          score: personalBest.totalScore,
          maxScore: personalBest.maxScore,
          title: personalBest.title,
          date: localIsoDate(new Date(personalBest.submittedAt)),
        }
      : null,
    streak,
    topics: topicRows,
    sections: sectionRows,
    trend,
    scoreHistory,
    timeManagement: {
      answeredQuestions: answerTiming.answered,
      measuredQuestions: answerTiming.measured || 0,
      averageQuestionMs: Math.round(answerTiming.average_ms || 0),
      timedAttempts: attemptTiming.attempts,
      averageAttemptMs: Math.round(attemptTiming.average_ms || 0),
    },
    readiness,
    achievements: computeAchievements(db, userId),
  };
}

function weekStart(timestamp) {
  const date = new Date(timestamp);
  const day = date.getDay();
  const diff = (day + 6) % 7;
  date.setDate(date.getDate() - diff);
  return localIsoDate(date);
}

export function buildStudyPlan(
  db,
  userId,
  blueprintId,
  { targetDate, minutesPerDay = 60 } = {},
) {
  const blueprint = getBlueprint(db, blueprintId);
  if (!blueprint)
    throw Object.assign(new Error("Choose a valid examination."), { status: 404 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate || ""))
    throw Object.assign(new Error("Choose a valid target date."), { status: 400 });
  const today = localIsoDate();
  if (targetDate < today)
    throw Object.assign(new Error("The target date must be today or later."), {
      status: 400,
    });
  const daily = Math.min(240, Math.max(15, Number(minutesPerDay) || 60));
  const totalDays = daysBetween(today, targetDate);
  const readiness = storedReadiness(db, userId, blueprintId);
  const weakTopics = readiness?.weakTopics?.length
    ? readiness.weakTopics
    : readiness?.topics?.slice(0, 4) || [];
  const weakSections = (readiness?.sections || [])
    .filter((section) => section.readiness < 65)
    .sort((a, b) => a.readiness - b.readiness);
  const phases =
    totalDays >= 30
      ? [
          { key: "foundation", share: 0.35, label: "Targeted foundation" },
          { key: "skills", share: 0.25, label: "Section skills" },
          { key: "mocks", share: 0.25, label: "Timed simulations" },
          { key: "review", share: 0.15, label: "Final review" },
        ]
      : [
          { key: "foundation", share: 0.4, label: "Targeted foundation" },
          { key: "mocks", share: 0.35, label: "Timed simulations" },
          { key: "review", share: 0.25, label: "Final review" },
        ];
  const days = [];
  let dayIndex = 0;
  for (const phase of phases) {
    const phaseDays = Math.max(
      1,
      Math.round(totalDays * phase.share),
    );
    for (let index = 0; index < phaseDays && dayIndex < totalDays; index += 1) {
      const date = addDays(today, dayIndex);
      const tasks = [];
      if (dayIndex === 0 && !readiness?.evidenceCount) {
        tasks.push({
          type: "diagnostic",
          mode: "diagnostic",
          blueprintId,
          label: "Take the diagnostic examination",
          minutes: Math.min(daily, 30),
        });
      } else if (phase.key === "mocks") {
        const isWeekly = dayIndex % 7 === 0;
        tasks.push({
          type: isWeekly ? "full-mock" : "timed-practice",
          mode: isWeekly ? "full-mock" : "timed-practice",
          blueprintId,
          label: isWeekly
            ? `Full ${blueprint.title} simulation`
            : "Timed mixed practice",
          minutes: isWeekly
            ? Math.min(blueprint.durationMinutes, daily)
            : Math.min(45, daily),
        });
      } else if (phase.key === "review") {
        tasks.push({
          type: "review",
          mode: "review",
          blueprintId,
          label: "Review questions you previously missed",
          minutes: Math.min(30, daily),
        });
      } else if (weakTopics.length) {
        const topic = weakTopics[dayIndex % weakTopics.length];
        tasks.push({
          type: "topic-practice",
          mode: "topic-practice",
          topic: topic.topic,
          blueprintId,
          label: `Topic practice: ${topic.topic.replaceAll("-", " ")}`,
          minutes: Math.min(25, daily),
        });
      } else {
        tasks.push({
          type: "lessons",
          blueprintId,
          label: "Study the related course and vocabulary",
          minutes: Math.min(30, daily),
        });
      }
      if (phase.key === "skills" && weakSections.length) {
        const section = weakSections[dayIndex % weakSections.length];
        const scoring = blueprint.scoring.sections.find(
          (item) => item.id === section.id,
        );
        const timedSection =
          blueprint.sections.find((item) =>
            item.composition.some((composition) =>
              scoring?.types.includes(composition.type),
            ),
          ) || blueprint.sections[0];
        const remainingMinutes = Math.max(0, daily - tasks[0].minutes);
        if (remainingMinutes >= 10)
          tasks.push({
            type: "section-practice",
            mode: "section-practice",
            sectionId: timedSection?.id || "vocabulary",
            blueprintId,
            label: `Section practice: ${section.title}`,
            minutes: Math.min(30, remainingMinutes),
          });
      }
      if (tasks.reduce((sum, task) => sum + task.minutes, 0) < daily) {
        tasks.push({
          type: "review",
          mode: "review",
          blueprintId,
          label: "Short review of missed questions",
          minutes: Math.min(15, daily - tasks.reduce((sum, task) => sum + task.minutes, 0)),
        });
      }
      days.push({
        date,
        phase: phase.key,
        phaseLabel: phase.label,
        minutes: daily,
        tasks,
      });
      dayIndex += 1;
    }
  }
  const plan = {
    blueprintId,
    blueprintTitle: blueprint.title,
    targetDate,
    minutesPerDay: daily,
    days,
    summary: {
      totalDays,
      phases,
      weakTopics: weakTopics.map((topic) => topic.topic),
      weakSections: weakSections.map((section) => section.title),
      basis: readiness?.basis || "No result evidence yet; the plan starts with a diagnostic.",
    },
    generatedAt: Date.now(),
  };
  const id = `plan_${randomUUID()}`;
  db.prepare(`
    INSERT INTO exam_study_plans
      (id, user_id, blueprint_id, target_date, minutes_per_day, plan_json,
       created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    blueprintId,
    targetDate,
    daily,
    JSON.stringify(plan),
    plan.generatedAt,
    plan.generatedAt,
  );
  return { id, ...plan };
}

export function latestStudyPlan(db, userId, blueprintId = null) {
  const row = blueprintId
    ? db
        .prepare(
          "SELECT * FROM exam_study_plans WHERE user_id = ? AND blueprint_id = ? ORDER BY updated_at DESC LIMIT 1",
        )
        .get(userId, blueprintId)
    : db
        .prepare(
          "SELECT * FROM exam_study_plans WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1",
        )
        .get(userId);
  if (!row) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...parseJson(row.plan_json, {}),
  };
}

export function expireAttempts(db) {
  const now = Date.now();
  const rows = db
    .prepare(
      `SELECT id FROM exam_attempts
       WHERE status = 'active'
         AND (
           (expires_at IS NOT NULL AND expires_at <= ?)
           OR (config_json LIKE '%"sectionTiming":true%')
         )
       LIMIT 100`,
    )
    .all(now);
  for (const row of rows) {
    try {
      ensureAttemptCurrent(db, row.id, { autoSubmit: true });
    } catch (error) {
      console.error("Could not expire examination attempt", row.id, error);
    }
  }
}

export function catalog(db, userId = null) {
  const blueprints = listBlueprints(db);
  const industries = listIndustries(db);
  const activeIndustryIds = new Set(industries.map((industry) => industry.id));
  const grouped = {
    jlpt: blueprints.filter((blueprint) => blueprint.examType === "JLPT"),
    jft: blueprints.filter((blueprint) => blueprint.examType === "JFT"),
    ssw: blueprints.filter(
      (blueprint) =>
        blueprint.examType === "SSW" &&
        activeIndustryIds.has(blueprint.industryId),
    ),
  };
  const active = userId
    ? db
        .prepare(
          "SELECT id, blueprint_id, mode, started_at, expires_at, current_section_index FROM exam_attempts WHERE user_id = ? AND status = 'active' ORDER BY last_seen_at DESC",
        )
        .all(userId)
    : [];
  return {
    blueprints: grouped,
    industries,
    modes: EXAM_MODES,
    activeAttempts: active,
    dailyChallenge: {
      date: localIsoDate(),
      mode: "daily-challenge",
      label: "Daily examination challenge",
      count: 10,
    },
    weeklyChallenge: {
      weekStart: weekStart(Date.now()),
      mode: "weekly-challenge",
      label: "Weekly mock challenge",
      count: 20,
    },
    sourceRegistry: [
      {
        name: "JLPT test sections and time limits",
        url: "https://www.jlpt.jp/e/guideline/testsections.html",
        retrievedAt: "2026-12-10",
      },
      {
        name: "JLPT scoring and pass marks",
        url: "https://www.jlpt.jp/e/guideline/results.html",
        retrievedAt: "2026-12-10",
      },
      {
        name: "JFT-Basic official site",
        url: "https://www.jpf.go.jp/jft-basic/e/",
        retrievedAt: "2026-12-10",
      },
      {
        name: "SSW requirements",
        url: "https://www.ssw.go.jp/en/about/step/",
        retrievedAt: "2026-12-10",
      },
      {
        name: "SSW examinations",
        url: "https://www.ssw.go.jp/en/about/sswv/exam/",
        retrievedAt: "2026-12-10",
      },
    ],
    disclosure:
      "All scores, readiness figures and certificates are practice simulations. They are not official JLPT, JFT-Basic or SSW results.",
  };
}

export function achievementsList() {
  return Object.entries(ACHIEVEMENTS).map(([key, value]) => ({ key, ...value }));
}

export const STUDY_PLAN_EXPORT = { addDays, daysBetween, localIsoDate };