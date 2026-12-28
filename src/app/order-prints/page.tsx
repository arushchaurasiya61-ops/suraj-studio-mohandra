import type { Metadata } from "next";
import { db } from "@/lib/supabase";
import { PrintOrderCounterClient } from "@/components/PrintOrderCounterClient";
import {
  PRINT_CATALOG_KEY,
  mergePrintCatalog,
} from "@/lib/print-orders";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Photo Frames & Prints Online",
  description:
    "Order 8x12, 12x18, 16x24 photo frames, acrylic frames, glossy prints, passport photos & old photo restoration online from Suraj Studio Mohandra.",
  alternates: { canonical: "/order-prints" },
};

export default async function OrderPrintsPage() {
  const [catRes, settingsRes] = await Promise.all([
    db().from("settings").select("value").eq("key", PRINT_CATALOG_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
  ]);

  const catalog = mergePrintCatalog(catRes.data?.value);
  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 1080 }}>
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
            Online Photo Lab & Frame Counter
          </p>
          <h1 style={{ marginBottom: 10 }}>Order Photo Frames & Prints</h1>
          <p className="muted" style={{ maxWidth: 720 }}>
            Ghar baithe apni photo upload karein, frame size select karein aur{" "}
            <strong>{settings.profile.studioName || "Suraj Studio Mohandra"}</strong> se studio
            pickup ya local delivery par taiyaar photo frame paayein.
          </p>
        </div>

        <PrintOrderCounterClient
          catalog={catalog}
          studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
          studioWhatsapp={
            settings.profile.whatsapp || settings.profile.phone1 || "919752579532"
          }
          studioAddress={settings.profile.address || "Mohandra, Panna, Madhya Pradesh"}
          studioUpiId={settings.billing.upiId || ""}
        />
      </div>
    </main>
  );
}