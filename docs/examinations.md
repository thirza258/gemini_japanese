# JLPT N5–N1 and SSW Examination Platform

This repository now contains a shared examination engine for **JLPT N5–N1**, **JFT-Basic preparation** and **Specified Skilled Worker (SSW) sector practice**. It is an extension of the existing learning platform, not a replacement: courses, kanji, reading, listening practice, accounts and learning progress remain intact.

## Architecture

- **Frontend:** `src/features/examinations/` (dashboard, catalogues, session, results, analytics, study plan and admin workspace).
- **API:** `server/exams/routes.mjs`, mounted under `/api/exams`.
- **Engine:** `server/exams/engine.mjs` (assembly, server timers, answer persistence, grading, readiness, study plans, achievements).
- **Blueprints and content:** `server/exams/content/`.
- **Database:** `server/exams/schema.mjs` plus idempotent content seeding in `server/exams/seed.mjs`.
- **Administration:** `server/exams/admin.mjs` with role-gated routes, version snapshots, review records and an audit log.

The three systems remain separate:

1. **Learning** — existing courses, lessons, flashcards and practice.
2. **Examination** — formal section-timed simulations with server-authoritative attempts.
3. **Analytics** — readiness, sectional accuracy, topic weaknesses and study plans derived from submitted evidence.

Course completion never counts as an examination pass.

## Official timings and scoring configuration

Blueprints are data, stored in SQLite, and editable in the admin exam builder.

| Level | Sections | Official time | Pass mark |
| --- | --- | --- | --- |
| N5 | Vocabulary; Grammar + Reading; Listening | 20 + 40 + 30 min | 80 / 180 |
| N4 | Vocabulary; Grammar + Reading; Listening | 25 + 55 + 35 min | 90 / 180 |
| N3 | Vocabulary; Grammar + Reading; Listening | 30 + 70 + 40 min | 95 / 180 |
| N2 | Language Knowledge + Reading; Listening | 105 + 50 min | 90 / 180 |
| N1 | Language Knowledge + Reading; Listening | 110 + 55 min | 100 / 180 |

Scoring sections follow the published pass requirements:

- N1–N3: three 60-point scoring sections, each with a 19-point minimum.
- N4–N5: Language Knowledge & Reading 120 (minimum 38), Listening 60 (minimum 19).
- N2 and N1 present Language Knowledge and Reading in one timed paper section but score Language Knowledge, Reading and Listening separately, each out of 60.

**Important:** JLPT scaled scores are not a raw percentage. This product cannot reproduce the official scaling formula. Every result is marked **simulated** and includes a disclaimer. The platform never claims to produce an official JLPT score.

JFT-Basic is a separate blueprint with four communication sections, a 60-minute overall practice window, manual section transitions with no per-section limit, and a simulated 250-point scale (`200` practice pass threshold). The practice paper has 32 items; the official test currently has approximately 50, so this is preparation rather than a full official-length paper. SSW is separate again: each field has its own competency registry, technical bank and safety/listening content. Type 1 and Type 2 practice blueprints are distinguished, but they are practice simulations and do not reproduce sector-awarded qualifications.

## Examination lifecycle

- Starting an examination creates a persistent attempt owned by the signed-in account.
- Answers save incrementally; failed network writes remain queued and retry.
- Refreshes and server restarts recover the same attempt and snapshot.
- Section and overall timers are computed on the server. A strict section advances at its authoritative deadline, and an expired attempt is submitted even if the browser is closed.
- Completed strict sections are locked. Answers for another section are rejected.
- Submission is idempotent and transactional. Correct answers are not returned before submission.
- Each attempt stores a snapshot of its questions, options, answer keys and grading blueprint, so an administrator can edit or archive the live bank without rewriting historical results.
- An attempt started in a practice mode can expose immediate explanations through a separate check endpoint; examination modes cannot.

## Question bank

The seeded bank is independently authored and contains **558 items**:

