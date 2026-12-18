import type { Metadata } from "next";
import Link from "next/link";
import FilterForm from "@/components/FilterForm";
import Pagination from "@/components/Pagination";
import ProgrammeCard from "@/components/ProgrammeCard";
import SortSelect from "@/components/SortSelect";
import { countdown, dateParts, humanFetchedAt, todayISO } from "@/lib/dates";
import {
  PAGE_SIZE,
  buildQuery,
  emptyFilters,
  parseFilters,
  type Filters,
  type SearchParams,
} from "@/lib/params";
import { getHomeStats, getTaxonomy, searchProgrammes } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studienkompass — German study programmes by IELTS score & deadline",
  description:
    "Search German study programmes by IELTS score, German level, admission requirements, tuition and semester deadlines. Data from the DAAD International Programmes database, refreshed weekly.",
};

const PRESERVED_KEYS: (keyof Filters)[] = [
  "level",
  "lang",
  "group",
  "fos",
  "city",
  "ielts",
  "exclude_no_ielts",
  "listening",
  "reading",
  "speaking",
  "writing",
  "toefl",
  "german",
  "no_gre",
  "no_gmat",
  "no_work",
  "tuition",
  "deadline_term",
  "deadline",
  "sort",
];

const QUICK_CHIPS: { label: string; patch: Partial<Filters> }[] = [
  { label: "IELTS 6.5 accepted", patch: { ielts: "6.5" } },
  { label: "English-taught master's", patch: { level: "2", lang: "en" } },
  { label: "No German required", patch: { german: "none" } },
  { label: "No GRE required", patch: { no_gre: "1" } },
  { label: "Tuition-free", patch: { tuition: "free" } },
  { label: "Open for applications", patch: { deadline: "open" } },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const today = todayISO();
  const result = searchProgrammes(filters, today);
  const options = getTaxonomy();
  const stats = getHomeStats(today);

  const start = result.total === 0 ? 0 : (result.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(result.total, result.page * PAGE_SIZE);
  const clearSearchHref = buildQuery({ ...filters, q: "", page: 1 });

  return (
    <>
      <section className="home-intro">
        <div className="container home-intro-grid">
          <div className="home-intro-main">
            <h1 className="page-title">Find your study programme in Germany</h1>
            <p className="page-lead">
              Search {stats.total.toLocaleString()} German study programmes and courses by
              your IELTS score, German level, admission requirements and semester deadlines
              — then compare them side by side.
            </p>

            <form className="daad-search" action="/" method="get" role="search">
              <label htmlFor="hero-q" className="sr-only">
                Search programmes, institutions, cities or subjects
              </label>
              <input
                key={filters.q}
                id="hero-q"
                name="q"
                type="search"
                defaultValue={filters.q}
                placeholder="Search item"
                autoComplete="off"
              />
              {PRESERVED_KEYS.map((k) =>
                filters[k] && filters[k] !== emptyFilters[k] ? (
                  <input key={k} type="hidden" name={k} value={String(filters[k])} />
                ) : null,
              )}
              <button type="submit" className="btn btn-primary daad-search-btn">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5 21 21" />
                </svg>
                <span>Search</span>
              </button>
            </form>

            <div className="quick-chips">
              <span className="quick-label">Popular searches</span>
              {QUICK_CHIPS.map((chip) => (
                <Link
                  key={chip.label}
                  href={buildQuery({ ...emptyFilters, ...chip.patch })}
                  className="quick-chip"
                >
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>

          <aside className="info-box next-deadlines" aria-label="Next application deadlines">
            <div className="info-box-head">
              <h2 className="info-box-title">Next deadlines</h2>
              <Link href="/deadlines" className="text-link">
                All deadlines
              </Link>
            </div>
            {stats.ticker.length > 0 ? (
              <ul className="ledger-list">
                {stats.ticker.map((row) => {
                  const parts = dateParts(row.deadline_date);
                  const cd = countdown(row.deadline_date, today);
                  return (
                    <li key={`${row.programme_id}-${row.deadline_date}`} className="ledger-item">
                      <span className="ledger-date" aria-hidden="true">
                        <span className="ledger-day">{parts?.dayStr}</span>
                        <span className="ledger-month">{parts?.monthShort}</span>
                      </span>
                      <span className="ledger-info">
                        <Link href={`/programmes/${row.programme_id}`} className="ledger-name">
                          {row.course_name}
                        </Link>
                        <span className="ledger-meta">
                          {row.academy}
                          {row.city ? ` · ${row.city}` : ""}
                          {row.intake_label ? ` · ${row.intake_label}` : ""}
                        </span>
                      </span>
                      <span className={`ledger-days tone-${cd?.tone ?? "far"}`}>
                        {cd ? (cd.days === 0 ? "today" : `${cd.days}d`) : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="ledger-empty">No upcoming deadlines in the current dataset.</p>
            )}
            <p className="info-box-foot">
              Deadlines are for the next available intake. Last data refresh:{" "}
              {humanFetchedAt(stats.lastSync)}.
            </p>
          </aside>
        </div>
      </section>

      <div className="daad-band">
        <div className="container stat-strip-inner" aria-label="Database at a glance">
          <div className="stat">
            <span className="stat-value">{stats.total.toLocaleString()}</span>
            <span className="stat-label">programmes &amp; courses</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.withIelts.toLocaleString()}</span>
            <span className="stat-label">with a stated IELTS score</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.withUpcomingDeadline.toLocaleString()}</span>
            <span className="stat-label">with an upcoming deadline</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.subjectGroupCount}</span>
            <span className="stat-label">subject groups</span>
          </div>
        </div>

        <div className="container explorer">
          <aside className="explorer-side">
            <FilterForm filters={filters} options={options} />
          </aside>

          <section className="explorer-results" id="results" aria-label="Search results">
            <div className="results-head">
              <div>
                <h2 className="results-title">
                  {filters.q ? `Results for “${filters.q}”` : "Programmes"}
                  {filters.q ? (
                    <Link href={clearSearchHref} className="results-clear">
                      Clear
                    </Link>
                  ) : null}
                </h2>
                <p className="results-count">
                  {result.total.toLocaleString()} programme{result.total === 1 ? "" : "s"}{" "}
                  available
                  {result.total > 0 ? ` · showing ${start}–${end}` : ""}
                </p>
              </div>
              <SortSelect filters={filters} />
            </div>

            {result.rows.length === 0 ? (
              <div className="empty">
                <h3>No programmes match every filter</h3>
                <p>
                  Try removing one requirement — for example, raise your IELTS score, allow
                  programmes without a stated IELTS score, or clear the deadline filter.
                </p>
                <div className="empty-actions">
                  <Link href={clearSearchHref} className="btn btn-primary">
                    Clear search text
                  </Link>
                  <Link href="/" className="btn btn-ghost">
                    Reset all filters
                  </Link>
                </div>
              </div>
            ) : (
              <div className="result-list">
                {result.rows.map((p) => (
                  <ProgrammeCard key={p.id} p={p} today={today} />
                ))}
              </div>
            )}

            <Pagination
              page={result.page}
              pages={result.pages}
              buildHref={(p) => buildQuery(filters, { page: p })}
              label="Programme results pages"
            />

            <p className="results-footnote">
              Deadlines and requirements are taken from DAAD listings. Dates marked as
              inferred are calculated from the listed day and month — always confirm them on
              the university website before applying.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
