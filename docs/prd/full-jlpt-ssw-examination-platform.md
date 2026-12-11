# PRD: Full JLPT N5–N1 and SSW Examination Platform

Status: **implemented foundation and content expansion** in this repository.

The implementation specification, architecture, source registry, content inventory and known limitations live in [`docs/examinations.md`](../examinations.md).

## Delivered scope

- Shared examination engine used by JLPT, JFT-Basic and SSW blueprints.
- Data-driven blueprints for JLPT N5, N4, N3, N2 and N1 with official section timings.
- Server-authoritative timers, section locks, automatic section advancement and expiry submission.
- Persistent, incrementally saved attempts that survive refreshes and server restarts.
- Idempotent submission and question-snapshot grading, so later content edits do not rewrite results.
- Vocabulary, grammar (including ordering), reading and listening sections with passages and scripts.
- Two simulated-scoring models:
  - JLPT N1–N3: three 60-point sections with 19-point minimums.
  - JLPT N4–N5: Language Knowledge & Reading 120 / 38 minimum and Listening 60 / 19 minimum.
- JFT-Basic as an independent four-section, computer-based preparation track.
- SSW Type 1 and Type 2 practice simulations with a configurable 16-field registry, sector competencies, technical/safety content and language-requirement notes (including the N3 guidance for automobile transportation and railway).
- Student dashboard, catalogues, examination session, results, review, analytics, readiness, achievements, study plans and simulated reports.
- AI explanations after submission, with answer grading remaining deterministic.
- Administrator question authoring, AI draft generation, human review, version snapshots, audit logs, blueprint editing, reading passage authoring and quality checks.

## Acceptance notes

The platform deliberately does **not** claim:

- official JLPT scaled scores;
- official JFT-Basic or SSW certification;
- native studio recordings for the seeded listening bank;
- that the seeded 558-item bank reaches the PRD's long-term 12,500-item target.

Those boundaries are labelled in the interface and documented in [`docs/examinations.md`](../examinations.md).

## Verification

Automated tests cover:

- blueprint timing/scoring totals for every JLPT level;
- catalog exposure without answer keys;
- complete N5 lifecycle, refresh/resume, restart recovery and idempotent submission;
- sectional-minimum failure with a high total;
- server section advancement and expiry submission;
- immutable result snapshots after question edits;
- immediate feedback only in permitted modes;
- independent JFT-Basic scoring;
- SSW language-requirement reporting;
- analytics, achievements and study-plan generation;
- role-gated admin review, versions and audit logs;
- predictable review-mode behavior without mistakes to review.

Run:

```sh
npm test
npm run build
```