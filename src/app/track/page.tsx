import type { Metadata } from "next";
import { db } from "@/lib/supabase";
import { OrderTrackerClient } from "@/components/OrderTrackerClient";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Your Order & Album Status",
  description:
    "Check live status of your wedding photos, album selection, Karizma designing, printing, and delivery at Suraj Studio Mohandra.",
  alternates: { canonical: "/track" },
};

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const initialQuery = (sp.code || sp.q || "").trim();

  const { data } = await db()
    .from("settings")
    .select("value")
    .eq("key", STUDIO_SETTINGS_KEY)
    .maybeSingle();

  const settings = mergeStudioSettings(
    (data?.value as Partial<StudioSettingsData>) || null
  );

  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 920 }}>
        <div style={{ marginBottom: 24 }}>
          <p
            className="gold-text"
            style={{
              marginBottom: 8,
              textTransform: "uppercase",
              letterSpacing: "0.14em",
              fontSize: 12,
            }}
          >
            Live Order Tracking
          </p>
          <h1 style={{ marginBottom: 10 }}>Track Your Album & Order</h1>
          <p className="muted" style={{ maxWidth: 700 }}>
            Apne Wedding Shoot, Photo Gallery, Album Selection, Designing, Printing aur Delivery
            ka real-time status yahan dekhein.
          </p>
        </div>

        <OrderTrackerClient
          studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
          studioWhatsapp={
            settings.profile.whatsapp || settings.profile.phone1 || "919752579532"
          }
          initialQuery={initialQuery}
        />
      </div>
    </main>
  );
}