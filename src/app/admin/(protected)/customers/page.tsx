import { db } from "@/lib/supabase";
import { CustomersAdmin } from "@/components/CustomersAdmin";
import {
  CUSTOMER_ACCOUNT_PREFIX,
  type CustomerAccountRecord,
  type PublicCustomerAccount,
} from "@/lib/customer-session";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const [custRes, settingsRes] = await Promise.all([
    db()
      .from("settings")
      .select("value,updated_at")
      .like("key", `${CUSTOMER_ACCOUNT_PREFIX}%`)
      .order("updated_at", { ascending: false }),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
  ]);

  if (custRes.error) throw new Error(custRes.error.message);

  const initialCustomers: PublicCustomerAccount[] = (
    (custRes.data || []) as { value?: CustomerAccountRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is CustomerAccountRecord => Boolean(v && v.phone))
    .map((acc) => ({
      id: acc.id,
      name: acc.name,
      phone: acc.phone,
      city: acc.city || "",
      blocked: Boolean(acc.blocked),
      createdAt: acc.createdAt,
      lastLoginAt: acc.lastLoginAt,
      loginCount: Number(acc.loginCount || 0),
    }))
    .sort((a, b) => (b.lastLoginAt || b.createdAt).localeCompare(a.lastLoginAt || a.createdAt));

  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Registered Customers</h1>
          <p className="muted">
            Manage website login accounts, reset forgotten passwords, block/unblock access &
            export customer mobile numbers.
          </p>
        </div>
      </div>

      <CustomersAdmin
        initialCustomers={initialCustomers}
        studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      />
    </>
  );
}