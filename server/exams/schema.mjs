const MIGRATIONS = [
  {
    version: 1,
    name: "examination-foundation",
    up: `
      CREATE TABLE IF NOT EXISTS ssw_industries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        name_ja TEXT NOT NULL,
        description TEXT NOT NULL,
        type1 INTEGER NOT NULL DEFAULT 1,
        type2 INTEGER NOT NULL DEFAULT 0,
        language_requirement TEXT NOT NULL,
        language_note TEXT,
        exam_reference TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      ) STRICT;

      CREATE TABLE IF NOT EXISTS ssw_competencies (
        id TEXT PRIMARY KEY,
        industry_id TEXT NOT NULL REFERENCES ssw_industries(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        topics_json TEXT NOT NULL,
        order_index INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS ssw_competency_industry ON ssw_competencies(industry_id, order_index);

      CREATE TABLE IF NOT EXISTS exam_blueprints (
        id TEXT PRIMARY KEY,
        exam_type TEXT NOT NULL CHECK (exam_type IN ('JLPT', 'JFT', 'SSW')),
        level TEXT,
        industry_id TEXT REFERENCES ssw_industries(id) ON DELETE SET NULL,
        type_number INTEGER NOT NULL DEFAULT 1,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL,
        config_json TEXT NOT NULL,
        scoring_json TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        source_url TEXT,
        source_revised_at TEXT,
        status TEXT NOT NULL DEFAULT 'published',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_blueprint_type ON exam_blueprints(exam_type, level, industry_id);

      CREATE TABLE IF NOT EXISTS exam_sections (
        id TEXT NOT NULL,
        blueprint_id TEXT NOT NULL REFERENCES exam_blueprints(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        section_type TEXT NOT NULL,
        order_index INTEGER NOT NULL,
        duration_minutes INTEGER NOT NULL,
        composition_json TEXT NOT NULL,
        instructions TEXT NOT NULL DEFAULT '',
        version INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY (blueprint_id, id)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_section_blueprint ON exam_sections(blueprint_id, order_index);

      CREATE TABLE IF NOT EXISTS exam_scoring_sections (
        id TEXT NOT NULL,
        blueprint_id TEXT NOT NULL REFERENCES exam_blueprints(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        max_score INTEGER NOT NULL,
        min_score INTEGER NOT NULL,
        types_json TEXT NOT NULL,
        order_index INTEGER NOT NULL,
        PRIMARY KEY (blueprint_id, id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_passages (
        id TEXT PRIMARY KEY,
        exam_type TEXT NOT NULL,
        level TEXT,
        industry_id TEXT,
        title TEXT NOT NULL,
        text TEXT NOT NULL,
        translation TEXT,
        source TEXT NOT NULL,
        review_status TEXT NOT NULL DEFAULT 'approved',
        version INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_passage_filter ON exam_passages(exam_type, level, industry_id);

      CREATE TABLE IF NOT EXISTS exam_questions (
        id TEXT PRIMARY KEY,
        exam_type TEXT NOT NULL CHECK (exam_type IN ('JLPT', 'JFT', 'SSW')),
        level TEXT,
        industry_id TEXT REFERENCES ssw_industries(id) ON DELETE SET NULL,
        section_type TEXT NOT NULL,
        topic TEXT NOT NULL,
        difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
        question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'ordering', 'matching')),
        prompt TEXT NOT NULL,
        correct_answer TEXT NOT NULL,
        explanation TEXT NOT NULL,
        passage_id TEXT REFERENCES exam_passages(id) ON DELETE SET NULL,
        audio_script TEXT,
        audio_url TEXT,
        audio_kind TEXT,
        image_url TEXT,
        source TEXT NOT NULL,
        review_status TEXT NOT NULL DEFAULT 'draft',
        version INTEGER NOT NULL DEFAULT 1,
        deleted_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_question_filter ON exam_questions(exam_type, level, section_type, review_status);
      CREATE INDEX IF NOT EXISTS exam_question_industry ON exam_questions(industry_id, section_type);
      CREATE INDEX IF NOT EXISTS exam_question_topic ON exam_questions(topic);

      CREATE TABLE IF NOT EXISTS exam_question_options (
        question_id TEXT NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
        option_index INTEGER NOT NULL,
        label TEXT NOT NULL,
        PRIMARY KEY (question_id, option_index)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_question_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        snapshot_json TEXT NOT NULL,
        changed_by TEXT,
        change_note TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS exam_question_version_lookup ON exam_question_versions(question_id, version);

      CREATE TABLE IF NOT EXISTS exam_attempts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        blueprint_id TEXT NOT NULL REFERENCES exam_blueprints(id) ON DELETE RESTRICT,
        mode TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('active', 'submitted', 'expired', 'abandoned')),
        started_at INTEGER NOT NULL,
        expires_at INTEGER,
        submitted_at INTEGER,
        current_section_index INTEGER NOT NULL DEFAULT 0,
        config_json TEXT NOT NULL,
        last_seen_at INTEGER NOT NULL,
        duration_ms INTEGER,
        created_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_attempt_user ON exam_attempts(user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS exam_attempt_active ON exam_attempts(status, expires_at);
      CREATE UNIQUE INDEX IF NOT EXISTS exam_attempt_one_active
        ON exam_attempts(user_id, blueprint_id)
        WHERE status = 'active';

      CREATE TABLE IF NOT EXISTS exam_attempt_sections (
        attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        section_id TEXT NOT NULL,
        title TEXT NOT NULL,
        section_type TEXT NOT NULL,
        order_index INTEGER NOT NULL,
        duration_minutes INTEGER NOT NULL,
        started_at INTEGER,
        completed_at INTEGER,
        PRIMARY KEY (attempt_id, section_id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_attempt_questions (
        id TEXT PRIMARY KEY,
        attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL,
        section_id TEXT NOT NULL,
        order_index INTEGER NOT NULL,
        snapshot_json TEXT NOT NULL,
        correct_snapshot TEXT NOT NULL,
        points REAL NOT NULL DEFAULT 1,
        UNIQUE (attempt_id, question_id)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_attempt_question_order ON exam_attempt_questions(attempt_id, order_index);
      CREATE INDEX IF NOT EXISTS exam_attempt_question_section ON exam_attempt_questions(attempt_id, section_id, order_index);

      CREATE TABLE IF NOT EXISTS exam_answers (
        attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL,
        answer_json TEXT NOT NULL,
        is_correct INTEGER,
        points_awarded REAL,
        time_spent_ms INTEGER NOT NULL DEFAULT 0,
        answered_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (attempt_id, question_id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_attempt_flags (
        attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (attempt_id, question_id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_results (
        attempt_id TEXT PRIMARY KEY REFERENCES exam_attempts(id) ON DELETE CASCADE,
        total_score INTEGER NOT NULL,
        max_score INTEGER NOT NULL,
        pass_mark INTEGER NOT NULL,
        passed INTEGER NOT NULL,
        estimated INTEGER NOT NULL DEFAULT 1,
        official_format INTEGER NOT NULL DEFAULT 0,
        scoring_sections_json TEXT NOT NULL,
        timed_sections_json TEXT NOT NULL,
        topic_breakdown_json TEXT NOT NULL,
        eligibility_json TEXT,
        readiness_json TEXT,
        scored_at INTEGER NOT NULL
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_section_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        scope TEXT NOT NULL CHECK (scope IN ('timed', 'scoring')),
        section_id TEXT NOT NULL,
        title TEXT NOT NULL,
        correct_count INTEGER NOT NULL,
        question_count INTEGER NOT NULL,
        score INTEGER NOT NULL,
        max_score INTEGER NOT NULL,
        min_score INTEGER NOT NULL,
        passed INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS exam_section_result_attempt ON exam_section_results(attempt_id, scope);

      CREATE TABLE IF NOT EXISTS exam_bookmarks (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, question_id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question_id TEXT NOT NULL,
        reviewer_id TEXT,
        status TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS exam_review_question ON exam_reviews(question_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS exam_study_plans (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        blueprint_id TEXT NOT NULL,
        target_date TEXT NOT NULL,
        minutes_per_day INTEGER NOT NULL,
        plan_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS exam_study_plan_user ON exam_study_plans(user_id, updated_at DESC);

      CREATE TABLE IF NOT EXISTS exam_readiness (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        blueprint_id TEXT NOT NULL,
        readiness INTEGER NOT NULL,
        evidence_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, blueprint_id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS jft_exam_blueprints (
        blueprint_id TEXT PRIMARY KEY REFERENCES exam_blueprints(id) ON DELETE CASCADE,
        pass_mark INTEGER NOT NULL,
        max_score INTEGER NOT NULL,
        notes TEXT NOT NULL,
        source_url TEXT NOT NULL
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_achievements (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        achievement_key TEXT NOT NULL,
        earned_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, achievement_key)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS exam_audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_user_id TEXT,
        action TEXT NOT NULL,
        entity TEXT NOT NULL,
        entity_id TEXT,
        details_json TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS exam_audit_created ON exam_audit_logs(created_at DESC);

      CREATE TABLE IF NOT EXISTS exam_ai_explanations (
        attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        question_id TEXT NOT NULL,
        language TEXT NOT NULL,
        explanation_json TEXT NOT NULL,
        provider TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (attempt_id, question_id, language)
      ) STRICT;
    `,
    down: `
      DROP TABLE IF EXISTS exam_content_seed;
      DROP TABLE IF EXISTS exam_ai_explanations;
      DROP TABLE IF EXISTS exam_audit_logs;
      DROP TABLE IF EXISTS exam_achievements;
      DROP TABLE IF EXISTS jft_exam_blueprints;
      DROP TABLE IF EXISTS exam_readiness;
      DROP TABLE IF EXISTS exam_study_plans;
      DROP TABLE IF EXISTS exam_reviews;
      DROP TABLE IF EXISTS exam_bookmarks;
      DROP TABLE IF EXISTS exam_section_results;
      DROP TABLE IF EXISTS exam_results;
      DROP TABLE IF EXISTS exam_attempt_flags;
      DROP TABLE IF EXISTS exam_answers;
      DROP TABLE IF EXISTS exam_attempt_questions;
      DROP TABLE IF EXISTS exam_attempt_sections;
      DROP TABLE IF EXISTS exam_attempts;
      DROP TABLE IF EXISTS exam_question_versions;
      DROP TABLE IF EXISTS exam_question_options;
      DROP TABLE IF EXISTS exam_questions;
      DROP TABLE IF EXISTS exam_passages;
      DROP TABLE IF EXISTS exam_scoring_sections;
      DROP TABLE IF EXISTS exam_sections;
      DROP TABLE IF EXISTS exam_blueprints;
      DROP TABLE IF EXISTS ssw_competencies;
      DROP TABLE IF EXISTS ssw_industries;
    `,
  },
];

function tableColumns(db, table) {
  return db.prepare(`PRAGMA table_info(${table})`).all();
}

export function migrateExamDatabase(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    ) STRICT;
  `);
  const applied = new Set(
    db.prepare("SELECT version FROM schema_migrations").all().map((row) => row.version),
  );
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(migration.up);
      db.prepare(
        "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
      ).run(migration.version, migration.name, Date.now());
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  // Roles are additive so existing accounts keep working untouched.
  const userTable = db
    .prepare("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get();
  if (!userTable) return db;
  const userColumns = tableColumns(db, "users");
  if (!userColumns.some((column) => column.name === "role")) {
    db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'student'");
  }
  if (!userColumns.some((column) => column.name === "updated_at")) {
    db.exec("ALTER TABLE users ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0");
  }
  return db;
}

export function rollbackExamDatabase(db) {
  const latest = MIGRATIONS[MIGRATIONS.length - 1];
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(latest.down);
    db.prepare("DELETE FROM schema_migrations WHERE version = ?").run(
      latest.version,
    );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export const EXAM_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;