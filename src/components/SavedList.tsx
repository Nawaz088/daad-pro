"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { countdown, formatShort, todayISO } from "@/lib/dates";
import { formatTuition, groupLabel, languageSummary } from "@/lib/format";
import { SAVED_EVENT, readSaved, writeSaved } from "@/lib/saved";
import type { SavedProgramme } from "@/lib/types";

function yesNo(v: number | null | undefined, yes = "Required", no = "Not stated"): string {
  return v ? yes : no;
}

interface FetchResult {
  key: string;
  programmes: SavedProgramme[];
  error: string | null;
}

export default function SavedList() {
  const [ids, setIds] = useState<number[] | null>(null);
  const [result, setResult] = useState<FetchResult | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const sync = () => setIds(readSaved());
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAVED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const idsKey = ids ? ids.join(",") : "";

  useEffect(() => {
    if (!ids || ids.length === 0) return;
    const controller = new AbortController();
    let cancelled = false;
    const key = ids.join(",");
    fetch(`/api/programmes?ids=${key}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        const data = await res.json();
        if (!cancelled) {
          setResult({ key, programmes: data.programmes ?? [], error: null });
        }
      })
      .catch((err: unknown) => {
        if (cancelled || (err as { name?: string })?.name === "AbortError") return;
        setResult({
          key,
          programmes: [],
          error:
            "Could not load your saved programmes. Check that the server and database are running, then try again.",
        });
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [ids, reloadTick]);

  const remove = useCallback((id: number) => {
    writeSaved(readSaved().filter((x) => x !== id));
  }, []);

  if (ids === null) {
    return <p className="saved-status">Loading your saved list…</p>;
  }

  if (ids.length === 0) {
    return (
      <div className="empty saved-empty">
        <h2>Your saved list is empty</h2>
        <p>
          Tap the bookmark on any programme card to keep it here. Saved programmes stay
          in this browser — no account needed — and can be compared side by side.
        </p>
        <div className="empty-actions">
          <Link href="/" className="btn btn-primary">
            Find programmes
          </Link>
          <Link href="/?ielts=6.5" className="btn btn-ghost">
            Try IELTS 6.5 programmes
          </Link>
        </div>
      </div>
    );
  }

  const current = result && result.key === idsKey ? result : null;

  if (current?.error) {
    return (
      <div className="empty saved-empty">
        <h2>Something went wrong</h2>
        <p>{current.error}</p>
        <div className="empty-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setResult(null);
              setReloadTick((t) => t + 1);
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!current) {
    return <p className="saved-status">Loading saved programmes…</p>;
  }

  const programmes = current.programmes.filter((p) => ids.includes(p.id));
  const today = todayISO();
  const foundIds = new Set(programmes.map((p) => p.id));
  const missing = ids.filter((id) => !foundIds.has(id));

  return (
    <div className="saved-wrap">
      <div className="saved-toolbar">
        <p>
          <strong>{programmes.length}</strong> programme{programmes.length === 1 ? "" : "s"} saved
          {programmes.length > 1 ? " — compare them in the table below." : "."}
          {missing.length > 0 ? ` ${missing.length} saved item(s) are no longer listed.` : ""}
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => writeSaved([])}>
          Clear list
        </button>
      </div>

      <div className="saved-cards">
        {programmes.map((p) => {
          const next = p.deadlines[0];
          const cd = next ? countdown(next.deadline_date, today) : null;
          return (
            <article key={p.id} className="saved-card">
              <div className="saved-card-main">
                <p className="ticket-meta">
                  {p.course_type_label ?? "Study programme"}
                  {p.city ? ` / ${p.city}` : ""}
                </p>
                <h2 className="saved-card-title">
                  <Link href={`/programmes/${p.id}`}>{p.course_name}</Link>
                </h2>
                <p className="ticket-inst">{p.academy}</p>
                <div className="badge-row">
                  {p.ielts_overall !== null ? (
                    <span className="badge badge-cobalt">IELTS {p.ielts_overall.toFixed(1)}</span>
                  ) : (
                    <span className="badge badge-muted">IELTS not stated</span>
                  )}
                  {p.cefr_german ? (
                    <span className="badge badge-line">German {p.cefr_german}</span>
                  ) : (
                    <span className="badge badge-green">No German required</span>
                  )}
                  <span className="badge badge-line">{languageSummary(p.teaching_languages)}</span>
                </div>
              </div>
              <div className="saved-card-side">
                {next && cd ? (
                  <p className="saved-card-deadline">
                    <span className={`tone-${cd.tone}`}>{cd.label}</span>
                    <span>
                      {formatShort(next.deadline_date)}
                      {next.intake_label ? ` · ${next.intake_label}` : ""}
                    </span>
                  </p>
                ) : (
                  <p className="saved-card-deadline">
                    <span>No dated deadline</span>
                  </p>
                )}
                <div className="saved-card-actions">
                  <Link href={`/programmes/${p.id}`} className="btn btn-primary btn-sm">
                    Open
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => remove(p.id)}
                    aria-label={`Remove ${p.course_name} from saved list`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {programmes.length > 1 ? (
        <section className="compare-section" aria-label="Compare saved programmes">
          <h2 className="section-title">Side-by-side comparison</h2>
          <div className="table-wrap compare-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Criterion</th>
                  {programmes.map((p) => (
                    <th key={p.id} scope="col">
                      <Link href={`/programmes/${p.id}`}>{p.course_name}</Link>
                      <span>{p.academy}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <CompareRow label="Level" values={programmes.map((p) => p.course_type_label ?? "—")} />
                <CompareRow label="City" values={programmes.map((p) => p.city ?? "—")} />
                <CompareRow
                  label="Teaching language"
                  values={programmes.map((p) => languageSummary(p.teaching_languages))}
                />
                <CompareRow label="Duration" values={programmes.map((p) => p.duration ?? "—")} />
                <CompareRow label="Beginning" values={programmes.map((p) => p.beginning ?? "—")} />
                <CompareRow
                  label="IELTS overall"
                  values={programmes.map((p) =>
                    p.ielts_overall !== null ? p.ielts_overall.toFixed(1) : "Not stated",
                  )}
                  highlight
                />
                <CompareRow
                  label="IELTS bands (L / R / S / W)"
                  values={programmes.map((p) =>
                    p.ielts_listening === null &&
                    p.ielts_reading === null &&
                    p.ielts_speaking === null &&
                    p.ielts_writing === null
                      ? p.ielts_overall !== null
                        ? "Overall only"
                        : "Not stated"
                      : [p.ielts_listening, p.ielts_reading, p.ielts_speaking, p.ielts_writing]
                          .map((v) => (v !== null ? v.toFixed(1) : "—"))
                          .join(" / "),
                  )}
                />
                <CompareRow
                  label="TOEFL iBT (0–120)"
                  values={programmes.map((p) =>
                    p.toefl_ibt_min !== null ? String(p.toefl_ibt_min) : "Not stated",
                  )}
                />
                <CompareRow
                  label="English level (CEFR)"
                  values={programmes.map((p) => p.cefr_english ?? "Not specified")}
                />
                <CompareRow
                  label="German required"
                  values={programmes.map((p) =>
                    p.cefr_german ? `German ${p.cefr_german}` : "None required",
                  )}
                />
                <CompareRow
                  label="Tuition"
                  values={programmes.map((p) => formatTuition(p.tuition_fees))}
                />
                <CompareRow
                  label="GRE"
                  values={programmes.map((p) => yesNo(p.gre_required))}
                />
                <CompareRow
                  label="GMAT"
                  values={programmes.map((p) => yesNo(p.gmat_required))}
                />
                <CompareRow
                  label="Work experience"
                  values={programmes.map((p) => yesNo(p.work_experience_required))}
                />
                <CompareRow
                  label="Apply via uni-assist"
                  values={programmes.map((p) => yesNo(p.uni_assist, "Yes", "Not mentioned"))}
                />
                <tr>
                  <th scope="row">Upcoming deadlines</th>
                  {programmes.map((p) => (
                    <td key={p.id}>
                      {p.deadlines.length === 0 ? (
                        <span className="compare-muted">None dated</span>
                      ) : (
                        <ul className="compare-deadlines">
                          {p.deadlines.slice(0, 3).map((d, i) => (
                            <li key={`${d.deadline_date}-${i}`}>
                              <strong>{formatShort(d.deadline_date)}</strong>
                              <span>
                                {d.intake_label ?? "Intake"} · {groupLabel(d.applicant_group, d.applicant_group_raw)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Links</th>
                  {programmes.map((p) => (
                    <td key={p.id}>
                      <Link href={`/programmes/${p.id}`} className="inline-link">
                        Programme page
                      </Link>
                      {p.website ? (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            href={p.website}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-link"
                          >
                            Course website
                          </a>
                        </>
                      ) : null}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="results-footnote">
            “Not stated” means the DAAD listing does not give a value. Always confirm
            requirements and deadlines on the university&apos;s website.
          </p>
        </section>
      ) : null}
    </div>
  );
}

function CompareRow({
  label,
  values,
  highlight = false,
}: {
  label: string;
  values: string[];
  highlight?: boolean;
}) {
  return (
    <tr>
      <th scope="row">{label}</th>
      {values.map((v, i) => (
        <td key={i} className={highlight ? "compare-highlight" : undefined}>
          {v}
        </td>
      ))}
    </tr>
  );
}
