# Gemini Japanese

A focused Japanese study website built with React, TypeScript, Vite, and a Node.js/SQLite backend. Features a signature falling sakura petals theme across light mode (sakura pink) and dark mode (night sakura / yozakura). The first visit follows the device preference, and manual choices are saved.

## Study features

- **Landing page & workspace theme:** an introduction to the study tools, an interactive kanji preview, and a starting-level selector. An authentic sakura petal falling theme gracefully drifts across the entire site, with an interactive toggle (flower icon) to enable or disable the falling petals at any time, supporting user preference and reduced-motion settings. The site footer links to each study tool and all five starting levels. “Get started” opens the sidebar workspace; its logo returns to the landing page. Direct links to study activities still work.
- **N5–N1 courses:** 60 ordered courses (12 per level), with 360 lessons covering vocabulary and kanji, explained grammar, daily sentences, reading, listening, and course checkpoints. Courses contain 480 contextual vocabulary entries, 240 grammar explanations with examples, and 120 original reading/listening passages. Choose any lesson, correct missed checks, and resume at the first unfinished lesson. Completed lessons remain complete when reviewed.
- **Daily sentence courses:** 360 original examples, from introductions, shopping, travel, and asking for help to workplace negotiation and nuanced opinions. Each set has a practical Can-do goal, translations, register guidance, audio, recall mode, and comprehension checks. N5/N4 examples include optional furigana. The course library can be filtered to sentence practice and searched by topic or grammar.
- **Kanji flashcards:** 200 curated cards across N5–N1 (40 per level), with meanings, representative on’yomi and kun’yomi, example words, audio, shuffle, and a “still learning” deck.
- **Kanji builder:** 15 courses and 75 interactive challenges, with three five-lesson courses per level. Choose a level and a themed course, study the components, then place them in the correct order. Pieces are reusable for characters such as 林 and 森. Lessons include component notes, pronunciation examples, and clearly labeled memory stories. Course progress and lesson totals come from the curriculum data.
- **Particles and grammar:** 80 fill-the-gap questions (16 per level), with answer explanations and progressively more complex expressions.
- **Hiragana and katakana:** 104 sounds per script (46 basic, 25 voiced, and 33 combined), with separate or mixed decks. Study charts, reveal-and-rate flashcards, unlimited repeat practice, and ten-question quizzes support kana → reading and reading → kana. Missed cards return after two other cards; correct cards return after the rest of the deck. Aim for three consecutive correct recalls per character in each practice round. Reading guesses accept common alternate romanizations, and reverse questions avoid ambiguous same-sound choices.
- **Landing page:** an introduction to the study tools, an interactive kanji preview, and a starting-level selector. A subtle sakura background animation supports pausing and reduced-motion preferences. The site footer links to each study tool and all five starting levels. “Get started” opens the sidebar workspace; its logo returns to the landing page. Direct links to study activities still work.
- **N5–N1 courses:** 102 ordered courses (20 at N5; 19 at N2 and N1; 22 at N4 and N3), with 622 lessons covering vocabulary and kanji, explained grammar, daily sentences, reading, listening, word problems, and course checkpoints. Every level has daily-life scenario courses on the street, at school, at work, and on a visit, from asking the way and a part-time job at N5 to a public hearing and a condolence call at N1. Courses contain 816 contextual vocabulary entries, 408 grammar explanations with examples, each with its own check, and 204 original reading/listening passages with two comprehension questions each. Choose any lesson, correct missed checks, and resume at the first unfinished lesson. Completed lessons remain complete when reviewed.
- **Word problems in Japanese:** 40 maths problems in 10 courses (two per level). Each set has key terms, a worked example, and a step-by-step solution for every answer: adding and taking away at N5; multiplying, dividing, discounts and tax at N4; percentages, averages and speed at N3; rates of change and shares of a total at N2; and probability, ratios, equations, fees and deadlines at N1. The course library can be filtered to word problems.
- **Daily sentence courses:** 612 original examples, from greetings, meals, shopping, travel, asking the way, and classroom language to menus, news and weather, business e-mail, job interviews, hospital and client visits, reports and notices, workplace negotiation, and nuanced opinions. Each set has a practical Can-do goal, translations, register guidance, audio, recall mode, and comprehension checks. N5/N4 examples include optional furigana. The course library can be filtered to sentence practice and searched by topic or grammar.
- **Kanji flashcards:** 900 curated cards across N5–N1 (180 per level). Type the reading in hiragana, katakana, or romaji and the answer is checked for you, with common alternative spellings (shi/si, ji/zi, tsu/tu) and long-vowel forms accepted; a self-check mode keeps reveal-and-rate for meanings. Cards carry meanings, representative on’yomi and kun’yomi, example words, audio, shuffle, and a “still learning” deck.
- **Kanji builder:** 40 courses and 200 interactive challenges, with eight five-lesson courses per level. Choose a level and a themed course, study the components, then place them in the correct order. Pieces are reusable for characters such as 林, 森, and 晶. Lessons include component notes, pronunciation examples, and clearly labeled memory stories. Course progress and lesson totals come from the curriculum data.
- **Particles and grammar:** 80 fill-the-gap questions (16 per level), with answer explanations and progressively more complex expressions. Every level also has a dedicated particle course in the course library, from は versus が through to ならでは and はおろか.
- **Hiragana and katakana:** 104 sounds per script (46 basic, 25 voiced, and 33 combined), with separate or mixed decks. Study charts, a single pass of flashcards, unlimited repeat practice, and ten-question quizzes support kana → reading and reading → kana. Every round is answered by typing the reading, or by writing the kana itself when a Japanese keyboard is available, with a choose-from-four fallback when it is not. Missed cards return after two other cards; correct cards return after the rest of the deck. Aim for three consecutive correct recalls per character in each practice round. Reading guesses accept common alternate romanizations, and reverse questions avoid ambiguous same-sound choices.
- **Reading room:** 25 original passages across the five levels (five per level), with optional furigana, English translations, vocabulary, audio, and comprehension checks.
- **Detailed translator:** Japanese-to-English translation, romaji, contextual character readings, script filters, copy, and the last 20 translations. The included sample phrases work without API access.
- **Accounts and guest access:** every page works without signing in. Guest progress, translation history, and translator connection settings stay in memory for the current visit. Email/password accounts save learning progress and the last 20 translations to the server.
- **Progress:** learned items, practice activity, accuracy, local-calendar streaks, configurable daily goals, and JSON export. Signed-in accounts retain the most recent 3,000 attempts.

