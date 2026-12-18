import Link from "next/link";
import SavedCount from "./SavedCount";

export default function Header() {
  return (
    <header className="site-header">
      <div className="utility-bar">
        <div className="container utility-inner">
          <div className="utility-links">
            <span className="utility-label">Services</span>
            <Link href="/">Find programmes</Link>
            <Link href="/deadlines">Deadlines</Link>
            <Link href="/saved">Saved &amp; compare</Link>
          </div>
          <a
            className="header-cta"
            href="https://www2.daad.de/deutschland/studienangebote/international-programmes/en/"
            target="_blank"
            rel="noreferrer noopener"
          >
            <span>More information on daad.de</span>
            <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M2 4.5 7 9.5l5-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </div>
      <div className="brand-bar">
        <div className="container brand-inner">
          <Link href="/" className="brand" aria-label="Studienkompass home">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="40" height="40">
                <rect width="40" height="40" fill="currentColor" />
                <path
                  d="M20 5.5l3.4 11.1L34.5 20l-11.1 3.4L20 34.5l-3.4-11.1L5.5 20l11.1-3.4z"
                  fill="#fff"
                />
              </svg>
            </span>
            <span className="brand-text">
              <span className="brand-name">Studienkompass</span>
              <span className="brand-sub">
                International programmes in Germany · search on DAAD data
              </span>
            </span>
          </Link>
          <nav className="main-nav" aria-label="Main">
            <Link href="/" className="nav-link">
              Find programmes
            </Link>
            <Link href="/deadlines" className="nav-link">
              Deadlines
            </Link>
            <SavedCount />
          </nav>
        </div>
      </div>
    </header>
  );
}
