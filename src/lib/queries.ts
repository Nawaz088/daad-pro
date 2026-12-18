import { all, get, type SqlParam } from "./db";
import { addDaysISO, todayISO } from "./dates";
import {
  DEADLINE_PAGE_SIZE,
  type DeadlineFilters,
} from "./deadlineParams";
import { DEFAULT_SORT, PAGE_SIZE, type Filters } from "./params";
import type {
  DeadlineRow,
  LanguageTestRow,
  ProgrammeCardData,
  ProgrammeDetailRow,
  SavedProgramme,
  TaxonomyOptions,
  UpcomingDeadline,
} from "./types";

const SEARCH_EXPR = `lower(
  p.course_name || ' ' || COALESCE(p.subject, '') || ' ' || COALESCE(p.academy, '') || ' ' ||
  COALESCE(p.city, '') || ' ' || COALESCE(p.description_text, '') || ' ' ||
  COALESCE((SELECT GROUP_CONCAT(f.name, ' ') FROM programme_fos pf
            JOIN fields_of_study f ON f.id = pf.fos_id WHERE pf.programme_id = p.id), '')
)`;

function likeEscape(token: string): string {
  return token.toLowerCase().replace(/[\\%_]/g, "\\$&");
}

function buildWhere(f: Filters, today: string): { sql: string; params: SqlParam[] } {
  const clauses: string[] = ["p.is_active = 1"];
  const params: SqlParam[] = [];

  if (f.q) {
    const tokens = f.q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const t of tokens) {
      clauses.push(`${SEARCH_EXPR} LIKE ? ESCAPE '\\'`);
      params.push(`%${likeEscape(t)}%`);
    }
  }
  if (f.level && /^\d+$/.test(f.level)) {
    clauses.push("p.course_type = ?");
    params.push(Number(f.level));
  }
  if (f.lang === "en") {
    clauses.push("p.teaching_languages LIKE '%\"English\"%'");
  } else if (f.lang === "de") {
    clauses.push("p.teaching_languages LIKE '%\"German\"%'");
  } else if (f.lang === "en_only") {
    clauses.push("p.teaching_languages = '[\"English\"]'");
  } else if (f.lang === "de_only") {
    clauses.push("p.teaching_languages = '[\"German\"]'");
  }
  if (f.group && /^\d+$/.test(f.group)) {
    clauses.push(
      "EXISTS (SELECT 1 FROM programme_subject_groups psg WHERE psg.programme_id = p.id AND psg.subject_group_id = ?)",
    );
    params.push(Number(f.group));
  }
  if (f.fos && /^\d+$/.test(f.fos)) {
    clauses.push(
      "EXISTS (SELECT 1 FROM programme_fos pf2 WHERE pf2.programme_id = p.id AND pf2.fos_id = ?)",
    );
    params.push(Number(f.fos));
  }
  if (f.city) {
    clauses.push("p.city = ? COLLATE NOCASE");
    params.push(f.city);
  }

  // ----- IELTS / English language filters ---------------------------------
  if (f.ielts) {
    const score = Number(f.ielts);
    if (Number.isFinite(score)) {
      if (f.exclude_no_ielts === "1") {
        clauses.push("p.ielts_overall IS NOT NULL AND p.ielts_overall <= ?");
      } else {
        clauses.push("(p.ielts_overall IS NULL OR p.ielts_overall <= ?)");
      }
      params.push(score);
    }
  } else if (f.exclude_no_ielts === "1") {
    // Checkbox can be used on its own to show only programmes with a stated score.
    clauses.push("p.ielts_overall IS NOT NULL");
  }
  for (const skill of ["listening", "reading", "speaking", "writing"] as const) {
    const raw = f[skill];
    if (!raw) continue;
    const score = Number(raw);
    if (!Number.isFinite(score)) continue;
    // Only exclude programmes that explicitly require a higher band; unstated
    // sub-scores stay visible and carry an "unknown" note in the UI.
    clauses.push(`(p.ielts_${skill} IS NULL OR p.ielts_${skill} <= ?)`);
    params.push(score);
  }
  if (f.toefl) {
    const score = Number(f.toefl);
    if (Number.isFinite(score)) {
      clauses.push("(p.toefl_ibt_min IS NULL OR p.toefl_ibt_min <= ?)");
      params.push(score);
    }
  }
  if (f.german === "none") {
    clauses.push("p.cefr_german IS NULL");
  } else if (["A2", "B1", "B2", "C1"].includes(f.german)) {
    const rank: Record<string, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
    clauses.push(
      "(p.cefr_german IS NULL OR CASE p.cefr_german WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 WHEN 'C2' THEN 6 ELSE 0 END <= ?)",
    );
    params.push(rank[f.german]);
  }

  // ----- academic / admission requirement filters -------------------------
  if (f.no_gre === "1") clauses.push("p.gre_required = 0");
  if (f.no_gmat === "1") clauses.push("p.gmat_required = 0");
  if (f.no_work === "1") clauses.push("p.work_experience_required = 0");
  if (f.tuition === "free") clauses.push("p.tuition_fees LIKE 'No tuition%'");

  // ----- deadline filters --------------------------------------------------
  if (f.deadline_term === "winter" || f.deadline_term === "summer") {
    clauses.push(
      "EXISTS (SELECT 1 FROM deadlines d WHERE d.programme_id = p.id AND d.deadline_date IS NOT NULL AND d.deadline_date >= ? AND d.semester = ?)",
    );
    params.push(today, f.deadline_term);
  }
  if (f.deadline === "upcoming") {
    clauses.push(
      "EXISTS (SELECT 1 FROM deadlines d WHERE d.programme_id = p.id AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?)",
    );
    params.push(today);
  } else if (f.deadline === "open") {
    clauses.push(
      "EXISTS (SELECT 1 FROM deadlines d WHERE d.programme_id = p.id AND d.deadline_date IS NOT NULL AND d.deadline_date >= ? AND (d.start_date IS NULL OR d.start_date <= ?))",
    );
    params.push(today, today);
  } else if (f.deadline === "soon60") {
    clauses.push(
      "EXISTS (SELECT 1 FROM deadlines d WHERE d.programme_id = p.id AND d.deadline_date IS NOT NULL AND d.deadline_date >= ? AND d.deadline_date <= ?)",
    );
    params.push(today, addDaysISO(today, 60));
  }

  return { sql: clauses.join(" AND "), params };
}

