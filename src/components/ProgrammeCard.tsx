import Link from "next/link";
import {
  countdown,
  dateParts,
} from "@/lib/dates";
import {
  firstField,
  formatBand,
  isTuitionFree,
  languageSummary,
} from "@/lib/format";
import type { ProgrammeCardData } from "@/lib/types";
import SaveButton from "./SaveButton";

interface Props {
  p: ProgrammeCardData;
  today: string;
}

export default function ProgrammeCard({ p, today }: Props) {
  const cd = countdown(p.next_deadline, today);
  const parts = dateParts(p.next_deadline);
  const field = firstField(p.fields) ?? p.subject;
  const subs = [
    p.ielts_listening,
    p.ielts_reading,
    p.ielts_speaking,
    p.ielts_writing,
  ].filter((v): v is number => v !== null && v !== undefined);
  const minBand = subs.length ? Math.min(...subs) : null;

  return (
    <article className="ticket">
      <div className="ticket-body">
        <p className="ticket-meta">
          <span>{p.course_type_label ?? "Study programme"}</span>
          {field ? (
            <>
              <span className="meta-dot" aria-hidden="true">
                /
              </span>
              <span>{field}</span>
            </>
          ) : null}
        </p>
        <div className="ticket-head">
          <h3 className="ticket-title">
            <Link href={`/programmes/${p.id}`}>{p.course_name}</Link>
          </h3>
          <SaveButton id={p.id} name={p.course_name} variant="icon" />
        </div>
        <p className="ticket-inst">
          {p.academy ?? "Institution not listed"}
          {p.city ? <span className="inst-city"> · {p.city}</span> : null}
        </p>
        <div className="badge-row">
          <span className="badge badge-line">{languageSummary(p.teaching_languages)}</span>
          {p.ielts_overall !== null ? (
            <span
              className="badge badge-cobalt"
              title="Minimum IELTS overall score stated on DAAD"
            >
              IELTS {formatBand(p.ielts_overall)}
              {minBand !== null ? ` · bands ≥ ${formatBand(minBand)}` : ""}
            </span>
          ) : (
            <span
              className="badge badge-muted"
              title="The DAAD listing does not state an IELTS score. Check the English requirements on the programme page."
            >
              IELTS not stated
            </span>
          )}
          {p.ielts_overall === null && p.cefr_english ? (
            <span className="badge badge-line">English {p.cefr_english}</span>
          ) : null}
          {p.cefr_german ? (
            <span className="badge badge-line">German {p.cefr_german}</span>
          ) : p.has_german_info === 0 ? (
            <span className="badge badge-muted">German not stated</span>
          ) : (
            <span className="badge badge-green">No German required</span>
          )}
          {isTuitionFree(p.tuition_fees) ? (
            <span className="badge badge-green">Tuition-free</span>
          ) : null}
          {p.work_experience_required ? (
            <span className="badge badge-amber">Work experience required</span>
          ) : null}
        </div>
      </div>

      <Link
        href={`/programmes/${p.id}?tab=requirements#tabs`}
        className={`ticket-stub ${cd ? "" : "ticket-stub--none"}`}
        aria-label={
          cd
            ? `Next deadline ${p.next_deadline}: ${cd.label}`
            : "View deadline details"
        }
      >
        {parts && cd ? (
          <>
            <span className="stub-eyebrow">{p.next_intake ?? "Next deadline"}</span>
            <span className="stub-date" aria-hidden="true">
              <span className="stub-day">{parts.dayStr}</span>
              <span className="stub-month">
                {parts.monthShort}
                <br />
                {parts.year}
              </span>
            </span>
            <span className={`stub-countdown tone-${cd.tone}`}>{cd.label}</span>
            {p.upcoming_count > 1 ? (
              <span className="stub-more">+{p.upcoming_count - 1} more date{p.upcoming_count > 2 ? "s" : ""}</span>
            ) : null}
          </>
        ) : (
          <>
            <span className="stub-eyebrow">Deadline</span>
            <span className="stub-none-title">
              {p.no_deadline ? "No fixed deadline" : "Not listed on DAAD"}
            </span>
            <span className="stub-none-sub">
              {p.no_deadline ? "Check the university website" : "See programme details"}
            </span>
          </>
        )}
      </Link>
    </article>
  );
}
