import type { Metadata } from "next";
import { db } from "@/lib/supabase";
import { CustomerLoginClient } from "@/components/CustomerLoginClient";
import { sanitizeNextPath } from "@/lib/customer-session";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";
import type { FlipbookGlobalBranding } from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Login — Suraj Studio Mohandra",
  robots: { index: false, follow: false },
};

export default async function CustomerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [sp, settingsRes, brandRes] = await Promise.all([
    searchParams,
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", "flipbook_global_branding").maybeSingle(),
  ]);

  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const brand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;

  return (
    <CustomerLoginClient
      studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      studioTagline={settings.profile.tagline || ""}
      studioWhatsapp={
        settings.profile.whatsapp || settings.profile.phone1 || "919752579532"
      }
      studioAddress={settings.profile.address || "Mohandra, Panna, Madhya Pradesh"}
      logoDataUrl={settings.profile.logoDataUrl || brand.logoDataUrl || ""}
      nextPath={sanitizeNextPath(sp.next)}
    />
  );
}