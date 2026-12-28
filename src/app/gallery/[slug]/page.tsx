import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { GalleryClient } from "@/components/GalleryClient";
import { GalleryPassword } from "@/components/GalleryPassword";
import { hasGalleryAccess } from "@/lib/gallery-access";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";
import {
  AI_CONFIG_PREFIX,
  AI_INDEX_PREFIX,
  DEFAULT_AI_CONFIG,
  type AiEventConfig,
  type AiFaceIndexStore,
} from "@/lib/ai-face-types";

export const metadata = {
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EventGallery({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ selfie?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);

  const [eventRes, settingsRes] = await Promise.all([
    db().from("events").select("*").eq("slug", slug).maybeSingle(),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
  ]);

  if (eventRes.error) throw new Error(eventRes.error.message);
  const event = eventRes.data;
  if (!event) notFound();

  if (event.expiry_date && new Date(event.expiry_date).getTime() < Date.now()) {
    return (
      <main className="section">
        <div className="container">
          <div className="glass gold card" style={{ padding: 24 }}>
            <h1>This gallery is no longer available.</h1>
            <p className="muted">The access period for this gallery has expired.</p>
          </div>
        </div>
      </main>
    );
  }

  if (!(await hasGalleryAccess(event.id, event.password_protected === true))) {
    return (
      <main className="section">
        <div className="container">
          <GalleryPassword eventId={event.id} />
        </div>
      </main>
    );
  }

  const [aiCfgRes, aiIdxRes] = await Promise.all([
    db().from("settings").select("value").eq("key", `${AI_CONFIG_PREFIX}${event.id}`).maybeSingle(),
    db().from("settings").select("value").eq("key", `${AI_INDEX_PREFIX}${event.id}`).maybeSingle(),
  ]);

  const aiCfg: AiEventConfig = {
    ...DEFAULT_AI_CONFIG,
    ...((aiCfgRes.data?.value as Partial<AiEventConfig>) || {}),
  };
  const indexedCount = Object.keys(
    ((aiIdxRes.data?.value as AiFaceIndexStore | null)?.entries) || {}
  ).length;

  const studioSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  const allPhotos: Record<string, unknown>[] = [];
  const batchSize = 1000;
  let from = 0;

  while (true) {
    const { data: batch, error: photoError } = await db()
      .from("photos")
      .select("id,public_photo_code,file_name")
      .eq("event_id", event.id)
      .eq("active", true)
      .order("created_at", { ascending: false })
      .range(from, from + batchSize - 1);

    if (photoError) throw new Error(photoError.message);
    if (!batch || batch.length === 0) break;
    allPhotos.push(...(batch as Record<string, unknown>[]));
    if (batch.length < batchSize) break;
    from += batchSize;
  }

  return (
    <GalleryClient
      event={{
        id: String(event.id),
        eventName: String(event.event_name || "Event Gallery"),
        eventCode: String(event.event_code || ""),
        brideName: String(event.bride_name || ""),
        groomName: String(event.groom_name || ""),
        clientName: String(event.client_name || ""),
        eventDate: String(event.event_date || ""),
        eventType: String(event.event_type || ""),
        location: String(event.location || ""),
        description: String(event.description || ""),
        allowPhotoSharing: event.allow_photo_sharing !== false,
        allowGallerySharing: event.allow_gallery_sharing !== false,
        allowOptimizedDownload: event.allow_optimized_download === true,
        passwordProtected: event.password_protected === true,
        quotaLimit: studioSettings.galleryDefaults.defaultAlbumLimit || 200,
        extraPhotoRate: studioSettings.galleryDefaults.defaultExtraPhotoRate ?? 50,
        studioName: studioSettings.profile.studioName || "Suraj Studio Mohandra",
        studioWhatsapp:
          studioSettings.profile.whatsapp ||
          studioSettings.profile.phone1 ||
          "919752579532",
        aiFaceEnabled: aiCfg.enabled && indexedCount > 0,
        aiPrivacyMode: aiCfg.privacyMode,
        aiRequireLead: aiCfg.requireLead,
        autoOpenSelfie: sp.selfie === "1",
      }}
      photos={allPhotos.map((photo) => ({
        id: String(photo.id),
        publicPhotoCode: String(photo.public_photo_code || photo.id),
        fileName: String(photo.file_name || "Photo"),
      }))}
    />
  );
}