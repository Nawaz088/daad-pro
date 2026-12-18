import type { SearchParams } from "./params";

export interface DeadlineFilters {
  within: string;
  semester: string;
  group: string;
  intake: string;
  level: string;
  q: string;
  page: number;
}

export const DEADLINE_PAGE_SIZE = 30;

export function parseDeadlineFilters(sp: SearchParams): DeadlineFilters {
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] ?? "" : v ?? "");
  const within = pick(sp.within);
  const semester = pick(sp.semester);
  const group = pick(sp.group);
  const level = pick(sp.level);
  const page = Number(pick(sp.page));
  const intake = pick(sp.intake);
  return {
    within: ["30", "90", "180"].includes(within) ? within : "",
    semester: ["winter", "summer"].includes(semester) ? semester : "",
    group: ["all", "non_eu", "eu"].includes(group) ? group : "",
    intake: /^[\w\s/–-]{1,40}$/.test(intake) ? intake : "",
    level: /^\d{1,3}$/.test(level) ? level : "",
    q: pick(sp.q).trim().slice(0, 100),
    page: Number.isFinite(page) && page >= 1 ? Math.min(Math.floor(page), 2000) : 1,
  };
}

export function buildDeadlinesQuery(
  f: DeadlineFilters,
  overrides: Partial<DeadlineFilters> = {},
): string {
  const nf = { ...f, ...overrides };
  const p = new URLSearchParams();
  if (nf.within) p.set("within", nf.within);
  if (nf.semester) p.set("semester", nf.semester);
  if (nf.group) p.set("group", nf.group);
  if (nf.intake) p.set("intake", nf.intake);
  if (nf.level) p.set("level", nf.level);
  if (nf.q) p.set("q", nf.q);
  if (nf.page > 1) p.set("page", String(nf.page));
  const qs = p.toString();
  return qs ? `/deadlines?${qs}` : "/deadlines";
}
