import { db } from "@/lib/supabase";
import {
  OrderTrackerAdmin,
  type AdminTrackableEvent,
  type FlipbookOption,
} from "@/components/OrderTrackerAdmin";
import {
  inferInitialStage,
  isValidStageId,
  type OrderPaymentStatus,
  type OrderTrackerRecord,
} from "@/lib/order-tracker";
import type { FlipbookRecord } from "@/lib/flipbook-types";
import {
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminOrderTrackerPage() {
  const [eventsRes, selRes, trackersRes, flipbooksRes, settingsRes] =
    await Promise.all([
      db()
        .from("events")
        .select(
          "id,event_code,slug,event_name,client_name,phone,whatsapp,event_date,location,photo_count"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      db()
        .from("album_selections")
        .select("event_id,photo_count,created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      db()
        .from("settings")
        .select("key,value")
        .like("key", "order_tracker:%"),
      db()
        .from("settings")
        .select("value")
        .like("key", "flipbook:%"),
      db()
        .from("settings")
        .select("value")
        .eq("key", STUDIO_SETTINGS_KEY)
        .maybeSingle(),
    ]);

  if (eventsRes.error) throw new Error(eventsRes.error.message);

  const selCountMap = new Map<string, number>();
  for (const s of (selRes.data || []) as {
    event_id: string;
    photo_count: number | null;
  }[]) {
    const id = String(s.event_id);
    if (!selCountMap.has(id)) {
      selCountMap.set(id, Number(s.photo_count || 0));
    }
  }

  const trackerMap = new Map<string, Partial<OrderTrackerRecord>>();
  for (const row of (trackersRes.data || []) as {
    key: string;
    value?: Partial<OrderTrackerRecord>;
  }[]) {
    const id = row.key.replace("order_tracker:", "");
    if (row.value) trackerMap.set(id, row.value);
  }

  const flipbooks: FlipbookOption[] = (
    (flipbooksRes.data || []) as { value?: FlipbookRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is FlipbookRecord => Boolean(v && v.slug))
    .map((fb) => ({
      slug: fb.slug,
      coupleName: fb.coupleName || fb.title,
      published: Boolean(fb.published),
    }));

  const events: AdminTrackableEvent[] = (
    (eventsRes.data || []) as Record<string, unknown>[]
  ).map((ev) => {
    const id = String(ev.id);
    const selCount = selCountMap.get(id) || 0;
    const saved = trackerMap.get(id);
    const fallbackStage = inferInitialStage({
      eventDate: ev.event_date ? String(ev.event_date) : "",
      photoCount: Number(ev.photo_count || 0),
      hasSelection: selCount > 0,
    });
    const payStatus: OrderPaymentStatus =
      saved?.paymentStatus === "paid" ||
      saved?.paymentStatus === "partial" ||
      saved?.paymentStatus === "pending"
        ? saved.paymentStatus
        : "pending";

    return {
      id,
      event_code: String(ev.event_code || ""),
      slug: String(ev.slug || ""),
      event_name: String(ev.event_name || "Event Order"),
      client_name: String(ev.client_name || ""),
      phone: String(ev.whatsapp || ev.phone || ""),
      event_date: String(ev.event_date || ""),
      location: String(ev.location || ""),
      photo_count: Number(ev.photo_count || 0),
      selection_count: selCount,
      tracker: {
        eventId: id,
        stage: isValidStageId(saved?.stage) ? saved!.stage : fallbackStage,
        expectedDeliveryDate: String(saved?.expectedDeliveryDate || ""),
        deliveryType: String(saved?.deliveryType || ""),
        clientNote: String(saved?.clientNote || ""),
        paymentStatus: payStatus,
        balanceNote: String(saved?.balanceNote || ""),
        flipbookSlug: String(saved?.flipbookSlug || ""),
        stageDates: saved?.stageDates || {},
        updatedAt: String(saved?.updatedAt || ""),
      },
    };
  });

  const settings = mergeStudioSettings(
    (settingsRes.data?.value as Partial<StudioSettingsData>) || null
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Order & Album Tracker</h1>
          <p className="muted">
            Update each event's live album status, delivery date, linked 3D Flipbook &
            send instant WhatsApp tracking updates to clients.
          </p>
        </div>
      </div>

      <OrderTrackerAdmin
        initialEvents={events}
        flipbooks={flipbooks}
        studioName={settings.profile.studioName || "Suraj Studio Mohandra"}
      />
    </>
  );
}