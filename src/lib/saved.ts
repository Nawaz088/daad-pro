export const SAVED_KEY = "daadpro:saved:v1";
export const SAVED_EVENT = "daadpro:saved-changed";

export function readSaved(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((v) => Number(v))
      .filter((v) => Number.isInteger(v) && v > 0)
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function writeSaved(ids: number[]): void {
  if (typeof window === "undefined") return;
  const unique = Array.from(new Set(ids)).slice(0, 50);
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(unique));
  } catch {
    // Storage can be unavailable in private modes; the UI still updates for this tab.
  }
  window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: unique }));
}
