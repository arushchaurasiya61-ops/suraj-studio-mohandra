import { db } from "@/lib/supabase";
import { PrintOrdersAdmin } from "@/components/PrintOrdersAdmin";
import {
  PRINT_CATALOG_KEY,
  PRINT_ORDER_PREFIX,
  mergePrintCatalog,
  type PrintOrderRecord,
} from "@/lib/print-orders";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminPrintOrdersPage() {
  const [ordersRes, catRes, settingsRes] = await Promise.all([
    db()
      .from("settings")
      .select("value,updated_at")
      .like("key", `${PRINT_ORDER_PREFIX}%`)
      .order("updated_at", { ascending: false }),
    db().from("settings").select("value").eq("key", PRINT_CATALOG_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
  ]);

  if (ordersRes.error) throw new Error(ordersRes.error.message);

  const orders: PrintOrderRecord[] = (
    (ordersRes.data || []) as { value?: PrintOrderRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is PrintOrderRecord => Boolean(v && v.id))
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

  const catalog = mergePrintCatalog(catRes.data?.value);
  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Photo Frame & Print Orders</h1>
          <p className="muted">
            Manage online 8x12 / 12x18 / passport print orders, download HD customer photos &
            update your live rate card.
          </p>
        </div>
      </div>

      <PrintOrdersAdmin
        initialOrders={orders}
        initialCatalog={catalog}
        studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      />
    </>
  );
}