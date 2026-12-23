import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Suraj Studio - Admin Panel",
  description: "Admin panel for Suraj Studio Mohandra wedding photography",
};

export default function AdminLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-900/80">
      <aside className="fixed left-0 top-0 h-full w-64 bg-gray-800/90 border-r border-white/10 flex flex-col">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-bold text-white">Suraj Studio</h2>
        </div>
        <nav className="flex-1 pt-6">
          <ul className="space-y-2">
            <li>
              <a
                href="/admin"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-primary/20 text-white transition-colors"
              >
                Dashboard
              </a>
            </li>
            <li>
              <a
                href="/admin/events"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-primary/20 text-white transition-colors"
              >
                Events
              </a>
            </li>
            <li>
              <a
                href="/admin/portfolio"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-primary/20 text-white transition-colors"
              >
                Portfolio
              </a>
            </li>
            <li>
              <a
                href="/admin/billing"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-primary/20 text-white transition-colors"
              >
                Billing
              </a>
            </li>
          </ul>
        </nav>
      </aside>

      <div className="ml-64 p-8 flex-1">
        {children}
      </div>
    </div>
  );
}