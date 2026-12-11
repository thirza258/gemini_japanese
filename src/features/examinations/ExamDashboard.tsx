import type { Level } from "../../data/curriculum";
import { Icon, PageHeading, ProgressBar } from "../../components/StudyUI";
import type {
  AttemptHistoryItem,
  Catalog,
  ExamAnalytics,
  ExamBlueprint,
} from "./types";

interface Props {
  catalog: Catalog;
  analytics: ExamAnalytics | null;
  history: AttemptHistoryItem[];
  signedIn: boolean;
  loading: boolean;
  level: Level;
  onOpenAccount: () => void;
  onChoose: (blueprint: ExamBlueprint, mode?: string) => void;
  onNavigateExam: (view: string, id?: string) => void;
}

function formatDate(timestamp: number | null) {
  if (!timestamp) return "Not submitted";
  return new Date(timestamp).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function levelReadiness(analytics: ExamAnalytics | null, blueprintId: string) {
  return (
    analytics?.readiness.find((item) => item.blueprintId === blueprintId)
      ?.readiness ?? null
  );
}

export function ExamDashboard({
  catalog,
  analytics,
  history,
  signedIn,
  loading,
  level,
  onOpenAccount,
  onChoose,
  onNavigateExam,
}: Props) {
  const levelBlueprint = catalog.blueprints.jlpt.find(
    (blueprint) => blueprint.level === level,
  );
  const jft = catalog.blueprints.jft[0];
  const readiness = levelBlueprint
    ? levelReadiness(analytics, levelBlueprint.id)
    : null;
  const activePreviews = catalog.activeAttempts
    .map((active) => {
      const blueprint = Object.values(catalog.blueprints)
        .flat()
        .find((item) => item.id === active.blueprint_id);
      return blueprint ? { active, blueprint } : null;
    })
    .filter((value): value is NonNullable<typeof value> => Boolean(value));
  const featuredIndustries = catalog.industries
    .filter((industry) => industry.type1)
    .slice(0, 6);
  const recent = history.filter((attempt) => attempt.status === "submitted").slice(0, 4);
  const n5 = catalog.blueprints.jlpt.find((item) => item.level === "N5");

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="JAPANESE EXAMINATION CENTER"
        title="Practise the real shape of the test."
        description="Full-length JLPT simulations, independent JFT-Basic preparation and SSW sector skills practice — with server-timed attempts, automatic saving and evidence-based readiness."
      >
        <div className="exam-heading-actions">
          <span className={`exam-status-dot ${signedIn ? "online" : ""}`}>
            {signedIn ? "Progress saved to your account" : "Sign in to sit an examination"}
          </span>
        </div>
      </PageHeading>

      {loading && (
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Loading examination catalogue…
        </div>
      )}

      {!signedIn && (
        <section className="exam-signin-panel">
          <div>
            <p className="eyebrow">ACCOUNT REQUIRED FOR EXAMINATIONS</p>
            <h2>Your timer, answers and results need a secure home.</h2>
            <p>
              Courses and learning tools stay open to guests. Full examinations
              are account-based so a refresh, a closed browser or a lost
              connection can never erase an attempt.
            </p>
          </div>
          <button className="button primary" onClick={onOpenAccount}>
            Sign in or create an account <Icon name="arrow" size={17} />
          </button>
        </section>
      )}

      {signedIn && activePreviews.length > 0 && (
        <section className="exam-active-section" aria-labelledby="active-exams">
          <div className="exam-section-heading">
            <div>
              <p className="eyebrow">CONTINUE</p>
              <h2 id="active-exams">You have an examination in progress.</h2>
            </div>
          </div>
          <div className="exam-active-grid">
            {activePreviews.map(({ active, blueprint }) => (
              <article className="exam-active-card" key={active.id}>
                <span className="exam-live-badge">
                  <span className="exam-live-dot" /> In progress
                </span>
                <h3>{blueprint.title}</h3>
                <p>
                  Section {active.current_section_index + 1} of{" "}
                  {blueprint.sections.length} · started{" "}
                  {formatDate(active.started_at)}
                </p>
                <button
                  className="button primary"
                  onClick={() => onNavigateExam("attempt", active.id)}
                >
                  Resume examination <Icon name="arrow" size={16} />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="exam-pathway-grid" aria-label="Examination pathways">
        <article className="exam-pathway-card jlpt">
          <span className="exam-pathway-mark" lang="ja">
            日
          </span>
          <p className="eyebrow">JLPT · N5–N1</p>
          <h2>Five levels. One realistic examination rhythm.</h2>
          <p>
            Vocabulary, grammar, reading and listening with official section
            timings and simulated sectional scoring.
          </p>
          <div className="exam-level-row">
            {catalog.blueprints.jlpt.map((blueprint) => (
              <button
                key={blueprint.id}
                className={`exam-level-chip ${blueprint.level === level ? "selected" : ""}`}
                onClick={() => onChoose(blueprint, "full-mock")}
                aria-label={`Start ${blueprint.level} full mock examination`}
              >
                {blueprint.level}
              </button>
            ))}
          </div>
          <div className="exam-card-actions">
            <button className="button secondary" onClick={() => onNavigateExam("jlpt")}>
              Explore JLPT preparation
            </button>
            {levelBlueprint && (
              <button
                className="button primary"
                onClick={() => onChoose(levelBlueprint, "full-mock")}
                disabled={!signedIn}
              >
                Start {level} mock <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        </article>

        <article className="exam-pathway-card ssw">
          <span className="exam-pathway-mark" lang="ja">
            職
          </span>
          <p className="eyebrow">SSW · 16 FIELDS</p>
          <h2>Prepare for the job, then the skills test.</h2>
          <p>
            Type 1 and Type 2 practice simulations with sector vocabulary,
            safety scenarios and supervisor listening.
          </p>
          <div className="exam-industry-chips">
            {featuredIndustries.map((industry) => (
              <span key={industry.id}>{industry.name}</span>
            ))}
            <span>+{Math.max(0, catalog.industries.length - featuredIndustries.length)} more</span>
          </div>
          <div className="exam-card-actions">
            <button className="button secondary" onClick={() => onNavigateExam("ssw")}>
              Choose a field
            </button>
            {featuredIndustries[0] && (
              <button
                className="button primary"
                onClick={() => {
                  const blueprint = catalog.blueprints.ssw.find(
                    (item) => item.id === featuredIndustries[0].blueprintId,
                  );
                  if (blueprint) onChoose(blueprint, "full-mock");
                }}
                disabled={!signedIn}
              >
                Try a skills simulation <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        </article>
      </section>

      <div className="exam-dashboard-grid">
        <section className="exam-panel exam-readiness-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">READINESS</p>
              <h2>{level} preparation</h2>
            </div>
            <button className="text-link" onClick={() => onNavigateExam("analytics")}>
              Full analytics <Icon name="chevron" size={15} />
            </button>
          </div>
          {readiness === null ? (
            <div className="exam-empty-state">
              <span className="exam-empty-icon">
                <Icon name="target" size={26} />
              </span>
              <h3>No evidence yet — start with a diagnostic.</h3>
              <p>
                Readiness is calculated only from submitted attempts and recorded
                answers. We will not invent a score.
              </p>
              {levelBlueprint && (
                <button
                  className="button secondary"
                  onClick={() => onChoose(levelBlueprint, "diagnostic")}
                  disabled={!signedIn}
                >
                  Take the {level} diagnostic <Icon name="arrow" size={16} />
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="exam-readiness-score">
                <span>{readiness}%</span>
                <div>
                  <strong>Evidence-based readiness</strong>
                  <p>
                    From{" "}
                    {analytics?.readiness.find(
                      (item) => item.blueprintId === levelBlueprint?.id,
                    )?.evidence?.evidenceCount ?? 0}{" "}
                    submitted attempts. Updated after every result.
                  </p>
                </div>
              </div>
              <ProgressBar value={readiness} label={`${level} readiness`} />
              <div className="exam-mini-sections">
                {analytics?.readiness
                  .find((item) => item.blueprintId === levelBlueprint?.id)
                  ?.evidence?.sections.map((section) => (
                    <div key={section.id}>
                      <span>{section.title}</span>
                      <strong>{section.readiness}%</strong>
                    </div>
                  ))}
              </div>
              <div className="exam-weakness-list">
                {(
                  analytics?.readiness.find(
                    (item) => item.blueprintId === levelBlueprint?.id,
                  )?.evidence?.weakTopics || []
                )
                  .slice(0, 4)
                  .map((topic) => (
                    <span key={topic.topic} className="exam-weak-chip">
                      {topic.topic.replace(/-/g, " ")} · {topic.accuracy}%
                    </span>
                  ))}
              </div>
            </>
          )}
        </section>

        <section className="exam-panel exam-challenge-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">DAILY PRACTICE</p>
              <h2>Small papers, real feedback.</h2>
            </div>
          </div>
          <div className="exam-challenge-option">
            <span className="exam-challenge-icon" lang="ja">
              毎
            </span>
            <div>
              <h3>Daily challenge</h3>
              <p>10 mixed questions · 15 minutes · today’s paper</p>
            </div>
            <button
              className="button secondary"
              onClick={() => levelBlueprint && onChoose(levelBlueprint, "daily-challenge")}
              disabled={!signedIn || !levelBlueprint}
            >
              Begin
            </button>
          </div>
          <div className="exam-challenge-option">
            <span className="exam-challenge-icon" lang="ja">
              週
            </span>
            <div>
              <h3>Weekly mock challenge</h3>
              <p>20 mixed questions · 30 minutes · one sitting</p>
            </div>
            <button
              className="button secondary"
              onClick={() =>
                levelBlueprint && onChoose(levelBlueprint, "weekly-challenge")
              }
              disabled={!signedIn || !levelBlueprint}
            >
              Begin
            </button>
          </div>
          <div className="exam-challenge-note">
            <Icon name="target" size={17} />
            <p>
              Challenge results count toward achievements and readiness, just
              like a full mock.
            </p>
          </div>
        </section>
      </div>

      <section className="exam-panel">
        <div className="exam-panel-heading">
          <div>
            <p className="eyebrow">EXAMINATION PATHS</p>
            <h2>What do you want to prove next?</h2>
          </div>
          <div className="exam-inline-actions">
            <button className="text-link" onClick={() => onNavigateExam("plan")}>
              Build a study plan
            </button>
            <button className="text-link" onClick={() => onNavigateExam("analytics")}>
              View history
            </button>
          </div>
        </div>
        <div className="exam-path-list">
          {catalog.blueprints.jlpt.map((blueprint) => {
            const score = levelReadiness(analytics, blueprint.id);
            return (
              <button
                key={blueprint.id}
                className="exam-path-row"
                onClick={() => onChoose(blueprint, "full-mock")}
              >
                <span className="exam-path-level">{blueprint.level}</span>
                <span className="exam-path-body">
                  <strong>{blueprint.title}</strong>
                  <small>
                    {blueprint.durationMinutes} min · {blueprint.sections.length} sections ·{" "}
                    {blueprint.questionCount} bank questions
                  </small>
                </span>
                <span className="exam-path-readiness">
                  {score === null ? "No evidence" : `${score}% ready`}
                </span>
                <Icon name="chevron" size={17} />
              </button>
            );
          })}
          {jft && (
            <button className="exam-path-row" onClick={() => onChoose(jft, "full-mock")}>
              <span className="exam-path-level jft">JFT</span>
              <span className="exam-path-body">
                <strong>JFT-Basic Preparation Test</strong>
                <small>Independent A2 communication track · CBT interface</small>
              </span>
              <span className="exam-path-readiness">Japanese for work</span>
              <Icon name="chevron" size={17} />
            </button>
          )}
          <button className="exam-path-row" onClick={() => onNavigateExam("ssw")}>
            <span className="exam-path-level ssw">SSW</span>
            <span className="exam-path-body">
              <strong>Specified Skilled Worker simulations</strong>
              <small>
                {catalog.industries.length} fields · Type 1 / Type 2 preparation
              </small>
            </span>
            <span className="exam-path-readiness">Industry skills</span>
            <Icon name="chevron" size={17} />
          </button>
        </div>
      </section>

      {signedIn && (
        <div className="exam-dashboard-grid">
          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">RECENT RESULTS</p>
                <h2>Your last attempts</h2>
              </div>
              <button className="text-link" onClick={() => onNavigateExam("analytics")}>
                All results
              </button>
            </div>
            {recent.length === 0 ? (
              <p className="exam-muted">
                Submitted examinations will appear here with sectional scores and
                topic breakdowns.
              </p>
            ) : (
              <div className="exam-result-list">
                {recent.map((attempt) => (
                  <button
                    key={attempt.id}
                    className="exam-result-row"
                    onClick={() => onNavigateExam("results", attempt.id)}
                  >
                    <span
                      className={`exam-result-status ${attempt.passed ? "passed" : "not-passed"}`}
                    >
                      {attempt.passed ? "Pass" : "Not passed"}
                    </span>
                    <span>
                      <strong>{attempt.title}</strong>
                      <small>
                        {attempt.modeLabel} · {formatDate(attempt.submittedAt)}
                      </small>
                    </span>
                    <span className="exam-result-score">
                      {attempt.totalScore}/{attempt.maxScore}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">ACHIEVEMENTS</p>
                <h2>Milestones from real attempts</h2>
              </div>
            </div>
            {analytics?.achievements.length ? (
              <div className="exam-achievement-grid">
                {analytics.achievements.slice(0, 6).map((achievement) => (
                  <div className="exam-achievement" key={achievement.key}>
                    <span className="exam-achievement-mark">
                      <Icon name="check" size={16} />
                    </span>
                    <strong>{achievement.title}</strong>
                    <small>{achievement.description}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="exam-muted">
                Your first submitted examination unlocks the first milestone.
                Achievements are never awarded for merely opening a page.
              </p>
            )}
          </section>
        </div>
      )}

      {!signedIn && n5 && (
        <section className="exam-panel exam-preview-panel">
          <p className="eyebrow">TRY THE FORMAT</p>
          <h2>See the N5 blueprint before you sign in.</h2>
          <p>
            {n5.durationMinutes} minutes · {n5.sections.map((section) => section.title).join(" · ")}
          </p>
          <button className="button secondary" onClick={onOpenAccount}>
            Create an account to start
          </button>
        </section>
      )}

      <p className="exam-disclosure">
        <Icon name="target" size={15} /> {catalog.disclosure}
      </p>
    </div>
  );
}