const CARD_SELECT = `
SELECT p.id, p.course_name, p.course_type, p.course_type_label, p.academy, p.city, p.subject,
       p.teaching_languages, p.duration, p.beginning, p.tuition_fees,
       p.ielts_overall, p.ielts_listening, p.ielts_reading, p.ielts_speaking, p.ielts_writing,
       p.ielts_subscores_stated, p.toefl_ibt_min, p.cefr_english, p.cefr_german,
       p.no_ielts_stated, p.no_deadline, p.gre_required, p.gmat_required,
       p.work_experience_required, p.uni_assist, p.website,
       (p.german_requirements_text IS NOT NULL AND trim(p.german_requirements_text) <> '') AS has_german_info,
       (SELECT MIN(d.deadline_date) FROM deadlines d
         WHERE d.programme_id = p.id AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?) AS next_deadline,
       (SELECT GROUP_CONCAT(sg.name, ' · ') FROM programme_subject_groups psg
         JOIN subject_groups sg ON sg.id = psg.subject_group_id WHERE psg.programme_id = p.id) AS subject_groups,
       (SELECT GROUP_CONCAT(f.name, ' · ') FROM programme_fos pf
         JOIN fields_of_study f ON f.id = pf.fos_id WHERE pf.programme_id = p.id) AS fields
FROM programmes p`;

function orderByFor(sort: string): string {
  switch (sort) {
    case "name":
      return "p.course_name COLLATE NOCASE ASC";
    case "ielts_asc":
      return "(p.ielts_overall IS NULL) ASC, p.ielts_overall ASC, p.course_name COLLATE NOCASE ASC";
    case "ielts_desc":
      return "(p.ielts_overall IS NULL) ASC, p.ielts_overall DESC, p.course_name COLLATE NOCASE ASC";
    case "deadline":
    default:
      return "(next_deadline IS NULL) ASC, next_deadline ASC, p.course_name COLLATE NOCASE ASC";
  }
}

