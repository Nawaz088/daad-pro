const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Today's date in the server's local timezone as YYYY-MM-DD. */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Whole days from `fromISO` to `toISO` (positive when `toISO` is later). */
export function dayDiff(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const [ty, tm, td] = toISO.split("-").map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000,
  );
}

export function dateParts(iso: string | null | undefined) {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  return {
    year,
    month,
    day,
    dayStr: pad(day),
    monthShort: MONTHS_SHORT[month - 1],
    monthLong: MONTHS_LONG[month - 1],
  };
}

export function weekdayShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return days[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function formatShort(iso: string | null | undefined): string {
  const p = dateParts(iso);
  return p ? `${p.day} ${p.monthShort} ${p.year}` : "—";
}

export function formatLong(iso: string | null | undefined): string {
  const p = dateParts(iso);
  return p ? `${p.day} ${p.monthLong} ${p.year}` : "—";
}

export function monthLabel(iso: string): string {
  const p = dateParts(iso);
  return p ? `${p.monthLong} ${p.year}` : "";
}

export interface DeadlineCountdown {
  days: number;
  label: string;
  tone: "soon" | "upcoming" | "far" | "closed";
}

export function countdown(iso: string | null | undefined, today: string): DeadlineCountdown | null {
  if (!iso) return null;
  const days = dayDiff(today, iso);
  if (days < 0) return { days, label: `Closed ${Math.abs(days)} days ago`, tone: "closed" };
  if (days === 0) return { days, label: "Closes today", tone: "soon" };
  if (days === 1) return { days, label: "Closes tomorrow", tone: "soon" };
  if (days <= 14) return { days, label: `Closes in ${days} days`, tone: "soon" };
  if (days <= 60) return { days, label: `Closes in ${days} days`, tone: "upcoming" };
  return { days, label: `Closes in ${days} days`, tone: "far" };
}

export function humanFetchedAt(iso: string | null | undefined): string {
  if (!iso) return "not yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
