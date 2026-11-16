import { useState, useMemo } from "react";
import type { Level } from "../data/curriculum";
import { LEVELS } from "../data/curriculum";
import {
  type LearnerProfile,
  SKILL_TYPES,
  SKILL_LABELS,
} from "../data/adaptive/learnerModel";
import {
  selectAdaptiveQuestion,
  evaluateAdaptiveAnswer,
  type AdaptiveQuestion,
  type AdaptiveEvaluationResult,
} from "../data/adaptive/adaptiveEngine";
import {
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnosticAssessment,
  type DiagnosticResult,
} from "../data/adaptive/diagnosticAssessment";
import {
  generateStudyPlan,
  GOAL_DETAILS,
  type LearningGoalType,
  type StudyPlan,
} from "../data/adaptive/learningPlanner";
import { getConceptConnectedMaterial, type ConnectedMaterial } from "../data/adaptive/contentGraph";
import { generateErrorAnalytics, type LearnerErrorRecord } from "../data/adaptive/errorTaxonomy";
import { Icon, SpeakButton } from "./StudyUI";
import "../adaptive.css";

interface AdaptiveHubProps {
  profile: LearnerProfile;
  onUpdateProfile: (profile: LearnerProfile) => void;
  onRecordStudy?: (module: "adaptive", id: string, level: Level, correct: boolean) => void;
  onNavigateToTutor?: (concept: string) => void;
}