The collections are curated practice sets, **not a complete exam syllabus**. Level assignments are approximate study groupings. The JLPT does not publish official kanji, vocabulary, or grammar item lists. See the [official level descriptions](https://www.jlpt.jp/e/about/levelsummary.html) and [JLPT FAQ](https://www.jlpt.jp/e/faq/). The distinction between radicals and other components follows the [KanjiVG glossary](https://kanjivg.tagaini.net/glossary.html). Component memory stories are mnemonics, not historical etymologies.

Course content is independently authored. Practical goals draw on the Can-do approach described in [Irodori](https://www.irodori.jpf.go.jp/en/about.html) and [JF Japanese e-Learning Minato](https://minato-jf.jp/). JF/CEFR and JLPT levels are different frameworks, with no one-to-one equivalence implied. Courses link to official resources for further study, recorded audio, and exam question formats. Kana recall streaks belong to the current practice round; individual attempts and course completion use the existing guest/account progress system.

## Examination Center

The repository also includes a shared examination platform for formal Japanese qualifications.

- **JLPT N5–N1:** full-length simulations with official section timings (N5 20/40/30, N4 25/55/35, N3 30/70/40, N2 105/50, N1 110/55) and simulated sectional scoring. N1–N3 use three 60-point scoring sections with 19-point minimums; N4–N5 use Language Knowledge & Reading 120 (minimum 38) and Listening 60 (minimum 19). A high total still fails if a sectional minimum is missed.
- **JFT-Basic:** an independent computer-based preparation track for practical everyday and workplace Japanese. It is not treated as a JLPT N4 mock.
- **SSW Type 1 and Type 2 practice:** a configurable 16-field registry with sector competencies, technical terminology, safety scenarios and supervisor listening. Language requirements and notes are stored per field, including the higher N3 guidance for automobile transportation and railway roles.
- **Shared engine:** persistent attempts, server-authoritative section and overall timers, automatic saving with retry, refresh/restart recovery, section locking, flagging, passages, audio, idempotent submission, question snapshots, versioned results, readiness analytics, achievements and personalised study plans.
- **Modes:** full mock, section practice, topic practice, timed/untimed practice, adaptive, diagnostic, review, daily and weekly challenges.
- **AI:** explanations in English, Indonesian or Japanese after submission; graded answers remain deterministic. The admin pipeline can generate draft questions, but drafts require human approval before entering a published examination.
- **Admin:** question authoring, review status, version history, audit logs, blueprint editing, reading passage authoring, AI draft generation and content-quality checks. Administrator access is configured with `ADMIN_EMAILS`.

The seeded bank contains 558 independently authored items: 200 JLPT vocabulary, 101 grammar, 30 reading, 50 listening, 32 JFT-Basic and 145 SSW items. This is enough for full-length practice at every level and field, but it does not claim to be the PRD's 12,500-item long-term target. JLPT scores are simulated, not official scaled scores. Listening uses reviewed recording URLs when an administrator attaches one; otherwise the browser synthesizes the Japanese script, and the UI labels that clearly.

Detailed architecture, source registry and limitations: [`docs/examinations.md`](docs/examinations.md).

## Local development

Use **Node.js 24 or newer**.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The command starts both Vite and the account API (port 8787); Vite proxies `/api` requests to it. No cloud account or authentication service configuration is needed. Exercises and sample translations remain available without signing in.

Guest practice resets on refresh or sign-in. A new signed-in session loads that account’s saved work. Signing out clears its data from the interface. Theme preference is the only setting persisted for anonymous visitors.

```sh
npm test       # Authentication, persistence, courses, examinations, kana scheduling, curriculum, and translator checks
npm run lint
npm run build
npm run exam:migrate   # inspect examination schema/content counts
```

`npm run exam:migrate -- --down --yes` removes the examination tables and their attempts/results. It does not touch accounts or learning profiles.

## Account storage and recovery

- Accounts, hashed sessions, and learning profiles live in `data/gemini-japanese.sqlite`. Override the path with `DATABASE_PATH`. The directory is excluded from Git and Docker build contexts.
- Passwords use salted scrypt hashes. Session cookies are HttpOnly, SameSite=Lax, and expire after 30 days; production cookies use Secure by default. No passwords or session tokens are stored in browser local storage.
- Profile reads and writes require a valid session. The server selects the account from that session and rejects requests from a stale account tab. Guest requests cannot read or write profiles.
- Registration displays a recovery code once. Save it to reset a forgotten password; email delivery is not required. Recovery codes are hashed in the database, single use, and rotated after password recovery. Recovery invalidates existing sessions. Signed-in users can generate a replacement code after confirming their password.
- Saving failures remain visible with a retry action. Pending writes are completed before normal sign-out. In-flight saves are serialized, and a failed initial load never overwrites saved progress.
- Custom translator keys stay on the signed-in user’s current device and are scoped to that account. They are never uploaded with learning progress. Existing anonymous storage is not imported into accounts.

## Production

```sh
npm run build
npm start
```

The Node server serves `dist/` and `/api` from one origin on port 3000. Put it behind an HTTPS reverse proxy that preserves the incoming `Host` header. Set `TRUST_PROXY=true` only behind your own proxy, which must replace or append the client address in `X-Forwarded-For`. For a local HTTP smoke test only, use `COOKIE_SECURE=false npm start`.

```sh
docker compose up --build
```

The Compose configuration exposes a local HTTP preview on port 5175 and keeps the SQLite database in the `learning-data` volume. For HTTPS deployment, set `COOKIE_SECURE=true`. Run one application instance against this SQLite database and back up the database with its WAL consistently. The static frontend alone does not provide authentication or account saving.

## Translator connection

The Node API provides the OpenRouter proxy in development and production:

- `OPENROUTER_API_KEY`: server-side key for examination AI and the translator proxy. Examination explanations and draft authoring use it first, rotating through shuffled free models. It is never included in the frontend bundle.
- `OPENROUTER_MODEL`: optional preferred model. If unset, the server starts with a shuffled free model. `OPENROUTER_MAX_MODEL_ATTEMPTS` and `OPENROUTER_ATTEMPT_TIMEOUT_MS` tune the rotation.
- `GEMINI_API_KEY`: optional last-resort fallback if OpenRouter cannot complete a request; `GEMINI_MODEL` overrides the model.
- `ADMIN_EMAILS`: comma-separated account emails that receive the administrator role for the examination workspace.
- `VITE_OPENROUTER_ENDPOINT`: endpoint override; defaults to `/api/openrouter/chat/completions`.
- `VITE_OPENROUTER_MODEL`: model ID override; the repository's existing default is retained.

Users can configure a custom endpoint, model ID, or personal key in **Translator settings**. Custom translations require a working connection. Requests time out after 60 seconds and are canceled when replaced or when leaving the translator. Guest connection settings are temporary. Signed-in settings use account-scoped browser storage; keys in browser storage remain accessible to scripts on the same origin.

## Content and implementation

- `src/data/curriculum.ts`: level descriptions, flashcards, grammar, kana, and reading passages.
- `src/data/courses/`: the five course paths, daily sentence sets, word problems, lesson assembly, grading, and resume logic.
- `src/data/kanaMemory.ts`: kana decks, reading aliases, repeat scheduling, and unambiguous reverse choices.
- `src/data/kanjiBuilder.ts`: construction courses, components, arrangements, and hints.
- `src/hooks/useStudy.ts` and `src/data/studySession.ts`: temporary guest sessions, account loading, and serialized saving.
- `src/auth/`: session state and authenticated API requests.
- `src/features/examinations/`: examination dashboard, catalogues, timed session, results, analytics, study plan and admin workspace.
- `server/exams/`: examination schema, blueprints, question bank, assembly/grading engine, AI tutor and admin services.
- `docs/examinations.md`: examination architecture, source registry and content limitations.
- `server/`: HTTP API, password and session handling, validation, and SQLite storage.
- `src/components/`: individual study activities and shared accessible controls.
- `src/index.css`: theme tokens, layouts, mobile styles, and reduced-motion support.

Audio uses the browser's speech synthesis; voice quality and Japanese voice availability depend on the device. Signed-in progress is available on other devices using the same account and server.
