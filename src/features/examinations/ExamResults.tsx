import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Icon, PageHeading, ProgressBar, RubyText } from "../../components/StudyUI";
import { examApi } from "./examApi";
import { playJapaneseAudio } from "../../utils/speech";
import type { AiExplanation, ExamResult, ResultQuestion } from "./types";

function answerText(answer: string | string[] | null) {
  if (!answer) return "No answer";
  return Array.isArray(answer) ? answer.join(" → ") : answer;
}

function formatDuration(durationMs: number | null | undefined) {
  if (!durationMs) return "—";
  const minutes = Math.round(durationMs / 60_000);
  return `${minutes} min`;
}

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ExamResults({
  attemptId,
  onBack,
  onRetake,
  onStudyPlan,
}: {
  attemptId: string;
  onBack: () => void;
  onRetake: (blueprintId: string) => void;
  onStudyPlan: () => void;
}) {
  const [result, setResult] = useState<ExamResult | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "incorrect" | "unanswered">("incorrect");
  const [language, setLanguage] = useState<"en" | "id" | "ja">("en");
  const [aiExplanations, setAiExplanations] = useState<Record<string, AiExplanation>>({});
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [aiErrors, setAiErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    examApi
      .getResult(attemptId)
      .then(({ result: value }) => {
        if (!cancelled) setResult(value);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "The result could not load.");
      });
    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  const visibleQuestions = useMemo(() => {
    if (!result) return [];
    if (filter === "incorrect")
      return result.questions.filter((question) => !question.correct);
    if (filter === "unanswered")
      return result.questions.filter((question) => !question.answered);
    return result.questions;
  }, [filter, result]);

  async function explain(question: ResultQuestion) {
    if (!result) return;
    setAiLoading(question.questionId);
    setAiErrors((previous) => ({ ...previous, [question.questionId]: "" }));
    try {
      const response = await examApi.explainQuestion(
        result.attemptId,
        question.questionId,
        language,
      );
      setAiExplanations((previous) => ({
        ...previous,
        [question.questionId]: response.explanation,
      }));
    } catch (err) {
      setAiErrors((previous) => ({
        ...previous,
        [question.questionId]:
          err instanceof Error ? err.message : "The AI tutor could not respond.",
      }));
    } finally {
      setAiLoading(null);
    }
  }

  if (error) {
    return (
      <div className="exam-center exam-panel exam-empty-state">
        <h2>The result could not be opened.</h2>
        <p>{error}</p>
        <button className="button secondary" onClick={onBack}>
          Back to the Examination Center
        </button>
      </div>
    );
  }
  if (!result) {
    return (
      <div className="exam-center">
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Loading your result…
        </div>
      </div>
    );
  }

  const sectionalFailures = result.scoringSections.filter(
    (section) => !section.passed,
  );
  const percentage = Math.round((result.totalScore / result.maxScore) * 100);

  return (
    <div className="exam-center exam-results">
      <PageHeading
        eyebrow={`${result.examType}${result.level ? ` ${result.level}` : ""} · ${result.modeLabel.toUpperCase()}`}
        title={result.title}
        description={`Submitted ${formatDate(result.submittedAt)} · completed in ${formatDuration(result.durationMs)}`}
      >
        <button className="button secondary" onClick={onBack}>
          Back to center
        </button>
      </PageHeading>

      <section className={`exam-result-hero ${result.passed ? "passed" : "not-passed"}`}>
        <div className="exam-result-status-block">
          <span className="eyebrow">
            {result.estimated ? "SIMULATED PRACTICE RESULT" : "PRACTICE RESULT"}
          </span>
          <div className="exam-result-status-line">
            <span className="exam-result-verdict">
              <Icon name={result.passed ? "check" : "refresh"} size={22} />
              {result.passed ? "Simulated pass" : "Not passed"}
            </span>
            <span className="exam-result-pass-mark">
              Pass mark {result.passMark}/{result.maxScore}
            </span>
          </div>
          <h2>
            {result.passed
              ? "You met the configured overall and sectional requirements."
              : sectionalFailures.length
                ? "One or more sectional minimums were not met."
                : "The overall pass mark was not reached."}
          </h2>
          <p>{result.scoringDisclaimer}</p>
          <div className="exam-result-actions">
            <button className="button primary" onClick={() => window.print()}>
              <Icon name="book" size={16} /> Print / save as PDF 
            </button>
            <button
              className="button secondary"
              onClick={() => onRetake(result.blueprintId)}
            >
              <Icon name="refresh" size={16} /> Retake
            </button>
            <button className="button secondary" onClick={onStudyPlan}>
              Build a study plan
            </button>
            <a className="button secondary" href="#courses">
              Related courses
            </a>
          </div>
        </div>
        <div className="exam-score-hero">
          <div
            className="exam-score-ring"
            style={{ "--score-percent": `${percentage}%` } as CSSProperties}
            role="img"
            aria-label={`${result.totalScore} out of ${result.maxScore}, ${percentage} percent`}
          >
            <span>
              {result.totalScore}
              <small>/{result.maxScore}</small>
            </span>
          </div>
          <p>{percentage}% simulated score</p>
        </div>
      </section>

      {result.eligibility && (
        <section className={`exam-panel exam-eligibility ${result.eligibility.eligibleForSsw ? "met" : "not-met"}`}>
          <span className="exam-eligibility-icon">
            <Icon name={result.eligibility.eligibleForSsw ? "check" : "target"} size={24} />
          </span>
          <div>
            <p className="eyebrow">SSW READINESS CHECK</p>
            <h2>
              {result.eligibility.eligibleForSsw
                ? "Practice requirements are evidenced in this account."
                : "Official SSW eligibility is not established by this simulation."}
            </h2>
            <p>
              Language requirement: {result.eligibility.languageRequirement}
              {" "}(minimum {result.eligibility.requiredJlptLevel} pathway).{" "}
              {result.eligibility.languageEvidence
                ? `Practice evidence: ${result.eligibility.languageEvidence.type}${result.eligibility.languageEvidence.level ? ` ${result.eligibility.languageEvidence.level}` : ""} result.`
                : "No passing JLPT N4+ or JFT-Basic practice result is recorded."}
            </p>
            <p className="exam-note">{result.eligibility.disclaimer}</p>
          </div>
        </section>
      )}

      <div className="exam-results-grid">
        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">SECTIONAL SCORES</p>
              <h2>Where the score came from</h2>
            </div>
          </div>
          <div className="exam-scoring-results">
            {result.scoringSections.map((section) => {
              const sectionPercent = Math.round((section.score / section.maxScore) * 100);
              return (
                <div className="exam-scoring-result" key={section.id}>
                  <div>
                    <strong>{section.title}</strong>
                    <span className={section.passed ? "passed" : "failed"}>
                      {section.minScore > 0
                        ? section.passed
                          ? "Section minimum met"
                          : "Below section minimum"
                        : "No sectional minimum"}
                    </span>
                  </div>
                  <div className="exam-scoring-result-score">
                    <strong>
                      {section.score}
                      <small>/{section.maxScore}</small>
                    </strong>
                    <span>
                      {section.correctCount}/{section.questionCount} correct
                    </span>
                  </div>
                  <ProgressBar
                    value={sectionPercent}
                    label={`${section.title} score`}
                  />
                  {section.minScore > 0 && (
                    <small className="exam-minimum-label">
                      Minimum {section.minScore}/{section.maxScore}
                    </small>
                  )}
                </div>
              );
            })}
          </div>
          <table className="exam-table">
            <caption>Timed sections</caption>
            <thead>
              <tr>
                <th scope="col">Section</th>
                <th scope="col">Correct</th>
                <th scope="col">Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {result.timedSections.map((section) => (
                <tr key={section.id}>
                  <th scope="row">{section.title}</th>
                  <td>
                    {section.correctCount}/{section.questionCount}
                  </td>
                  <td>{section.score}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">TOPIC BREAKDOWN</p>
              <h2>What to work on next</h2>
            </div>
          </div>
          <div className="exam-topic-results">
            {result.topicBreakdown.map((topic) => (
              <div className="exam-topic-result" key={topic.topic}>
                <div>
                  <span>{topic.topic.replace(/-/g, " ")}</span>
                  <strong>{topic.accuracy}%</strong>
                </div>
                <ProgressBar
                  value={topic.accuracy}
                  label={`${topic.topic} accuracy`}
                />
                <small>
                  {topic.correct}/{topic.total} correct · {topic.sectionType}
                </small>
              </div>
            ))}
          </div>
          {result.readiness && (
            <div className="exam-readiness-after">
              <div>
                <span className="eyebrow">UPDATED READINESS</span>
                <strong>{result.readiness.readiness}%</strong>
              </div>
              <p>{result.readiness.basis}</p>
            </div>
          )}
        </section>
      </div>

      <section className="exam-panel exam-question-review">
        <div className="exam-panel-heading">
          <div>
            <p className="eyebrow">ANSWER REVIEW & AI TUTOR</p>
            <h2>Understand every answer.</h2>
          </div>
          <div className="exam-review-controls">
            <label className="exam-field compact">
              <span>Explanation language</span>
              <select
                value={language}
                onChange={(event) =>
                  setLanguage(event.target.value as "en" | "id" | "ja")
                }
              >
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
                <option value="ja">日本語</option>
              </select>
            </label>
            <div className="exam-filter-tabs" role="tablist" aria-label="Review filter">
              {(
                [
                  ["incorrect", "Incorrect"],
                  ["unanswered", "Unanswered"],
                  ["all", "All questions"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  role="tab"
                  aria-selected={filter === value}
                  className={filter === value ? "active" : ""}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visibleQuestions.length === 0 ? (
          <div className="exam-empty-state">
            <span className="exam-empty-icon">
              <Icon name="check" size={26} />
            </span>
            <h3>
              {filter === "incorrect"
                ? "No incorrect answers in this attempt."
                : filter === "unanswered"
                  ? "Every question was answered."
                  : "No questions to show."}
            </h3>
            <p>Switch the filter to review the rest of the paper.</p>
          </div>
        ) : (
          <div className="exam-review-list">
            {visibleQuestions.map((question) => {
              const number = result.questions.indexOf(question) + 1;
              const explanation = aiExplanations[question.questionId];
              const aiError = aiErrors[question.questionId];
              const isCorrectOption = (label: string) =>
                question.questionType !== "ordering" &&
                (Array.isArray(question.correctAnswer)
                  ? question.correctAnswer.includes(label)
                  : question.correctAnswer === label);
              const isYourOption = (label: string) =>
                question.questionType !== "ordering" &&
                (Array.isArray(question.yourAnswer)
                  ? question.yourAnswer.includes(label)
                  : question.yourAnswer === label);
              return (
                <article
                  key={question.questionId}
                  className={`exam-review-card ${question.correct ? "correct" : "incorrect"}`}
                >
                  <div className="exam-review-head">
                    <span className="exam-review-number">{number}</span>
                    <div>
                      <strong>{question.topic.replace(/-/g, " ")}</strong>
                      <small>
                        {question.sectionType} · {question.difficulty}
                      </small>
                    </div>
                    <span className={`exam-review-verdict ${question.correct ? "correct" : "incorrect"}`}>
                      {question.correct ? "Correct" : question.answered ? "Incorrect" : "Unanswered"}
                    </span>
                  </div>
                  {question.passage && (
                    <div className="exam-review-passage">
                      <strong>{question.passage.title}</strong>
                      <RubyText text={question.passage.text} show={false} mixed />
                      {question.passage.translation && (
                        <details>
                          <summary>Translation</summary>
                          <p>{question.passage.translation}</p>
                        </details>
                      )}
                    </div>
                  )}
                  {question.audioScript && (
                    <div className="exam-review-audio">
                      <div className="exam-review-audio-head">
                        <Icon name="sound" size={17} />
                        <strong>Listening transcript</strong>
                        <button
                          className="text-link"
                          onClick={() => {
                            if (question.audioUrl) {
                              const audio = new Audio(question.audioUrl);
                              void audio.play();
                            } else {
                              void playJapaneseAudio(question.audioScript || "");
                            }
                          }}
                        >
                          Play again
                        </button>
                      </div>
                      <p lang="ja">{question.audioScript}</p>
                    </div>
                  )}
                  {question.imageUrl && (
                    <img
                      className="exam-question-image"
                      src={question.imageUrl}
                      alt="Question illustration"
                      loading="lazy"
                    />
                  )}
                  <p className="exam-review-prompt" lang="ja">
                    <RubyText text={question.prompt} mixed />
                  </p>
                  <div className="exam-review-options">
                    {question.options.map((option) => (
                      <div
                        key={option.index}
                        className={`exam-review-option ${
                          isCorrectOption(option.label) ? "correct" : ""
                        } ${isYourOption(option.label) ? "your-answer" : ""}`}
                      >
                        <span>{String.fromCharCode(65 + option.index)}</span>
                        <p>{option.label}</p>
                        <small>
                          {isCorrectOption(option.label) && "Correct answer"}
                          {isCorrectOption(option.label) && isYourOption(option.label)
                            ? " · your answer"
                            : isYourOption(option.label)
                              ? "Your answer"
                              : ""}
                        </small>
                      </div>
                    ))}
                  </div>
                  {question.questionType === "ordering" && (
                    <div className="exam-answer-compare">
                      <p>
                        <strong>Your order:</strong> {answerText(question.yourAnswer)}
                      </p>
                      <p>
                        <strong>Correct order:</strong>{" "}
                        {answerText(question.correctAnswer)}
                      </p>
                    </div>
                  )}
                  <div className="exam-explanation">
                    <p className="eyebrow">AUTHORED EXPLANATION</p>
                    <p>{question.explanation}</p>
                  </div>
                  <div className="exam-ai-block">
                    <div className="exam-ai-head">
                      <span>
                        <Icon name="grammar" size={17} /> AI examination tutor
                      </span>
                      <button
                        className="button secondary"
                        onClick={() => explain(question)}
                        disabled={aiLoading === question.questionId}
                      >
                        {aiLoading === question.questionId
                          ? "Thinking…"
                          : explanation
                            ? "Refresh AI explanation"
                            : "Explain this question with AI"}
                      </button>
                    </div>
                    {aiError && (
                      <p className="exam-error" role="alert">
                        {aiError}
                      </p>
                    )}
                    {explanation && (
                      <div className="exam-ai-explanation">
                        <p>{explanation.summary}</p>
                        <h4>Why the correct answer works</h4>
                        <p>{explanation.why_correct}</p>
                        {explanation.why_others.length > 0 && (
                          <>
                            <h4>Why the other options fail</h4>
                            <ul>
                              {explanation.why_others.map((item, index) => (
                                <li key={index}>{item}</li>
                              ))}
                            </ul>
                          </>
                        )}
                        {explanation.grammar && (
                          <>
                            <h4>Grammar / usage</h4>
                            <p>{explanation.grammar}</p>
                          </>
                        )}
                        {explanation.vocabulary.length > 0 && (
                          <>
                            <h4>Vocabulary</h4>
                            <ul>
                              {explanation.vocabulary.map((item, index) => (
                                <li key={index}>{item}</li>
                              ))}
                            </ul>
                          </>
                        )}
                        {explanation.example && (
                          <>
                            <h4>Example</h4>
                            <p lang="ja">{explanation.example}</p>
                          </>
                        )}
                        {explanation.next_step && (
                          <>
                            <h4>Next step</h4>
                            <p>{explanation.next_step}</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="exam-source-note">Source: {question.source}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="exam-panel exam-certificate">
        <div>
          <p className="eyebrow">SIMULATED REPORT</p>
          <h2>{result.certificate.title}</h2>
          <p>{result.certificate.disclaimer}</p>
          <p>
            {result.title} · {formatDate(result.submittedAt)} ·{" "}
            {result.totalScore}/{result.maxScore} ·{" "}
            {result.passed ? "Simulated pass" : "Not passed"}
          </p>
        </div>
        <button className="button secondary" onClick={() => window.print()}>
          Print / save as PDF
        </button>
      </section>

      <p className="exam-disclosure">
        <Icon name="target" size={15} /> This report is a practice record. It is
        not an official JLPT, JFT-Basic or SSW certificate and cannot be used as
        proof of qualification.
      </p>
    </div>
  );
}