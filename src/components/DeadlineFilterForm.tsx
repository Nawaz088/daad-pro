"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  buildDeadlinesQuery,
  type DeadlineFilters,
} from "@/lib/deadlineParams";

interface Props {
  filters: DeadlineFilters;
  intakes: { intake_label: string; first_date: string }[];
  levels: { course_type: number; label: string; count: number }[];
}

export default function DeadlineFilterForm({ filters, intakes, levels }: Props) {
  const router = useRouter();
  const syncKey = JSON.stringify(filters);
  const [f, setF] = useState<DeadlineFilters>(filters);
  const [syncedKey, setSyncedKey] = useState(syncKey);

  if (syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    setF(filters);
  }

  function apply(next: DeadlineFilters) {
    setF(next);
    router.push(buildDeadlinesQuery(next), { scroll: false });
  }

  function update(patch: Partial<DeadlineFilters>) {
    apply({ ...f, ...patch, page: 1 });
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    apply({ ...f, page: 1 });
  }

  return (
    <form className="deadline-filters" method="get" action="/deadlines" onSubmit={onSubmit}>
      <label className="field deadline-search">
        <span className="field-label">Search deadlines</span>
        <input
          type="search"
          name="q"
          value={f.q}
          placeholder="Programme or university"
          onChange={(e) => setF({ ...f, q: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">Time window</span>
        <select name="within" value={f.within} onChange={(e) => update({ within: e.target.value })}>
          <option value="">All upcoming</option>
          <option value="30">Next 30 days</option>
          <option value="90">Next 90 days</option>
          <option value="180">Next 180 days</option>
        </select>
      </label>
      <label className="field">
        <span className="field-label">Intake</span>
        <select name="intake" value={f.intake} onChange={(e) => update({ intake: e.target.value })}>
          <option value="">Any intake</option>
          {intakes.map((i) => (
            <option key={i.intake_label} value={i.intake_label}>
              {i.intake_label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">Semester</span>
        <select
          name="semester"
          value={f.semester}
          onChange={(e) => update({ semester: e.target.value })}
        >
          <option value="">Any semester</option>
          <option value="winter">Winter semester</option>
          <option value="summer">Summer semester</option>
        </select>
      </label>
      <label className="field">
        <span className="field-label">Applicant group</span>
        <select name="group" value={f.group} onChange={(e) => update({ group: e.target.value })}>
          <option value="">Any group</option>
          <option value="all">All applicants</option>
          <option value="non_eu">Non-EU applicants</option>
          <option value="eu">EU / EEA applicants</option>
        </select>
      </label>
      <label className="field">
        <span className="field-label">Level</span>
        <select name="level" value={f.level} onChange={(e) => update({ level: e.target.value })}>
          <option value="">Any level</option>
          {levels.map((l) => (
            <option key={l.course_type} value={String(l.course_type)}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <div className="deadline-filter-actions">
        <button type="submit" className="btn btn-primary btn-sm">
          Apply
        </button>
        <Link href="/deadlines" className="btn btn-ghost btn-sm">
          Reset
        </Link>
      </div>
      <p className="deadline-filter-note">
        The <strong>Non-EU</strong> and <strong>EU / EEA</strong> options also include
        programmes whose deadline applies to all applicants.
      </p>
    </form>
  );
}
