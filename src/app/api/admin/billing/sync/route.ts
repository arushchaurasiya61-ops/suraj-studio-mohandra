import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();

    const [bookingsRes, eventsRes] = await Promise.all([
      db()
        .from("bookings")
        .select(
          "id,name,mobile,whatsapp,email,event_type,event_date,location,budget,message,status,created_at"
        )
        .order("created_at", { ascending: false })
        .limit(100),
      db()
        .from("events")
        .select(
          "id,event_name,event_code,client_name,phone,whatsapp,event_date,event_type,location,slug,drive_folder_id,drive_folder_name,photo_count,created_at"
        )
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (bookingsRes.error) throw new Error(bookingsRes.error.message);
    if (eventsRes.error) throw new Error(eventsRes.error.message);

    return NextResponse.json({
      ok: true,
      bookings: bookingsRes.data || [],
      events: eventsRes.data || [],
    });
  } catch (error) {
    console.error("Billing sync error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to sync studio data.",
      },
      { status: 401 }
    );
  }
}