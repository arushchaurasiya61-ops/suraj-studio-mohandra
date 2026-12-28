import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { WeddingInviteClient } from "@/components/WeddingInviteClient";
import type { InvitationRecord } from "@/lib/invitation-types";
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
  const [inv, settingsRes] = await Promise.all([
    loadInviteBySlug(slug),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
  ]);

  if (!inv) notFound();

  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const { guestListPin, ...safeInvite } = inv;

  return (
    <WeddingInviteClient
      invitation={{
        ...safeInvite,
        hasGuestPin: Boolean(guestListPin && guestListPin.trim()),
      }}
      studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      studioPhone={settings.profile.phone1 || "9752579532"}
    />
  );
}