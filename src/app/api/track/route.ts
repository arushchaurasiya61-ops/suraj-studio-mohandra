import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import {
  inferInitialStage,
  isValidStageId,
  last10Digits,
  type OrderPaymentStatus,
  type OrderTrackerRecord,
  type PublicTrackedOrder,
} from "@/lib/order-tracker";
import type { FlipbookRecord } from "@/lib/flipbook-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface EventRow {
  id: string;
  slug: string | null;
  event_code: string | null;
  event_name: string | null;
  client_name: string | null;
  bride_name: string | null;
  groom_name: string | null;
  phone: string | null;
  whatsapp: string | null;
  event_date: string | null;
  location: string | null;
  visibility: string | null;
  photo_count: number | null;
  password_protected: boolean | null;
}

interface SelectionRow {
  event_id: string;
  phone: string | null;
  photo_count: number | null;
  created_at: string | null;
}

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get("q") || "").trim();
  const q = raw.replace(/[,%()]/g, "").trim();
  const qLower = q.toLowerCase();
  const qDigits = last10Digits(q);

  if (q.length < 4 && !qDigits) {
    return NextResponse.json(
      {
        error: "Enter your Event Code (e.g. SSM-2026-XXXXXX) or 10-digit mobile number.",
        results: [],
      },
      { status: 400 }
    );
  }

  try {
    const [eventsRes, selRes, trackersRes, flipbooksRes] = await Promise.all([
      db()
        .from("events")
        .select(
          "id,slug,event_code,event_name,client_name,bride_name,groom_name,phone,whatsapp,event_date,location,visibility,photo_count,password_protected"
        )
        .order("created_at", { ascending: false })
        .limit(400),
      db()
        .from("album_selections")
        .select("event_id,phone,photo_count,created_at")
        .order("created_at", { ascending: false })
        .limit(600),
      db()
        .from("settings")
        .select("key,value,updated_at")
        .like("key", "order_tracker:%"),
      db()
        .from("settings")
        .select("value")
        .like("key", "flipbook:%"),
    ]);

    if (eventsRes.error) throw new Error(eventsRes.error.message);

    const events = (eventsRes.data || []) as EventRow[];
    const selections = (selRes.data || []) as SelectionRow[];

    const selCountByEvent = new Map<string, number>();
    const selPhonesByEvent = new Map<string, Set<string>>();
    const selDateByEvent = new Map<string, string>();
    for (const s of selections) {
      const evId = String(s.event_id);
      if (!selCountByEvent.has(evId)) {
        selCountByEvent.set(evId, Number(s.photo_count || 0));
      }
      if (s.created_at && !selDateByEvent.has(evId)) {
        selDateByEvent.set(evId, s.created_at.slice(0, 10));
      }
      const p10 = last10Digits(s.phone);
      if (p10) {
        if (!selPhonesByEvent.has(evId)) selPhonesByEvent.set(evId, new Set());
        selPhonesByEvent.get(evId)!.add(p10);
      }
    }

    const trackerMap = new Map<string, Partial<OrderTrackerRecord>>();
    for (const row of (trackersRes.data || []) as {
      key: string;
      value?: Partial<OrderTrackerRecord>;
    }[]) {
      const evId = row.key.replace("order_tracker:", "");
      if (row.value) trackerMap.set(evId, row.value);
    }

    const publishedFlipbooks = new Set<string>();
    for (const row of (flipbooksRes.data || []) as { value?: FlipbookRecord }[]) {
      if (row.value?.published && row.value.slug) {
        publishedFlipbooks.add(row.value.slug);
      }
    }

    // Privacy-safe matching: exact/suffix Event Code (len >= 6) OR full 10-digit mobile match
    const matched = events.filter((ev) => {
      const code = (ev.event_code || "").trim().toLowerCase();
      if (code && qLower.length >= 4 && code === qLower) return true;
      if (code && qLower.length >= 6 && code.includes(qLower)) return true;

      if (qDigits) {
        if (last10Digits(ev.phone) === qDigits) return true;
        if (last10Digits(ev.whatsapp) === qDigits) return true;
        if (selPhonesByEvent.get(ev.id)?.has(qDigits)) return true;
      }
      return false;
    });

    if (matched.length === 0) {
      return NextResponse.json(
        {
          error:
            "Koi matching order nahi mila. Apna exact Event Code ya booking wala 10-digit mobile number check karein.",
          results: [],
        },
        { status: 404 }
      );
    }

    const results: PublicTrackedOrder[] = matched.map((ev) => {
      const saved = trackerMap.get(ev.id);
      const selCount = selCountByEvent.get(ev.id) || 0;
      const inferredStage = inferInitialStage({
        eventDate: ev.event_date,
        photoCount: ev.photo_count,
        hasSelection: selCount > 0,
      });

      const stage = isValidStageId(saved?.stage) ? saved!.stage : inferredStage;
      const stageDates: Partial<Record<OrderTrackerRecord["stage"], string>> = {
        ...(saved?.stageDates || {}),
      };
      if (selDateByEvent.has(ev.id) && !stageDates.selection_done) {
        stageDates.selection_done = selDateByEvent.get(ev.id);
      }

      const rawFbSlug = (saved?.flipbookSlug || "").trim();
      const validFbSlug =
        rawFbSlug && publishedFlipbooks.has(rawFbSlug) ? rawFbSlug : "";

      const vis = (ev.visibility || "").toLowerCase();
      const gallerySlug = vis !== "private" ? ev.slug || "" : "";

      const payStatus: OrderPaymentStatus =
        saved?.paymentStatus === "paid" ||
        saved?.paymentStatus === "partial" ||
        saved?.paymentStatus === "pending"
          ? saved.paymentStatus
          : "pending";

      const coupleOrClient =
        ev.bride_name && ev.groom_name
          ? `${ev.bride_name} & ${ev.groom_name}`
          : ev.client_name || "";

      return {
        eventId: ev.id,
        eventCode: ev.event_code || "",
        eventName: ev.event_name || "Event Order",
        clientName: coupleOrClient,
        eventDate: ev.event_date || "",
        location: ev.location || "",
        photoCount: Number(ev.photo_count || 0),
        selectionCount: selCount,
        gallerySlug,
        passwordProtected: Boolean(ev.password_protected),
        flipbookSlug: validFbSlug,
        stage,
        expectedDeliveryDate: saved?.expectedDeliveryDate || "",
        deliveryType: saved?.deliveryType || "",
        clientNote: saved?.clientNote || "",
        paymentStatus: payStatus,
        balanceNote: saved?.balanceNote || "",
        stageDates,
        updatedAt: saved?.updatedAt || "",
      };
    });

    return NextResponse.json({ ok: true, results, count: results.length });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not check order status.",
        results: [],
      },
      { status: 500 }
    );
  }
}