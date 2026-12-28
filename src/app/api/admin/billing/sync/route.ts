import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";
import type { FlipbookGlobalBranding } from "@/lib/flipbook-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BILLING_CLOUD_KEY = "billing_erp_cloud_v2";

export async function GET() {
  try {
    await requireAdmin();

    const [bookingsRes, eventsRes, settingsRes, brandRes, cloudRes] =
      await Promise.all([
        db()
          .from("bookings")
          .select("id,name,mobile,whatsapp,email,event_type,event_date,location,budget,message,status,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        db()
          .from("events")
          .select("id,event_name,event_code,client_name,phone,whatsapp,event_date,event_type,location,slug,drive_folder_id,drive_folder_name,photo_count,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        db()
          .from("settings")
          .select("value")
          .eq("key", STUDIO_SETTINGS_KEY)
          .maybeSingle(),
        db()
          .from("settings")
          .select("value")
          .eq("key", "flipbook_global_branding")
          .maybeSingle(),
        db()
          .from("settings")
          .select("value")
          .eq("key", BILLING_CLOUD_KEY)
          .maybeSingle(),
      ]);

    if (bookingsRes.error) throw new Error(bookingsRes.error.message);
    if (eventsRes.error) throw new Error(eventsRes.error.message);

    const studioSettings = mergeStudioSettings(
      (settingsRes.data?.value as Partial<StudioSettingsData>) || null
    );
    const brand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;
    if (!studioSettings.profile.logoDataUrl && brand.logoDataUrl) {
      studioSettings.profile.logoDataUrl = brand.logoDataUrl;
    }

    return NextResponse.json({
      ok: true,
      bookings: bookingsRes.data || [],
      events: eventsRes.data || [],
      studioSettings,
      cloudData: cloudRes.data?.value || null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to sync studio data." },
      { status: 401 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      bookings?: unknown[];
      expenses?: unknown[];
      gearList?: unknown[];
      leads?: unknown[];
    };

    const payload = {
      bookings: Array.isArray(body.bookings) ? body.bookings : [],
      expenses: Array.isArray(body.expenses) ? body.expenses : [],
      gearList: Array.isArray(body.gearList) ? body.gearList : [],
      leads: Array.isArray(body.leads) ? body.leads : [],
      syncedAt: new Date().toISOString(),
    };

    const { error } = await db().from("settings").upsert(
      {
        key: BILLING_CLOUD_KEY,
        value: payload,
        updated_at: payload.syncedAt,
      },
      { onConflict: "key" }
    );

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, syncedAt: payload.syncedAt });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Cloud save failed" },
      { status: 500 }
    );
  }
}