function attachUpcoming(
  rows: ProgrammeCardData[],
  today: string,
  preferredSemester?: string,
): ProgrammeCardData[] {
  const ids = rows.map((r) => r.id);
  if (!ids.length) return rows;
  const marks = ids.map(() => "?").join(",");
  const dls = all<UpcomingDeadline>(
    `SELECT d.programme_id, d.deadline_date, d.intake_label, d.applicant_group,
            d.applicant_group_raw, d.semester, d.start_date
       FROM deadlines d
      WHERE d.programme_id IN (${marks}) AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?
      ORDER BY d.deadline_date ASC, d.start_date ASC,
               CASE d.applicant_group WHEN 'all' THEN 0 WHEN 'non_eu' THEN 1 WHEN 'eu' THEN 2 ELSE 3 END`,
    [...ids, today],
  );
  const byProg = new Map<number, UpcomingDeadline>();
  const counts = new Map<number, number>();
  const countsAll = new Map<number, number>();
  for (const d of dls) {
    if (!byProg.has(d.programme_id)) byProg.set(d.programme_id, d);
    countsAll.set(d.programme_id, (countsAll.get(d.programme_id) ?? 0) + 1);
  }
  // When the user filters by deadline semester, show the next deadline for that
  // semester on the card rather than an unrelated earlier intake.
  if (preferredSemester === "winter" || preferredSemester === "summer") {
    const preferred = new Map<number, UpcomingDeadline>();
    for (const d of dls) {
      if (d.semester !== preferredSemester) continue;
      if (!preferred.has(d.programme_id)) preferred.set(d.programme_id, d);
      counts.set(d.programme_id, (counts.get(d.programme_id) ?? 0) + 1);
    }
    for (const r of rows) {
      const p = preferred.get(r.id);
      if (p) byProg.set(r.id, p);
      else counts.set(r.id, countsAll.get(r.id) ?? 0);
    }
  } else {
    for (const [id, c] of countsAll) counts.set(id, c);
  }
  return rows.map((r) => {
    const d = byProg.get(r.id);
    return {
      ...r,
      next_deadline: d?.deadline_date ?? null,
      next_intake: d?.intake_label ?? null,
      next_group: d?.applicant_group ?? null,
      next_semester: d?.semester ?? null,
      upcoming_count: counts.get(r.id) ?? 0,
    };
  });
}

