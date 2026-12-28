import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { InviteRenderer } from "@/components/InviteRenderer";
import type {
  InvitationGuestPhoto,
  InvitationRecord,
  InvitationWishEntry,
} from "@/lib/invitation-types";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

async function loadInviteBySlug(slug: string): Promise<InvitationRecord | null> {
  const { data, error } = await db()
    .from("settings")
    .select("value")
    .like("key", "invitation:%");
  if (error) throw new Error(error.message);
  return (
    ((data || []) as { value?: InvitationRecord }[]).find(
      (r) => r.value?.slug === slug && r.value?.published
    )?.value || null
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const inv = await loadInviteBySlug(slug);
  if (!inv) return { title: "Wedding Invitation" };
  return {
    title: `${inv.groomName} Weds ${inv.brideName} — Wedding Invitation`,
    description: `${inv.inviteMessage} Venue: ${inv.venueName}`,
  };
}

export default async function PublicInvitationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const inv = await loadInviteBySlug(slug);
  if (!inv) notFound();

  const [settingsRes, wishesRes, photosRes] = await Promise.all([
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
    db()
      .from("settings")
      .select("value")
      .eq("key", `invitation_wishes:${inv.id}`)
      .maybeSingle(),
    db()
      .from("settings")
      .select("value")
      .eq("key", `invitation_photos:${inv.id}`)
      .maybeSingle(),
  ]);

  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const { guestListPin, ...safeInvite } = inv;
  const initialWishes: InvitationWishEntry[] = Array.isArray(wishesRes.data?.value)
    ? (wishesRes.data.value as InvitationWishEntry[])
    : [];
  const initialGuestPhotos: InvitationGuestPhoto[] = Array.isArray(photosRes.data?.value)
    ? (photosRes.data.value as InvitationGuestPhoto[])
    : [];

  return (
    <InviteRenderer
      invitation={{
        ...safeInvite,
        hasGuestPin: Boolean(guestListPin && guestListPin.trim()),
      }}
      studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      studioPhone={settings.profile.phone1 || "9752579532"}
      initialWishes={initialWishes}
      initialGuestPhotos={initialGuestPhotos}
    />
  );
}