import { db } from "@/lib/supabase";
import {
  QrCodesAdmin,
  type QrEventItem,
  type QrFlipbookItem,
  type SavedCustomQrItem,
} from "@/components/QrCodesAdmin";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
  type FlipbookRecord,
} from "@/lib/flipbook-types";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminQrCodesPage() {
  const [eventsRes, flipbooksRes, brandingRes, settingsRes, savedQrRes] =
    await Promise.all([
      db()
        .from("events")
        .select(
          "id,event_code,slug,event_name,client_name,event_date,photo_count,password_protected"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      db()
        .from("settings")
        .select("value,updated_at")
        .like("key", "flipbook:%")
        .order("updated_at", { ascending: false }),
      db()
        .from("settings")
        .select("value")
        .eq("key", "flipbook_global_branding")
        .maybeSingle(),
      db()
        .from("settings")
        .select("value")
        .eq("key", STUDIO_SETTINGS_KEY)
        .maybeSingle(),
      db()
        .from("settings")
        .select("value")
        .eq("key", "custom_qr_codes")
        .maybeSingle(),
    ]);

  if (eventsRes.error) throw new Error(eventsRes.error.message);

  const events: QrEventItem[] = (
    (eventsRes.data || []) as Record<string, unknown>[]
  ).map((r) => ({
    id: String(r.id),
    event_code: String(r.event_code || ""),
    slug: String(r.slug || ""),
    event_name: String(r.event_name || ""),
    client_name: String(r.client_name || ""),
    event_date: String(r.event_date || ""),
    photo_count: Number(r.photo_count || 0),
    password_protected: Boolean(r.password_protected),
  }));

  const flipbooks: QrFlipbookItem[] = (
    (flipbooksRes.data || []) as { value?: FlipbookRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is FlipbookRecord => Boolean(v && v.id))
    .map((fb) => ({
      id: fb.id,
      slug: fb.slug,
      title: fb.title,
      coupleName: fb.coupleName,
      eventDate: fb.eventDate,
      sheetsCount: Array.isArray(fb.sheets) ? fb.sheets.length : 0,
      hasPin: Boolean(fb.pin && fb.pin.trim()),
    }));

  const studioSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  const rawBrand = (brandingRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;
  const branding: FlipbookGlobalBranding = {
    studioName:
      rawBrand.studioName ||
      studioSettings.profile.studioName ||
      DEFAULT_STUDIO_BRANDING.studioName,
    studioPhone:
      rawBrand.studioPhone ||
      studioSettings.profile.phone1 ||
      "",
    logoDataUrl:
      rawBrand.logoDataUrl ||
      studioSettings.profile.logoDataUrl ||
      "",
  };

  const initialSavedQrs: SavedCustomQrItem[] = Array.isArray(savedQrRes.data?.value)
    ? (savedQrRes.data.value as SavedCustomQrItem[])
    : [];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Luxury QR Codes Studio</h1>
          <p className="muted">
            Generate branded Black & Gold print-ready QR cards for Client Galleries, 3D
            Flipbooks, Shop Counter UPI, WhatsApp, and A4 sticker sheets.
          </p>
        </div>
      </div>

      <QrCodesAdmin
        events={events}
        flipbooks={flipbooks}
        initialSavedQrs={initialSavedQrs}
        branding={branding}
        upiId={studioSettings.billing.upiId || ""}
        whatsappNumber={studioSettings.profile.whatsapp || ""}
      />
    </>
  );
}