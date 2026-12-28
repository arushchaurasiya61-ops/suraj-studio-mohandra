import { db } from "@/lib/supabase";
import { WhatsAppCenterAdmin } from "@/components/WhatsAppCenterAdmin";
import {
  WA_CONFIG_KEY,
  WA_LOGS_KEY,
  WA_TEMPLATES_KEY,
  computeDaysUntilAnniversary,
  mergeWaTemplates,
  type WaCenterConfig,
  type WaContactItem,
  type WaSentLog,
  type WaStudioInfo,
} from "@/lib/whatsapp-center";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";
import type { OrderTrackerRecord } from "@/lib/order-tracker";
import type { PrintOrderRecord } from "@/lib/print-orders";
import type { InvitationRecord } from "@/lib/invitation-types";
import type { FlipbookRecord } from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

interface CloudBillingBooking {
  id?: string;
  docType?: string;
  clientName?: string;
  phone?: string;
  eventType?: string;
  eventDate?: string;
  venue?: string;
  stage?: string;
  driveLink?: string;
  items?: { qty?: number; rate?: number }[];
  gstPercent?: number;
  discount?: number;
  advancePaid?: number;
}

export default async function AdminWhatsAppCenterPage() {
  const [
    eventsRes,
    bookingsRes,
    selectionsRes,
    trackersRes,
    printOrdersRes,
    invitationsRes,
    flipbooksRes,
    billingCloudRes,
    settingsRes,
    tplRes,
    logsRes,
    cfgRes,
  ] = await Promise.all([
    db()
      .from("events")
      .select(
        "id,event_code,slug,event_name,client_name,bride_name,groom_name,phone,whatsapp,event_date,event_type,location,photo_count"
      )
      .order("created_at", { ascending: false })
      .limit(120),
    db()
      .from("bookings")
      .select("id,name,mobile,whatsapp,event_type,event_date,location,budget,status,created_at")
      .order("created_at", { ascending: false })
      .limit(80),
    db()
      .from("album_selections")
      .select("event_id,photo_count,created_at")
      .order("created_at", { ascending: false })
      .limit(300),
    db().from("settings").select("key,value").like("key", "order_tracker:%"),
    db().from("settings").select("value").like("key", "print_order:%"),
    db().from("settings").select("value").like("key", "invitation:%"),
    db().from("settings").select("value").like("key", "flipbook:%"),
    db().from("settings").select("value").eq("key", "billing_erp_cloud_v2").maybeSingle(),
    db().from("settings").select("value").eq("key", STUDIO_SETTINGS_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", WA_TEMPLATES_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", WA_LOGS_KEY).maybeSingle(),
    db().from("settings").select("value").eq("key", WA_CONFIG_KEY).maybeSingle(),
  ]);

  const selCountMap = new Map<string, number>();
  for (const s of (selectionsRes.data || []) as { event_id?: string; photo_count?: number | null }[]) {
    const id = String(s.event_id || "");
    if (id && !selCountMap.has(id)) selCountMap.set(id, Number(s.photo_count || 0));
  }

  const trackerMap = new Map<string, Partial<OrderTrackerRecord>>();
  for (const row of (trackersRes.data || []) as {
    key: string;
    value?: Partial<OrderTrackerRecord>;
  }[]) {
    const id = row.key.replace("order_tracker:", "");
    if (row.value) trackerMap.set(id, row.value);
  }

  const publishedFlipbooks = new Set<string>();
  for (const row of (flipbooksRes.data || []) as { value?: FlipbookRecord }[]) {
    if (row.value?.published && row.value.slug) publishedFlipbooks.add(row.value.slug);
  }

  const contacts: WaContactItem[] = [];

  // 1. Studio Events
  for (const ev of (eventsRes.data || []) as Record<string, unknown>[]) {
    const id = String(ev.id);
    const code = String(ev.event_code || "");
    const slug = String(ev.slug || "");
    const selCount = selCountMap.get(id) || 0;
    const photoCount = Number(ev.photo_count || 0);
    const trk = trackerMap.get(id);
    const fbSlug = trk?.flipbookSlug && publishedFlipbooks.has(trk.flipbookSlug)
      ? `/flipbook/${trk.flipbookSlug}`
      : "";
    const evDate = String(ev.event_date || "");
    const couple =
      ev.bride_name && ev.groom_name
        ? `${String(ev.bride_name)} & ${String(ev.groom_name)}`
        : String(ev.client_name || ev.event_name || "Client");
    const needsFollowUp =
      (photoCount > 0 && selCount === 0) || trk?.stage === "ready";

    contacts.push({
      key: `event:${id}`,
      source: "event",
      name: couple,
      phone: String(ev.whatsapp || ev.phone || ""),
      subtitle: `${String(ev.event_name || "Event")}${code ? ` (${code})` : ""}`,
      badge:
        trk?.stage === "ready"
          ? "Album Ready"
          : photoCount > 0 && selCount === 0
            ? "Selection Due"
            : "Event",
      eventName: String(ev.event_name || "Wedding Event"),
      eventCode: code,
      eventDate: evDate,
      venue: String(ev.location || ""),
      galleryUrl: slug ? `/gallery/${slug}` : "",
      trackUrl: code ? `/track?code=${encodeURIComponent(code)}` : "/track",
      inviteUrl: "",
      flipbookUrl: fbSlug,
      orderCode: "",
      productName: "",
      deliveryDate: String(trk?.expectedDeliveryDate || ""),
      amount: 0,
      selectionCount: selCount,
      photoCount,
      anniversaryDays: computeDaysUntilAnniversary(evDate),
      needsFollowUp,
    });
  }

  // 2. Billing ERP Cloud Pending Dues
  const cloudVal = billingCloudRes.data?.value as { bookings?: CloudBillingBooking[] } | null;
  if (cloudVal && Array.isArray(cloudVal.bookings)) {
    for (const b of cloudVal.bookings) {
      if (!b || b.docType === "ESTIMATE") continue;
      const items = Array.isArray(b.items) ? b.items : [];
      const subTotal = items.reduce(
        (s, it) => s + (Number(it.qty) || 0) * (Number(it.rate) || 0),
        0
      );
      const gstAmt = Math.round((subTotal * (Number(b.gstPercent) || 0)) / 100);
      const grandTotal = Math.max(0, subTotal + gstAmt - (Number(b.discount) || 0));
      const balanceDue = Math.max(0, grandTotal - (Number(b.advancePaid) || 0));
      if (balanceDue <= 0) continue;

      const bId = String(b.id || "INV");
      contacts.push({
        key: `billing:${bId}`,
        source: "billing",
        name: String(b.clientName || "Billing Client"),
        phone: String(b.phone || ""),
        subtitle: `${String(b.eventType || "Invoice")} (${bId})`,
        badge: "Payment Due",
        eventName: String(b.eventType || "Studio Bill"),
        eventCode: bId,
        eventDate: String(b.eventDate || ""),
        venue: String(b.venue || ""),
        galleryUrl: String(b.driveLink || "/gallery"),
        trackUrl: "/track",
        inviteUrl: "",
        flipbookUrl: "",
        orderCode: bId,
        productName: String(b.eventType || "Wedding Package"),
        deliveryDate: "",
        amount: balanceDue,
        selectionCount: 0,
        photoCount: 0,
        anniversaryDays: null,
        needsFollowUp: true,
      });
    }
  }

  // 3. Print / Photo Frame Orders
  for (const row of (printOrdersRes.data || []) as { value?: PrintOrderRecord }[]) {
    const o = row.value;
    if (!o || !o.id || o.status === "cancelled" || o.status === "delivered") continue;
    contacts.push({
      key: `print:${o.id}`,
      source: "print",
      name: o.customerName,
      phone: o.phone,
      subtitle: `${o.orderCode} - ${o.productName}`,
      badge: o.status === "ready" ? "Frame Ready" : "Print Order",
      eventName: o.productName,
      eventCode: o.orderCode,
      eventDate: (o.createdAt || "").slice(0, 10),
      venue: o.deliveryAddress,
      galleryUrl: "/order-prints",
      trackUrl: "/track",
      inviteUrl: "",
      flipbookUrl: "",
      orderCode: o.orderCode,
      productName: o.productName,
      deliveryDate: "",
      amount: Number(o.totalAmount || 0),
      selectionCount: 0,
      photoCount: 0,
      anniversaryDays: null,
      needsFollowUp: o.status === "new" || o.status === "ready",
    });
  }

  // 4. Digital Wedding Invitations
  for (const row of (invitationsRes.data || []) as { value?: InvitationRecord }[]) {
    const inv = row.value;
    if (!inv || !inv.id) continue;
    contacts.push({
      key: `invite:${inv.id}`,
      source: "invitation",
      name: `${inv.groomName} & ${inv.brideName}`,
      phone: inv.whatsappNumber || "",
      subtitle: `E-Invite /invite/${inv.slug}`,
      badge: "E-Invite",
      eventName: `${inv.groomName} & ${inv.brideName} Wedding`,
      eventCode: inv.slug,
      eventDate: inv.weddingDate || "",
      venue: inv.venueName || "",
      galleryUrl: "/gallery",
      trackUrl: "/track",
      inviteUrl: `/invite/${inv.slug}`,
      flipbookUrl: "",
      orderCode: "",
      productName: "",
      deliveryDate: "",
      amount: 0,
      selectionCount: 0,
      photoCount: 0,
      anniversaryDays: computeDaysUntilAnniversary(inv.weddingDate),
      needsFollowUp: false,
    });
  }

  // 5. Website Inquiries / Bookings
  for (const b of (bookingsRes.data || []) as Record<string, unknown>[]) {
    const id = String(b.id);
    const status = String(b.status || "new").toLowerCase();
    contacts.push({
      key: `inquiry:${id}`,
      source: "inquiry",
      name: String(b.name || "Inquiry"),
      phone: String(b.whatsapp || b.mobile || ""),
      subtitle: `${String(b.event_type || "Inquiry")} (${status})`,
      badge: status === "new" ? "New Lead" : "Inquiry",
      eventName: String(b.event_type || "Wedding Shoot"),
      eventCode: "-",
      eventDate: String(b.event_date || ""),
      venue: String(b.location || ""),
      galleryUrl: "/gallery",
      trackUrl: "/track",
      inviteUrl: "",
      flipbookUrl: "",
      orderCode: "",
      productName: "",
      deliveryDate: "",
      amount: Number(String(b.budget || "").replace(/[^0-9.]/g, "")) || 0,
      selectionCount: 0,
      photoCount: 0,
      anniversaryDays: null,
      needsFollowUp: status === "new" || status === "pending",
    });
  }

  const studioSettings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );
  const cfg = (cfgRes.data?.value || {}) as Partial<WaCenterConfig>;
  const studioInfo: WaStudioInfo = {
    studioName: studioSettings.profile.studioName || "Suraj Studio Mohandra",
    studioPhone: studioSettings.profile.whatsapp || studioSettings.profile.phone1 || "9752579532",
    studioAddress: studioSettings.profile.address || "Mohandra, Panna, Madhya Pradesh",
    upiId: studioSettings.billing.upiId || "",
    reviewUrl: String(cfg.reviewUrl || ""),
  };

  const initialTemplates = mergeWaTemplates(tplRes.data?.value);
  const initialLogs: WaSentLog[] = Array.isArray(logsRes.data?.value)
    ? (logsRes.data.value as WaSentLog[])
    : [];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Smart WhatsApp Follow-up Center</h1>
          <p className="muted">
            Send 1-click Hinglish follow-ups with auto-filled Gallery, Tracker, E-Invite, UPI
            Balance & Review links to every client.
          </p>
        </div>
      </div>

      <WhatsAppCenterAdmin
        contacts={contacts}
        initialTemplates={initialTemplates}
        initialLogs={initialLogs}
        studioInfo={studioInfo}
      />
    </>
  );
}