export function searchProgrammes(f: Filters, today = todayISO()) {
  const where = buildWhere(f, today);
  const total =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM programmes p WHERE ${where.sql}`, where.params)?.c ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  const offset = (page - 1) * PAGE_SIZE;
  const rows = all<ProgrammeCardData>(
    `${CARD_SELECT} WHERE ${where.sql} ORDER BY ${orderByFor(f.sort)} LIMIT ? OFFSET ?`,
    [today, ...where.params, PAGE_SIZE, offset],
  );
  return {
    rows: attachUpcoming(rows, today, f.deadline_term),
    total,
    page,
    pages,
    pageSize: PAGE_SIZE,
  };
}

export function getMeta(key: string): string | null {
  return get<{ value: string }>("SELECT value FROM meta WHERE key = ?", [key])?.value ?? null;
}

export function getTaxonomy(): TaxonomyOptions {
  const levels = all<{ course_type: number; label: string; count: number }>(
    `SELECT course_type, course_type_label AS label, COUNT(*) AS count
       FROM programmes WHERE is_active = 1 AND course_type IS NOT NULL
      GROUP BY course_type, course_type_label ORDER BY course_type`,
  );
  const subjectGroups = all<{ id: number; name: string; count: number }>(
    `SELECT sg.id, sg.name, COUNT(DISTINCT psg.programme_id) AS count
       FROM subject_groups sg
       LEFT JOIN programme_subject_groups psg ON psg.subject_group_id = sg.id
       LEFT JOIN programmes p ON p.id = psg.programme_id AND p.is_active = 1
      GROUP BY sg.id, sg.name ORDER BY sg.name COLLATE NOCASE`,
  );
  const fos = all<{ id: number; name: string; subject_group_id: number; group_name: string }>(
    `SELECT f.id, f.name, f.subject_group_id, sg.name AS group_name
       FROM fields_of_study f LEFT JOIN subject_groups sg ON sg.id = f.subject_group_id
      ORDER BY sg.name COLLATE NOCASE, f.name COLLATE NOCASE`,
  );
  const cities = all<{ city: string; count: number }>(
    `SELECT city, COUNT(*) AS count FROM programmes
      WHERE is_active = 1 AND city IS NOT NULL AND city <> ''
      GROUP BY city ORDER BY city COLLATE NOCASE`,
  );
  return { levels, subjectGroups, fos, cities };
}

export interface HomeStats {
  total: number;
  withIelts: number;
  withUpcomingDeadline: number;
  subjectGroupCount: number;
  lastSync: string | null;
  ticker: Array<{
    programme_id: number;
    course_name: string;
    academy: string | null;
    city: string | null;
    deadline_date: string;
    intake_label: string | null;
    applicant_group: string | null;
    semester: string | null;
  }>;
}

export function getHomeStats(today = todayISO()): HomeStats {
  const total = get<{ c: number }>("SELECT COUNT(*) AS c FROM programmes WHERE is_active = 1")?.c ?? 0;
  const withIelts =
    get<{ c: number }>(
      "SELECT COUNT(*) AS c FROM programmes WHERE is_active = 1 AND ielts_overall IS NOT NULL",
    )?.c ?? 0;
  const withUpcomingDeadline =
    get<{ c: number }>(
      `SELECT COUNT(DISTINCT d.programme_id) AS c FROM deadlines d
         JOIN programmes p ON p.id = d.programme_id
        WHERE p.is_active = 1 AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?`,
      [today],
    )?.c ?? 0;
  const subjectGroupCount = get<{ c: number }>("SELECT COUNT(*) AS c FROM subject_groups")?.c ?? 0;
  const raw = all<HomeStats["ticker"][number]>(
    `SELECT d.programme_id, d.deadline_date, d.intake_label, d.applicant_group, d.semester,
            p.course_name, p.academy, p.city
       FROM deadlines d JOIN programmes p ON p.id = d.programme_id
      WHERE p.is_active = 1 AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?
      ORDER BY d.deadline_date ASC,
               CASE d.applicant_group WHEN 'all' THEN 0 WHEN 'non_eu' THEN 1 WHEN 'eu' THEN 2 ELSE 3 END
      LIMIT 120`,
    [today],
  );
  const seen = new Set<number>();
  const ticker: HomeStats["ticker"] = [];
  for (const row of raw) {
    if (seen.has(row.programme_id)) continue;
    seen.add(row.programme_id);
    ticker.push(row);
    if (ticker.length >= 4) break;
  }
  return {
    total,
    withIelts,
    withUpcomingDeadline,
    subjectGroupCount,
    lastSync: getMeta("last_detail_crawl") ?? getMeta("last_catalog_sync"),
    ticker,
  };
}

export interface ProgrammeDetail {
  programme: ProgrammeDetailRow;
  tests: LanguageTestRow[];
  deadlines: DeadlineRow[];
  fields: string[];
  subjectGroups: string[];
  related: ProgrammeCardData[];
}

export function getProgrammeDetail(id: number, today = todayISO()): ProgrammeDetail | null {
  const programme = get<ProgrammeDetailRow>(
    "SELECT * FROM programmes WHERE id = ? AND is_active = 1",
    [id],
  );
  if (!programme) return null;
  const tests = all<LanguageTestRow>(
    `SELECT language, test_type, label, variant, score, score_text, subscores_json, raw_text
       FROM language_tests WHERE programme_id = ?
      ORDER BY CASE language WHEN 'english' THEN 0 ELSE 1 END, test_type,
               CASE variant WHEN 'before_2026' THEN 0 WHEN 'since_2026' THEN 1 ELSE 2 END, score`,
    [id],
  );
  const deadlines = all<DeadlineRow>(
    `SELECT id, programme_id, applicant_group, applicant_group_raw, semester, semester_inferred,
            intake_label, start_date, deadline_date, end_date, raw_text, source, date_inferred, confidence
       FROM deadlines WHERE programme_id = ?
      ORDER BY (deadline_date IS NULL) ASC, deadline_date ASC,
               CASE applicant_group WHEN 'all' THEN 0 WHEN 'non_eu' THEN 1 WHEN 'eu' THEN 2 ELSE 3 END,
               start_date ASC`,
    [id],
  );
  const fields = all<{ name: string }>(
    `SELECT f.name FROM programme_fos pf JOIN fields_of_study f ON f.id = pf.fos_id
      WHERE pf.programme_id = ? ORDER BY f.name`,
    [id],
  ).map((r) => r.name);
  const subjectGroups = all<{ name: string }>(
    `SELECT sg.name FROM programme_subject_groups psg JOIN subject_groups sg ON sg.id = psg.subject_group_id
      WHERE psg.programme_id = ? ORDER BY sg.name`,
    [id],
  ).map((r) => r.name);
  const related = all<ProgrammeCardData>(
    `SELECT p.id, p.course_name, p.course_type, p.course_type_label, p.academy, p.city, p.subject,
            p.teaching_languages, p.duration, p.beginning, p.tuition_fees,
            p.ielts_overall, p.ielts_listening, p.ielts_reading, p.ielts_speaking, p.ielts_writing,
            p.ielts_subscores_stated, p.toefl_ibt_min, p.cefr_english, p.cefr_german,
            p.no_ielts_stated, p.no_deadline, p.gre_required, p.gmat_required,
            p.work_experience_required, p.uni_assist, p.website,
            (p.german_requirements_text IS NOT NULL AND trim(p.german_requirements_text) <> '') AS has_german_info,
            NULL AS next_deadline, NULL AS next_intake, NULL AS next_group, NULL AS next_semester,
            0 AS upcoming_count, NULL AS subject_groups, NULL AS fields
       FROM programmes p
      WHERE p.is_active = 1 AND p.id <> ?
        AND EXISTS (SELECT 1 FROM programme_fos pf WHERE pf.programme_id = p.id
                     AND pf.fos_id IN (SELECT fos_id FROM programme_fos WHERE programme_id = ?))
      ORDER BY (p.city = ?) DESC, p.course_name COLLATE NOCASE ASC
      LIMIT 3`,
    [id, id, programme.city ?? ""],
  );
  return {
    programme,
    tests,
    deadlines,
    fields,
    subjectGroups,
    related: attachUpcoming(related, today),
  };
}

// --------------------------------------------------------------------------- //
// Deadline explorer
// --------------------------------------------------------------------------- //
export interface DeadlineListItem {
  deadline_id: number;
  programme_id: number;
  applicant_group: string | null;
  applicant_group_raw: string | null;
  semester: string | null;
  semester_inferred: number;
  intake_label: string | null;
  start_date: string | null;
  deadline_date: string;
  end_date: string | null;
  source: string;
  date_inferred: number;
  course_name: string;
  academy: string | null;
  city: string | null;
  course_type: number | null;
  course_type_label: string | null;
  ielts_overall: number | null;
  no_ielts_stated: number | null;
  tuition_fees: string | null;
  teaching_languages: string;
}

export function getDeadlinesPage(f: DeadlineFilters, today = todayISO()) {
  const clauses = ["p.is_active = 1", "d.deadline_date IS NOT NULL", "d.deadline_date >= ?"];
  const params: SqlParam[] = [today];
  if (f.within) {
    clauses.push("d.deadline_date <= ?");
    params.push(addDaysISO(today, Number(f.within)));
  }
  if (f.semester) {
    clauses.push("d.semester = ?");
    params.push(f.semester);
  }
  if (f.group === "all") {
    clauses.push("d.applicant_group = 'all'");
  } else if (f.group === "non_eu") {
    clauses.push("d.applicant_group IN ('non_eu', 'all')");
  } else if (f.group === "eu") {
    clauses.push("d.applicant_group IN ('eu', 'all')");
  }
  if (f.intake) {
    clauses.push("d.intake_label = ?");
    params.push(f.intake);
  }
  if (f.level) {
    clauses.push("p.course_type = ?");
    params.push(Number(f.level));
  }
  if (f.q) {
    const tokens = f.q.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const t of tokens) {
      clauses.push(
        `lower(p.course_name || ' ' || COALESCE(p.academy, '') || ' ' || COALESCE(p.city, '')) LIKE ? ESCAPE '\\'`,
      );
      params.push(`%${likeEscape(t)}%`);
    }
  }
  const where = clauses.join(" AND ");
  const total =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM deadlines d JOIN programmes p ON p.id = d.programme_id WHERE ${where}`,
      params,
    )?.c ?? 0;
  const pages = Math.max(1, Math.ceil(total / DEADLINE_PAGE_SIZE));
  const page = Math.min(f.page, pages);
  const rows = all<DeadlineListItem>(
    `SELECT d.id AS deadline_id, d.programme_id, d.applicant_group, d.applicant_group_raw,
            d.semester, d.semester_inferred, d.intake_label, d.start_date, d.deadline_date,
            d.end_date, d.source, d.date_inferred,
            p.course_name, p.academy, p.city, p.course_type, p.course_type_label,
            p.ielts_overall, p.no_ielts_stated, p.tuition_fees, p.teaching_languages
       FROM deadlines d JOIN programmes p ON p.id = d.programme_id
      WHERE ${where}
      ORDER BY d.deadline_date ASC, p.course_name COLLATE NOCASE ASC,
               CASE d.applicant_group WHEN 'all' THEN 0 WHEN 'non_eu' THEN 1 WHEN 'eu' THEN 2 ELSE 3 END,
               d.start_date ASC
      LIMIT ? OFFSET ?`,
    [...params, DEADLINE_PAGE_SIZE, (page - 1) * DEADLINE_PAGE_SIZE],
  );
  const intakes = all<{ intake_label: string; first_date: string }>(
    `SELECT d.intake_label, MIN(d.deadline_date) AS first_date
       FROM deadlines d JOIN programmes p ON p.id = d.programme_id
      WHERE p.is_active = 1 AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?
        AND d.intake_label IS NOT NULL
      GROUP BY d.intake_label ORDER BY first_date ASC`,
    [today],
  );
  return { rows, total, page, pages, pageSize: DEADLINE_PAGE_SIZE, intakes };
}

