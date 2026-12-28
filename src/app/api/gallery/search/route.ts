import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const SELECT_COLS = `
  id,
  slug,
  event_code,
  event_name,
  client_name,
  bride_name,
  groom_name,
  event_date,
  event_type,
  location,
  visibility,
  photo_count,
  password_protected
`;

interface SearchEventRow {
  id: string;
  slug: string;
  event_code: string | null;
  event_name: string | null;
  client_name: string | null;
  bride_name: string | null;
  groom_name: string | null;
  event_date: string | null;
  event_type: string | null;
  location: string | null;
  visibility: string | null;
  photo_count: number | null;
  password_protected: boolean | null;
}

function filterAllowed(rows: SearchEventRow[], rawQuery: string): SearchEventRow[] {
  const normQ = rawQuery.trim().toLowerCase();
  return rows.filter((row) => {
    const vis = (row.visibility || "").toLowerCase();
    // Allow exact event_code match even if visibility was set to private/unlisted/password
    const exactCodeMatch =
      normQ.length >= 4 &&
      (row.event_code || "").trim().toLowerCase() === normQ;
    if (exactCodeMatch) return true;
    return vis !== "private";
  });
}

export async function GET(req: NextRequest) {
  const rawQuery = (req.nextUrl.searchParams.get("q") || "").trim();
  const eventDate = (req.nextUrl.searchParams.get("date") || "").trim();

  if (rawQuery.length < 2 && !eventDate) {
    return NextResponse.json(
      { error: "Enter at least 2 characters or select a date." },
      { status: 400 }
    );
  }

  const q = rawQuery.replace(/[,%()]/g, " ").trim();

  try {
    const runSearch = async (useDate: boolean) => {
      let query = db()
        .from("events")
        .select(SELECT_COLS)
        .order("event_date", { ascending: false })
        .limit(30);

      if (q.length >= 2) {
        query = query.or(
          [
            `event_code.ilike.%${q}%`,
            `slug.ilike.%${q}%`,
            `event_name.ilike.%${q}%`,
            `bride_name.ilike.%${q}%`,
            `groom_name.ilike.%${q}%`,
            `client_name.ilike.%${q}%`,
            `location.ilike.%${q}%`,
          ].join(",")
        );
      }

      if (useDate && eventDate) {
        query = query.eq("event_date", eventDate);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return filterAllowed((data || []) as SearchEventRow[], q);
    };

    // 1. Primary search (with both query & date if provided)
    let results = await runSearch(Boolean(eventDate));
    let dateIgnoredFallback = false;

    // 2. If user entered both Event Code/Name AND Date, and date didn't match, retry by Code/Name alone
    if (results.length === 0 && q.length >= 2 && eventDate) {
      const fallbackResults = await runSearch(false);
      if (fallbackResults.length > 0) {
        results = fallbackResults;
        dateIgnoredFallback = true;
      }
    }

    if (results.length === 0) {
      return NextResponse.json(
        {
          error:
            "No matching gallery found. Check your Event Code/Name or leave Event Date blank.",
          results: [],
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      results,
      count: results.length,
      dateIgnoredFallback,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Gallery search failed.",
      },
      { status: 500 }
    );
  }
}