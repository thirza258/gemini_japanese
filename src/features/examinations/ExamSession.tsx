import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon, RubyText } from "../../components/StudyUI";
import { playJapaneseAudio, stopJapaneseAudio } from "../../utils/speech";
import { examApi } from "./examApi";
import type { Answer, Attempt, AttemptQuestion } from "./types";

interface Props {
  attemptId: string;
  onResult: (attemptId: string) => void;
  onExit: () => void;
}

interface PendingAnswer {
  questionId: string;
  answer: Answer;
  flagged?: boolean;
  timeSpentMs: number;
  seq: number;
}

interface CheckFeedback {
  correct: boolean;
  correctAnswer: string | string[];
  explanation: string;
  yourAnswer: string | string[] | null;
}

function formatClock(seconds: number | null) {
  if (seconds === null) return "Untimed";
  const clamped = Math.max(0, seconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const rest = clamped % 60;
  if (hours > 0)
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function answerText(answer: string | string[] | null | undefined) {
  if (!answer) return "No answer";
  return Array.isArray(answer) ? answer.join(" ") : answer;
}

function ListeningPlayer({
  question,
  plays,
  maxPlays,
  rate,
  onPlayed,
}: {
  question: AttemptQuestion;
  plays: number;
  maxPlays: number;
  rate: number;
  onPlayed: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    [],
  );
  const available = Boolean(question.audioScript || question.audioUrl);
  const remaining = maxPlays - plays;
  const disabled = !available || playing || remaining <= 0;

  async function play() {
    if (disabled) return;
    setPlaying(true);
    onPlayed();
    try {
      if (question.audioUrl && audioRef.current) {
        audioRef.current.currentTime = 0;
        await audioRef.current.play();
      } else if (question.audioScript) {
        await playJapaneseAudio(question.audioScript, rate);
      }
    } catch {
      /* The play is still counted; the user can see the audio control failed. */
    } finally {
      setPlaying(false);
    }
  }

  return (
    <div className="exam-audio-player">
      {question.audioUrl && (
        <audio
          ref={audioRef}
          src={question.audioUrl}
          onEnded={() => setPlaying(false)}
          preload="auto"
        />
      )}
      <button
        type="button"
        className="exam-audio-button"
        onClick={play}
        disabled={disabled}
      >
        <Icon name="sound" size={19} />
        <span>
          {playing
            ? "Playing…"
            : remaining <= 0
              ? "No plays remaining"
              : "Play listening audio"}
        </span>
      </button>
      <div className="exam-audio-meta">
        <span>
          {remaining <= 0
            ? "Playback finished"
            : `${remaining} play${remaining === 1 ? "" : "s"} remaining`}
        </span>
        <span>
          {question.audioUrl
            ? "Reviewed recording"
            : "Synthesized Japanese audio"}
        </span>
      </div>
      <p className="exam-audio-note">
        The transcript stays hidden until you submit. Use headphones if you can.
      </p>
    </div>
  );
}

function QuestionBody({
  question,
  answer,
  ordering,
  onChoose,
  onOrder,
  onClearOrder,
  disabled,
  feedback,
}: {
  question: AttemptQuestion;
  answer: Answer | undefined;
  ordering: number[];
  onChoose: (index: number) => void;
  onOrder: (index: number) => void;
  onClearOrder: () => void;
  disabled: boolean;
  feedback: CheckFeedback | null;
}) {
  if (question.questionType === "ordering") {
    const selectedLabels = ordering
      .map((index) => question.options[index]?.label)
      .filter(Boolean);
    return (
      <div className="exam-ordering">
        <p className="exam-ordering-help">
          Tap the fragments in the correct order. Tap a selected fragment to
          remove it.
        </p>
        <div className="exam-order-sequence" aria-live="polite">
          {selectedLabels.length === 0 ? (
            <span className="exam-order-empty">Your sentence will appear here.</span>
          ) : (
            selectedLabels.map((label, index) => (
              <span key={`${label}-${index}`} className="exam-order-chip">
                <small>{index + 1}</small>
                <RubyText text={label} />
              </span>
            ))
          )}
        </div>
        <div className="exam-order-options">
          {question.options.map((option) => {
            const position = ordering.indexOf(option.index);
            return (
              <button
                key={option.index}
                type="button"
                className={`exam-order-fragment ${position >= 0 ? "selected" : ""}`}
                onClick={() => onOrder(option.index)}
                disabled={disabled}
              >
                {position >= 0 && <span className="exam-order-number">{position + 1}</span>}
                <RubyText text={option.label} />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="text-link exam-clear-order"
          onClick={onClearOrder}
          disabled={disabled || ordering.length === 0}
        >
          Clear order
        </button>
        {feedback && (
          <div
            className={`exam-check ${feedback.correct ? "correct" : "incorrect"}`}
            role="status"
          >
            <strong>{feedback.correct ? "Correct" : "Not quite"}</strong>
            <p>{feedback.explanation}</p>
            {!feedback.correct && (
              <p>
                Correct order: <strong>{answerText(feedback.correctAnswer)}</strong>
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="exam-options" role="radiogroup" aria-label="Answer options">
      {question.options.map((option) => {
        const selected = answer?.optionIndex === option.index;
        const isCorrectOption =
          feedback &&
          (Array.isArray(feedback.correctAnswer)
            ? feedback.correctAnswer.includes(option.label)
            : feedback.correctAnswer === option.label);
        return (
          <button
            key={option.index}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`exam-option ${selected ? "selected" : ""} ${
              feedback && isCorrectOption ? "correct" : ""
            } ${feedback && selected && !feedback.correct ? "incorrect" : ""}`}
            onClick={() => onChoose(option.index)}
            disabled={disabled}
          >
            <span className="exam-option-letter">
              {String.fromCharCode(65 + option.index)}
            </span>
            <RubyText text={option.label} />
            {selected && <Icon name="check" size={17} />}
          </button>
        );
      })}
      {feedback && (
        <div
          className={`exam-check ${feedback.correct ? "correct" : "incorrect"}`}
          role="status"
        >
          <strong>
            {feedback.correct ? "Correct" : "Not quite"} · Correct answer:{" "}
            {answerText(feedback.correctAnswer)}
          </strong>
          <p>{feedback.explanation}</p>
        </div>
      )}
    </div>
  );
}

export function ExamSession({ attemptId, onResult, onExit }: Props) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer | undefined>>({});
  const [orderSelections, setOrderSelections] = useState<Record<string, number[]>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, CheckFeedback>>({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [showPalette, setShowPalette] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expiryRetry, setExpiryRetry] = useState(0);
  const [completingSection, setCompletingSection] = useState(false);
  const pendingRef = useRef(new Map<string, PendingAnswer>());
  const flushingRef = useRef<Promise<void> | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const seqRef = useRef(0);
  const questionEnteredAt = useRef(Date.now());
  const initializedRef = useRef(false);
  const autoSubmitRef = useRef(false);
  const serverOffsetRef = useRef(0);
  const answersRef = useRef<Record<string, Answer | undefined>>({});
  answersRef.current = answers;

  const applyAttempt = useCallback(
    (next: Attempt) => {
      setAttempt(next);
      serverOffsetRef.current = next.serverNow - Date.now();
      setRemaining(next.remainingSeconds);
      if (next.resultAvailable) onResult(next.id);
    },
    [onResult],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    examApi
      .getAttempt(attemptId)
      .then(({ attempt: next }) => {
        if (cancelled) return;
        if (next.resultAvailable) {
          onResult(next.id);
          return;
        }
        applyAttempt(next);
        if (!initializedRef.current) {
          const initial: Record<string, Answer | undefined> = {};
          const initialFlags = new Set<string>();
          const initialOrders: Record<string, number[]> = {};
          for (const question of next.questions) {
            if (question.answer) {
              initial[question.questionId] = question.answer;
              if (question.questionType === "ordering" && question.answer.order) {
                initialOrders[question.questionId] = question.answer.order;
              }
            }
            if (question.flagged) initialFlags.add(question.questionId);
          }
          setAnswers(initial);
          setFlags(initialFlags);
          setOrderSelections(initialOrders);
          const firstUnanswered = next.questions.findIndex(
            (question) => !initial[question.questionId],
          );
          setIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
          initializedRef.current = true;
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "The attempt could not load.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyAttempt, attemptId, onResult]);

  const flushPending = useCallback(() => {
    if (flushingRef.current) return flushingRef.current;
    const promise = (async () => {
      while (pendingRef.current.size) {
        const batch = [...pendingRef.current.values()];
        setSaveState("saving");
        try {
          await examApi.saveAnswers(
            attemptId,
            batch.map((entry) => ({
              questionId: entry.questionId,
              answer: entry.answer,
              flagged: entry.flagged,
              timeSpentMs: entry.timeSpentMs,
            })),
          );
          for (const entry of batch) {
            const current = pendingRef.current.get(entry.questionId);
            if (current?.seq === entry.seq)
              pendingRef.current.delete(entry.questionId);
          }
          setSaveState(pendingRef.current.size ? "saving" : "saved");
          setError("");
        } catch (err) {
          setSaveState("error");
          setError(
            err instanceof Error
              ? `${err.message} Your answer is still held locally and will retry.`
              : "The connection was interrupted. Answers will retry.",
          );
          if (retryTimerRef.current === null) {
            retryTimerRef.current = window.setTimeout(() => {
              retryTimerRef.current = null;
              void flushPending();
            }, 5000);
          }
          break;
        }
      }
    })();
    flushingRef.current = promise.finally(() => {
      flushingRef.current = null;
    });
    return flushingRef.current;
  }, [attemptId]);

  const queueAnswer = useCallback(
    (questionId: string, answer: Answer, flagged?: boolean) => {
      setAnswers((previous) => ({ ...previous, [questionId]: answer }));
      setFeedback((previous) => {
        if (!previous[questionId]) return previous;
        const next = { ...previous };
        delete next[questionId];
        return next;
      });
      const elapsed = Math.max(
        0,
        Math.min(3_600_000, Date.now() - questionEnteredAt.current),
      );
      seqRef.current += 1;
      pendingRef.current.set(questionId, {
        questionId,
        answer,
        flagged,
        timeSpentMs: elapsed,
        seq: seqRef.current,
      });
      void flushPending();
    },
    [flushPending],
  );

  const queueFlag = useCallback(
    (questionId: string, flagged: boolean) => {
      setFlags((previous) => {
        const next = new Set(previous);
        if (flagged) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
      const answer = answersRef.current[questionId];
      if (answer) {
        const existing = pendingRef.current.get(questionId);
        seqRef.current += 1;
        pendingRef.current.set(questionId, {
          questionId,
          answer,
          flagged,
          timeSpentMs: existing?.timeSpentMs || 0,
          seq: seqRef.current,
        });
        void flushPending();
      } else {
        void examApi
          .setFlag(attemptId, questionId, flagged)
          .catch(() =>
            setError("The flag could not be saved yet. It will remain visible in this session."),
          );
      }
    },
    [attemptId, flushPending],
  );

  const checkQuestion = useCallback(
    async (questionId: string) => {
      try {
        const result = await examApi.checkQuestion(attemptId, questionId);
        setFeedback((previous) => ({ ...previous, [questionId]: result }));
      } catch {
        /* Immediate feedback is optional; the answer is still saved. */
      }
    },
    [attemptId],
  );

  function chooseMcq(question: AttemptQuestion, optionIndex: number) {
    const alreadyLocked = Boolean(feedback[question.questionId]);
    if (alreadyLocked) return;
    queueAnswer(question.questionId, { optionIndex });
    if (attempt?.feedback === "immediate") {
      void flushPending().then(() => checkQuestion(question.questionId));
    }
  }

  function chooseOrderFragment(question: AttemptQuestion, optionIndex: number) {
    if (feedback[question.questionId]) return;
    const current =
      orderSelections[question.questionId] ||
      answers[question.questionId]?.order ||
      [];
    let next: number[];
    if (current.includes(optionIndex)) {
      next = current.filter((item) => item !== optionIndex);
    } else {
      next = [...current, optionIndex];
    }
    setOrderSelections((previous) => ({
      ...previous,
      [question.questionId]: next,
    }));
    if (next.length === question.options.length) {
      queueAnswer(question.questionId, { order: next });
      if (attempt?.feedback === "immediate") {
        void flushPending().then(() => checkQuestion(question.questionId));
      }
    }
  }

  function clearOrder(question: AttemptQuestion) {
    setOrderSelections((previous) => ({ ...previous, [question.questionId]: [] }));
  }

  const questions = useMemo(
    () => (attempt ? [...attempt.questions].sort((a, b) => a.orderIndex - b.orderIndex) : []),
    [attempt],
  );
  const currentQuestion = questions[index] || null;
  const answeredCount = Object.values(answers).filter(Boolean).length;
  const flaggedCount = flags.size;
  const pendingCount = pendingRef.current.size;
  const currentSectionState = currentQuestion
    ? attempt?.sections.find((section) => section.id === currentQuestion.sectionId)
    : null;

  useEffect(() => {
    questionEnteredAt.current = Date.now();
    stopJapaneseAudio();
  }, [index]);

  useEffect(() => {
    if (!attempt?.strictSections || !attempt.currentSectionId) return;
    const current = questions[index];
    if (current && current.sectionId !== attempt.currentSectionId) {
      const first = questions.findIndex(
        (question) => question.sectionId === attempt.currentSectionId,
      );
      if (first >= 0) setIndex(first);
    }
  }, [attempt?.currentSectionId, attempt?.strictSections, index, questions]);

  useEffect(() => {
    const nextRecording = questions
      .slice(index + 1)
      .find((question) => question.audioUrl);
    if (!nextRecording?.audioUrl) return;
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = nextRecording.audioUrl;
  }, [index, questions]);

  useEffect(() => {
    if (!attempt || attempt.deadline === null) {
      setRemaining(attempt?.remainingSeconds ?? null);
      return;
    }
    const deadline = attempt.deadline;
    const tick = () => {
      setRemaining(
        Math.max(0, Math.ceil((deadline - (Date.now() + serverOffsetRef.current)) / 1000)),
      );
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [attempt?.deadline, attempt?.remainingSeconds, attempt?.id, attempt]);

  // Refresh authoritative state while the examination is open.
  useEffect(() => {
    if (!attempt || attempt.status !== "active") return;
    let cancelled = false;
    const refresh = async () => {
      try {
        const { attempt: next } = await examApi.getAttempt(attemptId);
        if (cancelled) return;
        if (next.resultAvailable) {
          onResult(next.id);
          return;
        }
        serverOffsetRef.current = next.serverNow - Date.now();
        setAttempt((previous) =>
          previous
            ? {
                ...previous,
                sections: next.sections,
                currentSectionId: next.currentSectionId,
                currentSectionIndex: next.currentSectionIndex,
                deadline: next.deadline,
                remainingSeconds: next.remainingSeconds,
                status: next.status,
              }
            : next,
        );
        setRemaining(next.remainingSeconds);
      } catch {
        /* Keep the local attempt visible. Autosave retries separately. */
      }
    };
    const timer = window.setInterval(refresh, 20_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [attempt, attemptId, onResult]);

  // Expiry is authoritative on the server; this is the client wake-up.
  useEffect(() => {
    if (remaining !== 0 || !attempt || attempt.status !== "active" || autoSubmitRef.current)
      return;
    autoSubmitRef.current = true;
    void (async () => {
      await flushPending();
      for (let attemptNumber = 0; attemptNumber < 3; attemptNumber += 1) {
        try {
          const { attempt: next } = await examApi.getAttempt(attemptId);
          if (next.resultAvailable) {
            onResult(next.id);
            return;
          }
          // A strict examination may have simply advanced to the next section.
          applyAttempt(next);
          autoSubmitRef.current = false;
          if (next.remainingSeconds === 0) {
            setError(
              "The server has not finalised this section yet. Retrying automatically.",
            );
            window.setTimeout(() => {
              autoSubmitRef.current = false;
              setExpiryRetry((value) => value + 1);
            }, 3000);
          } else {
            setError("");
          }
          return;
        } catch {
          await new Promise((resolve) => window.setTimeout(resolve, 2000));
        }
      }
      autoSubmitRef.current = false;
      setError(
        "Time has expired, but the server could not be reached. Your saved answers remain on the server; retry or refresh the page.",
      );
    })();
  }, [applyAttempt, attempt, attemptId, expiryRetry, flushPending, onResult, remaining]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (
        attempt?.status !== "active" ||
        (pendingRef.current.size === 0 && attempt?.feedback !== "after-submit")
      )
        return;
      event.preventDefault();
      event.returnValue = "";
    };
    const interceptNavigation = (event: MouseEvent) => {
      if (attempt?.status !== "active") return;
      const target = event.target as HTMLElement | null;
      const link = target?.closest?.('a[href^="#"]');
      if (!link) return;
      if (link.getAttribute("href") === `#exams/attempt/${attemptId}`) return;
      const leave = window.confirm(
        attempt?.deadline
          ? "Your examination is still active. It is saved on the server, but leaving the examination screen will not pause the timer. Leave now?"
          : "Your examination is still active. It is saved on the server, and this mode is untimed. Leave now?",
      );
      if (!leave) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const flush = () => {
      if (pendingRef.current.size) void flushPending();
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", interceptNavigation, true);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", interceptNavigation, true);
      document.removeEventListener("visibilitychange", visibility);
      stopJapaneseAudio();
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [attempt?.deadline, attempt?.feedback, attempt?.status, attemptId, flushPending]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable
      )
        return;
      if (event.key === "ArrowRight" && index < questions.length - 1) {
        setIndex(index + 1);
      } else if (event.key === "ArrowLeft" && index > 0) {
        setIndex(index - 1);
      } else if (event.key.toLowerCase() === "f" && currentQuestion) {
        queueFlag(currentQuestion.questionId, !flags.has(currentQuestion.questionId));
      } else if (
        currentQuestion &&
        currentQuestion.questionType === "mcq" &&
        /^[1-4]$/.test(event.key)
      ) {
        const optionIndex = Number(event.key) - 1;
        if (optionIndex < currentQuestion.options.length)
          chooseMcq(currentQuestion, optionIndex);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function completeCurrentSection() {
    if (!attempt || !currentSectionState || pendingRef.current.size) {
      await flushPending();
      if (pendingRef.current.size) {
        setError("Some answers are still waiting to save. Retry before closing the section.");
        return;
      }
    }
    if (!currentSectionState) return;
    const confirmed = window.confirm(
      "Complete this section? In strict examination mode you cannot reopen it.",
    );
    if (!confirmed) return;
    setCompletingSection(true);
    try {
      const result = await examApi.completeSection(attemptId, currentSectionState.id);
      setAttempt(result.attempt);
      setRemaining(result.attempt.remainingSeconds);
      const nextQuestionIndex = questions.findIndex(
        (question) => question.sectionId === result.nextSectionId,
      );
      if (nextQuestionIndex >= 0) setIndex(nextQuestionIndex);
      if (result.readyToSubmit) setShowSubmit(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The section could not be closed.",
      );
    } finally {
      setCompletingSection(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setSubmitError("");
    try {
      await flushPending();
      if (pendingRef.current.size) {
        setSubmitError(
          "Some answers are not saved yet. Check your connection and try again.",
        );
        setSubmitting(false);
        return;
      }
      await examApi.submit(attemptId, "manual");
      onResult(attemptId);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "The examination could not be submitted.",
      );
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="exam-center">
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Restoring your examination…
        </div>
      </div>
    );
  }
  if (error && !attempt) {
    return (
      <div className="exam-center exam-panel exam-empty-state">
        <h2>The examination could not be opened.</h2>
        <p>{error}</p>
        <button className="button secondary" onClick={onExit}>
          Return to the Examination Center
        </button>
      </div>
    );
  }
  if (!attempt || !currentQuestion) {
    return (
      <div className="exam-center exam-panel exam-empty-state">
        <h2>This examination has no questions.</h2>
        <button className="button secondary" onClick={onExit}>
          Return to the Examination Center
        </button>
      </div>
    );
  }

  const sectionQs = (sectionId: string) =>
    questions.filter((question) => question.sectionId === sectionId);
  const sectionDisabled = (sectionId: string) => {
    const section = attempt.sections.find((item) => item.id === sectionId);
    if (!section) return true;
    if (section.locked) return true;
    return Boolean(
      attempt.strictSections &&
        attempt.currentSectionId &&
        section.id !== attempt.currentSectionId,
    );
  };
  const maxPlays = 1 + Math.max(0, attempt.audioReplays);
  const questionNumber = index + 1;
  const currentFeedback = feedback[currentQuestion.questionId] || null;
  const isLastSection =
    attempt.sections[attempt.sections.length - 1]?.id === currentSectionState?.id;
  const urgent = remaining !== null && remaining <= 300;

  return (
    <div className={`exam-center exam-session interface-${attempt.interface}`}>
      <header className="exam-session-bar">
        <div className="exam-session-title">
          <button
            className="icon-button"
            onClick={() => {
              const message = attempt.deadline
                ? "Leave the examination screen? The timer will continue."
                : "Leave the examination screen? This attempt is untimed and remains available.";
              if (window.confirm(message)) onExit();
            }}
            aria-label="Leave examination screen"
          >
            <Icon name="arrow" size={18} className="exam-back-arrow" />
          </button>
          <div>
            <strong>{attempt.title || attempt.modeLabel}</strong>
            <small>
              {attempt.modeLabel} · Section:{" "}
              {currentSectionState?.title || "Examination"}
            </small>
          </div>
        </div>
        <div
          className={`exam-timer ${urgent ? "urgent" : ""}`}
          role="timer"
          aria-label={`Time remaining: ${formatClock(remaining)}`}
        >
          <Icon name="clock" size={18} />
          <div>
            <strong>{formatClock(remaining)}</strong>
            <small>{attempt.sectionTiming ? "section time" : "total time"}</small>
          </div>
        </div>
        <div className="exam-session-actions">
          <span
            className={`exam-save-state ${saveState}`}
            role="status"
            aria-live="polite"
          >
            {saveState === "saving"
              ? "Saving…"
              : saveState === "error"
                ? "Save interrupted"
                : pendingCount
                  ? `${pendingCount} pending`
                  : "All changes saved"}
          </span>
          <button
            className="button primary exam-submit-top"
            onClick={() => {
              setShowSubmit(true);
              void flushPending();
            }}
          >
            Submit
          </button>
          <button
            className="icon-button exam-palette-toggle"
            aria-label="Toggle question navigation"
            aria-expanded={showPalette}
            onClick={() => setShowPalette((value) => !value)}
          >
            <Icon name="menu" size={19} />
          </button>
        </div>
      </header>

      <div className="exam-session-layout">
        <div className="exam-question-area">
          <div className="exam-question-meta">
            <span className="exam-question-counter">
              Question <strong>{questionNumber}</strong> of {questions.length}
            </span>
            <span className="exam-topic-chip">
              {currentQuestion.topic.replace(/-/g, " ")}
            </span>
            <span className="exam-difficulty-chip">
              {currentQuestion.difficulty}
            </span>
            <button
              className={`exam-flag-button ${flags.has(currentQuestion.questionId) ? "active" : ""}`}
              onClick={() =>
                queueFlag(
                  currentQuestion.questionId,
                  !flags.has(currentQuestion.questionId),
                )
              }
              aria-pressed={flags.has(currentQuestion.questionId)}
            >
              <Icon name="target" size={15} />
              {flags.has(currentQuestion.questionId) ? "Flagged for review" : "Mark for review"}
            </button>
          </div>

          {currentQuestion.passage && (
            <section className="exam-passage" aria-labelledby="passage-title">
              <p className="eyebrow">READING PASSAGE</p>
              <h2 id="passage-title">{currentQuestion.passage.title}</h2>
              <RubyText text={currentQuestion.passage.text} show={false} mixed />
              {currentQuestion.passage.translation && (
                <details className="exam-passage-translation">
                  <summary>Show reference translation</summary>
                  <p>{currentQuestion.passage.translation}</p>
                </details>
              )}
            </section>
          )}

          <section className="exam-question-card">
            {currentQuestion.sectionId ===
              attempt.sections.find((section) => section.sectionType === "listening")?.id ||
              currentQuestion.audioScript ||
              currentQuestion.audioUrl ? (
              (currentQuestion.audioScript || currentQuestion.audioUrl) && (
                <ListeningPlayer
                  question={currentQuestion}
                  plays={plays[currentQuestion.questionId] || 0}
                  maxPlays={maxPlays}
                  rate={
                    attempt.level === "N5"
                      ? 0.8
                      : attempt.level === "N4"
                        ? 0.86
                        : attempt.level === "N3"
                          ? 0.92
                          : 0.98
                  }
                  onPlayed={() =>
                    setPlays((previous) => ({
                      ...previous,
                      [currentQuestion.questionId]:
                        (previous[currentQuestion.questionId] || 0) + 1,
                    }))
                  }
                />
              )
            ) : null}
            {currentQuestion.imageUrl && (
              <img
                className="exam-question-image"
                src={currentQuestion.imageUrl}
                alt="Question illustration"
                loading="lazy"
              />
            )}
            <p className="exam-prompt" lang="ja">
              <RubyText text={currentQuestion.prompt} mixed />
            </p>
            <QuestionBody
              question={currentQuestion}
              answer={answers[currentQuestion.questionId]}
              ordering={
                orderSelections[currentQuestion.questionId] ||
                answers[currentQuestion.questionId]?.order ||
                []
              }
              onChoose={(optionIndex) => chooseMcq(currentQuestion, optionIndex)}
              onOrder={(optionIndex) =>
                chooseOrderFragment(currentQuestion, optionIndex)
              }
              onClearOrder={() => clearOrder(currentQuestion)}
              disabled={Boolean(
                currentFeedback ||
                  (attempt.strictSections &&
                    currentQuestion.sectionId !== attempt.currentSectionId),
              )}
              feedback={currentFeedback}
            />
            {attempt.feedback === "immediate" && !currentFeedback && saveState !== "error" && (
              <p className="exam-immediate-note">
                <Icon name="grammar" size={15} /> This practice mode shows the
                explanation after you answer.
              </p>
            )}
          </section>

          <div className="exam-question-actions">
            <button
              className="button secondary"
              disabled={index === 0}
              onClick={() => setIndex((value) => Math.max(0, value - 1))}
            >
              Previous
            </button>
            {attempt.strictSections &&
            currentSectionState &&
            currentSectionState.id === attempt.currentSectionId ? (
              <button
                className="button primary"
                onClick={completeCurrentSection}
                disabled={completingSection || submitting}
              >
                {completingSection
                  ? "Closing section…"
                  : isLastSection
                    ? "Complete final section"
                    : "Complete section & continue"}
                <Icon name="arrow" size={16} />
              </button>
            ) : (
              <button
                className="button primary"
                disabled={index >= questions.length - 1}
                onClick={() =>
                  setIndex((value) => Math.min(questions.length - 1, value + 1))
                }
              >
                Next question <Icon name="arrow" size={16} />
              </button>
            )}
          </div>

          {error && (
            <p className="exam-error" role="alert">
              {error}
              {saveState === "error" && (
                <button className="text-link" onClick={() => void flushPending()}>
                  Retry save
                </button>
              )}
            </p>
          )}
        </div>

        <aside
          className={`exam-navigator ${showPalette ? "open" : ""}`}
          aria-label="Question navigation"
        >
          <div className="exam-navigator-head">
            <div>
              <strong>Question navigator</strong>
              <small>
                {answeredCount} answered · {flaggedCount} flagged
              </small>
            </div>
            <button
              className="icon-button"
              onClick={() => setShowPalette(false)}
              aria-label="Close question navigator"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <div className="exam-nav-legend">
            <span><i className="answered" /> Answered</span>
            <span><i className="current" /> Current</span>
            <span><i className="flagged" /> Flagged</span>
          </div>
          {attempt.sections.map((section, sectionIndex) => {
            const items = sectionQs(section.id);
            const disabled = sectionDisabled(section.id);
            return (
              <section className="exam-nav-section" key={section.id}>
                <button
                  className={`exam-nav-section-title ${
                    section.id === currentSectionState?.id ? "active" : ""
                  }`}
                  disabled={disabled}
                  onClick={() => {
                    const first = questions.findIndex(
                      (question) => question.sectionId === section.id,
                    );
                    if (first >= 0) setIndex(first);
                    setShowPalette(false);
                  }}
                >
                  <span>
                    {sectionIndex + 1}. {section.title}
                  </span>
                  {section.locked && <Icon name="check" size={14} />}
                </button>
                <div className="exam-nav-grid">
                  {items.map((question) => {
                    const globalIndex = questions.findIndex(
                      (item) => item.questionId === question.questionId,
                    );
                    const answered = Boolean(answers[question.questionId]);
                    const flagged = flags.has(question.questionId);
                    return (
                      <button
                        key={question.questionId}
                        className={`exam-nav-number ${answered ? "answered" : ""} ${
                          flagged ? "flagged" : ""
                        } ${globalIndex === index ? "current" : ""}`}
                        onClick={() => {
                          setIndex(globalIndex);
                          setShowPalette(false);
                        }}
                        disabled={disabled}
                        aria-label={`Question ${globalIndex + 1}${answered ? ", answered" : ", unanswered"}${flagged ? ", flagged" : ""}`}
                        aria-current={globalIndex === index ? "step" : undefined}
                      >
                        {globalIndex + 1}
                        {flagged && <span className="exam-nav-flag-dot" />}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <div className="exam-navigator-footer">
            <span>{answeredCount}/{questions.length} answered</span>
            <button className="button primary" onClick={() => {
              setShowSubmit(true);
              void flushPending();
            }}>
              Review & submit
            </button>
          </div>
        </aside>
      </div>

      {showSubmit && (
        <div className="exam-dialog-backdrop" role="presentation">
          <section
            className="exam-dialog exam-submit-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-exam-title"
          >
            <p className="eyebrow">SUBMIT EXAMINATION</p>
            <h2 id="submit-exam-title">Ready to finish?</h2>
            <p>
              Once submitted, answers are graded and the score cannot be changed.
              This is a simulated result, not an official qualification.
            </p>
            <div className="exam-submit-summary">
              <div>
                <strong>{answeredCount}</strong>
                <span>answered</span>
              </div>
              <div>
                <strong>{questions.length - answeredCount}</strong>
                <span>unanswered</span>
              </div>
              <div>
                <strong>{flaggedCount}</strong>
                <span>flagged</span>
              </div>
            </div>
            {pendingCount > 0 && (
              <p className="exam-error">
                {pendingCount} answer{pendingCount === 1 ? "" : "s"} still saving.
              </p>
            )}
            {submitError && (
              <p className="exam-error" role="alert">
                {submitError}
              </p>
            )}
            <div className="exam-dialog-actions">
              <button
                className="button secondary"
                onClick={() => setShowSubmit(false)}
                disabled={submitting}
              >
                Return to examination
              </button>
              <button
                className="button primary"
                onClick={submit}
                disabled={submitting || pendingCount > 0}
              >
                {submitting ? "Submitting…" : "Submit examination"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}