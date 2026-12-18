import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container page-narrow">
      <div className="empty not-found">
        <p className="page-kicker">404</p>
        <h1>That programme could not be found</h1>
        <p>
          It may have been removed from the DAAD database, or the link may be incomplete.
          Head back to the search to find another programme.
        </p>
        <div className="empty-actions">
          <Link href="/" className="btn btn-primary">
            Search programmes
          </Link>
          <Link href="/deadlines" className="btn btn-ghost">
            Browse deadlines
          </Link>
        </div>
      </div>
    </div>
  );
}
