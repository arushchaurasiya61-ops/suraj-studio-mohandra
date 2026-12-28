import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Globe,
  HardDrive,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  QrCode,
  Receipt,
  Send,
  Settings,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { db } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-session";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
  type FlipbookRecord,
} from "@/lib/flipbook-types";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

interface RecentEventRow {
  id: string;
  event_code: string;
  slug: string;
  event_name: string;
  client_name: string;
  event_date: string;
  photo_count: number;
  visibility: string;
}

interface RecentBookingRow {
  id: string;
  name: string;
  mobile: string;
  whatsapp: string;
  event_type: string;
  event_date: string;
  location: string;
  budget: string;
  status: string;
  created_at: string;
}

interface RecentSelectionRow {
  id: string;
  client_name: string;
  phone: string;
  photo_count: number;
  status: string;
  created_at: string;
  eventName: string;
}

async function safeCount(
  table: string,
  filter?: { col: string; val: unknown }
): Promise<number> {
  try {
    let q = db().from(table).select("id", { count: "exact", head: true });
    if (filter) q = q.eq(filter.col, filter.val);
    const { count, error } = await q;
    if (error) return 0;
    return Number(count || 0);
  } catch {
    return 0;
  }
}

function cleanWa(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

function formatShortDate(iso: string): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const mo = months[Number(m[2]) - 1] || m[2];
  return `${m[3]} ${mo} ${m[1]}`;
}