| Area | Items |
| --- | ---: |
| JLPT N5–N1 vocabulary (reading and orthography) | 200 |
| JLPT N5–N1 grammar (including ordering) | 101 |
| JLPT N5–N1 reading (15 passages) | 30 |
| JLPT listening scripts | 50 |
| JFT-Basic preparation | 32 |
| SSW shared and industry-specific competency items | 145 |
| **Total** | **558** |

All questions have a topic, difficulty, source, review status and version. The product's long-term seed target was 12,500 items; this implementation deliberately does not claim that target has been reached. Coverage is sufficient for full-length simulations at every JLPT level and for every registered SSW field, but further reviewed content is required before treating the bank as examination-equivalent in breadth.

### Content provenance and review

1. Independently authored seed content is stored as `approved` with an explicit source label.
2. AI-generated content from the admin pipeline is stored as `draft`; it cannot enter a published examination until a human approves it.
3. Question edits create a new version snapshot. Existing attempts and results are unaffected.
4. The admin quality panel reports duplicate prompts, missing explanations, listening items without audio, and drafts awaiting review.
5. The authoring API rejects duplicate prompts in the same exam/level/section, duplicate options, and answers outside the option set.

## Listening

Questions carry an optional reviewed recording URL. When present, the session uses the recording. Otherwise the browser synthesizes the Japanese script with the device's Japanese speech voice. The UI labels synthesized audio and hides the transcript until submission.

Because browser speech synthesis needs the text, synthesized listening items necessarily deliver their script to the browser. The interface hides it, but a determined user can inspect network traffic. Attaching reviewed recording URLs removes that exposure and is the intended path for formal mock content. Device voices also do not provide reliable distinct speakers or reviewed intonation; multi-speaker production requires recordings.

This means the formal mock bank currently relies on synthesized audio rather than native studio recordings. The schema, admin editor and result views already support reviewed recording URLs, so recordings can be attached without an engine change.

## AI tutor

After submission, the result page can request an AI explanation in English, Indonesian or Japanese. The server only accepts the request for a submitted attempt owned by the current user, caches explanations, and never uses the model to grade objective questions.

Configure:

- `OPENROUTER_API_KEY` — preferred. The server tries the configured `OPENROUTER_MODEL` first (if any), then rotates through shuffled OpenRouter free models. `OPENROUTER_MAX_MODEL_ATTEMPTS` defaults to 3 and `OPENROUTER_ATTEMPT_TIMEOUT_MS` to 18 seconds.
- A user's OpenRouter key stored in Translator settings is used if no server key is present.
- `GEMINI_API_KEY` is only a last-resort fallback when OpenRouter fails and a Gemini key exists.

AI-generated questions are created only through the admin pipeline and remain drafts.

## Readiness and study plans

Readiness is deterministic. It is not generated by an LLM. It combines:

- recent submitted sectional scores, weighted toward newer attempts;
- recorded topic accuracy;
- the configured scoring-section weights.

No attempt means no readiness figure. The study planner uses the same evidence, the target date and available daily minutes to produce a day-by-day schedule with topic practice, section practice, timed simulations and review.

## Security and data integrity

- Server-authoritative timers and answer validation.
- Answer keys are stored server-side and omitted from attempt APIs.
- Per-user attempt and result authorization.
- Same-origin checks and JSON content-type enforcement for mutations.
- Rate limits for examination starts, answer saves, submissions, AI calls and AI generation.
- Zod-validated administrative payloads.
- Administrator role controlled by `ADMIN_EMAILS`.
- Audit log for administrative actions.
- SQLite foreign keys, WAL, transactions and idempotent migrations.
- Existing accounts and learning profiles are preserved. The migration only adds examination tables and user role fields.

## Source registry

Official pages were retrieved on **2026-12-10**. Configuration records the source and retrieval/revision context; changes should be made through versioned blueprint data.

