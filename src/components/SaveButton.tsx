"use client";

import { useEffect, useState } from "react";
import { SAVED_EVENT, readSaved, writeSaved } from "@/lib/saved";

interface Props {
  id: number;
  name: string;
  variant?: "full" | "icon";
}

export default function SaveButton({ id, name, variant = "full" }: Props) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(readSaved().includes(id));
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAVED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [id]);

  function toggle() {
    const ids = readSaved();
    const next = saved ? ids.filter((x) => x !== id) : [...ids, id];
    writeSaved(next);
    setSaved(next.includes(id));
  }

  return (
    <button
      type="button"
      className={`save-btn save-btn--${variant} ${saved ? "is-saved" : ""}`}
      onClick={toggle}
      aria-pressed={saved}
      aria-label={`${saved ? "Remove" : "Save"} ${name} ${saved ? "from" : "to"} your saved list`}
      title={saved ? "Remove from saved list" : "Save to compare later"}
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 4.2h12a1 1 0 0 1 1 1V21l-7-4.3L5 21V5.2a1 1 0 0 1 1-1z" />
      </svg>
      {variant === "full" ? <span>{saved ? "Saved" : "Save"}</span> : null}
    </button>
  );
}