function statusPillClass(status: string): string {
  const s = (status || "").toLowerCase();
  if (s === "confirmed" || s === "approved" || s === "completed" || s === "delivered") {
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  }
  if (s === "contacted" || s === "in_progress" || s === "reviewing" || s === "designing") {
    return "bg-sky-500/20 text-sky-300 border-sky-500/40";
  }
  if (s === "cancelled" || s === "rejected") {
    return "bg-red-500/20 text-red-300 border-red-500/40";
  }
  return "bg-amber-500/20 text-amber-300 border-amber-500/40";
}

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  const [
    totalEvents,
    totalPhotos,
    totalBookings,
    totalSelections,
    activeServices,
    totalReviews,
    driveRes,
    recentEventsRes,
    recentBookingsRes,
    recentSelectionsRes,
    flipbooksRes,
    brandRes,
    settingsRes,
  ] = await Promise.all([
    safeCount("events"),
    safeCount("photos"),
    safeCount("bookings"),
    safeCount("album_selections"),
    safeCount("services", { col: "active", val: true }),
    safeCount("testimonials", { col: "active", val: true }),
    db()
      .from("drive_connections")
      .select("refresh_token,connected")
      .eq("user_id", admin.uid)
      .maybeSingle(),
    db()
      .from("events")
      .select("id,event_code,slug,event_name,client_name,event_date,photo_count,visibility")
      .order("created_at", { ascending: false })
      .limit(5),
    db()
      .from("bookings")
      .select("id,name,mobile,whatsapp,event_type,event_date,location,budget,status,created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    db()
      .from("album_selections")
      .select("id,client_name,phone,photo_count,status,created_at,events(event_name)")
      .order("created_at", { ascending: false })
      .limit(5),
    db()
      .from("settings")
      .select("value,updated_at")
      .like("key", "flipbook:%")
      .order("updated_at", { ascending: false }),
    db()
      .from("settings")
      .select("value")
      .eq("key", "flipbook_global_branding")
      .maybeSingle(),
    db()
      .from("settings")
      .select("value")
      .eq("key", STUDIO_SETTINGS_KEY)
      .maybeSingle(),
  ]);

  const driveConnected = Boolean(
    driveRes.data?.refresh_token || driveRes.data?.connected
  );

  const recentEvents: RecentEventRow[] = (
    (recentEventsRes.data || []) as Record<string, unknown>[]
  ).map((r) => ({
    id: String(r.id),
    event_code: String(r.event_code || ""),
    slug: String(r.slug || ""),
    event_name: String(r.event_name || "Untitled Event"),
    client_name: String(r.client_name || ""),
    event_date: String(r.event_date || ""),
    photo_count: Number(r.photo_count || 0),
    visibility: String(r.visibility || "unlisted"),
  }));

  const recentBookings: RecentBookingRow[] = (
    (recentBookingsRes.data || []) as Record<string, unknown>[]
  ).map((r) => ({
    id: String(r.id),
    name: String(r.name || "Client"),
    mobile: String(r.mobile || ""),
    whatsapp: String(r.whatsapp || r.mobile || ""),
    event_type: String(r.event_type || "Event"),
    event_date: String(r.event_date || ""),
    location: String(r.location || ""),
    budget: String(r.budget || ""),
    status: String(r.status || "new"),
    created_at: String(r.created_at || ""),
  }));

  const recentSelections: RecentSelectionRow[] = (
    (recentSelectionsRes.data || []) as Record<string, unknown>[]
  ).map((r) => {
    const rawEv = r.events;
    const evObj = (Array.isArray(rawEv) ? rawEv[0] : rawEv) as {
      event_name?: string;
    } | null;
    return {
      id: String(r.id),
      client_name: String(r.client_name || "Client"),
      phone: String(r.phone || ""),
      photo_count: Number(r.photo_count || 0),
      status: String(r.status || "submitted"),
      created_at: String(r.created_at || ""),
      eventName: String(evObj?.event_name || "Event Gallery"),
    };
  });

  const allFlipbooks: FlipbookRecord[] = (
    (flipbooksRes.data || []) as { value?: FlipbookRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is FlipbookRecord => Boolean(v && v.id));

  const totalFlipbookViews = allFlipbooks.reduce(
    (sum, fb) => sum + Number(fb.views || 0),
    0
  );

  const studioSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const rawBrand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;
  const studioName =
    rawBrand.studioName ||
    studioSettings.profile.studioName ||
    DEFAULT_STUDIO_BRANDING.studioName;
  const studioPhone =
    rawBrand.studioPhone || studioSettings.profile.phone1 || "9752579532";
  const studioLogo =
    rawBrand.logoDataUrl || studioSettings.profile.logoDataUrl || "";

  const newLeadsCount = recentBookings.filter(
    (b) => (b.status || "").toLowerCase() === "new"
  ).length;

  const quickActions = [
    {
      label: "Create Event",
      href: "/admin/create-event",
      icon: Plus,
      primary: true,
    },
    {
      label: "3D Flipbooks",
      href: "/admin/flipbooks",
      icon: BookOpen,
    },
    {
      label: "Send Selection",
      href: "/admin/album-selections",
      icon: Send,
    },
    {
      label: "Luxury QR Studio",
      href: "/admin/qr-codes",
      icon: QrCode,
    },
    {
      label: "Billing ERP",
      href: "/admin/billing",
      icon: Receipt,
    },
    {
      label: "Website CMS",
      href: "/admin/website-content",
      icon: Globe,
    },
    {
      label: "JSON Backup",
      href: "/api/admin/settings/backup",
      icon: Download,
      isDownload: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="admin-page-head">
        <div>
          <h1>Studio Command Center</h1>
          <p className="muted">
            {studioName} — live overview of events, galleries, 3D flipbooks, enquiries &
            selections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/" target="_blank" className="btn btn-ghost">
            Live Website
          </Link>
          <Link href="/admin/create-event" className="btn btn-primary">
            + Create Event
          </Link>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="glass gold p-3.5 rounded-xl flex flex-wrap items-center gap-2">
        {quickActions.map((act) => {
          const Icon = act.icon;
          const cls = act.primary
            ? "flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3.5 py-2 text-xs transition"
            : "flex items-center gap-1.5 rounded-lg bg-black/45 border border-white/15 hover:border-amber-400/60 text-neutral-200 px-3 py-2 text-xs transition";

          if (act.isDownload) {
            return (
              <a key={act.label} href={act.href} className={cls}>
                <Icon className="w-3.5 h-3.5" /> {act.label}
              </a>
            );
          }
          return (
            <Link key={act.label} href={act.href} className={cls}>
              <Icon className="w-3.5 h-3.5" /> {act.label}
            </Link>
          );
        })}
      </div>

      {/* 8-Card Live KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link
          href="/admin/events"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Total Events</span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">{totalEvents}</div>
          <div className="text-[11px] muted mt-1">Manage event galleries →</div>
        </Link>

        <Link
          href="/admin/photos"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Synced Photos</span>
            <ImageIcon className="w-4 h-4 text-amber-300" />
          </div>
          <div className="text-2xl font-bold text-amber-300 mt-1.5">
            {totalPhotos.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] muted mt-1">Drive-synced gallery photos</div>
        </Link>

        <Link
          href="/admin/enquiries"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Bookings & Leads</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl font-bold text-sky-300">{totalBookings}</span>
            {newLeadsCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500 text-black font-bold">
                {newLeadsCount} NEW
              </span>
            )}
          </div>
          <div className="text-[11px] muted mt-1">Reply & convert to bill →</div>
        </Link>

        <Link
          href="/admin/album-selections"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Album Selections</span>
            <Heart className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-1.5">
            {totalSelections}
          </div>
          <div className="text-[11px] muted mt-1">Send link & export .bat →</div>
        </Link>

        <Link
          href="/admin/flipbooks"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>3D Flipbooks</span>
            <BookOpen className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">{allFlipbooks.length}</div>
          <div className="text-[11px] text-amber-300/90 mt-1 flex items-center gap-1">
            <Eye className="w-3 h-3" /> {totalFlipbookViews.toLocaleString("en-IN")} total views
          </div>
        </Link>

        <Link
          href="/admin/services"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Live Services</span>
            <Sparkles className="w-4 h-4 text-amber-300" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">{activeServices}</div>
          <div className="text-[11px] muted mt-1">
            {activeServices === 0 ? "Import default 51 services" : "Active on /services"}
          </div>
        </Link>

        <Link
          href="/admin/website-content"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Client Reviews</span>
            <Star className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">{totalReviews}</div>
          <div className="text-[11px] muted mt-1">Edit Home, Packages & FAQs</div>
        </Link>

        <Link
          href="/admin/google-drive"
          className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/50 transition block"
        >
          <div className="flex items-center justify-between text-xs muted">
            <span>Google Drive</span>
            <HardDrive
              className={`w-4 h-4 ${driveConnected ? "text-emerald-400" : "text-red-400"}`}
            />
          </div>
          <div className="flex items-center gap-1.5 mt-2">
            {driveConnected ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span
              className={`text-sm font-semibold ${
                driveConnected ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {driveConnected ? "Connected" : "Disconnected"}
            </span>
          </div>
          <div className="text-[11px] muted mt-1">Manage Drive sync →</div>
        </Link>
      </div>

      {/* Live Activity Row 1: Recent Events + Latest Enquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Events */}
        <div className="glass gold p-4 rounded-xl border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-amber-400" /> Recent Events & Galleries
            </h2>
            <Link href="/admin/events" className="text-xs text-amber-300 hover:underline">
              View All
            </Link>
          </div>

          {recentEvents.length === 0 ? (
            <div className="text-xs muted py-6 text-center">
              No events yet.{" "}
              <Link href="/admin/create-event" className="text-amber-300 underline">
                Create your first event
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-2">
              {recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-lg bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {ev.event_name}
                    </div>
                    <div className="text-[11px] muted truncate">
                      {ev.client_name || "Client"} • {ev.photo_count.toLocaleString("en-IN")} photos
                      {ev.event_date ? ` • ${formatShortDate(ev.event_date)}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`/gallery/${ev.slug}`}
                      target="_blank"
                      className="flex items-center gap-1 rounded px-2 py-1 text-[11px] bg-white/10 hover:bg-white/20 text-white"
                    >
                      Gallery <ExternalLink className="w-3 h-3" />
                    </Link>
                    <Link
                      href="/admin/qr-codes"
                      className="rounded px-2 py-1 text-[11px] border border-amber-400/40 text-amber-300 hover:bg-amber-500/10"
                    >
                      QR
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Enquiries / Bookings */}
        <div className="glass gold p-4 rounded-xl border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" /> Latest Enquiries & Bookings
            </h2>
            <Link href="/admin/enquiries" className="text-xs text-amber-300 hover:underline">
              Open Enquiries
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <div className="text-xs muted py-6 text-center">
              Abhi koi booking enquiry nahi aayi hai. Website booking form se leads yahan live
              dikhengi.
            </div>
          ) : (
            <div className="space-y-2">
              {recentBookings.map((b) => {
                const wa = cleanWa(b.whatsapp || b.mobile);
                return (
                  <div
                    key={b.id}
                    className="p-3 rounded-lg bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {b.name}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border uppercase ${statusPillClass(
                            b.status
                          )}`}
                        >
                          {b.status || "new"}
                        </span>
                      </div>
                      <div className="text-[11px] muted truncate mt-0.5">
                        {b.event_type}
                        {b.event_date ? ` • ${formatShortDate(b.event_date)}` : ""}
                        {b.budget ? ` • ${b.budget}` : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {wa && (
                        <a
                          href={`https://wa.me/${wa}?text=${encodeURIComponent(
                            `Namaste ${b.name} ji! Suraj Studio Mohandra se. Aapki ${b.event_type} enquiry ke baare mein baat karni thi.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded px-2 py-1 text-[11px] bg-emerald-600/80 hover:bg-emerald-500 text-white"
                        >
                          <MessageCircle className="w-3 h-3" /> WA
                        </a>
                      )}
                      <Link
                        href="/admin/enquiries"
                        className="rounded px-2 py-1 text-[11px] border border-white/15 text-neutral-200 hover:border-amber-400/50"
                      >
                        Manage
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Live Activity Row 2: 3D Flipbooks + Recent Album Selections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent 3D Flipbooks */}
        <div className="glass gold p-4 rounded-xl border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" /> 3D Flipbooks Studio
            </h2>
            <Link href="/admin/flipbooks" className="text-xs text-amber-300 hover:underline">
              Open Studio
            </Link>
          </div>

          {allFlipbooks.length === 0 ? (
            <div className="text-xs muted py-6 text-center">
              No 3D Flipbooks yet.{" "}
              <Link href="/admin/flipbooks" className="text-amber-300 underline">
                Create your first Flipbook
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-2">
              {allFlipbooks.slice(0, 5).map((fb) => {
                const thumb = fb.sheets?.[0]?.url;
                return (
                  <div
                    key={fb.id}
                    className="p-2.5 rounded-lg bg-black/45 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-9 rounded bg-neutral-900 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={fb.coupleName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BookOpen className="w-4 h-4 text-amber-400/50" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {fb.coupleName}
                        </div>
                        <div className="text-[11px] muted truncate">
                          {fb.sheets?.length || 0} sheets • {fb.views || 0} views • {fb.format}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/flipbook/${fb.slug}`}
                      target="_blank"
                      className="shrink-0 flex items-center gap-1 rounded px-2.5 py-1 text-[11px] border border-amber-400/45 text-amber-300 hover:bg-amber-500/10"
                    >
                      Open 3D <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Album Selections */}
        <div className="glass gold p-4 rounded-xl border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Heart className="w-4 h-4 text-emerald-400" /> Recent Album Selections
            </h2>
            <Link
              href="/admin/album-selections"
              className="text-xs text-amber-300 hover:underline"
            >
              Send Link / Manage
            </Link>
          </div>

          {recentSelections.length === 0 ? (
            <div className="text-xs muted py-6 text-center space-y-2">
              <div>Abhi koi client selection submit nahi hui hai.</div>
              <Link
                href="/admin/album-selections"
                className="inline-flex items-center gap-1 text-amber-300 underline"
              >
                <Send className="w-3 h-3" /> WhatsApp par selection link bhejein
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentSelections.map((sel) => (
                <div
                  key={sel.id}
                  className="p-3 rounded-lg bg-black/45 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {sel.client_name} — {sel.eventName}
                    </div>
                    <div className="text-[11px] muted truncate">
                      {sel.photo_count} photos selected
                      {sel.phone ? ` • ${sel.phone}` : ""}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border uppercase shrink-0 ${statusPillClass(
                      sel.status
                    )}`}
                  >
                    {sel.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Studio Profile & Drive Health Strip */}
      <div className="glass gold p-4 rounded-xl border border-amber-500/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-black/70 border border-amber-400/45 flex items-center justify-center overflow-hidden shrink-0">
            {studioLogo ? (
              <img
                src={studioLogo}
                alt="Studio Logo"
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <span className="text-xs font-bold text-amber-300">SS</span>
            )}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{studioName}</div>
            <div className="text-xs muted truncate">
              Contact: {studioPhone} • Drive: {driveConnected ? "Connected" : "Action Needed"} •{" "}
              {studioLogo ? "Logo Synced" : "Upload logo in Settings"}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/settings"
            className="flex items-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
          >
            <Settings className="w-3.5 h-3.5" /> Studio Settings
          </Link>
          <a
            href="/api/admin/settings/backup"
            className="flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 hover:bg-amber-500/30 text-amber-200 px-3 py-1.5 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Backup Data
          </a>
        </div>
      </div>
    </div>
  );
}