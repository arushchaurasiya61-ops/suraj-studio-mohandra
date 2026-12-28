import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-session";
import {
  LockAdminButtonControl,
  MarkAdminUnlocked,
} from "@/components/SecretAdminUnlock";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const links = [
  "Dashboard",
  "Events",
  "Create Event",
  "Photos",
  "Portfolio",
  "Bookings",
  "Billing",
  "Enquiries",
  "Favorites",
  "Album Selections",
  "Flipbooks",
  "Order Tracker",
  "Invitations",
  "Print Orders",
  "Calendar",
  "WhatsApp Center",
  "Live Upload",
  "Customers",
  "Services",
  "Google Drive",
  "QR Codes",
  "Website Content",
  "Settings",
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch {
    redirect("/admin/login");
  }

  return (
    <div className="admin-shell">
      <MarkAdminUnlocked />
      <aside className="sidebar glass gold">
        <div className="logo">
          SS <b>ADMIN</b>
        </div>
        <hr style={{ borderColor: "rgba(255,255,255,.08)", margin: "14px 0" }} />
        <Link
          href="/"
          style={{
            marginBottom: 8,
            border: "1px solid rgba(212,175,55,.45)",
            background: "rgba(212,175,55,.12)",
            color: "#f4d675",
            fontWeight: 700,
          }}
        >
          Home
        </Link>
        {links.map((x) => (
          <Link
            href={
              x === "Dashboard"
                ? "/admin"
                : "/admin/" + x.toLowerCase().replaceAll(" ", "-")
            }
            key={x}
          >
            {x}
          </Link>
        ))}
        <hr style={{ borderColor: "rgba(255,255,255,.08)", margin: "14px 0 4px" }} />
        <LockAdminButtonControl />
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}