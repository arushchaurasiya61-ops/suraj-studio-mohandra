import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export default async function BillingLayout({ children }: { children: React.ReactNode }) {
  try {
    await requireAdmin();
  } catch {
    redirect("/admin/login");
  }
  return <>{children}</>;
}
