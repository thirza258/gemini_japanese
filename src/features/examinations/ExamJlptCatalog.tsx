import type { Level } from "../../data/curriculum";
import { LEVELS, LEVEL_DETAILS } from "../../data/curriculum";
import { Icon, PageHeading } from "../../components/StudyUI";
import type { Catalog, ExamAnalytics, ExamBlueprint } from "./types";

export function ExamJlptCatalog({
  catalog,
  analytics,
  level,
  signedIn,
  onLevelChange,
  onChoose,
}: {
  catalog: Catalog;
  analytics: ExamAnalytics | null;
  level: Level;
  signedIn: boolean;
  onLevelChange: (level: Level) => void;
  onChoose: (
    blueprint: ExamBlueprint,
    mode?: string,
    options?: { sectionId?: string; topic?: string },
  ) => void;
}) {
  const blueprint =
    catalog.blueprints.jlpt.find((item) => item.level === level) ||
    catalog.blueprints.jlpt[0];
  const readiness = analytics?.readiness.find(
    (item) => item.blueprintId === blueprint?.id,
  );

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="JLPT PREPARATION · N5–N1"
        title="Build toward the real examination."
        description="Each level has its own section timing, question mix and scoring configuration. Full mocks use strict section locks; practice modes let you work on one skill at a time."
      >
        <div className="exam-heading-badge">
          <span className="exam-live-dot" /> Official-section timing
        </div>
      </PageHeading>

      <nav className="exam-level-tabs" aria-label="JLPT level">
        {LEVELS.map((item) => (
          <button
            key={item}
            className={item === level ? "active" : ""}
            aria-current={item === level ? "page" : undefined}
            onClick={() => onLevelChange(item)}
          >
            <strong>{item}</strong>
            <small>{LEVEL_DETAILS[item].title}</small>
          </button>
        ))}
      </nav>

      {blueprint && (
        <div className="exam-catalog-layout">
          <section className="exam-panel exam-blueprint-hero">
            <div>
              <p className="eyebrow">
                {blueprint.level} · FULL MOCK EXAMINATION
              </p>
              <h2>{blueprint.title}</h2>
              <p>{blueprint.description}</p>
              <div className="exam-dialog-facts">
                <span>
                  <Icon name="clock" size={16} /> {blueprint.durationMinutes} minutes
                </span>
                <span>
                  <Icon name="target" size={16} /> {blueprint.scoring.passMark}/
                  {blueprint.scoring.totalMax} overall pass mark
                </span>
                <span>
                  <Icon name="cards" size={16} /> {blueprint.sections.length} timed
                  sections
                </span>
              </div>
              <div className="exam-card-actions">
                <button
                  className="button primary"
                  onClick={() => onChoose(blueprint, "full-mock")}
                  disabled={!signedIn}
                >
                  Start full mock <Icon name="arrow" size={16} />
                </button>
                <button
                  className="button secondary"
                  onClick={() => onChoose(blueprint, "diagnostic")}
                  disabled={!signedIn}
                >
                  Take diagnostic
                </button>
              </div>
              {!signedIn && (
                <p className="exam-muted">
                  Sign in is required so your attempt survives a refresh.
                </p>
              )}
            </div>
            <div className="exam-readiness-mini">
              <span className="eyebrow">CURRENT EVIDENCE</span>
              <strong>
                {readiness ? `${readiness.readiness}%` : "—"}
              </strong>
              <small>
                {readiness
                  ? "readiness from submitted attempts"
                  : "Take a diagnostic or mock to establish readiness"}
              </small>
              {readiness?.evidence?.weakTopics?.length ? (
                <div className="exam-weakness-list">
                  {readiness.evidence.weakTopics.slice(0, 3).map((topic) => (
                    <span className="exam-weak-chip" key={topic.topic}>
                      {topic.topic.replace(/-/g, " ")} · {topic.accuracy}%
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </section>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">EXAMINATION BLUEPRINT</p>
                <h2>What the paper contains</h2>
              </div>
            </div>
            <div className="exam-section-table" role="table" aria-label="JLPT sections">
              <div className="exam-section-table-head" role="row">
                <span role="columnheader">Section</span>
                <span role="columnheader">Questions</span>
                <span role="columnheader">Time</span>
                <span role="columnheader">Practice</span>
              </div>
              {blueprint.sections.map((section) => (
                <div className="exam-section-table-row" role="row" key={section.id}>
                  <span role="cell">
                    <strong>{section.title}</strong>
                    <small>{section.instructions}</small>
                  </span>
                  <span role="cell">
                    {section.composition.reduce((sum, item) => sum + item.count, 0)}
                  </span>
                  <span role="cell">{section.durationMinutes} min</span>
                  <span role="cell">
                    <button
                      className="text-link"
                      onClick={() =>
                        onChoose(blueprint, "section-practice", {
                          sectionId: section.id,
                        })
                      }
                      disabled={!signedIn}
                    >
                      Practise
                    </button>
                  </span>
                </div>
              ))}
            </div>
            <p className="exam-note">
              Question counts shown here describe this practice paper. JLPT does
              not publish a fixed number of questions per section.
            </p>
          </section>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">SCORING CONFIGURATION</p>
                <h2>Simulated sectional scoring</h2>
              </div>
            </div>
            <div className="exam-scoring-grid">
              {blueprint.scoring.sections.map((section) => (
                <div className="exam-scoring-card" key={section.id}>
                  <span>{section.title}</span>
                  <strong>
                    {section.maxScore}
                    <small> points</small>
                  </strong>
                  <p>
                    Sectional minimum {section.minScore}/{section.maxScore}
                  </p>
                </div>
              ))}
            </div>
            <div className="exam-dialog-notice">
              <Icon name="target" size={17} />
              <p>
                Official JLPT scores are scaled. This product cannot reproduce
                the official formula, so every score is labelled as a simulated
                estimate. A high total can still fail if a sectional minimum is
                missed.
              </p>
            </div>
            <a
              className="exam-source-link"
              href={blueprint.sourceUrl || "https://www.jlpt.jp/e/"}
              target="_blank"
              rel="noreferrer"
            >
              Official JLPT sections and timing <Icon name="arrow" size={14} />
            </a>
          </section>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">PRACTICE MODES</p>
                <h2>Study, practise or simulate</h2>
              </div>
            </div>
            <div className="exam-mode-summary">
              {[
                ["full-mock", "Full mock", "Strict timing and section locks"],
                ["section-practice", "Section", "One official section at a time"],
                ["topic-practice", "Topic", "Short learning-focused practice"],
                ["adaptive", "Adaptive", "Weighted toward weak topics"],
                ["review", "Review", "Reattempt previous mistakes"],
                ["daily-challenge", "Daily", "10 mixed questions each day"],
              ].map(([mode, label, description]) => (
                <button
                  key={mode}
                  className="exam-mode-summary-row"
                  onClick={() => onChoose(blueprint, mode)}
                  disabled={!signedIn}
                >
                  <span>
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </span>
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <section className="exam-panel">
        <div className="exam-panel-heading">
          <div>
            <p className="eyebrow">LEVEL OVERVIEW</p>
            <h2>All five JLPT levels</h2>
          </div>
        </div>
        <div className="exam-level-overview">
          {catalog.blueprints.jlpt.map((item) => (
            <button
              key={item.id}
              className={`exam-level-overview-card ${item.level === level ? "selected" : ""}`}
              onClick={() => onLevelChange(item.level as Level)}
            >
              <span className="exam-level-overview-letter">{item.level}</span>
              <strong>{LEVEL_DETAILS[item.level as Level].title}</strong>
              <p>{item.description}</p>
              <small>
                {item.durationMinutes} min · {item.sections.length} sections
              </small>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}