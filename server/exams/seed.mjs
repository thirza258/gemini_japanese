import {
  buildAllSeedBlueprints,
  OFFICIAL_SOURCES,
  SOURCE_RETRIEVED_AT,
} from "./content/blueprints.mjs";
import { SSW_INDUSTRIES } from "./content/industries.mjs";
import { buildVocabularyQuestions } from "./content/vocabulary.mjs";
import { buildGrammarQuestions } from "./content/grammar.mjs";
import { buildReadingContent } from "./content/readings.mjs";
import { buildListeningQuestions } from "./content/listening.mjs";
import { buildJftQuestions } from "./content/jft.mjs";
import { buildSswQuestions } from "./content/ssw.mjs";

export const SEED_VERSION = 7;

function buildQuestionBank() {
  return [
    ...buildVocabularyQuestions(),
    ...buildGrammarQuestions(),
    ...buildReadingContent().questions,
    ...buildListeningQuestions(),
    ...buildJftQuestions(),
    ...buildSswQuestions(SSW_INDUSTRIES),
  ];
}

function validateQuestion(question) {
  if (!question.id || !question.prompt || !question.explanation) {
    throw new Error(`Question ${question.id || "(missing id)"} is incomplete.`);
  }
  if (!["mcq", "ordering", "matching"].includes(question.questionType)) {
    throw new Error(`Question ${question.id} has an unsupported type.`);
  }
  if (!Array.isArray(question.options) || question.options.length !== 4) {
    throw new Error(`Question ${question.id} must have exactly four options.`);
  }
  if (new Set(question.options).size !== question.options.length) {
    throw new Error(`Question ${question.id} has duplicate options.`);
  }
  if (question.questionType === "ordering") {
    if (
      !Array.isArray(question.correctAnswer) ||
      question.correctAnswer.length !== question.options.length ||
      question.correctAnswer.some((part) => !question.options.includes(part))
    ) {
      throw new Error(`Question ${question.id} has an invalid ordering key.`);
    }
  } else if (!question.options.includes(question.correctAnswer)) {
    throw new Error(`Question ${question.id} has an answer outside its options.`);
  }
}

