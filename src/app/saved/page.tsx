import type { Metadata } from "next";
import SavedList from "@/components/SavedList";

export const metadata: Metadata = {
  title: "Saved programmes — compare side by side",
  description:
    "Your shortlisted German study programmes, compared by IELTS score, language requirements, tuition, admission tests and upcoming deadlines.",
};

export default function SavedPage() {
  return (
    <>
      <section className="page-top">
        <div className="container">
          <h1 className="page-title">Saved &amp; compare</h1>
          <p className="page-lead">
            Saved programmes live in this browser only — no account needed. Bookmark
            programmes while you browse, then compare IELTS scores, requirements, costs and
            deadlines side by side.
          </p>
        </div>
      </section>
      <div className="daad-band">
        <div className="container page-narrow">
          <SavedList />
        </div>
      </div>
    </>
  );
}
