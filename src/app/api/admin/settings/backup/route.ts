import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();

    const [eventsRes, bookingsRes, selectionsRes, servicesRes, testimonialsRes, settingsRes] =
      await Promise.all([
        db()
          .from("events")
          .select(
            "id,event_code,slug,event_name,client_name,phone,whatsapp,event_date,event_type,location,visibility,photo_count,created_at"
          )
          .order("created_at", { ascending: false })
          .limit(500),
        db()
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500),
        db()
          .from("album_selections")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500),
        db()
          .from("services")
          .select("*")
          .order("sort_order", { ascending: true }),
        db()
          .from("testimonials")
          .select("*")
          .order("created_at", { ascending: false }),
        db().from("settings").select("key,value,updated_at"),
      ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      studio: "Suraj Studio Mohandra",
      version: "v3",
      data: {
        events: eventsRes.data || [],
        bookings: bookingsRes.data || [],
        albumSelections: selectionsRes.data || [],
        services: servicesRes.data || [],
        testimonials: testimonialsRes.data || [],
        settings: settingsRes.data || [],
      },
    };

    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="suraj-studio-backup-${stamp}.json"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Backup export failed" },
      { status: 500 }
    );
  }
}