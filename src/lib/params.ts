export type SearchParams = Record<string, string | string[] | undefined>;

export interface Filters {
  q: string;
  level: string;
  lang: string;
  group: string;
  fos: string;
  city: string;
  ielts: string;
  exclude_no_ielts: string;
  listening: string;
  reading: string;
  speaking: string;
  writing: string;
  toefl: string;
  german: string;
  no_gre: string;
  no_gmat: string;
  no_work: string;
  tuition: string;
  deadline_term: string;
  deadline: string;
  sort: string;
  page: number;
}

export const PAGE_SIZE = 12;
export const DEFAULT_SORT = "deadline";

export const emptyFilters: Filters = {
  q: "",
  level: "",
  lang: "",
  group: "",
  fos: "",
  city: "",
  ielts: "",
  exclude_no_ielts: "",
  listening: "",
  reading: "",
  speaking: "",
  writing: "",
  toefl: "",
  german: "",
  no_gre: "",
  no_gmat: "",
  no_work: "",
  tuition: "",
  deadline_term: "",
  deadline: "",
  sort: DEFAULT_SORT,
  page: 1,
};

const ALLOWED: Record<string, string[]> = {
  lang: ["en", "de", "en_only", "de_only"],
  german: ["none", "A2", "B1", "B2", "C1"],
  tuition: ["free"],
  deadline_term: ["winter", "summer"],
  deadline: ["upcoming", "open", "soon60"],
  sort: ["deadline", "name", "ielts_asc", "ielts_desc"],
};

const NUMERIC_KEYS = ["level", "group", "fos"] as const;
const SCORE_KEYS = [
  "ielts",
  "listening",
  "reading",
  "speaking",
  "writing",
  "toefl",
] as const;
const BOOL_KEYS = [
  "exclude_no_ielts",
  "no_gre",
  "no_gmat",
  "no_work",
] as const;

function first(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

export function parseFilters(sp: SearchParams): Filters {
  const f: Filters = { ...emptyFilters };
  const q = first(sp.q).trim().slice(0, 120);
  f.q = q;
  for (const key of NUMERIC_KEYS) {
    const v = first(sp[key]);
    if (/^\d{1,6}$/.test(v)) f[key] = v;
  }
  for (const key of SCORE_KEYS) {
    const v = first(sp[key]);
    const n = Number(v);
    if (v && Number.isFinite(n) && n >= 0 && n <= 200) {
      // IELTS bands are always shown with one decimal (6 -> "6.0"); TOEFL is an integer.
      f[key] = key === "toefl" ? String(Math.round(n)) : n.toFixed(1);
    }
  }
  for (const key of BOOL_KEYS) {
    f[key] = first(sp[key]) === "1" ? "1" : "";
  }
  const city = first(sp.city);
  if (city) f.city = city.slice(0, 120);
  for (const [key, allowed] of Object.entries(ALLOWED)) {
    const v = first(sp[key]);
    if (allowed.includes(v)) {
      (f as unknown as Record<string, string>)[key] = v;
    }
  }
  const page = Number(first(sp.page));
  f.page = Number.isFinite(page) && page >= 1 ? Math.min(Math.floor(page), 5000) : 1;
  return f;
}

/** Build a root URL with only non-default filter values in a stable order. */
export function buildQuery(
  filters: Filters,
  overrides: Partial<Filters> = {},
  basePath = "/",
): string {
  const f: Filters = { ...filters, ...overrides };
  const params = new URLSearchParams();
  const keys: (keyof Filters)[] = [
    "q",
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
  for (const key of keys) {
    const value = f[key];
    const def = emptyFilters[key];
    if (typeof value === "string" && value !== "" && value !== def) {
      params.set(key, value);
    }
  }
  if (f.page > 1) params.set("page", String(f.page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function countActiveFilters(f: Filters): number {
  let n = 0;
  const keys: (keyof Filters)[] = [
    "q",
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
  ];
  for (const key of keys) {
    if (f[key] !== "" && f[key] !== emptyFilters[key]) n += 1;
  }
  return n;
}

export function parseCsvIds(value: string | null | undefined, max = 30): number[] {
  if (!value) return [];
  const ids = value
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  return Array.from(new Set(ids)).slice(0, max);
}
