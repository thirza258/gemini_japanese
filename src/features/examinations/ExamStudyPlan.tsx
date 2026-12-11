import { useEffect, useMemo, useState } from "react";
import { Icon, PageHeading } from "../../components/StudyUI";
import { examApi } from "./examApi";
import type { Catalog, ExamBlueprint, StudyPlan } from "./types";

function isoToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function isoInDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function formatDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatMonthDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });
}

export function ExamStudyPlan({
  catalog,
  signedIn,
  onOpenAccount,
  onChoose,
  onNavigateExam,
}: {
  catalog: Catalog;
  signedIn: boolean;
  onOpenAccount: () => void;
  onChoose: (
    blueprint: ExamBlueprint,
    mode?: string,
    options?: { sectionId?: string; topic?: string },
  ) => void;
  onNavigateExam: (view: string, id?: string) => void;
}) {
  const blueprints = useMemo(
    () => Object.values(catalog.blueprints).flat(),
    [catalog.blueprints],
  );
  const [blueprintId, setBlueprintId] = useState(
    catalog.blueprints.jlpt.find((blueprint) => blueprint.level === "N3")?.id ||
      blueprints[0]?.id ||
      "",
  );
  const [targetDate, setTargetDate] = useState(isoInDays(60));
  const [minutesPerDay, setMinutesPerDay] = useState(60);
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [visibleDays, setVisibleDays] = useState(14);

  useEffect(() => {
    if (!signedIn) {
      setFetching(false);
      return;
    }
    let cancelled = false;
    examApi
      .getStudyPlan()
      .then(({ plan: value }) => {
        if (cancelled) return;
        setPlan(value);
        if (value) {
          setBlueprintId(value.blueprintId);
          setTargetDate(value.targetDate);
          setMinutesPerDay(value.minutesPerDay);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  const selectedBlueprint = blueprints.find(
    (blueprint) => blueprint.id === blueprintId,
  );
  const blueprintFor = (id: string) =>
    blueprints.find((blueprint) => blueprint.id === id);

  async function generate() {
    if (!blueprintId) return;
    setLoading(true);
    setError("");
    try {
      const response = await examApi.generateStudyPlan(
        blueprintId,
        targetDate,
        minutesPerDay,
      );
      setPlan(response.plan);
      setVisibleDays(14);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The study plan could not be generated.",
      );
    } finally {
      setLoading(false);
    }
  }

  const today = isoToday();
  const nextSession = plan?.days.find((day) => day.date >= today);
  const firstTask = nextSession?.tasks[0];
  const firstTaskBlueprint = firstTask?.blueprintId
    ? blueprintFor(firstTask.blueprintId)
    : selectedBlueprint;

  if (!signedIn) {
    return (
      <div className="exam-center">
        <PageHeading
          eyebrow="PERSONALISED STUDY PLAN"
          title="A schedule built from your actual evidence."
          description="Choose a target examination and date. The planner adapts to your recorded weak topics, section accuracy and available study time."
        />
        <section className="exam-signin-panel">
          <div>
            <p className="eyebrow">ACCOUNT REQUIRED</p>
            <h2>Plans are stored with your account.</h2>
            <p>Sign in to generate and return to a preparation schedule.</p>
          </div>
          <button className="button primary" onClick={onOpenAccount}>
            Sign in <Icon name="arrow" size={17} />
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="PERSONALISED STUDY PLAN"
        title="A schedule built from your actual evidence."
        description="The plan is generated deterministically from recorded readiness and weak topics. It adapts when you regenerate after new results."
      >
        <button className="button secondary" onClick={() => onNavigateExam("analytics")}>
          View analytics
        </button>
      </PageHeading>

      <section className="exam-panel exam-plan-form">
        <div className="exam-panel-heading">
          <div>
            <p className="eyebrow">PLANNER</p>
            <h2>Set your target</h2>
          </div>
          {plan && (
            <span className="exam-note">
              Last generated{" "}
              {formatMonthDay(
                new Date(plan.createdAt).toISOString().slice(0, 10),
              )}
            </span>
          )}
        </div>
        <div className="exam-plan-controls">
          <label className="exam-field">
            <span>Target examination</span>
            <select
              value={blueprintId}
              onChange={(event) => setBlueprintId(event.target.value)}
            >
              <optgroup label="JLPT">
                {catalog.blueprints.jlpt.map((blueprint) => (
                  <option key={blueprint.id} value={blueprint.id}>
                    {blueprint.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="JFT-Basic">
                {catalog.blueprints.jft.map((blueprint) => (
                  <option key={blueprint.id} value={blueprint.id}>
                    {blueprint.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="SSW">
                {catalog.blueprints.ssw.map((blueprint) => (
                  <option key={blueprint.id} value={blueprint.id}>
                    {blueprint.title}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="exam-field">
            <span>Target date</span>
            <input
              type="date"
              min={today}
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </label>
          <label className="exam-field">
            <span>Minutes per day</span>
            <input
              type="number"
              min={15}
              max={240}
              step={15}
              value={minutesPerDay}
              onChange={(event) => setMinutesPerDay(Number(event.target.value))}
            />
          </label>
          <button className="button primary" onClick={generate} disabled={loading}>
            {loading ? "Building…" : plan ? "Regenerate plan" : "Build my plan"}
            <Icon name="arrow" size={16} />
          </button>
        </div>
        {selectedBlueprint && (
          <p className="exam-note">
            {selectedBlueprint.title} · {selectedBlueprint.durationMinutes} min
            full mock · pass mark {selectedBlueprint.scoring.passMark}/
            {selectedBlueprint.scoring.totalMax}
          </p>
        )}
        {error && (
          <p className="exam-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {fetching ? (
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Loading your plan…
        </div>
      ) : plan ? (
        <>
          <section className="exam-plan-overview">
            <div>
              <p className="eyebrow">YOUR PLAN</p>
              <h2>{plan.blueprintTitle}</h2>
              <p>
                {plan.summary.totalDays} days · {plan.minutesPerDay} minutes per
                day · target {formatDay(plan.targetDate)}
              </p>
              <p className="exam-note">{plan.summary.basis}</p>
            </div>
            <div className="exam-plan-stats">
              <div>
                <strong>{plan.days.length}</strong>
                <span>study days</span>
              </div>
              <div>
                <strong>{plan.summary.weakTopics.length}</strong>
                <span>weak topics targeted</span>
              </div>
              <div>
                <strong>{plan.summary.weakSections.length}</strong>
                <span>weak sections</span>
              </div>
            </div>
            {nextSession && firstTask && firstTaskBlueprint && (
              <div className="exam-plan-next">
                <div>
                  <p className="eyebrow">NEXT SESSION · {formatDay(nextSession.date)}</p>
                  <strong>{firstTask.label}</strong>
                  <small>{firstTask.minutes} minutes</small>
                </div>
                <button
                  className="button primary"
                  onClick={() =>
                    onChoose(firstTaskBlueprint, firstTask.mode || "full-mock", {
                      sectionId: firstTask.sectionId,
                      topic: firstTask.topic,
                    })
                  }
                >
                  Start next session <Icon name="arrow" size={16} />
                </button>
              </div>
            )}
          </section>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">SCHEDULE</p>
                <h2>Your preparation calendar</h2>
              </div>
              <button className="text-link" onClick={() => window.print()}>
                Print plan
              </button>
            </div>
            <div className="exam-plan-phases">
              {plan.summary.phases.map((phase) => (
                <span key={phase.key}>{phase.label}</span>
              ))}
            </div>
            <div className="exam-plan-days">
              {plan.days.slice(0, visibleDays).map((day) => (
                <article
                  className={`exam-plan-day ${day.date === today ? "today" : ""}`}
                  key={day.date}
                >
                  <div className="exam-plan-date">
                    <strong>{formatDay(day.date)}</strong>
                    <span>{day.phaseLabel}</span>
                    {day.date === today && <em>Today</em>}
                  </div>
                  <div className="exam-plan-tasks">
                    {day.tasks.map((task, index) => {
                      const taskBlueprint = task.blueprintId
                        ? blueprintFor(task.blueprintId)
                        : selectedBlueprint;
                      return (
                        <div className="exam-plan-task" key={`${day.date}-${index}`}>
                          <span className={`exam-task-icon ${task.type}`}>
                            <Icon
                              name={
                                task.type === "review"
                                  ? "refresh"
                                  : task.type === "full-mock"
                                    ? "clock"
                                    : task.type === "diagnostic"
                                      ? "target"
                                      : "book"
                              }
                              size={15}
                            />
                          </span>
                          <div>
                            <strong>{task.label}</strong>
                            <small>
                              {task.minutes} min · {task.type.replace(/-/g, " ")}
                              {task.topic ? ` · ${task.topic.replace(/-/g, " ")}` : ""}
                            </small>
                          </div>
                          {taskBlueprint && task.mode && (
                            <button
                              className="text-link"
                              onClick={() =>
                                onChoose(taskBlueprint, task.mode, {
                                  sectionId: task.sectionId,
                                  topic: task.topic,
                                })
                              }
                            >
                              Start
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
            {visibleDays < plan.days.length && (
              <button
                className="button secondary exam-show-more"
                onClick={() => setVisibleDays((value) => value + 14)}
              >
                Show next 14 days
              </button>
            )}
          </section>
        </>
      ) : (
        <section className="exam-panel exam-empty-state">
          <span className="exam-empty-icon">
            <Icon name="clock" size={26} />
          </span>
          <h2>No plan yet.</h2>
          <p>Choose a target and generate a schedule from your current evidence.</p>
        </section>
      )}

      <p className="exam-disclosure">
        <Icon name="target" size={15} /> Plans are study suggestions generated
        from recorded practice. They do not guarantee an official examination
        outcome.
      </p>
    </div>
  );
}