| Source | Purpose |
| --- | --- |
| https://www.jlpt.jp/e/guideline/testsections.html | JLPT sections and time limits |
| https://www.jlpt.jp/e/guideline/results.html | JLPT scoring sections and pass marks |
| https://www.jpf.go.jp/jft-basic/e/ | JFT-Basic |
| https://www.ssw.go.jp/en/about/step/ | SSW language and skills requirements |
| https://www.ssw.go.jp/en/about/sswv/exam/ | SSW examinations |
| https://www.irodori.jpf.go.jp/en/ | Practical Japanese learning resources |

## Known limitations

- JLPT scores are simulated; the official scaled-score model is not published.
- SSW sector examination formats vary by awarding body and are not reproduced; results are practice simulations.
- Listening uses synthesized audio unless an administrator attaches a reviewed recording.
- The seeded bank is 558 reviewed items, not the 12,500 long-term target.
- Timed attempts do not pause by design; they remain resumable, but the server clock continues. Untimed practice can be left and resumed freely.
- PDF output uses the browser's print-to-PDF flow.
- The admin workspace supports question authoring/review, blueprint editing, reading passages, SSW field settings and audit review; it is not a full media-ingest pipeline. Recording and image URLs are administrator-supplied, with no upload or scanning service.

These limitations are surfaced in the UI rather than presented as official results.
## API surface

All routes are same-origin and return JSON. Attempt, answer and result routes require a signed-in account.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/exams/catalog` | Blueprints, SSW fields, modes, active attempts, source registry |
| GET | `/api/exams/blueprints/:id` | Public blueprint configuration (no answer keys) |
| POST | `/api/exams/attempts` | Start or resume an attempt |
| GET | `/api/exams/attempts` | Attempt history |
| GET | `/api/exams/attempts/:id` | Restore the active attempt and authoritative timer |
| PATCH | `/api/exams/attempts/:id/answers` | Save one or many answers |
| POST | `/api/exams/attempts/:id/questions/:qid/flag` | Persist a review flag |
| POST | `/api/exams/attempts/:id/questions/:qid/check` | Immediate feedback, only in permitted modes |
| POST | `/api/exams/attempts/:id/sections/:sectionId/complete` | Close the current strict section |
| POST | `/api/exams/attempts/:id/submit` | Idempotent submission and grading |
| GET | `/api/exams/attempts/:id/results` | Sectional, topic and question-level results |
| POST | `/api/exams/attempts/:id/questions/:qid/explain` | Post-submission AI explanation |
| GET | `/api/exams/analytics` | Evidence-based analytics |
| GET | `/api/exams/readiness/:blueprintId` | Readiness evidence |
| GET/POST | `/api/exams/study-plan` | Fetch or generate a study plan |
| GET | `/api/exams/achievements` | Earned and available achievements |
| GET | `/api/exams/admin/summary` | Admin counts, quality checks and audit |
| GET/POST | `/api/exams/admin/questions` | Paginated question management |
| GET/PATCH/DELETE | `/api/exams/admin/questions/:id` | Hydrate, version or archive a question |
| POST | `/api/exams/admin/questions/:id/review` | Human review decision |
| GET | `/api/exams/admin/questions/:id/versions` | Version history and reviews |
| POST | `/api/exams/admin/questions/generate` | AI draft generation (draft only) |
| GET/POST | `/api/exams/admin/blueprints` | List or create blueprints |
| GET/PUT | `/api/exams/admin/blueprints/:id` | Read or version a blueprint |
| GET | `/api/exams/admin/industries` | List SSW fields and language requirements |
| PATCH | `/api/exams/admin/industries/:id` | Configure a SSW field |
| GET/POST | `/api/exams/admin/passages` | Reading manager |
| GET | `/api/exams/admin/audit` | Administrative audit log |

Administrator routes require the `admin` role, granted by `ADMIN_EMAILS` on sign-in/session refresh.
