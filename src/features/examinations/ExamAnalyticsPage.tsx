import { useMemo, useState } from "react";
import { Icon, PageHeading, ProgressBar } from "../../components/StudyUI";
import type {
  AttemptHistoryItem,
  Catalog,
  ExamAnalytics,
  ExamBlueprint,
} from "./types";

function formatDate(timestamp: number | null) {
  if (!timestamp) return "—";
  return new Date(timestamp).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });
}

function ScoreChart({
  points,
}: {
  points: ExamAnalytics["scoreHistory"];
}) {
  const [active, setActive] = useState<number | null>(null);
  const width = 640;
  const height = 230;
  const padding = { top: 18, right: 20, bottom: 34, left: 38 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const coordinates = points.map((point, index) => {
    const x =
      padding.left +
      (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
    const y = padding.top + (1 - point.percent / 100) * plotHeight;
    return { ...point, x, y };
  });
  const path = coordinates
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const activePoint = active === null ? null : coordinates[active];

  return (
    <div className="exam-chart">
      <div className="exam-chart-caption">
        <div>
          <strong>Scores across submitted attempts</strong>
          <small>Simulated percentage of the total mark · hover a point</small>
        </div>
        {activePoint && (
          <div className="exam-chart-tooltip" role="status">
            <strong>{activePoint.percent}%</strong>
            <span>
              {activePoint.date} · {activePoint.title}
            </span>
          </div>
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Line chart of ${points.length} submitted attempt scores`}
        className="exam-line-chart"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padding.top + (1 - tick / 100) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                className="exam-chart-grid"
              />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="exam-chart-axis">
                {tick}
              </text>
            </g>
          );
        })}
        {coordinates.length > 1 && <path d={path} className="exam-chart-line" />}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={padding.top}
            y2={height - padding.bottom}
            className="exam-chart-crosshair"
          />
        )}
        {coordinates.map((point, index) => (
          <g key={`${point.date}-${index}`}>
            <circle
              cx={point.x}
              cy={point.y}
              r={active === index ? 6 : 4}
              className="exam-chart-point"
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={14}
              className="exam-chart-hit"
              tabIndex={0}
              role="button"
              aria-label={`${point.date}: ${point.score} out of ${point.maxScore}, ${point.percent} percent`}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            />
            {index === 0 || index === coordinates.length - 1 || index % 4 === 0 ? (
              <text
                x={point.x}
                y={height - 10}
                textAnchor="middle"
                className="exam-chart-axis"
              >
                {point.date}
              </text>
            ) : null}
          </g>
        ))}
        {coordinates.length === 0 && (
          <text x={width / 2} y={height / 2} textAnchor="middle" className="exam-chart-empty">
            No submitted attempts yet
          </text>
        )}
      </svg>
      <details className="exam-chart-table">
        <summary>View score data as a table</summary>
        <table className="exam-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Examination</th>
              <th scope="col">Score</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr key={`${point.date}-${index}`}>
                <td>{point.date}</td>
                <td>{point.title}</td>
                <td>
                  {point.score}/{point.maxScore} ({point.percent}%)
                </td>
                <td>{point.passed ? "Simulated pass" : "Not passed"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export function ExamAnalyticsPage({
  catalog,
  analytics,
  history,
  loading,
  signedIn,
  onOpenAccount,
  onChoose,
  onNavigateExam,
}: {
  catalog: Catalog;
  analytics: ExamAnalytics | null;
  history: AttemptHistoryItem[];
  loading: boolean;
  signedIn: boolean;
  onOpenAccount: () => void;
  onChoose: (blueprint: ExamBlueprint) => void;
  onNavigateExam: (view: string, id?: string) => void;
}) {
  const [historyFilter, setHistoryFilter] = useState<"all" | "jlpt" | "jft" | "ssw">("all");
  const filteredHistory = useMemo(
    () =>
      history.filter(
        (attempt) =>
          historyFilter === "all" ||
          attempt.examType.toLowerCase() === historyFilter,
      ),
    [history, historyFilter],
  );
  const weakestTopics = analytics?.topics.filter((topic) => topic.total >= 2).slice(0, 8) || [];
  const blueprintFor = (id: string) =>
    Object.values(catalog.blueprints)
      .flat()
      .find((blueprint) => blueprint.id === id);
  const bestReadiness = analytics?.readiness.reduce(
    (best, item) => (item.readiness > best ? item.readiness : best),
    0,
  );

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="EXAMINATION ANALYTICS"
        title="Evidence, not guesses."
        description="Every readiness figure comes from recorded answers and submitted attempts. Review sectional accuracy, topic weaknesses and how your score changes over time."
      >
        <button className="button secondary" onClick={() => onNavigateExam("plan")}>
          Build a study plan
        </button>
      </PageHeading>

      {!signedIn ? (
        <section className="exam-signin-panel">
          <div>
            <p className="eyebrow">ACCOUNT REQUIRED</p>
            <h2>Analytics begin with your first submitted attempt.</h2>
            <p>
              Sign in to keep a permanent, private record of scores, sectional
              performance and topic accuracy.
            </p>
          </div>
          <button className="button primary" onClick={onOpenAccount}>
            Sign in <Icon name="arrow" size={17} />
          </button>
        </section>
      ) : loading ? (
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Calculating your evidence…
        </div>
      ) : !analytics ? (
        <div className="exam-panel exam-empty-state">
          <h2>Analytics could not be loaded.</h2>
          <p>Please refresh the page and try again.</p>
        </div>
      ) : (
        <>
          <div className="exam-stat-grid">
            <div className="exam-stat-tile">
              <span className="exam-stat-icon"><Icon name="book" size={18} /></span>
              <strong>{analytics.attempts}</strong>
              <span>Submitted attempts</span>
            </div>
            <div className="exam-stat-tile">
              <span className="exam-stat-icon"><Icon name="check" size={18} /></span>
              <strong>
                {analytics.attempts
                  ? Math.round((analytics.passed / analytics.attempts) * 100)
                  : 0}
                %
              </strong>
              <span>Simulated pass rate</span>
            </div>
            <div className="exam-stat-tile">
              <span className="exam-stat-icon"><Icon name="flame" size={18} /></span>
              <strong>{analytics.streak}</strong>
              <span>Consecutive examination days</span>
            </div>
            <div className="exam-stat-tile">
              <span className="exam-stat-icon"><Icon name="target" size={18} /></span>
              <strong>{bestReadiness ? `${bestReadiness}%` : "—"}</strong>
              <span>Strongest readiness</span>
            </div>
            <div className="exam-stat-tile">
              <span className="exam-stat-icon"><Icon name="clock" size={18} /></span>
              <strong>
                {analytics.timeManagement.averageQuestionMs
                  ? `${Math.round(analytics.timeManagement.averageQuestionMs / 1000)}s`
                  : "—"}
              </strong>
              <span>Average time per answered question</span>
            </div>
            <div className="exam-stat-tile">
              <span className="exam-stat-icon"><Icon name="target" size={18} /></span>
              <strong>
                {analytics.personalBest
                  ? `${analytics.personalBest.percent}%`
                  : "—"}
              </strong>
              <span>
                Personal best
                {analytics.personalBest
                  ? ` · ${analytics.personalBest.title}`
                  : ""}
              </span>
            </div>
          </div>

          <div className="exam-analytics-grid">
            <section className="exam-panel exam-chart-panel">
              <div className="exam-panel-heading">
                <div>
                  <p className="eyebrow">PROGRESS</p>
                  <h2>Score history</h2>
                </div>
                <span className="exam-note">Latest {analytics.scoreHistory.length} attempts</span>
              </div>
              <ScoreChart points={[...analytics.scoreHistory].slice(-16)} />
            </section>

            <section className="exam-panel">
              <div className="exam-panel-heading">
                <div>
                  <p className="eyebrow">SECTION ACCURACY</p>
                  <h2>Where you are strongest</h2>
                </div>
              </div>
              <div className="exam-bar-list">
                {analytics.sections.length === 0 ? (
                  <p className="exam-muted">Submitted results will appear here.</p>
                ) : (
                  analytics.sections.map((section) => (
                    <div className="exam-bar-row" key={section.section}>
                      <span title={section.section}>{section.section}</span>
                      <div className="exam-bar-track">
                        <span style={{ width: `${section.accuracy}%` }} />
                      </div>
                      <strong>{section.accuracy}%</strong>
                      <small>{section.correct}/{section.total}</small>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">WEEKLY IMPROVEMENT</p>
                <h2>Average score by week</h2>
              </div>
            </div>
            {analytics.trend.length === 0 ? (
              <p className="exam-muted">
                Weekly trends appear after your first submitted attempt.
              </p>
            ) : (
              <div className="exam-bar-list">
                {analytics.trend.slice(-12).map((week) => (
                  <div className="exam-bar-row" key={week.week}>
                    <span>{week.week}</span>
                    <div className="exam-bar-track">
                      <span style={{ width: `${week.averagePercent}%` }} />
                    </div>
                    <strong>{week.averagePercent}%</strong>
                    <small>
                      {week.attempts} attempt{week.attempts === 1 ? "" : "s"}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="exam-analytics-grid">
            <section className="exam-panel">
              <div className="exam-panel-heading">
                <div>
                  <p className="eyebrow">WEAKEST TOPICS</p>
                  <h2>What deserves the next hour</h2>
                </div>
              </div>
              {weakestTopics.length === 0 ? (
                <p className="exam-muted">
                  Answer more questions to establish topic-level evidence.
                </p>
              ) : (
                <div className="exam-topic-bars">
                  {weakestTopics.map((topic) => (
                    <div key={topic.topic} className="exam-topic-bar">
                      <div>
                        <span>{topic.topic.replace(/-/g, " ")}</span>
                        <strong>{topic.accuracy}%</strong>
                      </div>
                      <ProgressBar
                        value={topic.accuracy}
                        label={`${topic.topic} accuracy`}
                      />
                      <small>
                        {topic.correct}/{topic.total} correct
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="exam-panel">
              <div className="exam-panel-heading">
                <div>
                  <p className="eyebrow">READINESS BY EXAMINATION</p>
                  <h2>Evidence across pathways</h2>
                </div>
              </div>
              {analytics.readiness.length === 0 ? (
                <p className="exam-muted">
                  Submit an examination to begin a readiness record.
                </p>
              ) : (
                <div className="exam-readiness-list">
                  {analytics.readiness.map((item) => {
                    const blueprint = blueprintFor(item.blueprintId);
                    return (
                      <div className="exam-readiness-row" key={item.blueprintId}>
                        <div>
                          <strong>{blueprint?.title || item.blueprintId}</strong>
                          <small>
                            {item.evidence?.evidenceCount || 0} attempts ·{" "}
                            {item.evidence?.weakTopics.length || 0} weak topics
                          </small>
                        </div>
                        <div className="exam-readiness-bar">
                          <ProgressBar
                            value={item.readiness}
                            label={`${blueprint?.title || item.blueprintId} readiness`}
                          />
                          <strong>{item.readiness}%</strong>
                        </div>
                        {blueprint && (
                          <button
                            className="text-link"
                            onClick={() => onChoose(blueprint)}
                          >
                            Practise
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">HISTORY</p>
                <h2>Every attempt, with its evidence</h2>
              </div>
              <div className="exam-filter-tabs" role="tablist" aria-label="History filter">
                {(
                  [
                    ["all", "All"],
                    ["jlpt", "JLPT"],
                    ["jft", "JFT"],
                    ["ssw", "SSW"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    role="tab"
                    aria-selected={historyFilter === value}
                    className={historyFilter === value ? "active" : ""}
                    onClick={() => setHistoryFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {filteredHistory.length === 0 ? (
              <div className="exam-empty-state">
                <h3>No attempts in this pathway yet.</h3>
                <button className="button secondary" onClick={() => onNavigateExam("exams")}>
                  Browse examinations
                </button>
              </div>
            ) : (
              <div className="exam-table-scroll">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th scope="col">Examination</th>
                      <th scope="col">Mode</th>
                      <th scope="col">Started</th>
                      <th scope="col">Score</th>
                      <th scope="col">Result</th>
                      <th scope="col">Sections</th>
                      <th scope="col"><span className="sr-only">Open</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((attempt) => (
                      <tr key={attempt.id}>
                        <th scope="row">{attempt.title}</th>
                        <td>{attempt.modeLabel}</td>
                        <td>{formatDate(attempt.startedAt)}</td>
                        <td>
                          {attempt.status === "submitted" && attempt.totalScore !== null
                            ? `${attempt.totalScore}/${attempt.maxScore}`
                            : "—"}
                        </td>
                        <td>
                          {attempt.status === "submitted" ? (
                            <span className={attempt.passed ? "exam-pass-pill" : "exam-fail-pill"}>
                              {attempt.passed ? "Simulated pass" : "Not passed"}
                            </span>
                          ) : (
                            <span className="exam-live-badge">
                              <span className="exam-live-dot" /> Active
                            </span>
                          )}
                        </td>
                        <td>
                          {attempt.scoringSections.length
                            ? attempt.scoringSections
                                .map((section) => section.score)
                                .join(" / ")
                            : "—"}
                        </td>
                        <td>
                          <button
                            className="text-link"
                            onClick={() =>
                              onNavigateExam(
                                attempt.status === "submitted" ? "results" : "attempt",
                                attempt.id,
                              )
                            }
                          >
                            {attempt.status === "submitted" ? "View result" : "Resume"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">ACHIEVEMENTS</p>
                <h2>Milestones earned from recorded activity</h2>
              </div>
            </div>
            <div className="exam-achievement-grid">
              {analytics.achievements.length === 0 ? (
                <p className="exam-muted">
                  Submit a diagnostic or mock examination to unlock achievements.
                </p>
              ) : (
                analytics.achievements.map((achievement) => (
                  <div className="exam-achievement earned" key={achievement.key}>
                    <span className="exam-achievement-mark">
                      <Icon name="check" size={16} />
                    </span>
                    <strong>{achievement.title}</strong>
                    <small>{achievement.description}</small>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}

      <p className="exam-disclosure">
        <Icon name="target" size={15} /> Readiness and pass rates are simulated
        practice analytics. They are not official JLPT, JFT-Basic or SSW results.
      </p>
    </div>
  );
}