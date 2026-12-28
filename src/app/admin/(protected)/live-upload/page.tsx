import { db } from "@/lib/supabase";
import {
  LiveUploadAiAdmin,
  type LiveEventSummary,
} from "@/components/LiveUploadAiAdmin";
import {
  AI_CONFIG_PREFIX,
  AI_INDEX_PREFIX,
  AI_LEADS_PREFIX,
  type AiEventConfig,
  type AiFaceIndexStore,
} from "@/lib/ai-face-types";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";
import type { FlipbookGlobalBranding } from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export default async function AdminLiveUploadAiPage() {
  const [eventsRes, cfgRes, idxRes, leadsRes, settingsRes, brandRes] =
    await Promise.all([
      db()
        .from("events")
        .select("id,slug,event_code,event_name,client_name,event_date,photo_count")
        .order("created_at", { ascending: false })
        .limit(100),
      db().from("settings").select("key,value").like("key", `${AI_CONFIG_PREFIX}%`),
      db().from("settings").select("key,value").like("key", `${AI_INDEX_PREFIX}%`),
      db().from("settings").select("key,value").like("key", `${AI_LEADS_PREFIX}%`),
      db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
      db().from("settings").select("value").eq("key", "flipbook_global_branding").maybeSingle(),
    ]);

  if (eventsRes.error) throw new Error(eventsRes.error.message);

  const cfgMap = new Map<string, Partial<AiEventConfig>>();
  for (const r of (cfgRes.data || []) as { key: string; value?: Partial<AiEventConfig> }[]) {
    cfgMap.set(r.key.replace(AI_CONFIG_PREFIX, ""), r.value || {});
  }

  const idxCountMap = new Map<string, number>();
  for (const r of (idxRes.data || []) as { key: string; value?: AiFaceIndexStore }[]) {
    const id = r.key.replace(AI_INDEX_PREFIX, "");
    idxCountMap.set(id, Object.keys(r.value?.entries || {}).length);
  }

  const leadsCountMap = new Map<string, number>();
  for (const r of (leadsRes.data || []) as { key: string; value?: unknown[] }[]) {
    const id = r.key.replace(AI_LEADS_PREFIX, "");
    leadsCountMap.set(id, Array.isArray(r.value) ? r.value.length : 0);
  }

  const events: LiveEventSummary[] = (
    (eventsRes.data || []) as Record<string, unknown>[]
  ).map((ev) => {
    const id = String(ev.id);
    const cfg = cfgMap.get(id);
    return {
      id,
      slug: String(ev.slug || ""),
      eventCode: String(ev.event_code || ""),
      eventName: String(ev.event_name || "Event Gallery"),
      clientName: String(ev.client_name || ""),
      eventDate: String(ev.event_date || ""),
      photoCount: Number(ev.photo_count || 0),
      indexedPhotoCount: idxCountMap.get(id) || 0,
      leadsCount: leadsCountMap.get(id) || 0,
      aiEnabled: Boolean(cfg?.enabled),
      privacyMode: cfg?.privacyMode === "selfie_only" ? "selfie_only" : "full",
    };
  });

  const studioSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const brand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Live Photo Upload & AI Face Search</h1>
          <p className="muted">
            Upload shoot photos directly from phone/camera/PC, index faces for Kwikpic-style
            selfie search, capture guest leads & print venue QR standees.
          </p>
        </div>
      </div>

      <LiveUploadAiAdmin
        events={events}
        studioName={studioSettings.profile.studioName || "Suraj Studio Mohandra"}
        studioPhone={studioSettings.profile.phone1 || "9752579532"}
        logoDataUrl={studioSettings.profile.logoDataUrl || brand.logoDataUrl || ""}
      />
    </>
  );
}