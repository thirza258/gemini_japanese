import { useCallback, useEffect, useState } from "react";
import type { Level } from "../../data/curriculum";
import { Icon } from "../../components/StudyUI";
import { examApi } from "./examApi";
import { ExamAdmin } from "./ExamAdmin";
import { ExamAnalyticsPage } from "./ExamAnalyticsPage";
import { ExamDashboard } from "./ExamDashboard";
import { ExamJftCatalog } from "./ExamJftCatalog";
import { ExamJlptCatalog } from "./ExamJlptCatalog";
import { ExamResults } from "./ExamResults";
import { ExamSession } from "./ExamSession";
import { ExamSswCatalog } from "./ExamSswCatalog";
import { ExamStudyPlan } from "./ExamStudyPlan";
import { StartExamDialog } from "./StartExamDialog";
import type {
  AttemptHistoryItem,
  Catalog,
  ExamAnalytics,
  ExamBlueprint,
  ExamMode,
} from "./types";
import "./examinations.css";

export interface ExamRoute {
  view: string;
  id?: string;
}

export function ExaminationCenter({
  page,
  examRoute,
  signedIn,
  isAdmin,
  level,
  onOpenAccount,
  onNavigateExam,
  onLevelChange,
}: {
  page: string;
  examRoute: ExamRoute | null;
  signedIn: boolean;
  isAdmin: boolean;
  level: Level;
  onOpenAccount: () => void;
  onNavigateExam: (view: string, id?: string) => void;
  onLevelChange: (level: Level) => void;
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [analytics, setAnalytics] = useState<ExamAnalytics | null>(null);
  const [history, setHistory] = useState<AttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogBlueprint, setDialogBlueprint] = useState<ExamBlueprint | null>(null);
  const [dialogMode, setDialogMode] = useState<ExamMode>("full-mock");
  const [dialogOptions, setDialogOptions] = useState<{
    sectionId?: string;
    topic?: string;
  }>({});

  const loadCatalog = useCallback(async () => {
    const value = await examApi.getCatalog();
    setCatalog(value);
    return value;
  }, []);

  const loadAccountData = useCallback(async () => {
    if (!signedIn) {
      setAnalytics(null);
      setHistory([]);
      return;
    }
    const [analyticsValue, historyValue] = await Promise.all([
      examApi.getAnalytics(),
      examApi.getHistory(50),
    ]);
    setAnalytics(analyticsValue);
    setHistory(historyValue.attempts);
  }, [signedIn]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([loadCatalog(), loadAccountData()])
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof Error
              ? err.message
              : "The Examination Center could not load.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadAccountData, loadCatalog, signedIn]);

  useEffect(() => {
    if (!examRoute) return;
    if (cancelledView(examRoute.view)) return;
    void loadCatalog()
      .then(() => loadAccountData())
      .catch(() => undefined);
  }, [examRoute, loadAccountData, loadCatalog]);

  function choose(
    blueprint: ExamBlueprint,
    mode = "full-mock",
    options: { sectionId?: string; topic?: string } = {},
  ) {
    if (!signedIn) {
      onOpenAccount();
      return;
    }
    if (
      blueprint.examType === "JLPT" &&
      blueprint.level &&
      ["N5", "N4", "N3", "N2", "N1"].includes(blueprint.level)
    )
      onLevelChange(blueprint.level as Level);
    setDialogBlueprint(blueprint);
    setDialogMode(mode as ExamMode);
    setDialogOptions(options);
  }

  async function startExam(
    mode: ExamMode,
    options: { sectionId?: string; topic?: string },
  ) {
    if (!dialogBlueprint) return;
    try {
      const response = await examApi.startAttempt(
        dialogBlueprint.id,
        mode,
        options,
      );
      setDialogBlueprint(null);
      onNavigateExam("attempt", response.attempt.id);
    } catch (err) {
      throw err instanceof Error
        ? err
        : new Error("The examination could not start.");
    }
  }

  if (error && !catalog) {
    return (
      <div className="exam-center exam-panel exam-empty-state">
        <h2>The Examination Center is unavailable.</h2>
        <p>{error}</p>
        <button className="button secondary" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="exam-center">
        <div className="exam-loading" role="status">
          <span className="exam-spinner" /> Opening the Examination Center…
        </div>
      </div>
    );
  }

  const routeView = examRoute?.view || "dashboard";
  if (routeView === "attempt" && examRoute?.id) {
    if (!signedIn) {
      return (
        <div className="exam-center">
          <SignInRequired onOpenAccount={onOpenAccount} />
        </div>
      );
    }
    return (
      <ExamSession
        attemptId={examRoute.id}
        onResult={(id) => onNavigateExam("results", id)}
        onExit={() => onNavigateExam("exams")}
      />
    );
  }
  if (routeView === "results" && examRoute?.id) {
    if (!signedIn) {
      return (
        <div className="exam-center">
          <SignInRequired onOpenAccount={onOpenAccount} />
        </div>
      );
    }
    return (
      <ExamResults
        attemptId={examRoute.id}
        onBack={() => onNavigateExam("exams")}
        onRetake={(blueprintId) => {
          const blueprint = Object.values(catalog.blueprints)
            .flat()
            .find((item) => item.id === blueprintId);
          if (blueprint) choose(blueprint, "full-mock");
        }}
        onStudyPlan={() => onNavigateExam("plan")}
      />
    );
  }
  if (routeView === "plan") {
    return (
      <>
        <ExamStudyPlan
          catalog={catalog}
          signedIn={signedIn}
          onOpenAccount={onOpenAccount}
          onChoose={choose}
          onNavigateExam={onNavigateExam}
        />
        {dialogBlueprint && (
          <StartExamDialog
            blueprint={dialogBlueprint}
            modes={catalog.modes}
            defaultMode={dialogMode}
            initialSectionId={dialogOptions.sectionId}
            initialTopic={dialogOptions.topic}
            onClose={() => setDialogBlueprint(null)}
            onStart={startExam}
          />
        )}
      </>
    );
  }
  if (page === "jlpt") {
    return (
      <>
        <ExamJlptCatalog
          catalog={catalog}
          analytics={analytics}
          level={level}
          signedIn={signedIn}
          onLevelChange={onLevelChange}
          onChoose={choose}
        />
        {dialogBlueprint && (
          <StartExamDialog
            blueprint={dialogBlueprint}
            modes={catalog.modes}
            defaultMode={dialogMode}
            initialSectionId={dialogOptions.sectionId}
            initialTopic={dialogOptions.topic}
            onClose={() => setDialogBlueprint(null)}
            onStart={startExam}
          />
        )}
      </>
    );
  }
  if (page === "ssw") {
    return (
      <>
        <ExamSswCatalog catalog={catalog} signedIn={signedIn} onChoose={choose} />
        {dialogBlueprint && (
          <StartExamDialog
            blueprint={dialogBlueprint}
            modes={catalog.modes}
            defaultMode={dialogMode}
            initialSectionId={dialogOptions.sectionId}
            initialTopic={dialogOptions.topic}
            onClose={() => setDialogBlueprint(null)}
            onStart={startExam}
          />
        )}
      </>
    );
  }
  if (page === "jft") {
    return (
      <>
        <ExamJftCatalog catalog={catalog} signedIn={signedIn} onChoose={choose} />
        {dialogBlueprint && (
          <StartExamDialog
            blueprint={dialogBlueprint}
            modes={catalog.modes}
            defaultMode={dialogMode}
            initialSectionId={dialogOptions.sectionId}
            initialTopic={dialogOptions.topic}
            onClose={() => setDialogBlueprint(null)}
            onStart={startExam}
          />
        )}
      </>
    );
  }
  if (page === "analytics" || routeView === "analytics") {
    return (
      <>
        <ExamAnalyticsPage
          catalog={catalog}
          analytics={analytics}
          history={history}
          loading={loading}
          signedIn={signedIn}
          onOpenAccount={onOpenAccount}
          onChoose={choose}
          onNavigateExam={onNavigateExam}
        />
        {dialogBlueprint && (
          <StartExamDialog
            blueprint={dialogBlueprint}
            modes={catalog.modes}
            defaultMode={dialogMode}
            initialSectionId={dialogOptions.sectionId}
            initialTopic={dialogOptions.topic}
            onClose={() => setDialogBlueprint(null)}
            onStart={startExam}
          />
        )}
      </>
    );
  }
  if (page === "admin") {
    return (
      <ExamAdmin
        isAdmin={isAdmin}
        industries={catalog.industries.map((industry) => ({
          id: industry.id,
          name: industry.name,
        }))}
      />
    );
  }

  return (
    <>
      <ExamDashboard
        catalog={catalog}
        analytics={analytics}
        history={history}
        signedIn={signedIn}
        loading={loading}
        level={level}
        onOpenAccount={onOpenAccount}
        onChoose={choose}
        onNavigateExam={onNavigateExam}
      />
      {dialogBlueprint && (
        <StartExamDialog
          blueprint={dialogBlueprint}
          modes={catalog.modes}
          defaultMode={dialogMode}
          initialSectionId={dialogOptions.sectionId}
          initialTopic={dialogOptions.topic}
          onClose={() => setDialogBlueprint(null)}
          onStart={startExam}
        />
      )}
    </>
  );
}

function SignInRequired({ onOpenAccount }: { onOpenAccount: () => void }) {
  return (
    <section className="exam-signin-panel">
      <div>
        <p className="eyebrow">ACCOUNT REQUIRED</p>
        <h2>Sign in to open this examination attempt.</h2>
        <p>
          Attempts and results are private to the account that started them. Sign
          in with the same account to resume.
        </p>
      </div>
      <button className="button primary" onClick={onOpenAccount}>
        Sign in <Icon name="arrow" size={17} />
      </button>
    </section>
  );
}

function cancelledView(view: string) {
  return view === "attempt" || view === "results";
}