"use client";

import { useRouter } from "next/navigation";
import { buildQuery, type Filters } from "@/lib/params";

export default function SortSelect({ filters }: { filters: Filters }) {
  const router = useRouter();
  return (
    <label className="sort-select">
      <span>Sort by</span>
      <select
        value={filters.sort}
        onChange={(e) =>
          router.push(buildQuery(filters, { sort: e.target.value, page: 1 }), {
            scroll: false,
          })
        }
      >
        <option value="deadline">Soonest deadline</option>
        <option value="name">Name A–Z</option>
        <option value="ielts_asc">Lowest IELTS first</option>
        <option value="ielts_desc">Highest IELTS first</option>
      </select>
    </label>
  );
}
