import { useCallback, useEffect, useState } from "react";
import { Icon, PageHeading } from "../../components/StudyUI";
import { examAdminApi } from "./examApi";
import type {
  AdminQuestion,
  AdminSummary,
  AuditEntry,
  ExamBlueprint,
} from "./types";

type AdminTab = "overview" | "questions" | "blueprints" | "ssw" | "audit" | "passages";

interface QuestionFormState {
  id: string | null;
  examType: string;
  level: string;
  industryId: string;
  sectionType: string;
  topic: string;
  difficulty: string;
  questionType: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  audioScript: string;
  audioUrl: string;
  imageUrl: string;
  passageId: string;
  source: string;
  reviewStatus: string;
}

const EMPTY_FORM: QuestionFormState = {
  id: null,
  examType: "JLPT",
  level: "N5",
  industryId: "",
  sectionType: "vocabulary",
  topic: "kanji-reading",
  difficulty: "medium",
  questionType: "mcq",
  prompt: "",
  options: ["", "", "", ""],
  correctAnswer: "",
  explanation: "",
  audioScript: "",
  audioUrl: "",
  imageUrl: "",
  passageId: "",
  source: "Administrator-authored item",
  reviewStatus: "draft",
};

function formFromQuestion(question: AdminQuestion): QuestionFormState {
  return {
    id: question.id,
    examType: question.examType,
    level: question.level || "",
    industryId: question.industryId || "",
    sectionType: question.sectionType,
    topic: question.topic,
    difficulty: question.difficulty,
    questionType: question.questionType,
    prompt: question.prompt,
    options: [...question.options],
    correctAnswer: Array.isArray(question.correctAnswer)
      ? question.correctAnswer.join("|")
      : question.correctAnswer,
    explanation: question.explanation,
    audioScript: question.audioScript || "",
    audioUrl: question.audioUrl || "",
    imageUrl: question.imageUrl || "",
    passageId: question.passageId || "",
    source: question.source,
    reviewStatus: question.reviewStatus,
  };
}

function payloadFromForm(form: QuestionFormState) {
  return {
    examType: form.examType,
    level: form.examType === "JFT" ? "A2" : form.level || null,
    industryId: form.examType === "SSW" ? form.industryId || null : null,
    sectionType: form.sectionType,
    topic: form.topic,
    difficulty: form.difficulty,
    questionType: form.questionType,
    prompt: form.prompt,
    options: form.options,
    correctAnswer:
      form.questionType === "ordering"
        ? form.correctAnswer.split("|").map((item) => item.trim())
        : form.correctAnswer,
    explanation: form.explanation,
    audioScript: form.audioScript || null,
    audioUrl: form.audioUrl || null,
    imageUrl: form.imageUrl || null,
    passageId: form.passageId || null,
    source: form.source,
    reviewStatus: form.reviewStatus,
  };
}

interface AdminIndustry {
  id: string;
  name: string;
  nameJa: string;
  description: string;
  type1: boolean;
  type2: boolean;
  languageRequirement: string;
  languageNote: string | null;
  examReference: string;
  status: string;
  competencies: { id: string; name: string; topics: string[] }[];
}

function IndustryEditor({
  industry,
  onSave,
  saving,
}: {
  industry: AdminIndustry;
  onSave: (
    id: string,
    patch: {
      type1: boolean;
      type2: boolean;
      languageRequirement: string;
      languageNote: string;
      status: string;
    },
  ) => Promise<void>;
  saving: boolean;
}) {
  const [requirement, setRequirement] = useState(industry.languageRequirement);
  const [note, setNote] = useState(industry.languageNote || "");
  const [type1, setType1] = useState(industry.type1);
  const [type2, setType2] = useState(industry.type2);
  const [status, setStatus] = useState(industry.status);
  return (
    <article className="exam-industry-admin-card">
      <div className="exam-industry-admin-head">
        <div>
          <strong>{industry.name}</strong>
          <small lang="ja">{industry.nameJa}</small>
        </div>
        <span className={`exam-status-pill ${status}`}>{status}</span>
      </div>
      <p className="exam-note">{industry.description}</p>
      <label className="exam-field">
        <span>Language requirement</span>
        <textarea
          rows={2}
          value={requirement}
          onChange={(event) => setRequirement(event.target.value)}
        />
      </label>
      <label className="exam-field">
        <span>Requirement note</span>
        <textarea
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <div className="exam-industry-admin-flags">
        <label className="exam-checkbox">
          <input
            type="checkbox"
            checked={type1}
            onChange={(event) => setType1(event.target.checked)}
          />
          Type 1 blueprint
        </label>
        <label className="exam-checkbox">
          <input
            type="checkbox"
            checked={type2}
            onChange={(event) => setType2(event.target.checked)}
          />
          Type 2 registered
        </label>
        <label className="exam-checkbox">
          <input
            type="checkbox"
            checked={status === "active"}
            onChange={(event) => setStatus(event.target.checked ? "active" : "archived")}
          />
          Active field
        </label>
      </div>
      <div className="exam-competency-list">
        {industry.competencies.map((competency) => (
          <span key={competency.id}>{competency.name}</span>
        ))}
      </div>
      <button
        className="button secondary"
        disabled={saving || !requirement.trim()}
        onClick={() =>
          onSave(industry.id, {
            type1,
            type2,
            languageRequirement: requirement,
            languageNote: note,
            status,
          })
        }
      >
        {saving ? "Saving…" : "Save field settings"}
      </button>
    </article>
  );
}

