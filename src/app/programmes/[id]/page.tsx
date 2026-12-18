import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import ProgrammeCard from "@/components/ProgrammeCard";
import SaveButton from "@/components/SaveButton";
import {
  countdown,
  dateParts,
  formatLong,
  formatShort,
  humanFetchedAt,
  todayISO,
} from "@/lib/dates";
import {
  flagBadgeLabel,
  formatBand,
  formatTuition,
  groupLabel,
  isTuitionFree,
  languageSummary,
  semesterLabel,
  truncate,
} from "@/lib/format";
import type { SearchParams } from "@/lib/params";
import { getProgrammeDetail } from "@/lib/queries";
import type { DeadlineRow, LanguageTestRow, Section } from "@/lib/types";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "course", label: "Course details" },
  { id: "costs", label: "Costs / Funding" },
  { id: "requirements", label: "Requirements / Registration" },
  { id: "services", label: "Services" },
  { id: "contact", label: "Contact" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function parseSections(raw: string | null): Section[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (s): s is Section =>
            s && typeof s.label === "string" && typeof s.text === "string" && s.text.trim() !== "",
        )
      : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) return { title: "Programme not found" };
  const detail = getProgrammeDetail(pid);
  if (!detail) return { title: "Programme not found" };
  const p = detail.programme;
  const description =
    p.description_text && p.description_text.length > 40
      ? truncate(p.description_text.replace(/\s+/g, " "), 155)
      : `${p.course_type_label ?? "Study programme"} at ${p.academy ?? "a German university"}${p.city ? ` in ${p.city}` : ""}: IELTS and language requirements, admission requirements, tuition and application deadlines.`;
  return {
    title: `${p.course_name} — ${p.academy ?? "Germany"}`,
    description,
  };
}

