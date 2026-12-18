"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SAVED_EVENT, readSaved } from "@/lib/saved";

export default function SavedCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(readSaved().length);
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAVED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <Link href="/saved" className="nav-link nav-link--saved">
      Saved
      <span className="saved-pill" aria-label={`${count} saved programmes`}>
        {count}
      </span>
    </Link>
  );
}
