import { db } from "@/lib/supabase";
import { SettingsAdmin } from "@/components/SettingsAdmin";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
  type SystemHealthStats,
} from "@/lib/studio-settings";
import type { FlipbookGlobalBranding } from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [
    settingsRes,
    brandRes,
    eventsCount,
    photosCount,
    bookingsCount,
    selectionsCount,
    flipbooksCount,
    servicesCount,
    testimonialsCount,
    driveRes,
  ] = await Promise.all([
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", "flipbook_global_branding").maybeSingle(),
    db().from("events").select("id", { count: "exact", head: true }),
    db().from("photos").select("id", { count: "exact", head: true }),
    db().from("bookings").select("id", { count: "exact", head: true }),
    db().from("album_selections").select("id", { count: "exact", head: true }),
    db().from("settings").select("key", { count: "exact", head: true }).like("key", "flipbook:%"),
    db().from("services").select("id", { count: "exact", head: true }),
    db().from("testimonials").select("id", { count: "exact", head: true }),
    db()
      .from("drive_connections")
      .select("connected,connected_at")
      .eq("connected", true)
      .limit(1)
      .maybeSingle(),
  ]);

  const initialSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  const brand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;
  if (!initialSettings.profile.logoDataUrl && brand.logoDataUrl) {
    initialSettings.profile.logoDataUrl = brand.logoDataUrl;
  }

  const stats: SystemHealthStats = {
    events: Number(eventsCount.count || 0),
    photos: Number(photosCount.count || 0),
    bookings: Number(bookingsCount.count || 0),
    albumSelections: Number(selectionsCount.count || 0),
    flipbooks: Number(flipbooksCount.count || 0),
    services: Number(servicesCount.count || 0),
    testimonials: Number(testimonialsCount.count || 0),
    driveConnected: Boolean(driveRes.data?.connected),
    driveConnectedAt: driveRes.data?.connected_at
      ? String(driveRes.data.connected_at)
      : null,
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Studio Settings</h1>
          <p className="muted">
            Master studio profile, logo sync, gallery & album defaults, UPI/billing info, and
            1-click JSON database backup.
          </p>
        </div>
      </div>

      <SettingsAdmin initialSettings={initialSettings} stats={stats} />
    </>
  );
}