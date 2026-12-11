import { Icon, PageHeading } from "../../components/StudyUI";
import type { Catalog, ExamBlueprint } from "./types";

export function ExamJftCatalog({
  catalog,
  signedIn,
  onChoose,
}: {
  catalog: Catalog;
  signedIn: boolean;
  onChoose: (blueprint: ExamBlueprint, mode?: string) => void;
}) {
  const blueprint = catalog.blueprints.jft[0];
  if (!blueprint) {
    return (
      <div className="exam-panel exam-empty-state">
        <h2>The JFT-Basic preparation track is not available.</h2>
        <p>The examination blueprint could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="JFT-BASIC · 国際交流基金日本語基礎テスト"
        title="Practical Japanese for daily life and work."
        description="JFT-Basic is an independent computer-based test, not a JLPT N4 mock. This track practises script and vocabulary, conversation, listening and reading for real situations."
      >
        <div className="exam-heading-badge">
          <span className="exam-live-dot" /> A2 communication · CBT
        </div>
      </PageHeading>

      <div className="exam-catalog-layout">
        <section className="exam-panel exam-blueprint-hero">
          <div>
            <p className="eyebrow">PREPARATION TEST</p>
            <h2>{blueprint.title}</h2>
            <p>{blueprint.description}</p>
            <div className="exam-dialog-facts">
              <span>
                <Icon name="clock" size={16} /> {blueprint.durationMinutes} minutes
              </span>
              <span>
                <Icon name="target" size={16} /> Simulated{" "}
                {blueprint.scoring.passMark}/{blueprint.scoring.totalMax} pass standard
              </span>
              <span>
                <Icon name="cards" size={16} /> {blueprint.sections.length} CBT
                sections
              </span>
            </div>
            <div className="exam-card-actions">
              <button
                className="button primary"
                onClick={() => onChoose(blueprint, "full-mock")}
                disabled={!signedIn}
              >
                Start CBT simulation <Icon name="arrow" size={16} />
              </button>
              <button
                className="button secondary"
                onClick={() => onChoose(blueprint, "diagnostic")}
                disabled={!signedIn}
              >
                Diagnostic
              </button>
            </div>
          </div>
          <div className="exam-cbt-preview">
            <span className="exam-cbt-dot" />
            <span className="exam-cbt-dot" />
            <span className="exam-cbt-dot" />
            <p>Computer-based test interface</p>
            <strong>Question 8 of 32</strong>
            <div className="exam-cbt-option">A</div>
            <div className="exam-cbt-option selected">B</div>
            <div className="exam-cbt-option">C</div>
            <div className="exam-cbt-option">D</div>
          </div>
        </section>

        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">SECTION STRUCTURE</p>
              <h2>Four practical communication areas</h2>
            </div>
          </div>
          <div className="exam-section-table" role="table" aria-label="JFT-Basic sections">
            <div className="exam-section-table-head" role="row">
              <span role="columnheader">Section</span>
              <span role="columnheader">Questions</span>
              <span role="columnheader">Time</span>
              <span role="columnheader">Focus</span>
            </div>
            {blueprint.sections.map((section) => (
              <div className="exam-section-table-row" role="row" key={section.id}>
                <span role="cell">
                  <strong>{section.title}</strong>
                </span>
                <span role="cell">
                  {section.composition.reduce((sum, item) => sum + item.count, 0)}
                </span>
                <span role="cell">
                  {section.durationMinutes
                    ? `${section.durationMinutes} min`
                    : "No section limit"}
                </span>
                <span role="cell">{section.instructions}</span>
              </div>
            ))}
          </div>
          <p className="exam-note">
            The official test has approximately 50 questions and a 60-minute
            overall limit with no per-section limit. This preparation paper uses
            32 questions and the same whole-paper timing model.
          </p>
        </section>

        <section className="exam-panel">
          <div className="exam-panel-heading">
            <div>
              <p className="eyebrow">INDEPENDENT TRACK</p>
              <h2>Why JFT-Basic is separate from JLPT</h2>
            </div>
          </div>
          <div className="exam-compare-grid">
            <div>
              <strong>JFT-Basic</strong>
              <ul>
                <li>Everyday communication and workplace situations</li>
                <li>Computer-based listening and reading</li>
                <li>Accepted for the general SSW language route</li>
                <li>Not a measure of academic Japanese</li>
              </ul>
            </div>
            <div>
              <strong>JLPT</strong>
              <ul>
                <li>N5–N1 proficiency levels</li>
                <li>Language knowledge, reading and listening</li>
                <li>N4 or higher is also accepted for SSW</li>
                <li>Different purpose, scoring and section design</li>
              </ul>
            </div>
          </div>
          <div className="exam-dialog-notice">
            <Icon name="target" size={17} />
            <p>{blueprint.config.scoringDisclaimer}</p>
          </div>
          <a
            className="exam-source-link"
            href={blueprint.sourceUrl || "https://www.jpf.go.jp/jft-basic/e/"}
            target="_blank"
            rel="noreferrer"
          >
            Official JFT-Basic information <Icon name="arrow" size={14} />
          </a>
        </section>
      </div>
    </div>
  );
}