export default async function ProgrammePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const pid = Number(id);
  if (!Number.isInteger(pid) || pid <= 0) notFound();
  const today = todayISO();
  const detail = getProgrammeDetail(pid, today);
  if (!detail) notFound();

  const { programme: p, tests, deadlines, fields, subjectGroups, related } = detail;
  const tabParam = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const activeTab: TabId = TABS.some((t) => t.id === tabParam)
    ? (tabParam as TabId)
    : "overview";

  const sections = parseSections(p.sections_json);
  const upcoming = deadlines.filter((d) => d.deadline_date && d.deadline_date >= today);
  const otherDeadlines = deadlines.filter((d) => !d.deadline_date || d.deadline_date < today);
  const nextDeadline = upcoming[0] ?? null;
  const nextCd = nextDeadline ? countdown(nextDeadline.deadline_date, today) : null;
  const nextParts = nextDeadline ? dateParts(nextDeadline.deadline_date) : null;

  const hasSubs =
    p.ielts_listening !== null ||
    p.ielts_reading !== null ||
    p.ielts_speaking !== null ||
    p.ielts_writing !== null;

  const enTests = tests.filter((t) => t.language === "english");
  const deTests = tests.filter((t) => t.language === "german");

  const HANDLED = new Set([
    "degree",
    "course location",
    "teaching language",
    "languages",
    "full-time / part-time",
    "mode of study",
    "programme duration",
    "beginning",
    "application periods",
    "combined master's degree / phd programme",
    "joint degree / double degree programme",
    "description/content",
    "tuition fees per semester",
    "semester contribution",
    "costs of living",
    "funding opportunities within the university",
    "description of the above-mentioned funding opportunities within the university",
    "academic admission requirements",
    "german language skills",
    "english language skills",
    "language requirements exemptions",
    "submit application via",
    "possibility of finding part-time employment",
    "accommodation",
    "career advisory services and programmes for future professionals",
    "support for international students and doctoral candidates",
    "general services and support for international students and doctoral candidates",
  ]);
  const extras = sections.filter(
    (s) => !HANDLED.has(s.label.toLowerCase()) && !s.label.trim().startsWith("."),
  );
  const serviceExtras = extras.filter((s) =>
    /support|counsel|career|accommodation|part-time|visa|buddy|welcome|health|insurance|child|depend|disab|refugee|service|ombud|mentor|tutor|leisure|excursion/i.test(
      s.label,
    ),
  );
  const costExtras = extras.filter(
    (s) =>
      !serviceExtras.includes(s) &&
      /fee|cost|fund|financ|scholar|stipend|grant|loan|earn|job/i.test(s.label),
  );
  const aboutExtras = extras.filter(
    (s) => !serviceExtras.includes(s) && !costExtras.includes(s),
  );

  const flagBadges = [
    p.gre_required ? "gre_required" : null,
    p.gmat_required ? "gmat_required" : null,
    p.work_experience_required ? "work_experience_required" : null,
    p.uni_assist ? "uni_assist" : null,
    p.aps_required ? "aps_required" : null,
  ].filter((x): x is string => Boolean(x));

  const languages = languageSummary(p.teaching_languages);
  // Parser blocks are separated by a marker for deadline extraction; show them as
  // plain paragraphs in the UI.
  const cleanPeriods = (text: string | null | undefined) =>
    text ? text.replace(/\n?<<<HR>>>\n?/g, "\n") : null;
  const proofText = (level: string | null, proof: number | null) =>
    level ? (proof === 0 ? "required/recommended, no proof required" : "required — certificate needed") : null;

  const mapHref =
    p.lat !== null && p.lng !== null
      ? `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=15/${p.lat}/${p.lng}`
      : null;

  return (
    <div className="detail-page">
      <div className="container">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          {p.course_type ? (
            <Link href={`/?level=${p.course_type}`}>{p.course_type_label}</Link>
          ) : (
            <span>{p.course_type_label}</span>
          )}
          <span aria-hidden="true">/</span>
          <span className="crumbs-current">{truncate(p.course_name, 48)}</span>
        </nav>

        <div className="detail-head">
          <div className="detail-head-main">
            <h1 className="detail-title">{p.course_name}</h1>
            <p className="detail-inst">
              {p.academy ?? "Institution not listed"}
              {p.city ? <span className="inst-city"> • {p.city}</span> : null}
            </p>
          </div>
          <div className="detail-actions">
            <SaveButton id={p.id} name={p.course_name} variant="full" />
            {p.website ? (
              <a
                href={p.website}
                target="_blank"
                rel="noreferrer noopener"
                className="btn btn-primary"
              >
                Course website
              </a>
            ) : null}
            {p.detail_url ? (
              <a
                href={p.detail_url}
                target="_blank"
                rel="noreferrer noopener"
                className="btn btn-ghost"
              >
                DAAD listing
              </a>
            ) : null}
          </div>
        </div>

        <div className="vitals" aria-label="Key requirements at a glance">
          <div className={`vital ${p.ielts_overall !== null ? "" : "vital--muted"}`}>
            <span className="vital-label">IELTS overall</span>
            <span className="vital-value">
              {p.ielts_overall !== null ? formatBand(p.ielts_overall) : "Not stated"}
            </span>
            <span className="vital-sub">
              {p.ielts_overall !== null
                ? hasSubs
                  ? `L ${formatBand(p.ielts_listening)} · R ${formatBand(p.ielts_reading)} · S ${formatBand(p.ielts_speaking)} · W ${formatBand(p.ielts_writing)}`
                  : "Minimum overall score stated on DAAD"
                : "No IELTS score in the DAAD listing"}
            </span>
          </div>
          <div className="vital">
            <span className="vital-label">English level</span>
            <span className="vital-value">{p.cefr_english ?? "Not specified"}</span>
            <span className="vital-sub">
              {proofText(p.cefr_english, p.english_proof_required) ??
                "Check English requirements"}
            </span>
          </div>
          <div className="vital">
            <span className="vital-label">German required</span>
            <span className="vital-value">
              {p.cefr_german ?? (p.german_requirements_text ? "None" : "Not stated")}
            </span>
            <span className="vital-sub">
              {proofText(p.cefr_german, p.german_proof_required) ??
                (p.german_requirements_text
                  ? "No German level required"
                  : "German requirement not stated on DAAD")}
            </span>
          </div>
          <div className="vital">
            <span className="vital-label">Tuition</span>
            <span className="vital-value">
              {isTuitionFree(p.tuition_fees) ? "Tuition-free" : formatTuition(p.tuition_fees)}
            </span>
            <span className="vital-sub">
              {isTuitionFree(p.tuition_fees)
                ? "No tuition fees per semester"
                : p.tuition_fees && /^[\d.,]+$/.test(p.tuition_fees.trim())
                  ? "Per semester, as listed on DAAD"
                  : "See costs tab"}
            </span>
          </div>
        </div>

        <nav className="detail-tabs" id="tabs" aria-label="Programme sections">
          {TABS.map((t, i) => (
            <span
              key={t.id}
              className={`detail-tabs__item ${i === TABS.length - 1 ? "is-last" : ""}`}
            >
              <Link
                href={`/programmes/${p.id}?tab=${t.id}#tabs`}
                className={`detail-tab ${activeTab === t.id ? "is-active" : ""}`}
                aria-current={activeTab === t.id ? "page" : undefined}
              >
                {t.label}
              </Link>
            </span>
          ))}
        </nav>

        <div className="detail-layout">
          <div className="detail-main">
            <h2 className="panel-title">{TABS.find((t) => t.id === activeTab)?.label}</h2>

            {activeTab === "overview" ? (
              <>
                <dl className="c-facts">
                  <FactRow label="Degree">
                    <span>{p.degree_awarded ?? p.course_type_label}</span>
                  </FactRow>
                  <FactRow label="Course location">
                    <span>{p.course_location ?? p.city ?? "—"}</span>
                  </FactRow>
                  <FactRow label="Teaching language">
                    <span>{languages}</span>
                  </FactRow>
                  <FactRow label="Full-time / part-time">
                    <span>{p.full_part_time ?? "—"}</span>
                  </FactRow>
                  {p.mode_of_study ? (
                    <FactRow label="Mode of study">
                      <span>{p.mode_of_study}</span>
                    </FactRow>
                  ) : null}
                  <FactRow label="Programme duration">
                    <span>{p.duration ?? "—"}</span>
                  </FactRow>
                  <FactRow label="Beginning">
                    <span>{p.beginning ?? "—"}</span>
                  </FactRow>
                  <FactRow label="Application periods">
                    <Prose
                      text={
                        cleanPeriods(p.application_periods_text) ||
                        p.application_deadline_summary ||
                        "No application period listed on DAAD."
                      }
                    />
                  </FactRow>
                  <FactRow label="Tuition fees per semester">
                    <span>{formatTuition(p.tuition_fees)}</span>
                  </FactRow>
                  {p.combined_master_phd ? (
                    <FactRow label="Combined Master's degree / PhD programme">
                      <span>{p.combined_master_phd}</span>
                    </FactRow>
                  ) : null}
                  <FactRow label="Joint degree / double degree programme">
                    <span>{p.joint_degree ?? "No"}</span>
                  </FactRow>
                  <FactRow label="Description / content">
                    <Prose text={p.description_text ?? "No description listed on DAAD."} />
                  </FactRow>
                </dl>
                <p className="panel-note">
                  Fields of study: {fields.join(", ") || p.subject || "—"}
                  {subjectGroups.length ? ` · Subject group: ${subjectGroups.join(", ")}` : ""}.{" "}
                  <Link className="inline-link" href={`/programmes/${p.id}?tab=requirements#tabs`}>
                    View deadlines and requirements
                  </Link>
                </p>
              </>
            ) : null}

            {activeTab === "course" ? (
              aboutExtras.length > 0 ? (
                <dl className="c-facts">
                  {aboutExtras.map((s) => (
                    <FactRow key={s.label} label={s.label}>
                      <Prose text={s.text} />
                    </FactRow>
                  ))}
                </dl>
              ) : (
                <p className="section-note">
                  No additional course details are listed on DAAD.
                </p>
              )
            ) : null}

            {activeTab === "costs" ? (
              <>
                <dl className="c-facts">
                  <FactRow label="Tuition fees per semester">
                    <Prose text={p.tuition_details_text ?? formatTuition(p.tuition_fees)} />
                  </FactRow>
                  {p.semester_contribution_text ? (
                    <FactRow label="Semester contribution">
                      <Prose text={p.semester_contribution_text} />
                    </FactRow>
                  ) : null}
                  {p.costs_of_living_text ? (
                    <FactRow label="Costs of living">
                      <Prose text={p.costs_of_living_text} />
                    </FactRow>
                  ) : null}
                  {p.funding_text ? (
                    <FactRow label="Funding opportunities within the university">
                      <Prose text={p.funding_text} />
                    </FactRow>
                  ) : null}
                  {costExtras
                    .filter((s) => s.label.toLowerCase() !== "more information on tuition fees")
                    .map((s) => (
                      <FactRow key={s.label} label={s.label}>
                        <Prose text={s.text} />
                      </FactRow>
                    ))}
                </dl>
                <p className="panel-note">
                  Tuition and living costs are self-reported by universities to DAAD and can
                  change per semester. Confirm current amounts with the university.
                </p>
              </>
            ) : null}

            {activeTab === "requirements" ? (
              <>
                {nextDeadline && nextParts && nextCd ? (
                  <div className="next-deadline">
                    <div className="next-deadline-date" aria-hidden="true">
                      <span className="nd-day">{nextParts.dayStr}</span>
                      <span className="nd-month">
                        {nextParts.monthShort}
                        <br />
                        {nextParts.year}
                      </span>
                    </div>
                    <div className="next-deadline-info">
                      <p className="nd-eyebrow">Next deadline</p>
                      <p className="nd-title">
                        {formatLong(nextDeadline.deadline_date)}
                        {nextDeadline.intake_label ? ` · ${nextDeadline.intake_label}` : ""}
                      </p>
                      <p className="nd-meta">
                        {groupLabel(
                          nextDeadline.applicant_group,
                          nextDeadline.applicant_group_raw,
                        )}
                        {nextDeadline.start_date
                          ? ` · application window opens ${formatShort(nextDeadline.start_date)}`
                          : ""}
                        {nextDeadline.date_inferred ? " · year inferred" : ""}
                      </p>
                    </div>
                    <span className={`next-deadline-count tone-${nextCd.tone}`}>
                      {nextCd.label}
                    </span>
                  </div>
                ) : (
                  <div className="callout">
                    <p className="callout-title">
                      {p.no_deadline
                        ? "No fixed application deadline"
                        : "No dated deadline listed"}
                    </p>
                    <p className="callout-body">
                      {p.application_deadline_summary
                        ? p.application_deadline_summary
                        : "DAAD does not list a dated deadline for this programme. Check the university's course website for the current application window."}
                    </p>
                  </div>
                )}

                <dl className="c-facts">
                  <FactRow label="Academic admission requirements">
                    <div className="flag-row">
                      {flagBadges.map((f) => (
                        <span key={f} className="badge badge-amber">
                          {flagBadgeLabel(f)}
                        </span>
                      ))}
                      {!p.gre_required && !p.gmat_required && !p.work_experience_required ? (
                        <span className="badge badge-green">
                          No GRE, GMAT or work experience stated
                        </span>
                      ) : null}
                    </div>
                    <Prose
                      text={
                        p.academic_requirements_text ??
                        "No academic admission requirements are listed on DAAD."
                      }
                    />
                  </FactRow>

                  <FactRow label="German language skills">
                    {p.cefr_german ? (
                      <p className="lang-summary">
                        <strong className="lang-level">{p.cefr_german}</strong>{" "}
                        {proofText(p.cefr_german, p.german_proof_required)}
                      </p>
                    ) : (
                      <p className="lang-summary lang-summary--none">
                        {p.german_requirements_text
                          ? "No German level required"
                          : "German requirement not stated on DAAD"}
                      </p>
                    )}
                    {deTests.length > 0 ? (
                      <TestTable tests={deTests} />
                    ) : (
                      <p className="section-note">
                        No individual German tests are listed on DAAD.
                      </p>
                    )}
                    {p.german_requirements_text ? (
                      deTests.length > 0 ? (
                        <details className="sub-details lang-raw">
                          <summary>Full DAAD wording</summary>
                          <p className="prose-text prose-text--small">
                            {p.german_requirements_text}
                          </p>
                        </details>
                      ) : (
                        <p className="prose-text prose-text--small">
                          {p.german_requirements_text}
                        </p>
                      )
                    ) : null}
                  </FactRow>

                  <FactRow label="English language skills">
                    {p.cefr_english ? (
                      <p className="lang-summary">
                        <strong className="lang-level">{p.cefr_english}</strong>{" "}
                        {proofText(p.cefr_english, p.english_proof_required)}
                      </p>
                    ) : null}
                    {p.ielts_evidence ? (
                      <p className="evidence-note">
                        <span className="evidence-label">IELTS score read from</span>{" "}
                        {p.ielts_evidence}
                      </p>
                    ) : null}
                    {enTests.length > 0 ? (
                      <TestTable tests={enTests} />
                    ) : (
                      <p className="section-note">
                        No individual English tests are listed on DAAD.
                      </p>
                    )}
                    {p.english_requirements_text ? (
                      enTests.length > 0 ? (
                        <details className="sub-details lang-raw">
                          <summary>Full DAAD wording</summary>
                          <p className="prose-text prose-text--small">
                            {p.english_requirements_text}
                          </p>
                        </details>
                      ) : (
                        <p className="prose-text prose-text--small">
                          {p.english_requirements_text}
                        </p>
                      )
                    ) : null}
                  </FactRow>

                  {p.language_exemptions_text ? (
                    <FactRow label="Language requirements exemptions">
                      <Prose text={p.language_exemptions_text} />
                    </FactRow>
                  ) : null}

                  <FactRow label="Application periods">
                    {upcoming.length > 0 ? (
                      <div className="table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Intake</th>
                              <th>Applicant group</th>
                              <th>Opens</th>
                              <th>Deadline</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {upcoming.map((d) => (
                              <DeadlineTableRow key={d.id} d={d} today={today} />
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="section-note">
                        No dated application period is listed on DAAD.
                      </p>
                    )}
                    {otherDeadlines.length > 0 ? (
                      <details className="sub-details">
                        <summary>
                          Earlier or undated deadlines ({otherDeadlines.length})
                        </summary>
                        <div className="table-wrap">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Intake</th>
                                <th>Applicant group</th>
                                <th>Opens</th>
                                <th>Deadline</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {otherDeadlines.map((d) => (
                                <DeadlineTableRow key={d.id} d={d} today={today} />
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    ) : null}
                    {deadlines.some((d) => d.date_inferred || d.semester_inferred) ? (
                      <p className="section-note">
                        Some dates show only a day and month on DAAD. Rows marked as inferred
                        use the next matching calendar date and the semester stated in the
                        listing; confirm the exact year with the university.
                      </p>
                    ) : null}
                    {p.joint_degree && p.joint_degree.toLowerCase() !== "no" ? (
                      <p className="inline-fact">
                        <span className="inline-fact-label">Joint / double degree</span>{" "}
                        {p.joint_degree}
                      </p>
                    ) : null}
                  </FactRow>

                  <FactRow label="Submit application via">
                    <Prose text={p.application_via ?? "See the university's course website."} />
                  </FactRow>
                </dl>
              </>
            ) : null}

            {activeTab === "services" ? (
              p.part_time_jobs_text ||
              p.accommodation_text ||
              p.career_services_text ||
              p.support_text ||
              serviceExtras.length > 0 ? (
                <dl className="c-facts">
                  {p.part_time_jobs_text ? (
                    <FactRow label="Possibility of finding part-time employment">
                      <Prose text={p.part_time_jobs_text} />
                    </FactRow>
                  ) : null}
                  {p.accommodation_text ? (
                    <FactRow label="Accommodation">
                      <Prose text={p.accommodation_text} />
                    </FactRow>
                  ) : null}
                  {p.career_services_text ? (
                    <FactRow label="Career advisory services and programmes for future professionals">
                      <Prose text={p.career_services_text} />
                    </FactRow>
                  ) : null}
                  {p.support_text ? (
                    <FactRow label="Support for international students and doctoral candidates">
                      <Prose text={p.support_text} />
                    </FactRow>
                  ) : null}
                  {serviceExtras.map((s) => (
                    <FactRow key={s.label} label={s.label}>
                      <Prose text={s.text} />
                    </FactRow>
                  ))}
                </dl>
              ) : (
                <p className="section-note">No services or support information is listed on DAAD.</p>
              )
            ) : null}

            {activeTab === "contact" ? (
              <dl className="c-facts">
                <FactRow label="Institution">
                  <span>{p.academy ?? "—"}</span>
                </FactRow>
                <FactRow label="Contact">
                  <Prose text={p.contact_text ?? "No contact details are listed on DAAD."} />
                </FactRow>
                <FactRow label="E-mail">
                  {p.email ? (
                    <a className="inline-link" href={`mailto:${p.email}`}>
                      {p.email}
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </FactRow>
                <FactRow label="Phone">
                  {p.phone ? (
                    <a className="inline-link" href={`tel:${p.phone.replace(/\s+/g, "")}`}>
                      {p.phone}
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </FactRow>
                <FactRow label="Website">
                  {p.website ? (
                    <a
                      className="inline-link"
                      href={p.website}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {p.website}
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </FactRow>
                <FactRow label="Address">
                  <span>{p.address ?? "—"}</span>
                </FactRow>
                {mapHref ? (
                  <FactRow label="Map">
                    <a className="inline-link" href={mapHref} target="_blank" rel="noreferrer noopener">
                      View on OpenStreetMap
                    </a>
                  </FactRow>
                ) : null}
                <FactRow label="Source">
                  <span>
                    {p.detail_url ? (
                      <a
                        className="inline-link"
                        href={p.detail_url}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        DAAD International Programmes listing #{p.id}
                      </a>
                    ) : (
                      `DAAD International Programmes listing #${p.id}`
                    )}
                    {p.fetched_at ? ` · last fetched ${humanFetchedAt(p.fetched_at)}` : ""}. Always
                    confirm requirements and deadlines on the university&apos;s website.
                  </span>
                </FactRow>
              </dl>
            ) : null}
          </div>

          <aside className="detail-side">
            <section className="side-contact">
              <h2 className="side-title">Contact</h2>
              <p className="side-contact-inst">{p.academy ?? "Institution not listed"}</p>
              {p.address ? <p className="side-contact-address">{p.address}</p> : null}
              {p.course_location && p.course_location !== p.city ? (
                <p className="side-contact-address">Course location: {p.course_location}</p>
              ) : null}
              <ul className="side-contact-links">
                {p.email ? (
                  <li>
                    <span className="side-link-label">E-Mail:</span>{" "}
                    <a href={`mailto:${p.email}`}>{p.email}</a>
                  </li>
                ) : null}
                {p.phone ? (
                  <li>
                    <span className="side-link-label">Phone:</span>{" "}
                    <a href={`tel:${p.phone.replace(/\s+/g, "")}`}>{p.phone}</a>
                  </li>
                ) : null}
                {p.website ? (
                  <li>
                    <span className="side-link-label">Web:</span>{" "}
                    <a href={p.website} target="_blank" rel="noreferrer noopener">
                      Course website
                    </a>
                  </li>
                ) : null}
                {mapHref ? (
                  <li>
                    <span className="side-link-label">Map:</span>{" "}
                    <a href={mapHref} target="_blank" rel="noreferrer noopener">
                      View on map
                    </a>
                  </li>
                ) : null}
              </ul>
              {p.contact_text ? (
                <details className="sub-details side-contact-more">
                  <summary>Full contact details</summary>
                  <p className="side-contact-text">{p.contact_text}</p>
                </details>
              ) : null}
            </section>

            <section className="side-contact side-source">
              <h2 className="side-title">Source</h2>
              <p className="side-meta">
                {p.detail_url ? (
                  <a href={p.detail_url} target="_blank" rel="noreferrer noopener">
                    DAAD International Programmes listing #{p.id}
                  </a>
                ) : (
                  `DAAD International Programmes listing #${p.id}`
                )}
              </p>
              {p.fetched_at ? (
                <p className="side-meta">Last fetched {humanFetchedAt(p.fetched_at)}</p>
              ) : null}
              <p className="side-meta">
                Always confirm requirements and deadlines on the university&apos;s website.
              </p>
            </section>
          </aside>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="container related">
          <div className="related-head">
            <h2 className="panel-title">Similar programmes</h2>
            <Link href="/" className="inline-link">
              Browse all programmes
            </Link>
          </div>
          <div className="result-list">
            {related.map((r) => (
              <ProgrammeCard key={r.id} p={r} today={today} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Prose({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return <p className="prose-text">{text}</p>;
}

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="c-facts__row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function DeadlineTableRow({ d, today }: { d: DeadlineRow; today: string }) {
  const cd = countdown(d.deadline_date, today);
  const date = d.deadline_date;
  return (
    <tr>
      <td>
        <span className="cell-strong">{d.intake_label ?? semesterLabel(d.semester)}</span>
        {d.semester && d.semester_inferred ? (
          <span className="cell-sub">semester inferred from date</span>
        ) : d.semester ? (
          <span className="cell-sub">{semesterLabel(d.semester)}</span>
        ) : null}
      </td>
      <td>
        <span className="cell-strong">
          {groupLabel(d.applicant_group, d.applicant_group_raw)}
        </span>
        {d.applicant_group_raw &&
        d.applicant_group_raw.length > 0 &&
        d.applicant_group !== "all" &&
        d.applicant_group !== "non_eu" ? (
          <span className="cell-sub" title={d.applicant_group_raw}>
            {truncate(d.applicant_group_raw, 60)}
          </span>
        ) : null}
      </td>
      <td className="cell-mono">{d.start_date ? formatShort(d.start_date) : "—"}</td>
      <td>
        <span className="cell-date">{date ? formatLong(date) : "No date"}</span>
        {date && d.date_inferred ? <span className="cell-sub">year inferred</span> : null}
        {d.raw_text ? (
          <span className="cell-raw" title={d.raw_text}>
            “{truncate(d.raw_text.replace(/^•\s*/, ""), 70)}”
          </span>
        ) : null}
      </td>
      <td>
        {cd ? (
          <span className={`status-pill tone-bg-${cd.tone}`}>{cd.label}</span>
        ) : (
          <span className="status-pill tone-bg-closed">Not listed</span>
        )}
      </td>
    </tr>
  );
}

function TestTable({ tests }: { tests: LanguageTestRow[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table data-table--tests">
        <thead>
          <tr>
            <th>Test / certificate</th>
            <th>Required score</th>
          </tr>
        </thead>
        <tbody>
          {tests.map((t, i) => {
            let subs: [string, number][] = [];
            try {
              const parsed = JSON.parse(t.subscores_json || "{}");
              subs = Object.entries(parsed)
                .filter(([, v]) => v !== null && v !== undefined)
                .map(([k, v]) => [k.replace(/_/g, " "), Number(v)]);
            } catch {
              subs = [];
            }
            return (
              <tr key={`${t.test_type}-${t.label}-${i}`}>
                <td>
                  <span className="cell-strong">{t.label ?? t.test_type}</span>
                  {subs.length > 0 ? (
                    <span className="cell-sub">
                      {subs
                        .map(
                          ([k, v]) =>
                            `${k.charAt(0).toUpperCase()}${k.slice(1)} ${Number.isInteger(v) ? v : v}`,
                        )
                        .join(" · ")}
                    </span>
                  ) : null}
                </td>
                <td className="cell-score">{t.score_text ?? "listed"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
