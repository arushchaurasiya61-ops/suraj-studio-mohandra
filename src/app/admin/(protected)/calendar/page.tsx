import { db } from "@/lib/supabase";
import { ShootCalendarAdmin } from "@/components/ShootCalendarAdmin";
import {
  CREW_DIRECTORY_KEY,
  SHOOT_DUTY_PREFIX,
  type CrewMember,
  type LinkedStudioEvent,
  type ShootDutyRecord,
} from "@/lib/shoot-calendar";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminShootCalendarPage() {
  const [shootsRes, crewRes, eventsRes, settingsRes] = await Promise.all([
    db()
      .from("settings")
      .select("value,updated_at")
      .like("key", `${SHOOT_DUTY_PREFIX}%`)
      .order("updated_at", { ascending: false }),
    db().from("settings").select("value").eq("key", CREW_DIRECTORY_KEY).maybeSingle(),
    db()
      .from("events")
      .select("id,event_code,event_name,client_name,phone,whatsapp,event_date,event_type,location")
      .order("event_date", { ascending: false })
      .limit(120),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
  ]);

  if (shootsRes.error) throw new Error(shootsRes.error.message);

  const initialShoots: ShootDutyRecord[] = (
    (shootsRes.data || []) as { value?: ShootDutyRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is ShootDutyRecord => Boolean(v && v.id));

  const initialCrew: CrewMember[] = Array.isArray(crewRes.data?.value)
    ? (crewRes.data.value as CrewMember[])
    : [];

  const studioEvents: LinkedStudioEvent[] = (
    (eventsRes.data || []) as Record<string, unknown>[]
  ).map((ev) => ({
    id: String(ev.id),
    eventCode: String(ev.event_code || ""),
    eventName: String(ev.event_name || "Studio Event"),
    clientName: String(ev.client_name || ""),
    phone: String(ev.whatsapp || ev.phone || ""),
    eventDate: String(ev.event_date || ""),
    eventType: String(ev.event_type || "Wedding Shoot"),
    location: String(ev.location || ""),
  }));

  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Shoot Calendar & Crew Manager</h1>
          <p className="muted">
            Plan monthly shoots, catch double-booking clashes early, send WhatsApp duty sheets to
            cameramen & track freelancer payouts.
          </p>
        </div>
      </div>

      <ShootCalendarAdmin
        initialShoots={initialShoots}
        initialCrew={initialCrew}
        studioEvents={studioEvents}
        studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      />
    </>
  );
}