// --------------------------------------------------------------------------- //
// Saved / compare + API
// --------------------------------------------------------------------------- //
export function getSavedProgrammes(ids: number[], today = todayISO()): SavedProgramme[] {
  if (!ids.length) return [];
  const marks = ids.map(() => "?").join(",");
  const rows = all<Omit<SavedProgramme, "deadlines">>(
    `SELECT p.id, p.course_name, p.course_type_label, p.academy, p.city, p.subject,
            p.teaching_languages, p.duration, p.beginning, p.tuition_fees,
            p.ielts_overall, p.ielts_listening, p.ielts_reading, p.ielts_speaking, p.ielts_writing,
            p.ielts_subscores_stated, p.toefl_ibt_min, p.cefr_english, p.cefr_german,
            p.no_ielts_stated, p.no_deadline, p.gre_required, p.gmat_required,
            p.work_experience_required, p.uni_assist, p.website
       FROM programmes p WHERE p.is_active = 1 AND p.id IN (${marks})`,
    ids,
  );
  const dls = all<UpcomingDeadline & { programme_id: number }>(
    `SELECT d.programme_id, d.deadline_date, d.intake_label, d.applicant_group,
            d.applicant_group_raw, d.semester, d.start_date
       FROM deadlines d WHERE d.programme_id IN (${marks})
         AND d.deadline_date IS NOT NULL AND d.deadline_date >= ?
      ORDER BY d.deadline_date ASC, d.start_date ASC,
               CASE d.applicant_group WHEN 'all' THEN 0 WHEN 'non_eu' THEN 1 WHEN 'eu' THEN 2 ELSE 3 END`,
    [...ids, today],
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((r): r is Omit<SavedProgramme, "deadlines"> => Boolean(r))
    .map((r) => ({
      ...r,
      deadlines: dls.filter((d) => d.programme_id === r.id).slice(0, 4),
    }));
}

export function getFilteredTotalLabel(f: Filters): string {
  return f.q ? `“${f.q}”` : DEFAULT_SORT;
}
