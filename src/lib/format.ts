export function parseLanguages(raw: string | null | undefined): string[] {
  try {
    const arr = JSON.parse(raw || "[]");
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function languageSummary(raw: string | null | undefined): string {
  const l = parseLanguages(raw);
  if (!l.length) return "Language not specified";
  if (l.length === 1) return l[0];
  if (l.length === 2) return `${l[0]} & ${l[1]}`;
  return `${l[0]}, ${l[1]} +${l.length - 2}`;
}

export function formatBand(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
  const n = Number(v);
  return Number.isInteger(n) ? n.toFixed(1) : String(n);
}

export function formatNumber(v: number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  // Values like 6.5 keep their decimal, integers get thousands separators.
  if (!Number.isInteger(v)) return String(v);
  return v >= 1000 ? v.toLocaleString("en-US") : String(v);
}

export function isTuitionFree(tuition: string | null | undefined): boolean {
  return Boolean(tuition && /^no tuition/i.test(tuition.trim()));
}

/** DAAD's catalog often gives bare numbers ("4,740") meaning EUR per semester. */
export function formatTuition(tuition: string | null | undefined): string {
  if (!tuition) return "See details";
  const t = tuition.trim();
  if (/^\d[\d.,]*$/.test(t)) {
    const n = Number(t.replace(/,/g, ""));
    if (Number.isFinite(n)) {
      if (n === 0) return "Tuition-free";
      return `€${n.toLocaleString("en-US")}`;
    }
    return `€${t}`;
  }
  return t;
}

export function groupLabel(group: string | null | undefined, raw?: string | null): string {
  switch (group) {
    case "all":
      return "All applicants";
    case "non_eu":
      return "Non-EU applicants";
    case "eu":
      return "EU / EEA applicants";
    default:
      if (raw) return raw.length > 70 ? `${raw.slice(0, 67)}…` : raw;
      return "Applicants";
  }
}

export function semesterLabel(sem: string | null | undefined): string {
  if (sem === "winter") return "Winter semester";
  if (sem === "summer") return "Summer semester";
  return "Semester not stated";
}

export function flagBadgeLabel(flag: string): string {
  switch (flag) {
    case "gre_required":
      return "GRE required";
    case "gmat_required":
      return "GMAT required";
    case "work_experience_required":
      return "Work experience required";
    case "uni_assist":
      return "Apply via uni-assist";
    case "aps_required":
      return "APS certificate mentioned";
    default:
      return flag;
  }
}

export function deadlineSourceLabel(source: string | null | undefined): string {
  switch (source) {
    case "detail":
      return "DAAD application periods";
    case "catalog":
      return "DAAD catalogue summary";
    case "course_date":
      return "DAAD course dates";
    default:
      return "DAAD";
  }
}

export function testScoreWithScale(
  testType: string,
  variant: string | null | undefined,
  score: number | null | undefined,
): string {
  if (score === null || score === undefined) return "—";
  if (testType === "ielts") return formatBand(score);
  if ((testType === "toefl_ibt" || testType === "toefl_ibt_home") && variant === "since_2026") {
    return `${formatBand(score)} / 6`;
  }
  if (testType === "toefl_ibt" || testType === "toefl_ibt_home") return `${formatNumber(score)} / 120`;
  return formatNumber(score);
}

export function firstField(fields: string | null | undefined): string | null {
  if (!fields) return null;
  const first = fields.split("·")[0]?.trim();
  return first || null;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
