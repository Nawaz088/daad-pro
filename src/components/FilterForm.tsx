"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { buildQuery, countActiveFilters, type Filters } from "@/lib/params";
import type { TaxonomyOptions } from "@/lib/types";

const IELTS_OPTIONS = ["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"];
const TOEFL_OPTIONS = ["70", "80", "90", "100", "110"];

interface Props {
  filters: Filters;
  options: TaxonomyOptions;
}

export default function FilterForm({ filters, options }: Props) {
  const router = useRouter();
  const syncKey = JSON.stringify(filters);
  const [f, setF] = useState<Filters>(filters);
  const [syncedKey, setSyncedKey] = useState(syncKey);
  const [open, setOpen] = useState(false);

  // Keep local state in step when the URL changes from outside (nav links, chips,
  // back/forward). Adjusting state during render is the recommended pattern here.
  if (syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    setF(filters);
  }

  function apply(next: Filters) {
    setF(next);
    router.push(buildQuery(next), { scroll: false });
  }

  function update(patch: Partial<Filters>) {
    apply({ ...f, ...patch, page: 1 });
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    apply({ ...f, page: 1 });
  }

  const activeCount = countActiveFilters(f);
  const hasBandFilter = Boolean(f.listening || f.reading || f.speaking || f.writing);
  const visibleFos = f.group
    ? options.fos.filter((x) => String(x.subject_group_id) === f.group)
    : options.fos;
  const fosGroups: { name: string; items: TaxonomyOptions["fos"] }[] = [];
  for (const item of visibleFos) {
    const last = fosGroups[fosGroups.length - 1];
    if (last && last.name === item.group_name) last.items.push(item);
    else fosGroups.push({ name: item.group_name, items: [item] });
  }

  function onGroupChange(value: string) {
    const stillValid =
      !f.fos ||
      !value ||
      options.fos.some(
        (x) => String(x.subject_group_id) === value && String(x.id) === f.fos,
      );
    update({ group: value, fos: stillValid ? f.fos : "" });
  }

  return (
    <form id="filters" method="get" action="/" className="filter-form" onSubmit={onSubmit}>
      <div className="filter-head">
        <div>
          <h2 className="filter-title">Refine results</h2>
          <p className="filter-active-count">
            {activeCount === 0
              ? "No filters applied"
              : `${activeCount} filter${activeCount === 1 ? "" : "s"} applied`}
          </p>
        </div>
        <div className="filter-head-actions">
          <Link href="/" className="reset-link">
            Reset
          </Link>
          <button
            type="button"
            className="filter-toggle"
            aria-expanded={open}
            aria-controls="filter-panel"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Hide filters" : "Show filters"}
          </button>
        </div>
      </div>

      <div id="filter-panel" className={`filter-panel ${open ? "is-open" : ""}`}>
        <section className="filter-section">
          <h3 className="filter-section-title">Study level &amp; language</h3>
          <Field label="Level">
            <select
              name="level"
              value={f.level}
              onChange={(e) => update({ level: e.target.value })}
            >
              <option value="">Any level</option>
              {options.levels.map((l) => (
                <option key={l.course_type} value={String(l.course_type)}>
                  {l.label} ({l.count})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Teaching language">
            <select name="lang" value={f.lang} onChange={(e) => update({ lang: e.target.value })}>
              <option value="">Any language</option>
              <option value="en">Taught in English</option>
              <option value="de">Taught in German</option>
              <option value="en_only">English only</option>
              <option value="de_only">German only</option>
            </select>
          </Field>
        </section>

        <section className="filter-section">
          <h3 className="filter-section-title">Subject &amp; place</h3>
          <Field label="Subject group">
            <select name="group" value={f.group} onChange={(e) => onGroupChange(e.target.value)}>
              <option value="">All subject groups</option>
              {options.subjectGroups.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.name} ({g.count})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Field of study">
            <select name="fos" value={f.fos} onChange={(e) => update({ fos: e.target.value })}>
              <option value="">All fields of study</option>
              {fosGroups.map((g) => (
                <optgroup key={g.name} label={g.name}>
                  {g.items.map((item) => (
                    <option key={item.id} value={String(item.id)}>
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="City">
            <select name="city" value={f.city} onChange={(e) => update({ city: e.target.value })}>
              <option value="">Any city</option>
              {options.cities.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city} ({c.count})
                </option>
              ))}
            </select>
          </Field>
        </section>

        <section className="filter-section filter-section--scores">
          <h3 className="filter-section-title">
            Your English scores <span className="tag-new">IELTS filter</span>
          </h3>
          <p className="filter-help">
            We keep programmes whose stated minimum is at or below your score. Programmes
            without a stated IELTS score stay visible with an{" "}
            <span className="badge badge-muted">IELTS not stated</span> label unless you
            switch them off.
          </p>
          <div className="field-grid">
            <Field label="IELTS overall">
              <select name="ielts" value={f.ielts} onChange={(e) => update({ ielts: e.target.value })}>
                <option value="">Any score</option>
                {IELTS_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="TOEFL iBT (0–120)">
              <select name="toefl" value={f.toefl} onChange={(e) => update({ toefl: e.target.value })}>
                <option value="">Any score</option>
                {TOEFL_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Checkbox
            name="exclude_no_ielts"
            checked={f.exclude_no_ielts === "1"}
            onChange={(v) => update({ exclude_no_ielts: v ? "1" : "" })}
            label="Only show programmes with a stated IELTS score"
          />
          <details className="band-details" open={hasBandFilter || undefined}>
            <summary>Add IELTS band scores (where stated)</summary>
            <p className="filter-note band-note">
              Most DAAD listings give only an overall IELTS score. Band filters exclude
              programmes that explicitly require a higher minimum in that skill; programmes
              that only state an overall score stay visible.
            </p>
            <div className="field-grid field-grid--four">
              <Field label="Listening">
                <select name="listening" value={f.listening} onChange={(e) => update({ listening: e.target.value })}>
                  <option value="">Any</option>
                  {IELTS_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Reading">
                <select name="reading" value={f.reading} onChange={(e) => update({ reading: e.target.value })}>
                  <option value="">Any</option>
                  {IELTS_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Speaking">
                <select name="speaking" value={f.speaking} onChange={(e) => update({ speaking: e.target.value })}>
                  <option value="">Any</option>
                  {IELTS_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Writing">
                <select name="writing" value={f.writing} onChange={(e) => update({ writing: e.target.value })}>
                  <option value="">Any</option>
                  {IELTS_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </Field>
            </div>
          </details>
        </section>

        <section className="filter-section">
          <h3 className="filter-section-title">Requirements</h3>
          <Field label="German requirement">
            <select name="german" value={f.german} onChange={(e) => update({ german: e.target.value })}>
              <option value="">Any German requirement</option>
              <option value="none">No German required</option>
              <option value="A2">German up to A2</option>
              <option value="B1">German up to B1</option>
              <option value="B2">German up to B2</option>
              <option value="C1">German up to C1</option>
            </select>
          </Field>
          <div className="check-list">
            <Checkbox
              name="no_gre"
              checked={f.no_gre === "1"}
              onChange={(v) => update({ no_gre: v ? "1" : "" })}
              label="No GRE required"
            />
            <Checkbox
              name="no_gmat"
              checked={f.no_gmat === "1"}
              onChange={(v) => update({ no_gmat: v ? "1" : "" })}
              label="No GMAT required"
            />
            <Checkbox
              name="no_work"
              checked={f.no_work === "1"}
              onChange={(v) => update({ no_work: v ? "1" : "" })}
              label="No work experience required"
            />
            <Checkbox
              name="tuition"
              checked={f.tuition === "free"}
              onChange={(v) => update({ tuition: v ? "free" : "" })}
              label="Tuition-free only"
            />
          </div>
          <p className="filter-note">
            These boxes hide only programmes whose DAAD listing explicitly asks for the
            requirement.
          </p>
        </section>

        <section className="filter-section">
          <h3 className="filter-section-title">Deadlines</h3>
          <Field
            label="Deadline semester"
            hint="Shows programmes with an upcoming deadline for this intake."
          >
            <select
              name="deadline_term"
              value={f.deadline_term}
              onChange={(e) => update({ deadline_term: e.target.value })}
            >
              <option value="">Any semester</option>
              <option value="winter">Winter semester</option>
              <option value="summer">Summer semester</option>
            </select>
          </Field>
          <Field label="Deadline status">
            <select name="deadline" value={f.deadline} onChange={(e) => update({ deadline: e.target.value })}>
              <option value="">Any deadline</option>
              <option value="upcoming">Has an upcoming deadline</option>
              <option value="open">Open for applications now</option>
              <option value="soon60">Closes in the next 60 days</option>
            </select>
          </Field>
          <p className="filter-note">
            Looking for a specific intake?{" "}
            <Link href="/deadlines" className="inline-link">
              Browse the deadline calendar
            </Link>
            .
          </p>
        </section>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary">
            Apply filters
          </button>
          <Link href="/" className="btn btn-ghost">
            Reset all
          </Link>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

function Checkbox({
  name,
  checked,
  onChange,
  label,
}: {
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        name={name}
        value="1"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
