import { db } from "@/lib/supabase";
import { InvitationsAdmin } from "@/components/InvitationsAdmin";
import type {
  InvitationGuestPhoto,
  InvitationRecord,
  InvitationRsvpEntry,
  InvitationWishEntry,
} from "@/lib/invitation-types";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
} from "@/lib/flipbook-types";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminInvitationsPage() {
  const [invRes, rsvpRes, wishesRes, photosRes, brandRes, settingsRes] =
    await Promise.all([
      db()
        .from("settings")
        .select("value,updated_at")
        .like("key", "invitation:%")
        .order("updated_at", { ascending: false }),
      db().from("settings").select("key,value").like("key", "invitation_rsvps:%"),
      db().from("settings").select("key,value").like("key", "invitation_wishes:%"),
      db().from("settings").select("key,value").like("key", "invitation_photos:%"),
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
    ]);

  if (invRes.error) throw new Error(invRes.error.message);

  const invitations: InvitationRecord[] = (
    (invRes.data || []) as { value?: InvitationRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is InvitationRecord => Boolean(v && v.id));

  const initialRsvpMap: Record<string, InvitationRsvpEntry[]> = {};
  for (const row of (rsvpRes.data || []) as { key: string; value?: unknown }[]) {
    const id = row.key.replace("invitation_rsvps:", "");
    initialRsvpMap[id] = Array.isArray(row.value)
      ? (row.value as InvitationRsvpEntry[])
      : [];
  }

  const initialWishesMap: Record<string, InvitationWishEntry[]> = {};
  for (const row of (wishesRes.data || []) as { key: string; value?: unknown }[]) {
    const id = row.key.replace("invitation_wishes:", "");
    initialWishesMap[id] = Array.isArray(row.value)
      ? (row.value as InvitationWishEntry[])
      : [];
  }

  const initialGuestPhotosMap: Record<string, InvitationGuestPhoto[]> = {};
  for (const row of (photosRes.data || []) as { key: string; value?: unknown }[]) {
    const id = row.key.replace("invitation_photos:", "");
    initialGuestPhotosMap[id] = Array.isArray(row.value)
      ? (row.value as InvitationGuestPhoto[])
      : [];
  }

  const studioSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const rawBrand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;
  const branding: FlipbookGlobalBranding = {
    studioName:
      rawBrand.studioName ||
      studioSettings.profile.studioName ||
      DEFAULT_STUDIO_BRANDING.studioName,
    studioPhone: rawBrand.studioPhone || studioSettings.profile.phone1 || "",
    logoDataUrl: rawBrand.logoDataUrl || studioSettings.profile.logoDataUrl || "",
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Digital Wedding Invitations</h1>
          <p className="muted">
            Build interactive Royal Scroll & Silk Curtain wedding cards with Dress Codes,
            Pre-Wedding Lightbox, Live Wishes Wall, Guest Photo Album & RSVP.
          </p>
        </div>
      </div>

      <InvitationsAdmin
        initialInvitations={invitations}
        initialRsvpMap={initialRsvpMap}
        initialWishesMap={initialWishesMap}
        initialGuestPhotosMap={initialGuestPhotosMap}
        branding={branding}
      />
    </>
  );
}