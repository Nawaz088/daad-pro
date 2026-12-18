import { NextResponse } from "next/server";
import { parseCsvIds } from "@/lib/params";
import { getSavedProgrammes } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const ids = parseCsvIds(url.searchParams.get("ids"), 30);
  try {
    const programmes = getSavedProgrammes(ids);
    return NextResponse.json({ programmes });
  } catch (error) {
    console.error("Failed to load saved programmes", error);
    return NextResponse.json({ error: "Could not load programmes" }, { status: 500 });
  }
}
