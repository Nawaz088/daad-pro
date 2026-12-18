import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <p className="footer-brand">Studienkompass</p>
          <p className="footer-copy">
            A search layer over the publicly listed{" "}
            <a
              href="https://www2.daad.de/deutschland/studienangebote/international-programmes/en/"
              target="_blank"
              rel="noreferrer noopener"
            >
              DAAD International Programmes
            </a>{" "}
            database. Programme facts, deadlines and language requirements come from DAAD
            listings; IELTS scores are read from the requirement text, and dates marked as
            inferred are calculated from the listed day and month.
          </p>
        </div>
        <div className="footer-links">
          <Link href="/">Find programmes</Link>
          <Link href="/deadlines">Deadline calendar</Link>
          <Link href="/saved">Saved &amp; compare</Link>
          <a
            href="https://www2.daad.de/deutschland/studienangebote/international-programmes/en/"
            target="_blank"
            rel="noreferrer noopener"
          >
            DAAD International Programmes
          </a>
          <p className="footer-note">
            Always confirm deadlines and requirements on the university&apos;s own website
            before applying. Data is refreshed weekly. © 2026 Studienkompass · independent
            project, not affiliated with DAAD.
          </p>
        </div>
      </div>
    </footer>
  );
}
