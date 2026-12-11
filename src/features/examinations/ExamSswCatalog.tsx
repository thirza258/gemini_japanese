import { useMemo, useState } from "react";
import { Icon, PageHeading } from "../../components/StudyUI";
import type { Catalog, ExamBlueprint } from "./types";

export function ExamSswCatalog({
  catalog,
  signedIn,
  onChoose,
}: {
  catalog: Catalog;
  signedIn: boolean;
  onChoose: (blueprint: ExamBlueprint, mode?: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [onlyType2, setOnlyType2] = useState(false);
  const filtered = useMemo(
    () =>
      catalog.industries.filter((industry) => {
        if (onlyType2 && !industry.type2) return false;
        const haystack = `${industry.name} ${industry.nameJa} ${industry.description} ${industry.competencies
          .map((competency) => competency.name)
          .join(" ")}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
      }),
    [catalog.industries, onlyType2, query],
  );

  function blueprint(id: string | null) {
    if (!id) return null;
    return catalog.blueprints.ssw.find((item) => item.id === id) || null;
  }

  return (
    <div className="exam-center">
      <PageHeading
        eyebrow="SPECIFIED SKILLED WORKER · 特定技能"
        title="Japanese for the job you are training to do."
        description="SSW is not another JLPT level. It combines a Japanese-language qualification with a separate sector skills test. Choose a field, then practise its vocabulary, safety rules, procedures and supervisor instructions."
      >
        <div className="exam-heading-badge">
          <span className="exam-live-dot" /> {catalog.industries.length} fields
        </div>
      </PageHeading>

      <section className="exam-ssw-explainer">
        <div>
          <p className="eyebrow">HOW THE PATHWAY WORKS</p>
          <h2>Language qualification + sector skills test.</h2>
          <p>
            The general Type 1 route requires JFT-Basic or JLPT N4 or higher,
            plus the skills test for the chosen field. Some roles have higher
            language requirements. This product prepares you, but it does not
            issue either qualification.
          </p>
        </div>
        <div className="exam-ssw-path">
          <span>1</span>
          <p>
            <strong>Japanese qualification</strong>
            <small>JFT-Basic or JLPT, depending on the field</small>
          </p>
          <span>2</span>
          <p>
            <strong>Sector skills test</strong>
            <small>Administered by the field’s testing body</small>
          </p>
          <span>3</span>
          <p>
            <strong>SSW registration</strong>
            <small>Verified through official procedures</small>
          </p>
        </div>
      </section>

      <div className="exam-filter-bar">
        <label className="exam-search">
          <span className="sr-only">Search SSW industries</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search fields, Japanese names or competencies"
          />
        </label>
        <label className="exam-checkbox">
          <input
            type="checkbox"
            checked={onlyType2}
            onChange={(event) => setOnlyType2(event.target.checked)}
          />
          Type 2 preparation available
        </label>
        <span className="exam-filter-count">
          {filtered.length} field{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="exam-panel exam-empty-state">
          <h2>No fields match that search.</h2>
          <p>Try an English name, a Japanese field name or a competency.</p>
          <button className="button secondary" onClick={() => setQuery("")}>
            Clear search
          </button>
        </div>
      ) : (
        <div className="exam-industry-grid">
          {filtered.map((industry) => {
            const type1 = blueprint(industry.blueprintId);
            const type2 = blueprint(industry.type2BlueprintId);
            return (
              <article className="exam-industry-card" key={industry.id}>
                <div className="exam-industry-head">
                  <div>
                    <span className="exam-industry-name-ja" lang="ja">
                      {industry.nameJa}
                    </span>
                    <h2>{industry.name}</h2>
                  </div>
                  <div className="exam-type-badges">
                    {industry.type1 && <span>Type 1</span>}
                    {industry.type2 && <span className="type2">Type 2</span>}
                  </div>
                </div>
                <p>{industry.description}</p>
                <div className="exam-language-requirement">
                  <Icon name="grammar" size={16} />
                  <span>{industry.languageRequirement}</span>
                </div>
                {industry.languageNote && (
                  <p className="exam-note">{industry.languageNote}</p>
                )}
                <div className="exam-competency-list">
                  {industry.competencies.map((competency) => (
                    <span key={competency.id}>{competency.name}</span>
                  ))}
                </div>
                <div className="exam-card-actions">
                  {type1 && (
                    <button
                      className="button primary"
                      onClick={() => onChoose(type1, "full-mock")}
                      disabled={!signedIn}
                    >
                      Type 1 simulation <Icon name="arrow" size={16} />
                    </button>
                  )}
                  {type2 && (
                    <button
                      className="button secondary"
                      onClick={() => onChoose(type2, "full-mock")}
                      disabled={!signedIn}
                    >
                      Type 2 simulation
                    </button>
                  )}
                  {!industry.type2 && (
                    <span className="exam-note">
                      Type 2 is not currently modelled for this field.
                    </span>
                  )}
                  {industry.type2 && !type2 && (
                    <span className="exam-note">
                      Type 2 is registered, but no practice blueprint is
                      configured yet.
                    </span>
                  )}
                </div>
                <a
                  className="exam-source-link"
                  href={industry.examReference}
                  target="_blank"
                  rel="noreferrer"
                >
                  Official SSW examination information{" "}
                  <Icon name="arrow" size={14} />
                </a>
              </article>
            );
          })}
        </div>
      )}

      <p className="exam-disclosure">
        <Icon name="target" size={15} /> Type 1 and Type 2 practice simulations
        share an independently authored competency bank. They are not official
        examinations, and Type 2 eligibility also depends on experience and
        current official rules.
      </p>
    </div>
  );
}