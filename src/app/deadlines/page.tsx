import type { Metadata } from "next";
import Link from "next/link";
import DeadlineFilterForm from "@/components/DeadlineFilterForm";
import Pagination from "@/components/Pagination";
import { countdown, dateParts, formatShort, monthLabel, todayISO, weekdayShort } from "@/lib/dates";
import { formatBand, groupLabel, languageSummary } from "@/lib/format";
import type { SearchParams } from "@/lib/params";
import { buildDeadlinesQuery, parseDeadlineFilters } from "@/lib/deadlineParams";
import { getDeadlinesPage, getTaxonomy } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deadline calendar — upcoming application deadlines",
  description:
    "Upcoming application deadlines for German study programmes, grouped by month and filterable by intake, semester, applicant group and study level.",
};

export default async function DeadlinesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseDeadlineFilters(sp);
  const today = todayISO();
  const result = getDeadlinesPage(filters, today);
  const { levels } = getTaxonomy();
  const start = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const end = Math.min(result.total, result.page * result.pageSize);

  const groups: { key: string; label: string; rows: typeof result.rows }[] = [];
  for (const row of result.rows) {
    const key = row.deadline_date.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else groups.push({ key, label: monthLabel(row.deadline_date), rows: [row] });
  }

  return (
    <>
      <section className="page-top">
        <div className="container">
          <h1 className="page-title">Application deadlines</h1>
          <p className="page-lead">
            Every upcoming application deadline in the DAAD database, in one timeline.
            Filter by intake, semester, applicant group or study level — then open the
            programme&apos;s Requirements / Registration tab.
          </p>
        </div>
      </section>

      <div className="daad-band">
      <div className="container deadlines-page">
        <DeadlineFilterForm filters={filters} intakes={result.intakes} levels={levels} />

        <div className="results-head deadlines-head">
          <div>
            <h2 className="results-title">Upcoming deadlines</h2>
            <p className="results-count">
              {result.total.toLocaleString()} deadline{result.total === 1 ? "" : "s"}
              {result.total > 0 ? ` · showing ${start}–${end}` : ""}
              {filters.within ? ` · within ${filters.within} days` : ""}
            </p>
          </div>
          <Link href="/" className="btn btn-ghost btn-sm">
            Filter programmes instead
          </Link>
        </div>

        {result.rows.length === 0 ? (
          <div className="empty">
            <h3>No deadlines match these filters</h3>
            <p>
              Widen the time window, choose another intake, or reset the filters to see
              every upcoming deadline.
            </p>
            <div className="empty-actions">
              <Link href="/deadlines" className="btn btn-primary">
                Reset deadline filters
              </Link>
            </div>
          </div>
        ) : (
          <div className="deadline-months">
            {groups.map((g) => (
              <section key={g.key} className="deadline-month" aria-label={g.label}>
                <div className="deadline-month-head">
                  <h3>{g.label}</h3>
                  <span>
                    {g.rows.length} deadline{g.rows.length === 1 ? "" : "s"} on this page
                  </span>
                </div>
                <ul className="deadline-list">
                  {g.rows.map((row) => {
                    const parts = dateParts(row.deadline_date);
                    const cd = countdown(row.deadline_date, today);
                    return (
                      <li key={row.deadline_id} className="deadline-row">
                        <Link
                          href={`/programmes/${row.programme_id}?tab=requirements#tabs`}
                          className="deadline-date-col"
                          aria-label={`Deadline ${formatShort(row.deadline_date)}`}
                        >
                          <span className="dl-weekday">{weekdayShort(row.deadline_date)}</span>
                          <span className="dl-day">{parts?.dayStr}</span>
                          <span className="dl-month">{parts?.monthShort}</span>
                        </Link>
                        <div className="deadline-info">
                          <Link
                            href={`/programmes/${row.programme_id}`}
                            className="deadline-name"
                          >
                            {row.course_name}
                          </Link>
                          <p className="deadline-inst">
                            {row.academy}
                            {row.city ? ` · ${row.city}` : ""}
                          </p>
                          <div className="badge-row">
                            {row.intake_label ? (
                              <span className="badge badge-line">{row.intake_label}</span>
                            ) : null}
                            <span className="badge badge-line">
                              {groupLabel(row.applicant_group, row.applicant_group_raw)}
                            </span>
                            {row.course_type_label ? (
                              <span className="badge badge-line">{row.course_type_label}</span>
                            ) : null}
                            {row.ielts_overall !== null ? (
                              <span className="badge badge-cobalt">
                                IELTS {formatBand(row.ielts_overall)}
                              </span>
                            ) : (
                              <span className="badge badge-muted">IELTS not stated</span>
                            )}
                            <span className="badge badge-muted">
                              {languageSummary(row.teaching_languages)}
                            </span>
                          </div>
                        </div>
                        <div className="deadline-status">
                          {cd ? (
                            <span className={`status-pill tone-bg-${cd.tone}`}>{cd.label}</span>
                          ) : null}
                          <span className="deadline-raw">
                            {row.start_date
                              ? `Opens ${formatShort(row.start_date)}`
                              : row.semester
                                ? `${row.semester === "winter" ? "Winter" : "Summer"} semester${
                                    row.semester_inferred ? " (inferred)" : ""
                                  }`
                                : row.source === "course_date"
                                  ? "Course date"
                                  : "DAAD deadline"}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        <Pagination
          page={result.page}
          pages={result.pages}
          buildHref={(p) => buildDeadlinesQuery(filters, { page: p })}
          label="Deadline pages"
        />
        <p className="results-footnote">
          Deadlines with only a day and month on DAAD are resolved to the next matching
          calendar date; rows marked “inferred” should be confirmed with the university.
          Always verify the final deadline on the official course website.
        </p>
      </div>
      </div>
    </>
  );
}