export function AdaptiveHub({
  profile,
  onUpdateProfile,
  onRecordStudy,
  onNavigateToTutor,
}: AdaptiveHubProps) {
  const [activeTab, setActiveTab] = useState<"profile" | "practice" | "diagnostic" | "planner">("profile");

  // Adaptive Practice State
  const [currentQuestion, setCurrentQuestion] = useState<AdaptiveQuestion | null>(() =>
    selectAdaptiveQuestion(profile),
  );
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<AdaptiveEvaluationResult | null>(null);
  const [errorHistory, setErrorHistory] = useState<LearnerErrorRecord[]>([]);
  const [connectedMaterial, setConnectedMaterial] = useState<ConnectedMaterial | null>(null);

  // Diagnostic Assessment State
  const [diagAnswers, setDiagAnswers] = useState<Record<string, string>>({});
  const [diagStep, setDiagStep] = useState<number>(0);
  const [diagResult, setDiagResult] = useState<DiagnosticResult | null>(null);

  // Planner State
  const [selectedGoal, setSelectedGoal] = useState<LearningGoalType>("jlpt_n3");
  const [targetDate, setTargetDate] = useState<string>("2026-12-06");
  const plan: StudyPlan = useMemo(
    () => generateStudyPlan(profile, selectedGoal, targetDate),
    [profile, selectedGoal, targetDate],
  );

  // Analytics from recent errors
  const weaknessAnalytics = useMemo(
    () => generateErrorAnalytics(errorHistory, 30),
    [errorHistory],
  );

  // Next question handler
  function handleNextQuestion() {
    setSelectedOption(null);
    setLastResult(null);
    setConnectedMaterial(null);
    const nextQ = selectAdaptiveQuestion(profile);
    setCurrentQuestion(nextQ);
  }

  // Answer submit handler
  function handleSelectOption(option: string) {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(option);

    const result = evaluateAdaptiveAnswer(profile, currentQuestion, option);
    setLastResult(result);
    onUpdateProfile(result.updatedProfile);

    if (result.errorRecord) {
      setErrorHistory((prev) => [...prev, result.errorRecord!].slice(-50));
    }

    if (onRecordStudy) {
      onRecordStudy("adaptive", currentQuestion.id, currentQuestion.level, result.isCorrect);
    }

    // Load connected material from Content Graph
    const connected = getConceptConnectedMaterial(currentQuestion.conceptId);
    setConnectedMaterial(connected);
  }

  // Diagnostic submit handler
  function handleSelectDiagOption(questionId: string, answer: string) {
    const updated = { ...diagAnswers, [questionId]: answer };
    setDiagAnswers(updated);

    if (diagStep < DIAGNOSTIC_QUESTIONS.length - 1) {
      setDiagStep((prev) => prev + 1);
    } else {
      const evaluation = evaluateDiagnosticAssessment(updated);
      setDiagResult(evaluation);
      onUpdateProfile(evaluation.calibratedProfile);
    }
  }

  return (
    <div className="adaptive-container">
      {/* Header and Mode Selector */}
      <div className="adaptive-header">
        <div>
          <h1 className="adaptive-title">
            <Icon name="target" size={26} /> Adaptive Learning Hub
          </h1>
          <p className="adaptive-subtitle">
            Dynamic knowledge tracing, error taxonomy, and personalized Japanese learning.
          </p>
        </div>

        <nav className="adaptive-tabs" aria-label="Adaptive modes">
          <button
            className={`adaptive-tab ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            Learner Profile
          </button>
          <button
            className={`adaptive-tab ${activeTab === "practice" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("practice");
              if (!currentQuestion) handleNextQuestion();
            }}
          >
            Adaptive Practice
          </button>
          <button
            className={`adaptive-tab ${activeTab === "diagnostic" ? "active" : ""}`}
            onClick={() => setActiveTab("diagnostic")}
          >
            Diagnostic Check
          </button>
          <button
            className={`adaptive-tab ${activeTab === "planner" ? "active" : ""}`}
            onClick={() => setActiveTab("planner")}
          >
            Study Planner
          </button>
        </nav>
      </div>

      {/* 1. LEARNER PROFILE TAB */}
      {activeTab === "profile" && (
        <div className="practice-container">
          {/* Multidimensional Skill Matrix */}
          <div className="adaptive-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Multidimensional Ability Model</h2>
              <span className="skill-level-badge">Estimated Level: {profile.overallLevel} ({Math.round(profile.overallScore * 100)}%)</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem", margin: "0.25rem 0 1.25rem" }}>
              Unlike static course selection, your actual proficiency is modeled independently across all skills.
            </p>

            <div className="skill-matrix">
              {SKILL_TYPES.map((skill) => {
                const mastery = profile.skills[skill];
                const pct = Math.round(mastery.score * 100);
                return (
                  <div key={skill} className="skill-row">
                    <div className="skill-meta">
                      <span className="skill-name">
                        {SKILL_LABELS[skill]}
                        <span className="skill-level-badge">{mastery.level}</span>
                      </span>
                      <span className="skill-score">{pct}%</span>
                    </div>
                    <div className="skill-bar-track">
                      <div className="skill-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* JLPT Progress Ladder */}
          <div className="adaptive-card">
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>JLPT Level Progression</h2>
            <div className="jlpt-ladder">
              {(LEVELS as readonly Level[]).map((lvl: Level) => {
                const jlpt = profile.jlpt[lvl];
                const pct = Math.round(jlpt.mastery * 100);
                return (
                  <div key={lvl} className={`jlpt-step ${jlpt.status}`}>
                    <span className="jlpt-step-level">{lvl}</span>
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, margin: "0.2rem 0" }}>{pct}%</span>
                    <span className="jlpt-step-status">{jlpt.status.replace("_", " ")}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weakness & Error Taxonomy Diagnostics */}
          <div className="adaptive-card">
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Diagnostic Error Analytics</h2>
            <div className="weakness-banner">
              <h3 className="weakness-title">
                <Icon name="grammar" size={18} /> {weaknessAnalytics.summaryText}
              </h3>
              <p className="weakness-desc">
                Identified through Bayesian Knowledge Tracing across your recent practice sessions.
              </p>
            </div>

            {weaknessAnalytics.recommendedFocus.length > 0 && (
              <div style={{ marginTop: "1rem" }}>
                <strong style={{ fontSize: "0.9rem" }}>Recommended Focus Areas:</strong>
                <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.25rem", color: "var(--text)" }}>
                  {weaknessAnalytics.recommendedFocus.map((f, i) => (
                    <li key={i} style={{ marginBottom: "0.25rem" }}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Dynamic Actionable Recommendations */}
          <div className="adaptive-card">
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Recommended Next Activities</h2>
            <div className="recommendation-list">
              {profile.recommendations.map((rec) => (
                <div key={rec.id} className="recommendation-item">
                  <div className="recommendation-meta">
                    <h4>{rec.title}</h4>
                    <p>{rec.description}</p>
                  </div>
                  <button
                    className="button primary"
                    style={{ padding: "0.45rem 1rem", fontSize: "0.85rem" }}
                    onClick={() => {
                      setActiveTab("practice");
                      handleNextQuestion();
                    }}
                  >
                    Start ({rec.count})
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. ADAPTIVE PRACTICE TAB */}
      {activeTab === "practice" && currentQuestion && (
        <div className="practice-container">
          <div className="adaptive-card">
            {/* Meta bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="skill-level-badge">{currentQuestion.level}</span>
                <span className="skill-level-badge" style={{ background: "var(--surface-soft)", color: "var(--muted)" }}>
                  {SKILL_LABELS[currentQuestion.skill]}
                </span>
                <span className="bkt-badge">
                  Target: {currentQuestion.reasonForSelection.replace(/_/g, " ")}
                </span>
              </div>
              <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                Bayesian Mastery: <strong>{Math.round(currentQuestion.currentPL * 100)}%</strong>
              </span>
            </div>

            {/* Prompt */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem" }}>
              <h2 className="question-prompt" style={{ margin: 0 }}>{currentQuestion.prompt}</h2>
              {currentQuestion.audio && <SpeakButton text={currentQuestion.audio} />}
            </div>

            {currentQuestion.translation && (
              <p style={{ color: "var(--muted)", fontStyle: "italic", margin: "0.5rem 0 1rem" }}>
                {currentQuestion.translation}
              </p>
            )}

            {/* Options */}
            <div className="options-grid">
              {currentQuestion.options.map((option, idx) => {
                let btnClass = "option-btn";
                if (selectedOption !== null) {
                  if (option === currentQuestion.answer) btnClass += " correct";
                  else if (option === selectedOption) btnClass += " incorrect";
                }

                return (
                  <button
                    key={idx}
                    className={btnClass}
                    disabled={selectedOption !== null}
                    onClick={() => handleSelectOption(option)}
                  >
                    <span>{option}</span>
                    {selectedOption !== null && option === currentQuestion.answer && (
                      <Icon name="check" size={18} />
                    )}
                    {selectedOption === option && option !== currentQuestion.answer && (
                      <Icon name="close" size={18} />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Evaluation & Feedback */}
            {lastResult && (
              <div className={`feedback-card ${lastResult.isCorrect ? "correct" : "incorrect"}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
                    {lastResult.isCorrect ? "正解！ Correct!" : "不正解 Incorrect"}
                  </h3>
                  <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                    Mastery: {Math.round(lastResult.oldPL * 100)}% → {Math.round(lastResult.newPL * 100)}% ({lastResult.plDelta >= 0 ? `+${lastResult.plDelta * 100}%` : `${lastResult.plDelta * 100}%`})
                  </span>
                </div>

                <p style={{ margin: "0.5rem 0 0", lineHeight: 1.5 }}>
                  {lastResult.explanation}
                </p>

                {lastResult.errorRecord && (
                  <div style={{ marginTop: "0.75rem", fontSize: "0.85rem", color: "var(--error)" }}>
                    <strong>Error Classified:</strong> {lastResult.errorRecord.errorType.replace(/_/g, " ")} ({lastResult.errorRecord.severity} severity)
                  </div>
                )}

                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
                  <button className="button primary" onClick={handleNextQuestion}>
                    Next Question
                  </button>
                  {onNavigateToTutor && (
                    <button
                      className="button secondary"
                      onClick={() => onNavigateToTutor(currentQuestion.conceptTitle)}
                    >
                      Ask AI Tutor about this concept
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Content Graph Connected Material */}
            {connectedMaterial && (
              <div className="connected-material-box">
                <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem" }}>
                  Connected Curriculum Material: {connectedMaterial.concept.title}
                </h4>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--muted)" }}>
                  {connectedMaterial.concept.explanation}
                </p>

                {connectedMaterial.examples.length > 0 && (
                  <div style={{ marginTop: "0.75rem" }}>
                    <strong style={{ fontSize: "0.85rem" }}>Example Usage:</strong>
                    <div style={{ marginTop: "0.25rem", fontSize: "0.9rem" }}>
                      <span lang="ja" style={{ fontWeight: 600 }}>{connectedMaterial.examples[0].jp}</span>
                      <span style={{ color: "var(--muted)", marginLeft: "0.5rem" }}>— {connectedMaterial.examples[0].en}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. DIAGNOSTIC ASSESSMENT TAB */}
      {activeTab === "diagnostic" && (
        <div className="practice-container">
          <div className="adaptive-card">
            {!diagResult ? (
              <>
                <div className="diag-progress-bar">
                  <span>Question {diagStep + 1} of {DIAGNOSTIC_QUESTIONS.length}</span>
                  <span className="skill-level-badge">{DIAGNOSTIC_QUESTIONS[diagStep].level}</span>
                </div>

                <div className="skill-bar-track" style={{ marginBottom: "1.5rem" }}>
                  <div
                    className="skill-bar-fill"
                    style={{ width: `${((diagStep + 1) / DIAGNOSTIC_QUESTIONS.length) * 100}%` }}
                  />
                </div>

                <h2 className="question-prompt" style={{ marginTop: 0 }}>
                  {DIAGNOSTIC_QUESTIONS[diagStep].prompt}
                </h2>

                <div className="options-grid">
                  {DIAGNOSTIC_QUESTIONS[diagStep].options.map((option, i) => (
                    <button
                      key={i}
                      className="option-btn"
                      onClick={() => handleSelectDiagOption(DIAGNOSTIC_QUESTIONS[diagStep].id, option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div>
                <h2 style={{ margin: 0, fontSize: "1.3rem" }}>Diagnostic Assessment Complete!</h2>
                <p style={{ color: "var(--muted)", margin: "0.25rem 0 1rem" }}>
                  Your initial proficiency model has been calibrated based on your responses.
                </p>

                <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", margin: "1.5rem 0" }}>
                  <div style={{ background: "var(--surface-soft)", padding: "1rem 1.5rem", borderRadius: "0.75rem", textAlign: "center" }}>
                    <div style={{ fontSize: "2rem", fontWeight: 700, color: "var(--accent)" }}>
                      {diagResult.estimatedLevel}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>Calibrated Starting Level</div>
                  </div>

                  <div style={{ background: "var(--surface-soft)", padding: "1rem 1.5rem", borderRadius: "0.75rem", textAlign: "center" }}>
                    <div style={{ fontSize: "2rem", fontWeight: 700 }}>
                      {diagResult.score} / {diagResult.total}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>Accuracy ({diagResult.accuracy}%)</div>
                  </div>
                </div>

                <h3 style={{ fontSize: "1.05rem" }}>Skill Placement Breakdown:</h3>
                <div className="skill-matrix" style={{ marginTop: "0.75rem" }}>
                  {SKILL_TYPES.map((skill) => {
                    const breakdown = diagResult.skillBreakdown[skill];
                    return (
                      <div key={skill} className="skill-row">
                        <div className="skill-meta">
                          <span className="skill-name">
                            {SKILL_LABELS[skill]}
                            <span className="skill-level-badge">{breakdown.estimatedLevel}</span>
                          </span>
                          <span className="skill-score">{breakdown.correct}/{breakdown.total}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: "1.5rem" }}>
                  <button
                    className="button primary"
                    onClick={() => {
                      setActiveTab("practice");
                      handleNextQuestion();
                    }}
                  >
                    Start Adaptive Practice at {diagResult.estimatedLevel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. STUDY PLANNER TAB */}
      {activeTab === "planner" && (
        <div className="practice-container">
          <div className="adaptive-card">
            <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Personalized JLPT Study Planner</h2>
            <p style={{ color: "var(--muted)", margin: "0.25rem 0 1.25rem" }}>
              Define your Japanese learning objective and target timeline to receive an automated weekly study schedule.
            </p>

            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                  Goal Objective
                </label>
                <select
                  value={selectedGoal}
                  onChange={(e) => setSelectedGoal(e.target.value as LearningGoalType)}
                  style={{ padding: "0.5rem 1rem", borderRadius: "0.5rem", border: "1px solid var(--border)", background: "var(--surface)" }}
                >
                  {Object.entries(GOAL_DETAILS).map(([key, item]) => (
                    <option key={key} value={key}>{item.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                  Target Exam Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  style={{ padding: "0.45rem 0.85rem", borderRadius: "0.5rem", border: "1px solid var(--border)", background: "var(--surface)" }}
                />
              </div>

              <div style={{ alignSelf: "flex-end" }}>
                <span className="skill-level-badge" style={{ padding: "0.6rem 1rem", fontSize: "0.9rem" }}>
                  {plan.daysRemaining} days remaining
                </span>
              </div>
            </div>

            {/* Gap Analysis */}
            <h3 style={{ fontSize: "1.1rem", margin: "1.5rem 0 0.5rem" }}>Proficiency Gap Analysis</h3>
            <div className="skill-matrix">
              {plan.gaps.map((gap) => (
                <div key={gap.skill} className="skill-row">
                  <div className="skill-meta">
                    <span className="skill-name">
                      {SKILL_LABELS[gap.skill]}
                      {gap.status === "critical_gap" && (
                        <span style={{ fontSize: "0.75rem", color: "var(--error)", fontWeight: 700 }}>
                          (Critical Gap: +{Math.round(gap.gap * 100)}%)
                        </span>
                      )}
                    </span>
                    <span className="skill-score">
                      Current: {Math.round(gap.currentScore * 100)}% / Target: {Math.round(gap.targetScore * 100)}%
                    </span>
                  </div>
                  <div className="skill-bar-track">
                    <div
                      className="skill-bar-fill"
                      style={{
                        width: `${Math.round(gap.currentScore * 100)}%`,
                        background: gap.status === "critical_gap" ? "var(--error)" : undefined,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Weekly Schedule */}
            <h3 style={{ fontSize: "1.1rem", margin: "2rem 0 0.75rem" }}>Recommended Weekly Schedule</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
              {plan.weeklySchedule.map((day, idx) => (
                <div key={idx} style={{ background: "var(--surface-soft)", padding: "1rem", borderRadius: "0.75rem", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "var(--text)" }}>{day.dayName}</strong>
                    <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{day.estimatedMinutes} mins</span>
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "var(--accent)", fontWeight: 600, margin: "0.25rem 0 0.75rem" }}>
                    {day.focus}
                  </div>
                  {day.tasks.map((task, tIdx) => (
                    <div key={tIdx} style={{ fontSize: "0.85rem", marginBottom: "0.4rem" }}>
                      • <strong>{task.title}:</strong> {task.description}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
