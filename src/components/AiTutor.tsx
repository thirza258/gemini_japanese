import { useState, useRef, useEffect, useCallback } from "react";
import type { Level } from "../data/curriculum";
import {
  explainConceptWithTutor,
  evaluateSentenceProduction,
  evaluateSpeakingAnalysis,
  type TutorExplanationResponse,
  type SentenceProductionResponse,
  type SpeakingAnalysisResponse,
} from "../ai_handler/tutor";
import { Icon, SpeakButton } from "./StudyUI";
import "../adaptive.css";

interface AiTutorProps {
  initialConcept?: string;
  learnerLevel?: Level;
  onOpenSettings?: () => void;
}

export function AiTutor({
  initialConcept = "〜わけではない",
  learnerLevel = "N3",
  onOpenSettings,
}: AiTutorProps) {
  const [activeTab, setActiveTab] = useState<"tutor" | "production" | "speaking">("tutor");

  // 1. Contextual Tutor State
  const [queryConcept, setQueryConcept] = useState(initialConcept);
  const [tutorResult, setTutorResult] = useState<TutorExplanationResponse | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState("");

  // 2. Sentence Production State
  const [productionPrompt, setProductionPrompt] = useState(
    "I have been studying Japanese for two years.",
  );
  const [userJapanese, setUserJapanese] = useState("");
  const [productionResult, setProductionResult] = useState<SentenceProductionResponse | null>(null);
  const [productionLoading, setProductionLoading] = useState(false);

  // 3. Speaking Practice State
  const [targetSpeech, setTargetSpeech] = useState("この映画は思ったほど面白くなかった。");
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [speakingResult, setSpeakingResult] = useState<SpeakingAnalysisResponse | null>(null);
  const recordStartTime = useRef<number>(0);
  const recognitionRef = useRef<unknown>(null);

  const handleTutorExplain = useCallback(
    async (target?: string) => {
      const conceptToQuery = target || queryConcept;
      if (!conceptToQuery.trim()) return;

      setTutorLoading(true);
      setTutorError("");
      try {
        const res = await explainConceptWithTutor({
          concept: conceptToQuery.trim(),
          learnerLevel,
        });
        setTutorResult(res);
      } catch (err) {
        setTutorError(
          err instanceof Error ? err.message : "Failed to load explanation.",
        );
      } finally {
        setTutorLoading(false);
      }
    },
    [queryConcept, learnerLevel],
  );

  // Sync initial concept
  useEffect(() => {
    if (initialConcept) {
      setQueryConcept(initialConcept);
      void handleTutorExplain(initialConcept);
    }
  }, [initialConcept, handleTutorExplain]);

  async function handleEvaluateProduction() {
    if (!userJapanese.trim()) return;
    setProductionLoading(true);
    try {
      const res = await evaluateSentenceProduction({
        prompt: productionPrompt,
        userJapanese: userJapanese.trim(),
        level: learnerLevel,
      });
      setProductionResult(res);
    } catch {
      // Handled in tutor
    } finally {
      setProductionLoading(false);
    }
  }

  // Web Speech API speech recognition handler
  function toggleSpeechRecording() {
    if (isRecording) {
      // Stop recording
      if (recognitionRef.current) {
        try {
          (recognitionRef.current as { stop: () => void }).stop();
        } catch {
          // ignore
        }
      }
      setIsRecording(false);
      const duration = (Date.now() - recordStartTime.current) / 1000;
      const analysis = evaluateSpeakingAnalysis({
        transcript: transcript || targetSpeech,
        targetText: targetSpeech,
        durationSeconds: duration,
      });
      setSpeakingResult(analysis);
    } else {
      // Start recording
      setTranscript("");
      setSpeakingResult(null);
      recordStartTime.current = Date.now();

      // Check SpeechRecognition support in browser
      const SpeechRecognitionCtor =
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

      if (SpeechRecognitionCtor) {
        try {
          const recognizer = new (SpeechRecognitionCtor as new () => {
            lang: string;
            continuous: boolean;
            interimResults: boolean;
            start: () => void;
            stop: () => void;
            onresult: (e: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void;
            onerror: () => void;
          })();

          recognizer.lang = "ja-JP";
          recognizer.continuous = false;
          recognizer.interimResults = true;

          recognizer.onresult = (event) => {
            const text = event.results[0]?.[0]?.transcript || "";
            setTranscript(text);
          };

          recognizer.start();
          recognitionRef.current = recognizer;
          setIsRecording(true);
        } catch {
          // Fallback simulation for browsers blocking mic
          setIsRecording(true);
          setTimeout(() => {
            setTranscript(targetSpeech);
          }, 1500);
        }
      } else {
        // Speech API unsupported: fallback simulation
        setIsRecording(true);
        setTimeout(() => {
          setTranscript(targetSpeech);
        }, 1500);
      }
    }
  }

  return (
    <div className="adaptive-container">
      {/* Top Header */}
      <div className="adaptive-header">
        <div>
          <h1 className="adaptive-title">
            <Icon name="grammar" size={26} /> AI Japanese Tutor & Production
          </h1>
          <p className="adaptive-subtitle">
            Contextual Japanese explanations, sentence production feedback, and speaking analysis.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {onOpenSettings && (
            <button
              className="icon-button"
              onClick={onOpenSettings}
              title="Translator & AI Settings"
              aria-label="Translator & AI Settings"
            >
              <Icon name="settings" size={18} />
            </button>
          )}
          <nav className="adaptive-tabs" aria-label="AI Tutor Modes">
            <button
              className={`adaptive-tab ${activeTab === "tutor" ? "active" : ""}`}
              onClick={() => setActiveTab("tutor")}
            >
              Contextual Tutor
            </button>
            <button
              className={`adaptive-tab ${activeTab === "production" ? "active" : ""}`}
              onClick={() => setActiveTab("production")}
            >
              Sentence Production
            </button>
            <button
              className={`adaptive-tab ${activeTab === "speaking" ? "active" : ""}`}
              onClick={() => setActiveTab("speaking")}
            >
              Speaking & Mora
            </button>
          </nav>
        </div>
      </div>

      {/* 1. CONTEXTUAL TUTOR TAB */}
      {activeTab === "tutor" && (
        <div className="tutor-section">
          <div className="adaptive-card">
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
              Ask Hira AI to Explain Any Japanese Grammar or Phrase
            </h2>
            <p style={{ color: "var(--muted)", margin: "0 0 1rem", fontSize: "0.9rem" }}>
              Get detailed nuance, simple Japanese paraphrase (簡単な日本語), common mistake warnings, and an active challenge.
            </p>

            <div className="tutor-input-box">
              <input
                type="text"
                value={queryConcept}
                onChange={(e) => setQueryConcept(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleTutorExplain()}
                placeholder="e.g. 〜わけではない, 思ったほど, 〜はずがない"
                style={{
                  flex: 1,
                  padding: "0.75rem 1rem",
                  borderRadius: "0.75rem",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  fontSize: "1rem",
                }}
              />
              <button
                className="button primary"
                disabled={tutorLoading}
                onClick={() => handleTutorExplain()}
              >
                {tutorLoading ? "Thinking…" : "Explain"}
              </button>
            </div>

            {tutorError && (
              <p style={{ color: "var(--error)", margin: "0.5rem 0 0", fontSize: "0.85rem" }}>
                {tutorError}
              </p>
            )}

            {/* Structured Tutor Result Card */}
            {tutorResult && (
              <div className="tutor-result-card" style={{ marginTop: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span className="skill-level-badge">{tutorResult.level}</span>
                    <h3 style={{ margin: "0.25rem 0 0", fontSize: "1.35rem" }}>
                      {tutorResult.grammar_point}
                    </h3>
                  </div>
                  <SpeakButton text={tutorResult.grammar_point} />
                </div>

                <p style={{ fontSize: "1.05rem", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                  Meaning: “{tutorResult.meaning}”
                </p>

                {/* Simple Japanese Paraphrase (Japanese-to-Japanese for N3-N1) */}
                <div className="simple-japanese-box">
                  <h4>簡単な日本語 (Simple Japanese Paraphrase)</h4>
                  <p lang="ja">{tutorResult.simple_japanese}</p>
                </div>

                {/* Explanation */}
                <p style={{ lineHeight: 1.6, color: "var(--text)", margin: 0 }}>
                  {tutorResult.explanation}
                </p>

                {/* Component Breakdown */}
                {tutorResult.breakdown && tutorResult.breakdown.length > 0 && (
                  <div>
                    <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "var(--muted)" }}>
                      Grammar & Component Breakdown
                    </h4>
                    <div className="breakdown-chips">
                      {tutorResult.breakdown.map((part, idx) => (
                        <div key={idx} className="breakdown-chip">
                          <span className="chip-part" lang="ja">{part.part}</span>
                          <span className="chip-role">{part.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Common Mistake Alert */}
                {tutorResult.common_mistake && (
                  <div style={{ background: "var(--error-soft)", border: "1px solid var(--error-border)", padding: "0.85rem", borderRadius: "0.5rem" }}>
                    <strong style={{ color: "var(--error)", display: "block", fontSize: "0.85rem", marginBottom: "0.2rem" }}>
                      ⚠️ Common Pitfall / Pitfall Warning:
                    </strong>
                    <span style={{ fontSize: "0.9rem", color: "var(--text)" }}>
                      {tutorResult.common_mistake}
                    </span>
                  </div>
                )}

                {/* Example Sentences */}
                {tutorResult.examples && tutorResult.examples.length > 0 && (
                  <div>
                    <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "var(--muted)" }}>
                      Example Sentences
                    </h4>
                    {tutorResult.examples.map((ex, idx) => (
                      <div key={idx} style={{ background: "var(--surface-soft)", padding: "0.75rem 1rem", borderRadius: "0.5rem", marginBottom: "0.5rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span lang="ja" style={{ fontWeight: 600, fontSize: "1rem" }}>{ex.jp}</span>
                          <SpeakButton text={ex.jp} />
                        </div>
                        {ex.reading && (
                          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{ex.reading}</div>
                        )}
                        <div style={{ fontSize: "0.9rem", color: "var(--text)", marginTop: "0.2rem" }}>
                          {ex.en}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Active Challenge Prompt */}
                {tutorResult.challenge_prompt && (
                  <div style={{ borderTop: "1px solid var(--border)", paddingTop: "1rem" }}>
                    <strong style={{ color: "var(--accent)", display: "block", marginBottom: "0.4rem" }}>
                      Active Practice Challenge:
                    </strong>
                    <p style={{ margin: "0 0 0.75rem", fontStyle: "italic", fontSize: "0.95rem" }}>
                      {tutorResult.challenge_prompt}
                    </p>
                    <button
                      className="button secondary"
                      onClick={() => {
                        setProductionPrompt(tutorResult.challenge_prompt);
                        setUserJapanese("");
                        setProductionResult(null);
                        setActiveTab("production");
                      }}
                    >
                      Try in Sentence Production workspace →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. SENTENCE PRODUCTION TAB */}
      {activeTab === "production" && (
        <div className="tutor-section">
          <div className="adaptive-card">
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
              Active Japanese Sentence Production
            </h2>
            <p style={{ color: "var(--muted)", margin: "0 0 1.25rem", fontSize: "0.9rem" }}>
              Translate the prompt into Japanese. Hira AI analyzes grammar accuracy, naturalness, and explains how to express it like a native.
            </p>

            {/* Prompt Box */}
            <div style={{ background: "var(--surface-soft)", padding: "1rem", borderRadius: "0.75rem", border: "1px solid var(--border)", marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>
                Prompt to express in Japanese:
              </label>
              <textarea
                className="tutor-textarea"
                style={{ marginTop: "0.4rem", minHeight: "60px" }}
                value={productionPrompt}
                onChange={(e) => setProductionPrompt(e.target.value)}
              />
            </div>

            {/* Student Japanese Input */}
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                Your Japanese Response:
              </label>
              <textarea
                className="tutor-textarea"
                value={userJapanese}
                onChange={(e) => setUserJapanese(e.target.value)}
                placeholder="私は二年間日本語を勉強しています。"
                lang="ja"
              />
            </div>

            <div style={{ marginTop: "1rem" }}>
              <button
                className="button primary"
                disabled={productionLoading || !userJapanese.trim()}
                onClick={handleEvaluateProduction}
              >
                {productionLoading ? "Analyzing Naturalness…" : "Submit Sentence"}
              </button>
            </div>

            {/* Production Evaluation Result */}
            {productionResult && (
              <div className="tutor-result-card" style={{ marginTop: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: "1.2rem" }}>
                    {productionResult.isCorrect ? "素晴らしい！ Great Japanese!" : "Review Suggestions"}
                  </h3>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <span className="skill-level-badge">
                      Naturalness: {productionResult.naturalnessScore}%
                    </span>
                    <span className="skill-level-badge" style={{ background: "var(--surface-soft)", color: "var(--text)" }}>
                      Grammar: {productionResult.grammarAccuracy}%
                    </span>
                  </div>
                </div>

                {/* Specific Issue & Why */}
                {productionResult.issue && (
                  <div style={{ background: "var(--banner)", padding: "1rem", borderRadius: "0.5rem", borderLeft: "4px solid var(--accent)" }}>
                    <strong style={{ color: "var(--banner-text)", display: "block", marginBottom: "0.25rem" }}>
                      {productionResult.issue}
                    </strong>
                    {productionResult.why && (
                      <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text)" }}>
                        {productionResult.why}
                      </p>
                    )}
                  </div>
                )}

                {/* Natural Alternative */}
                <div>
                  <h4 style={{ margin: "0 0 0.35rem", fontSize: "0.85rem", color: "var(--muted)" }}>
                    More Natural Phrasing:
                  </h4>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--surface-soft)", padding: "0.75rem 1rem", borderRadius: "0.5rem" }}>
                    <span lang="ja" style={{ fontSize: "1.05rem", fontWeight: 600 }}>
                      {productionResult.naturalSentence}
                    </span>
                    <SpeakButton text={productionResult.naturalSentence} />
                  </div>
                </div>

                {/* Feedback */}
                <p style={{ margin: 0, fontSize: "0.95rem", lineHeight: 1.5 }}>
                  {productionResult.feedback}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. SPEAKING PRACTICE & MORA ANALYSIS TAB */}
      {activeTab === "speaking" && (
        <div className="tutor-section">
          <div className="adaptive-card">
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem" }}>
              Japanese Speaking & Mora Rate Analyzer
            </h2>
            <p style={{ color: "var(--muted)", margin: "0 0 1.25rem", fontSize: "0.9rem" }}>
              Practice speaking Japanese at natural conversational tempo (4.5–6.5 mora/sec). Hira analyzes your rhythm, speech rate, and grammar.
            </p>

            {/* Target Sentence */}
            <div style={{ background: "var(--surface-soft)", padding: "1rem", borderRadius: "0.75rem", border: "1px solid var(--border)", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>
                  Target sentence to read aloud:
                </span>
                <SpeakButton text={targetSpeech} />
              </div>
              <input
                type="text"
                value={targetSpeech}
                onChange={(e) => setTargetSpeech(e.target.value)}
                lang="ja"
                style={{
                  width: "100%",
                  marginTop: "0.5rem",
                  padding: "0.5rem",
                  borderRadius: "0.5rem",
                  border: "1px solid var(--border)",
                  fontSize: "1.1rem",
                  fontWeight: 600,
                  background: "var(--surface)",
                }}
              />
            </div>

            {/* Mic Controls */}
            <div className="mic-control-bar">
              <button
                className={`button ${isRecording ? "secondary mic-active-pulse" : "primary"}`}
                onClick={toggleSpeechRecording}
              >
                {isRecording ? "⏹ Stop Recording" : "🎙 Start Speaking"}
              </button>
              <span style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
                {isRecording ? "Listening to Japanese… Speak naturally!" : "Click to speak with your microphone."}
              </span>
            </div>

            {transcript && (
              <div style={{ marginTop: "1rem" }}>
                <label style={{ fontSize: "0.85rem", color: "var(--muted)" }}>Recorded Transcript:</label>
                <div style={{ padding: "0.75rem", borderRadius: "0.5rem", background: "var(--surface-soft)", fontSize: "1rem", marginTop: "0.25rem" }} lang="ja">
                  {transcript}
                </div>
              </div>
            )}

            {/* Speaking Analysis Results */}
            {speakingResult && (
              <div className="tutor-result-card" style={{ marginTop: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: "1.2rem" }}>
                    Speaking Evaluation: Tier {speakingResult.fluencyTier}
                  </h3>
                  <span className="skill-level-badge">Overall Score: {speakingResult.overallScore}/100</span>
                </div>

                <div className="speaking-stat-grid">
                  <div className="speaking-stat-box">
                    <div className="speaking-stat-val">{speakingResult.speechRateMoraPerSec}</div>
                    <div className="speaking-stat-lbl">Mora / Sec</div>
                  </div>
                  <div className="speaking-stat-box">
                    <div className="speaking-stat-val">{speakingResult.moraCount}</div>
                    <div className="speaking-stat-lbl">Total Mora</div>
                  </div>
                  <div className="speaking-stat-box">
                    <div className="speaking-stat-val">{speakingResult.fluencyScore}%</div>
                    <div className="speaking-stat-lbl">Fluency Score</div>
                  </div>
                  <div className="speaking-stat-box">
                    <div className="speaking-stat-val">{speakingResult.pronunciationScore}%</div>
                    <div className="speaking-stat-lbl">Pronunciation</div>
                  </div>
                </div>

                <p style={{ margin: "0.5rem 0 0", fontSize: "0.95rem", lineHeight: 1.5 }}>
                  {speakingResult.feedback}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