function QuestionEditor({
  form,
  onClose,
  onSaved,
  industries,
}: {
  form: QuestionFormState;
  onClose: () => void;
  onSaved: (message: string) => void;
  industries: { id: string; name: string }[];
}) {
  const [draft, setDraft] = useState<QuestionFormState>(form);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [versions, setVersions] = useState<
    { version: number; changeNote: string | null; createdAt: number }[]
  >([]);
  useEffect(() => {
    if (!form.id) return;
    let cancelled = false;
    examAdminApi
      .question(form.id)
      .then((response) => {
        if (!cancelled) setVersions(response.versions);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [form.id]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      if (draft.id) {
        await examAdminApi.updateQuestion(draft.id, {
          ...payloadFromForm(draft),
          changeNote: "Edited in the examination administration workspace",
        });
        onSaved("Question updated. A new version was recorded.");
      } else {
        await examAdminApi.createQuestion(payloadFromForm(draft));
        onSaved("Draft question created. Review it before publishing.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The question could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function review(status: string) {
    if (!draft.id) return;
    setSaving(true);
    setError("");
    try {
      await examAdminApi.reviewQuestion(draft.id, status, "Reviewed in admin workspace");
      setDraft((previous) => ({ ...previous, reviewStatus: status }));
      onSaved(`Question marked ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The review could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="exam-dialog-backdrop" role="presentation">
      <section
        className="exam-dialog exam-admin-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="question-editor-title"
      >
        <button className="exam-dialog-close icon-button" onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} />
        </button>
        <p className="eyebrow">{draft.id ? "EDIT QUESTION" : "NEW QUESTION"}</p>
        <h2 id="question-editor-title">
          {draft.id ? draft.id : "Author an independently written item"}
        </h2>
        {draft.id && (
          <p className="exam-note">
            Editing creates a new version. Submitted attempts keep the snapshot
            they were graded against.
          </p>
        )}
        <div className="exam-editor-grid">
          <label className="exam-field">
            <span>Exam type</span>
            <select
              value={draft.examType}
              onChange={(event) =>
                setDraft({ ...draft, examType: event.target.value })
              }
            >
              <option value="JLPT">JLPT</option>
              <option value="JFT">JFT-Basic</option>
              <option value="SSW">SSW</option>
            </select>
          </label>
          <label className="exam-field">
            <span>Level</span>
            <select
              value={draft.level}
              onChange={(event) => setDraft({ ...draft, level: event.target.value })}
              disabled={draft.examType === "JFT"}
            >
              <option value="">Not level-specific</option>
              {["N5", "N4", "N3", "N2", "N1"].map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
          {draft.examType === "SSW" && (
            <label className="exam-field">
              <span>Industry</span>
              <select
                value={draft.industryId}
                onChange={(event) =>
                  setDraft({ ...draft, industryId: event.target.value })
                }
              >
                <option value="">Shared content</option>
                {industries.map((industry) => (
                  <option key={industry.id} value={industry.id}>
                    {industry.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="exam-field">
            <span>Section</span>
            <select
              value={draft.sectionType}
              onChange={(event) =>
                setDraft({ ...draft, sectionType: event.target.value })
              }
            >
              {[
                "vocabulary",
                "grammar",
                "reading",
                "listening",
                "script-vocabulary",
                "conversation",
                "workplace-japanese",
                "technical-skills",
                "safety",
              ].map((section) => (
                <option key={section} value={section}>
                  {section}
                </option>
              ))}
            </select>
          </label>
          <label className="exam-field">
            <span>Topic</span>
            <input
              value={draft.topic}
              onChange={(event) => setDraft({ ...draft, topic: event.target.value })}
            />
          </label>
          <label className="exam-field">
            <span>Difficulty</span>
            <select
              value={draft.difficulty}
              onChange={(event) =>
                setDraft({ ...draft, difficulty: event.target.value })
              }
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
          <label className="exam-field">
            <span>Question type</span>
            <select
              value={draft.questionType}
              onChange={(event) =>
                setDraft({ ...draft, questionType: event.target.value })
              }
            >
              <option value="mcq">Multiple choice</option>
              <option value="ordering">Ordering</option>
            </select>
          </label>
          <label className="exam-field">
            <span>Review status</span>
            <select
              value={draft.reviewStatus}
              onChange={(event) =>
                setDraft({ ...draft, reviewStatus: event.target.value })
              }
            >
              <option value="draft">Draft</option>
              <option value="reviewed">Reviewed</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
        </div>
        <label className="exam-field">
          <span>Prompt</span>
          <textarea
            rows={4}
            value={draft.prompt}
            onChange={(event) => setDraft({ ...draft, prompt: event.target.value })}
          />
        </label>
        <div className="exam-editor-options">
          {draft.options.map((option, index) => (
            <label className="exam-field" key={index}>
              <span>Option {String.fromCharCode(65 + index)}</span>
              <input
                value={option}
                onChange={(event) => {
                  const options = [...draft.options];
                  options[index] = event.target.value;
                  setDraft({ ...draft, options });
                }}
              />
            </label>
          ))}
        </div>
        <label className="exam-field">
          <span>
            Correct answer
            {draft.questionType === "ordering"
              ? " (separate each fragment with |)"
              : " (must match one option exactly)"}
          </span>
          <input
            value={draft.correctAnswer}
            onChange={(event) =>
              setDraft({ ...draft, correctAnswer: event.target.value })
            }
          />
        </label>
        <label className="exam-field">
          <span>Explanation</span>
          <textarea
            rows={4}
            value={draft.explanation}
            onChange={(event) =>
              setDraft({ ...draft, explanation: event.target.value })
            }
          />
        </label>
        <label className="exam-field">
          <span>Listening script (optional)</span>
          <textarea
            rows={3}
            value={draft.audioScript}
            onChange={(event) =>
              setDraft({ ...draft, audioScript: event.target.value })
            }
          />
        </label>
        <label className="exam-field">
          <span>Reviewed recording URL (optional)</span>
          <input
            value={draft.audioUrl}
            onChange={(event) =>
              setDraft({ ...draft, audioUrl: event.target.value })
            }
            placeholder="https://…/listening-item.mp3"
          />
        </label>
        <label className="exam-field">
          <span>Image URL (optional)</span>
          <input
            value={draft.imageUrl}
            onChange={(event) =>
              setDraft({ ...draft, imageUrl: event.target.value })
            }
            placeholder="https://…/safety-sign.jpg"
          />
        </label>
        <label className="exam-field">
          <span>Reading passage id (optional)</span>
          <input
            value={draft.passageId}
            onChange={(event) =>
              setDraft({ ...draft, passageId: event.target.value })
            }
            placeholder="jlpt-n3-reading-example"
          />
        </label>
        <label className="exam-field">
          <span>Source / provenance</span>
          <input
            value={draft.source}
            onChange={(event) => setDraft({ ...draft, source: event.target.value })}
          />
        </label>
        {versions.length > 0 && (
          <details className="exam-version-history">
            <summary>Version history ({versions.length})</summary>
            <ul>
              {versions.map((version) => (
                <li key={version.version}>
                  <strong>v{version.version}</strong>
                  <span>{version.changeNote || "No change note"}</span>
                  <small>
                    {new Date(version.createdAt).toLocaleString("en", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </small>
                </li>
              ))}
            </ul>
          </details>
        )}
        {error && (
          <p className="exam-error" role="alert">
            {error}
          </p>
        )}
        <div className="exam-dialog-actions">
          {draft.id && (
            <>
              <button
                className="button secondary"
                onClick={() => review("reviewed")}
                disabled={saving}
              >
                Mark reviewed
              </button>
              <button
                className="button secondary"
                onClick={() => review("approved")}
                disabled={saving}
              >
                Approve
              </button>
            </>
          )}
          <button className="button primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : draft.id ? "Save new version" : "Create draft"}
          </button>
        </div>
      </section>
    </div>
  );
}

export function ExamAdmin({
  isAdmin,
  industries,
}: {
  isAdmin: boolean;
  industries: { id: string; name: string }[];
}) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [questionTotal, setQuestionTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [examFilter, setExamFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [editor, setEditor] = useState<QuestionFormState | null>(null);
  const [blueprints, setBlueprints] = useState<ExamBlueprint[]>([]);
  const [selectedBlueprint, setSelectedBlueprint] = useState<string>("");
  const [blueprintJson, setBlueprintJson] = useState("");
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [adminIndustries, setAdminIndustries] = useState<AdminIndustry[]>([]);
  const [savingIndustry, setSavingIndustry] = useState<string | null>(null);
  const [passages, setPassages] = useState<
    {
      id: string;
      title: string;
      examType: string;
      level: string | null;
      text: string;
      translation: string | null;
      reviewStatus: string;
      updatedAt: number;
    }[]
  >([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [aiForm, setAiForm] = useState({
    examType: "JLPT",
    level: "N3",
    industryId: "",
    sectionType: "grammar",
    topic: "conjunctions",
    difficulty: "medium",
  });
  const [generating, setGenerating] = useState(false);
  const [passageDraft, setPassageDraft] = useState({
    id: "",
    title: "",
    examType: "JLPT",
    level: "N5",
    text: "",
    translation: "",
    source: "Administrator-authored passage",
    reviewStatus: "draft",
  });
  const [savingPassage, setSavingPassage] = useState(false);

  const loadSummary = useCallback(async () => {
    const value = await examAdminApi.summary();
    setSummary(value);
    setAudit(value.audit);
  }, []);

  const loadQuestions = useCallback(async () => {
    const value = await examAdminApi.questions({
      query,
      status: statusFilter,
      examType: examFilter,
      sectionType: sectionFilter,
      page,
      pageSize: 25,
    });
    setQuestions(value.questions);
    setQuestionTotal(value.total);
  }, [examFilter, page, query, sectionFilter, statusFilter]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([loadSummary(), loadQuestions()])
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Administration could not load."),
      )
      .finally(() => setLoading(false));
  }, [isAdmin, loadQuestions, loadSummary]);

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === "blueprints")
      examAdminApi
        .blueprints()
        .then(({ blueprints: value }) => {
          setBlueprints(value);
          if (value[0]) {
            setSelectedBlueprint(value[0].id);
            setBlueprintJson(JSON.stringify(value[0], null, 2));
          }
        })
        .catch((err) =>
          setError(err instanceof Error ? err.message : "Blueprints could not load."),
        );
    if (tab === "audit")
      examAdminApi
        .audit(100)
        .then(({ audit: value }) => setAudit(value))
        .catch((err) =>
          setError(err instanceof Error ? err.message : "Audit log could not load."),
        );
    if (tab === "ssw")
      examAdminApi
        .industries()
        .then(({ industries: value }) => setAdminIndustries(value))
        .catch((err) =>
          setError(err instanceof Error ? err.message : "SSW fields could not load."),
        );
    if (tab === "passages")
      examAdminApi
        .passages()
        .then(({ passages: value }) => setPassages(value))
        .catch((err) =>
          setError(err instanceof Error ? err.message : "Passages could not load."),
        );
  }, [isAdmin, tab]);

  async function refreshAll(note: string) {
    setMessage(note);
    setError("");
    await Promise.all([loadSummary(), loadQuestions()]).catch((err) =>
      setError(err instanceof Error ? err.message : "Could not refresh."),
    );
  }

  async function generateDraft() {
    setGenerating(true);
    setError("");
    setMessage("");
    try {
      const response = await examAdminApi.generateQuestion(aiForm);
      setMessage(
        `AI draft created with ${response.provider}. It is not published until a human approves it.`,
      );
      await refreshAll("Draft added to the review queue.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI generation failed.");
    } finally {
      setGenerating(false);
    }
  }

  function selectBlueprint(id: string) {
    setSelectedBlueprint(id);
    const blueprint = blueprints.find((item) => item.id === id);
    setBlueprintJson(blueprint ? JSON.stringify(blueprint, null, 2) : "");
  }

  async function saveIndustry(id: string, patch: {
    type1: boolean;
    type2: boolean;
    languageRequirement: string;
    languageNote: string;
    status: string;
  }) {
    setSavingIndustry(id);
    setError("");
    setMessage("");
    try {
      const response = await examAdminApi.updateIndustry(id, patch);
      setAdminIndustries((previous) =>
        previous.map((industry) =>
          industry.id === id ? { ...industry, ...response.industry } : industry,
        ),
      );
      setMessage(`${response.industry.name || id} settings saved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The field could not be saved.");
    } finally {
      setSavingIndustry(null);
    }
  }

  async function savePassage() {
    setSavingPassage(true);
    setError("");
    setMessage("");
    try {
      await examAdminApi.createPassage({
        ...passageDraft,
        level: passageDraft.level || null,
        translation: passageDraft.translation || null,
      });
      setPassageDraft({
        id: "",
        title: "",
        examType: "JLPT",
        level: "N5",
        text: "",
        translation: "",
        source: "Administrator-authored passage",
        reviewStatus: "draft",
      });
      const response = await examAdminApi.passages();
      setPassages(response.passages);
      setMessage("Reading passage created as a draft.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The passage could not be saved.");
    } finally {
      setSavingPassage(false);
    }
  }

  async function duplicateBlueprint() {
    setError("");
    setMessage("");
    try {
      const parsed = JSON.parse(blueprintJson);
      const copy = {
        ...parsed,
        id: `custom-${Date.now().toString(36)}`,
        title: `${parsed.title || "Untitled examination"} (copy)`,
        status: "draft",
      };
      const response = await examAdminApi.createBlueprint(copy);
      setBlueprints((previous) => [...previous, response.blueprint]);
      setSelectedBlueprint(response.blueprint.id);
      setBlueprintJson(JSON.stringify(response.blueprint, null, 2));
      setMessage("Blueprint duplicated as a draft. Review it before publishing.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The blueprint could not be created.",
      );
    }
  }

  async function saveBlueprint() {
    setError("");
    setMessage("");
    try {
      const parsed = JSON.parse(blueprintJson);
      const response = await examAdminApi.saveBlueprint(selectedBlueprint, parsed);
      setBlueprints((previous) =>
        previous.map((item) => (item.id === selectedBlueprint ? response.blueprint : item)),
      );
      setBlueprintJson(JSON.stringify(response.blueprint, null, 2));
      setMessage("Blueprint saved with a new version.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The blueprint JSON could not be saved.",
      );
    }
  }

  if (!isAdmin) {
    return (
      <div className="exam-center">
        <PageHeading
          eyebrow="EXAMINATION ADMINISTRATION"
          title="Administrator access only."
          description="This workspace manages blueprints, the question bank, review status and audit records."
        />
        <div className="exam-panel exam-empty-state">
          <span className="exam-empty-icon">
            <Icon name="settings" size={26} />
          </span>
          <h2>Your account does not have the administrator role.</h2>
          <p>
            Administrators are configured through the server’s{" "}
            <code>ADMIN_EMAILS</code> environment variable.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="EXAMINATION ADMINISTRATION"
        title="Content, blueprints and review."
        description="AI-generated items enter as drafts. Publishing requires human approval, and every change is audited."
      >
        <button className="button secondary" onClick={() => void refreshAll("Refreshed.")}>
          <Icon name="refresh" size={16} /> Refresh
        </button>
      </PageHeading>

      <nav className="exam-admin-tabs" aria-label="Administration sections">
        {(
          [
            ["overview", "Overview"],
            ["questions", "Question bank"],
            ["blueprints", "Exam builder"],
            ["ssw", "SSW fields"],
            ["passages", "Reading manager"],
            ["audit", "Audit log"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            className={tab === value ? "active" : ""}
            onClick={() => setTab(value)}
            aria-current={tab === value ? "page" : undefined}
          >
            {label}
          </button>
        ))}
      </nav>

      {message && (
        <p className="exam-success" role="status">
          <Icon name="check" size={16} /> {message}
        </p>
      )}
      {error && (
        <p className="exam-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Loading administration data…
        </div>
      ) : tab === "overview" && summary ? (
        <>
          <div className="exam-stat-grid">
            <div className="exam-stat-tile">
              <strong>{summary.questions.approved || 0}</strong>
              <span>Approved questions</span>
            </div>
            <div className="exam-stat-tile">
              <strong>{summary.questions.draft || 0}</strong>
              <span>Drafts awaiting review</span>
            </div>
            <div className="exam-stat-tile">
              <strong>{summary.blueprints}</strong>
              <span>Blueprints</span>
            </div>
            <div className="exam-stat-tile">
              <strong>{summary.audioScripts}</strong>
              <span>Listening scripts</span>
            </div>
            <div className="exam-stat-tile">
              <strong>{summary.recordings}</strong>
              <span>Reviewed recordings</span>
            </div>
            <div className="exam-stat-tile">
              <strong>{summary.submitted}</strong>
              <span>Submitted attempts</span>
            </div>
          </div>

          <div className="exam-analytics-grid">
            <section className="exam-panel">
              <div className="exam-panel-heading">
                <div>
                  <p className="eyebrow">CONTENT HEALTH</p>
                  <h2>Question bank by status</h2>
                </div>
              </div>
              <div className="exam-bar-list">
                {Object.entries(summary.questions).map(([status, count]) => (
                  <div className="exam-bar-row" key={status}>
                    <span>{status}</span>
                    <div className="exam-bar-track">
                      <span
                        style={{
                          width: `${Math.round((count / Math.max(1, Object.values(summary.questions).reduce((a, b) => a + b, 0))) * 100)}%`,
                        }}
                      />
                    </div>
                    <strong>{count}</strong>
                    <small>items</small>
                  </div>
                ))}
              </div>
              <p className="exam-note">
                Seed content: version {summary.seed?.version || "—"} ·{" "}
                {summary.passages} reading passages · {summary.industries} SSW
                fields.
              </p>
              <div className="exam-quality-checks">
                <span>
                  Duplicate prompts:{" "}
                  <strong>{summary.quality?.duplicatePrompts ?? 0}</strong>
                </span>
                <span>
                  Missing explanations:{" "}
                  <strong>{summary.quality?.missingExplanations ?? 0}</strong>
                </span>
                <span>
                  Listening without audio:{" "}
                  <strong>{summary.quality?.listeningWithoutAudio ?? 0}</strong>
                </span>
                <span>
                  Drafts awaiting review:{" "}
                  <strong>{summary.quality?.draftsAwaitingReview ?? 0}</strong>
                </span>
              </div>
            </section>

            <section className="exam-panel">
              <div className="exam-panel-heading">
                <div>
                  <p className="eyebrow">AI CONTENT PIPELINE</p>
                  <h2>Generate a draft, then review it</h2>
                </div>
              </div>
              <p className="exam-note">
                AI output is stored as a draft with provenance. It never enters a
                published mock examination until a human approves it.
              </p>
              <div className="exam-editor-grid">
                <label className="exam-field">
                  <span>Exam</span>
                  <select
                    value={aiForm.examType}
                    onChange={(event) =>
                      setAiForm({ ...aiForm, examType: event.target.value })
                    }
                  >
                    <option value="JLPT">JLPT</option>
                    <option value="JFT">JFT-Basic</option>
                    <option value="SSW">SSW</option>
                  </select>
                </label>
                <label className="exam-field">
                  <span>Level</span>
                  <select
                    value={aiForm.level}
                    onChange={(event) =>
                      setAiForm({ ...aiForm, level: event.target.value })
                    }
                  >
                    {["N5", "N4", "N3", "N2", "N1"].map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="exam-field">
                  <span>Section</span>
                  <select
                    value={aiForm.sectionType}
                    onChange={(event) =>
                      setAiForm({ ...aiForm, sectionType: event.target.value })
                    }
                  >
                    {[
                      "vocabulary",
                      "grammar",
                      "reading",
                      "listening",
                      "script-vocabulary",
                      "conversation",
                      "workplace-japanese",
                      "technical-skills",
                      "safety",
                    ].map((section) => (
                      <option key={section} value={section}>
                        {section}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="exam-field">
                  <span>Topic</span>
                  <input
                    value={aiForm.topic}
                    onChange={(event) =>
                      setAiForm({ ...aiForm, topic: event.target.value })
                    }
                  />
                </label>
                <label className="exam-field">
                  <span>Difficulty</span>
                  <select
                    value={aiForm.difficulty}
                    onChange={(event) =>
                      setAiForm({ ...aiForm, difficulty: event.target.value })
                    }
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </label>
                {aiForm.examType === "SSW" && (
                  <label className="exam-field">
                    <span>Industry</span>
                    <select
                      value={aiForm.industryId}
                      onChange={(event) =>
                        setAiForm({ ...aiForm, industryId: event.target.value })
                      }
                    >
                      <option value="">Shared</option>
                      {industries.map((industry) => (
                        <option key={industry.id} value={industry.id}>
                          {industry.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <button
                className="button primary"
                onClick={generateDraft}
                disabled={generating}
              >
                {generating ? "Generating…" : "Generate draft with AI"}
              </button>
            </section>
          </div>

          <section className="exam-panel">
            <div className="exam-panel-heading">
              <div>
                <p className="eyebrow">RECENT ADMINISTRATION ACTIONS</p>
                <h2>Audit trail</h2>
              </div>
              <button className="text-link" onClick={() => setTab("audit")}>
                View all
              </button>
            </div>
            <div className="exam-audit-list">
              {audit.slice(0, 8).map((entry) => (
                <div key={entry.id}>
                  <span>{entry.action}</span>
                  <strong>{entry.entityId || entry.entity}</strong>
                  <small>
                    {new Date(entry.createdAt).toLocaleString("en", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </small>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : tab === "questions" ? (
        <>
          <section className="exam-panel">
            <div className="exam-filter-bar">
              <label className="exam-search">
                <span className="sr-only">Search questions</span>
                <input
                  type="search"
                  placeholder="Search prompt, id or topic"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <label className="exam-field compact">
                <span>Status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  <option value="draft">Draft</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <label className="exam-field compact">
                <span>Exam</span>
                <select
                  value={examFilter}
                  onChange={(event) => {
                    setExamFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  <option value="JLPT">JLPT</option>
                  <option value="JFT">JFT</option>
                  <option value="SSW">SSW</option>
                </select>
              </label>
              <label className="exam-field compact">
                <span>Section</span>
                <select
                  value={sectionFilter}
                  onChange={(event) => {
                    setSectionFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  {[
                    "vocabulary",
                    "grammar",
                    "reading",
                    "listening",
                    "script-vocabulary",
                    "conversation",
                    "workplace-japanese",
                    "technical-skills",
                    "safety",
                  ].map((section) => (
                    <option key={section} value={section}>
                      {section}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="button primary"
                onClick={() => setEditor({ ...EMPTY_FORM })}
              >
                New question
              </button>
            </div>
            <div className="exam-table-scroll">
              <table className="exam-table">
                <thead>
                  <tr>
                    <th scope="col">Question</th>
                    <th scope="col">Exam</th>
                    <th scope="col">Section</th>
                    <th scope="col">Status</th>
                    <th scope="col">Version</th>
                    <th scope="col"><span className="sr-only">Edit</span></th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question) => (
                    <tr key={question.id}>
                      <th scope="row">
                        <span className="exam-admin-question-prompt">
                          {question.prompt.slice(0, 110)}
                          {question.prompt.length > 110 ? "…" : ""}
                        </span>
                        <small>{question.topic}</small>
                      </th>
                      <td>
                        {question.examType}
                        {question.level ? ` ${question.level}` : ""}
                      </td>
                      <td>{question.sectionType}</td>
                      <td>
                        <span className={`exam-status-pill ${question.reviewStatus}`}>
                          {question.reviewStatus}
                        </span>
                      </td>
                      <td>v{question.version}</td>
                      <td>
                        <button
                          className="text-link"
                          onClick={() => setEditor(formFromQuestion(question))}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="exam-pagination">
              <button
                className="button secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {Math.max(1, Math.ceil(questionTotal / 25))} ·{" "}
                {questionTotal} items
              </span>
              <button
                className="button secondary"
                disabled={page >= Math.ceil(questionTotal / 25)}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </>
      ) : tab === "blueprints" ? (
        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">EXAM BUILDER</p>
              <h2>Blueprint configuration</h2>
            </div>
            <select
              value={selectedBlueprint}
              onChange={(event) => selectBlueprint(event.target.value)}
              aria-label="Choose blueprint"
            >
              {blueprints.map((blueprint) => (
                <option key={blueprint.id} value={blueprint.id}>
                  {blueprint.title} (v{blueprint.version})
                </option>
              ))}
            </select>
          </div>
          <p className="exam-note">
            Edit timings, sections, composition counts, scoring sections and pass
            marks. Saving creates a new blueprint version; in-progress attempts
            keep their original configuration.
          </p>
          <textarea
            className="exam-blueprint-json"
            aria-label="Blueprint JSON"
            spellCheck={false}
            value={blueprintJson}
            onChange={(event) => setBlueprintJson(event.target.value)}
            rows={28}
          />
          <div className="exam-dialog-actions">
            <button
              className="button secondary"
              onClick={duplicateBlueprint}
            >
              Duplicate as new draft
            </button>
            <button
              className="button secondary"
              onClick={() => selectBlueprint(selectedBlueprint)}
            >
              Reset editor
            </button>
            <button className="button primary" onClick={saveBlueprint}>
              Save blueprint version
            </button>
          </div>
        </section>
      ) : tab === "ssw" ? (
        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">SSW MANAGER</p>
              <h2>Field registry and language requirements</h2>
            </div>
          </div>
          <p className="exam-note">
            Requirements are stored as versioned content configuration. Update
            them only against the current official SSW guidance. Archiving a field
            hides it from the public catalogue; existing attempts and results stay
            intact.
          </p>
          <div className="exam-industry-admin-grid">
            {adminIndustries.map((industry) => (
              <IndustryEditor
                key={industry.id}
                industry={industry}
                saving={savingIndustry === industry.id}
                onSave={saveIndustry}
              />
            ))}
          </div>
        </section>
      ) : tab === "passages" ? (
        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">READING MANAGER</p>
              <h2>Passages attached to reading questions</h2>
            </div>
          </div>
          <div className="exam-editor-grid">
            <label className="exam-field">
              <span>Passage id</span>
              <input
                value={passageDraft.id}
                onChange={(event) =>
                  setPassageDraft({ ...passageDraft, id: event.target.value })
                }
                placeholder="jlpt-n3-reading-example"
              />
            </label>
            <label className="exam-field">
              <span>Title</span>
              <input
                value={passageDraft.title}
                onChange={(event) =>
                  setPassageDraft({ ...passageDraft, title: event.target.value })
                }
              />
            </label>
            <label className="exam-field">
              <span>Exam</span>
              <select
                value={passageDraft.examType}
                onChange={(event) =>
                  setPassageDraft({ ...passageDraft, examType: event.target.value })
                }
              >
                <option value="JLPT">JLPT</option>
                <option value="JFT">JFT-Basic</option>
                <option value="SSW">SSW</option>
              </select>
            </label>
            <label className="exam-field">
              <span>Level</span>
              <select
                value={passageDraft.level}
                onChange={(event) =>
                  setPassageDraft({ ...passageDraft, level: event.target.value })
                }
              >
                {["N5", "N4", "N3", "N2", "N1", "A2", ""].map((level) => (
                  <option key={level || "none"} value={level}>
                    {level || "Not level-specific"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="exam-field">
            <span>Passage text</span>
            <textarea
              rows={4}
              value={passageDraft.text}
              onChange={(event) =>
                setPassageDraft({ ...passageDraft, text: event.target.value })
              }
            />
          </label>
          <label className="exam-field">
            <span>Reference translation (optional)</span>
            <textarea
              rows={2}
              value={passageDraft.translation}
              onChange={(event) =>
                setPassageDraft({
                  ...passageDraft,
                  translation: event.target.value,
                })
              }
            />
          </label>
          <label className="exam-field">
            <span>Review status</span>
            <select
              value={passageDraft.reviewStatus}
              onChange={(event) =>
                setPassageDraft({
                  ...passageDraft,
                  reviewStatus: event.target.value,
                })
              }
            >
              <option value="draft">Draft</option>
              <option value="reviewed">Reviewed</option>
              <option value="approved">Approved</option>
            </select>
          </label>
          <button
            className="button primary"
            onClick={savePassage}
            disabled={
              savingPassage ||
              !passageDraft.id.trim() ||
              !passageDraft.title.trim() ||
              !passageDraft.text.trim()
            }
          >
            {savingPassage ? "Saving…" : "Create reading passage"}
          </button>
          <div className="exam-passage-admin-list">
            {passages.map((passage) => (
              <article key={passage.id}>
                <div>
                  <strong>{passage.title}</strong>
                  <small>
                    {passage.id} · {passage.examType}
                    {passage.level ? ` ${passage.level}` : ""} ·{" "}
                    {passage.reviewStatus}
                  </small>
                </div>
                <p>{passage.text.slice(0, 260)}</p>
                {passage.translation && (
                  <details>
                    <summary>Translation</summary>
                    <p>{passage.translation}</p>
                  </details>
                )}
              </article>
            ))}
          </div>
        </section>
      ) : tab === "audit" ? (
        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">AUDIT LOG</p>
              <h2>Administrative actions</h2>
            </div>
          </div>
          <div className="exam-table-scroll">
            <table className="exam-table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Action</th>
                  <th scope="col">Entity</th>
                  <th scope="col">Actor</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      {new Date(entry.createdAt).toLocaleString("en", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>{entry.action}</td>
                    <td>{entry.entityId || entry.entity}</td>
                    <td>{entry.actorUserId || "system"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {editor && (
        <QuestionEditor
          form={editor}
          industries={industries}
          onClose={() => setEditor(null)}
          onSaved={(note) => {
            setEditor(null);
            void refreshAll(note);
          }}
        />
      )}
    </div>
  );
}