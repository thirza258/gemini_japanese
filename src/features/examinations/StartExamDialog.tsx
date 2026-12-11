import { useMemo, useState } from "react";
import type { ExamBlueprint, ExamMode, ModeInfo } from "./types";
import { Icon } from "../../components/StudyUI";

export function StartExamDialog({
  blueprint,
  modes,
  defaultMode = "full-mock",
  initialSectionId,
  initialTopic,
  onClose,
  onStart,
}: {
  blueprint: ExamBlueprint;
  modes: Record<ExamMode, ModeInfo>;
  defaultMode?: ExamMode;
  initialSectionId?: string;
  initialTopic?: string;
  onClose: () => void;
  onStart: (
    mode: ExamMode,
    options: { sectionId?: string; topic?: string },
  ) => Promise<void> | void;
}) {
  const availableModes = (blueprint.config.modes || [
    "full-mock",
    "section-practice",
    "topic-practice",
    "timed-practice",
    "untimed-practice",
    "adaptive",
    "diagnostic",
    "review",
  ]) as ExamMode[];
  const initial = availableModes.includes(defaultMode)
    ? defaultMode
    : availableModes[0];
  const [mode, setMode] = useState<ExamMode>(initial);
  const [sectionId, setSectionId] = useState(
    initialSectionId || blueprint.sections[0]?.id || "",
  );
  const [topic, setTopic] = useState(
    initialTopic || blueprint.topics[0]?.topic || "",
  );
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const info = modes[mode];
  const topics = useMemo(() => {
    const seen = new Map<string, { topic: string; count: number }>();
    for (const item of blueprint.topics) {
      const current = seen.get(item.topic) || { topic: item.topic, count: 0 };
      current.count += item.count;
      seen.set(item.topic, current);
    }
    return [...seen.values()].sort(
      (a, b) => b.count - a.count || a.topic.localeCompare(b.topic),
    );
  }, [blueprint.topics]);

  async function start() {
    setStarting(true);
    setError("");
    try {
      await onStart(mode, {
        sectionId: info?.requiresSection ? sectionId : undefined,
        topic: info?.requiresTopic ? topic : undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The examination could not start.",
      );
      setStarting(false);
    }
  }

  return (
    <div className="exam-dialog-backdrop" role="presentation">
      <section
        className="exam-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-exam-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <button
          className="exam-dialog-close icon-button"
          onClick={onClose}
          aria-label="Close"
        >
          <Icon name="close" size={18} />
        </button>
        <p className="eyebrow">START EXAMINATION</p>
        <h2 id="start-exam-title">{blueprint.title}</h2>
        <p className="exam-dialog-description">{blueprint.description}</p>
        <div className="exam-dialog-facts">
          <span>
            <Icon name="clock" size={16} /> {blueprint.durationMinutes} min
          </span>
          <span>
            <Icon name="target" size={16} /> {blueprint.scoring.passMark}/
            {blueprint.scoring.totalMax} pass
          </span>
          <span>
            <Icon name="cards" size={16} /> {blueprint.questionCount} bank items
          </span>
        </div>

        <fieldset className="exam-mode-fieldset">
          <legend>Choose a mode</legend>
          <div className="exam-mode-grid">
            {availableModes.map((item) => {
              const modeInfo = modes[item];
              if (!modeInfo) return null;
              return (
                <label
                  key={item}
                  className={`exam-mode-option ${mode === item ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="exam-mode"
                    value={item}
                    checked={mode === item}
                    onChange={() => setMode(item)}
                  />
                  <span>
                    <strong>{modeInfo.label}</strong>
                    <small>{modeInfo.description}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {info?.requiresSection && (
          <label className="exam-field">
            <span>Section</span>
            <select
              value={sectionId}
              onChange={(event) => setSectionId(event.target.value)}
            >
              {blueprint.sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.title} ·{" "}
                  {section.durationMinutes
                    ? `${section.durationMinutes} min`
                    : "no official section limit"}
                </option>
              ))}
            </select>
          </label>
        )}
        {info?.requiresTopic && (
          <label className="exam-field">
            <span>Topic</span>
            <select
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
            >
              {topics.map((item) => (
                <option key={item.topic} value={item.topic}>
                  {item.topic.replace(/-/g, " ")} · {item.count} questions
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="exam-dialog-notice" role="note">
          <Icon name="target" size={17} />
          <p>
            {info?.timed
              ? "The server keeps the official timer. Refreshing or losing connection will not stop it."
              : "This mode is untimed. Answers still save automatically."}{" "}
            Scores are simulated practice results, not official certifications.
          </p>
        </div>
        {error && (
          <p className="exam-error" role="alert">
            {error}
          </p>
        )}
        <div className="exam-dialog-actions">
          <button className="button secondary" onClick={onClose} disabled={starting}>
            Cancel
          </button>
          <button className="button primary" onClick={start} disabled={starting}>
            {starting ? "Preparing…" : "Start examination"}
            <Icon name="arrow" size={17} />
          </button>
        </div>
      </section>
    </div>
  );
}