export function seedExaminationContent(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS exam_content_seed (
      id TEXT PRIMARY KEY,
      version INTEGER NOT NULL,
      seeded_at INTEGER NOT NULL
    ) STRICT;
  `);
  const current = db
    .prepare("SELECT version FROM exam_content_seed WHERE id = 'content'")
    .get();
  if (current && current.version >= SEED_VERSION) {
    return { seeded: false, questions: 0, passages: 0, blueprints: 0 };
  }

  const questions = buildQuestionBank();
  const { passages } = buildReadingContent();
  const blueprints = buildAllSeedBlueprints(SSW_INDUSTRIES);
  const questionIds = new Set();
  for (const question of questions) {
    validateQuestion(question);
    if (questionIds.has(question.id))
      throw new Error(`Duplicate seeded question id: ${question.id}`);
    questionIds.add(question.id);
  }

  const now = Date.now();
  const insertIndustry = db.prepare(`
    INSERT INTO ssw_industries
      (id, name, name_ja, description, type1, type2, language_requirement,
       language_note, exam_reference, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertCompetency = db.prepare(`
    INSERT INTO ssw_competencies
      (id, industry_id, name, topics_json, order_index, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertPassage = db.prepare(`
    INSERT INTO exam_passages
      (id, exam_type, level, industry_id, title, text, translation, source,
       review_status, version, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertQuestion = db.prepare(`
    INSERT INTO exam_questions
      (id, exam_type, level, industry_id, section_type, topic, difficulty,
       question_type, prompt, correct_answer, explanation, passage_id,
       audio_script, audio_url, audio_kind, image_url, source, review_status,
       version, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, 'approved',
      1, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);
  const refreshSeedImage = db.prepare(`
    UPDATE exam_questions SET image_url = ?, updated_at = ?
    WHERE id = ? AND version = 1 AND image_url IS NULL
  `);
  const insertOption = db.prepare(`
    INSERT INTO exam_question_options (question_id, option_index, label)
    VALUES (?, ?, ?)
    ON CONFLICT(question_id, option_index) DO NOTHING
  `);
  const insertQuestionVersion = db.prepare(`
    INSERT INTO exam_question_versions
      (question_id, version, snapshot_json, changed_by, change_note, created_at)
    VALUES (?, 1, ?, 'system-seed', ?, ?)
  `);
  const insertBlueprint = db.prepare(`
    INSERT INTO exam_blueprints
      (id, exam_type, level, industry_id, type_number, title, description,
       duration_minutes, config_json, scoring_json, version, source_url,
       source_revised_at, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      exam_type = excluded.exam_type,
      level = excluded.level,
      industry_id = excluded.industry_id,
      type_number = excluded.type_number,
      title = excluded.title,
      description = excluded.description,
      duration_minutes = excluded.duration_minutes,
      config_json = excluded.config_json,
      scoring_json = excluded.scoring_json,
      source_url = excluded.source_url,
      source_revised_at = excluded.source_revised_at,
      status = excluded.status,
      updated_at = excluded.updated_at
    WHERE exam_blueprints.version = 1
  `);
  const existingBlueprint = db.prepare(
    "SELECT version FROM exam_blueprints WHERE id = ?",
  );
  const deleteSections = db.prepare(
    "DELETE FROM exam_sections WHERE blueprint_id = ?",
  );
  const deleteScoringSections = db.prepare(
    "DELETE FROM exam_scoring_sections WHERE blueprint_id = ?",
  );
  const insertSection = db.prepare(`
    INSERT INTO exam_sections
      (id, blueprint_id, title, section_type, order_index, duration_minutes,
       composition_json, instructions, version)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(blueprint_id, id) DO NOTHING
  `);
  const insertScoringSection = db.prepare(`
    INSERT INTO exam_scoring_sections
      (id, blueprint_id, title, max_score, min_score, types_json, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(blueprint_id, id) DO NOTHING
  `);
  const insertJft = db.prepare(`
    INSERT INTO jft_exam_blueprints
      (blueprint_id, pass_mark, max_score, notes, source_url)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(blueprint_id) DO NOTHING
  `);

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const industry of SSW_INDUSTRIES) {
      insertIndustry.run(
        industry.id,
        industry.name,
        industry.nameJa,
        industry.description,
        industry.type1 ? 1 : 0,
        industry.type2 ? 1 : 0,
        industry.languageRequirement,
        industry.languageNote || null,
        industry.examReference,
        industry.status,
        now,
        now,
      );
      industry.competencies.forEach((competency, index) => {
        insertCompetency.run(
          `${industry.id}-${competency.id}`,
          industry.id,
          competency.name,
          JSON.stringify(competency.topics),
          index,
          now,
        );
      });
    }

    for (const passage of passages) {
      insertPassage.run(
        passage.id,
        passage.examType,
        passage.level,
        passage.industryId,
        passage.title,
        passage.text,
        passage.translation,
        passage.source,
        passage.reviewStatus,
        now,
        now,
      );
    }

    for (const question of questions) {
      const result = insertQuestion.run(
        question.id,
        question.examType,
        question.level || null,
        question.industryId || null,
        question.sectionType,
        question.topic,
        question.difficulty,
        question.questionType,
        question.prompt,
        JSON.stringify(question.correctAnswer),
        question.explanation,
        question.passageId || null,
        question.audioScript || null,
        question.audioKind || null,
        question.imageUrl || null,
        question.source,
        now,
        now,
      );
      if (result.changes) {
        question.options.forEach((label, index) => {
          insertOption.run(question.id, index, label);
        });
        insertQuestionVersion.run(
          question.id,
          JSON.stringify({ ...question, options: question.options }),
          "Initial independently authored seed",
          now,
        );
      } else if (question.imageUrl) {
        // Add newly introduced visual assets without overwriting edited items.
        refreshSeedImage.run(question.imageUrl, now, question.id);
      }
    }

    for (const blueprint of blueprints) {
      const existing = existingBlueprint.get(blueprint.id);
      // Preserve administrator-authored versions. Seeded version 1 blueprints
      // are refreshed when the content seed advances.
      if (existing && existing.version > 1) continue;
      if (existing) {
        deleteSections.run(blueprint.id);
        deleteScoringSections.run(blueprint.id);
      }
      insertBlueprint.run(
        blueprint.id,
        blueprint.examType,
        blueprint.level || null,
        blueprint.industryId || null,
        blueprint.typeNumber || 1,
        blueprint.title,
        blueprint.description,
        blueprint.durationMinutes,
        JSON.stringify(blueprint.config),
        JSON.stringify(blueprint.scoring),
        blueprint.sourceUrl || null,
        blueprint.sourceRevisedAt || null,
        blueprint.status || "published",
        now,
        now,
      );
      for (const section of blueprint.sections) {
        insertSection.run(
          section.id,
          blueprint.id,
          section.title,
          section.sectionType,
          section.orderIndex,
          section.durationMinutes,
          JSON.stringify(section.composition),
          section.instructions || "",
        );
      }
      for (const scoringSection of blueprint.scoring.sections) {
        insertScoringSection.run(
          scoringSection.id,
          blueprint.id,
          scoringSection.title,
          scoringSection.maxScore,
          scoringSection.minScore ?? 0,
          JSON.stringify(scoringSection.types),
          scoringSection.orderIndex,
        );
      }
      if (blueprint.examType === "JFT") {
        insertJft.run(
          blueprint.id,
          blueprint.scoring.passMark,
          blueprint.scoring.totalMax,
          blueprint.scoringNote || "",
          OFFICIAL_SOURCES.jftBasic,
        );
      }
    }

    db.prepare(`
      INSERT INTO exam_content_seed (id, version, seeded_at)
      VALUES ('content', ?, ?)
      ON CONFLICT(id) DO UPDATE SET version = excluded.version, seeded_at = excluded.seeded_at
    `).run(SEED_VERSION, now);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return {
    seeded: true,
    questions: questions.length,
    passages: passages.length,
    blueprints: blueprints.length,
    seedVersion: SEED_VERSION,
    retrievedAt: SOURCE_RETRIEVED_AT,
  };
}