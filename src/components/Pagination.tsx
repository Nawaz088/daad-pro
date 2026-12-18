import Link from "next/link";

interface Props {
  page: number;
  pages: number;
  buildHref: (page: number) => string;
  label?: string;
}

export default function Pagination({ page, pages, buildHref, label = "Pagination" }: Props) {
  if (pages <= 1) return null;

  const wanted = new Set<number>([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => wanted.add(n));
  if (page >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach((n) => wanted.add(n));
  const sorted = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const items: (number | "…")[] = [];
  let prev = 0;
  for (const n of sorted) {
    if (n - prev > 1) items.push("…");
    items.push(n);
    prev = n;
  }

  return (
    <nav className="pagination" aria-label={label}>
      {page > 1 ? (
        <Link className="page-btn" href={buildHref(page - 1)} rel="prev">
          Previous
        </Link>
      ) : (
        <span className="page-btn is-disabled" aria-disabled="true">
          Previous
        </span>
      )}
      <div className="page-numbers">
        {items.map((n, i) =>
          n === "…" ? (
            <span key={`gap-${i}`} className="page-gap" aria-hidden="true">
              …
            </span>
          ) : (
            <Link
              key={n}
              href={buildHref(n)}
              className={`page-num ${n === page ? "is-current" : ""}`}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`}
            >
              {n}
            </Link>
          ),
        )}
      </div>
      {page < pages ? (
        <Link className="page-btn" href={buildHref(page + 1)} rel="next">
          Next
        </Link>
      ) : (
        <span className="page-btn is-disabled" aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}
