#!/usr/bin/env node
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { openDatabase } from "../server/database.mjs";
import { EXAM_SCHEMA_VERSION, rollbackExamDatabase } from "../server/exams/schema.mjs";
import { SEED_VERSION, seedExaminationContent } from "../server/exams/seed.mjs";

const filename = resolve(
  process.env.DATABASE_PATH || "data/gemini-japanese.sqlite",
);
mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
const args = new Set(process.argv.slice(2));
const db = openDatabase(filename);

function report() {
  const migrations = db
    .prepare("SELECT * FROM schema_migrations ORDER BY version")
    .all();
  const hasExamSchema = db
    .prepare("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'exam_questions'")
    .get();
  const seed = hasExamSchema
    ? db.prepare("SELECT * FROM exam_content_seed WHERE id = 'content'").get()
    : null;
  const questions = hasExamSchema
    ? db
        .prepare("SELECT count(*) AS n FROM exam_questions WHERE deleted_at IS NULL")
        .get()
    : { n: 0 };
  console.log(
    JSON.stringify(
      {
        database: filename,
        schemaVersion: migrations.at(-1)?.version || 0,
        expectedSchemaVersion: EXAM_SCHEMA_VERSION,
        seedVersion: seed?.version || 0,
        expectedSeedVersion: SEED_VERSION,
        questions: questions.n,
      },
      null,
      2,
    ),
  );
}

try {
  if (args.has("--down")) {
    if (!args.has("--yes")) {
      console.error(
        "Refusing to drop examination tables without --yes. This deletes attempts, results, questions and SSW configuration.",
      );
      process.exitCode = 1;
    } else {
      rollbackExamDatabase(db);
      console.log("Examination tables removed. Learning accounts and profiles were not touched.");
      report();
    }
  } else if (args.has("--seed")) {
    console.log(seedExaminationContent(db));
    report();
  } else {
    report();
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  db.close();
}
