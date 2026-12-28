import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import type { OrderTrackerRecord } from "@/lib/order-tracker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  eventId: z.string().uuid(),
  stage: z.enum([
    "booked",
    "shoot_done",
    "gallery_ready",
    "selection_done",
    "designing",
    "printing",
    "ready",
    "delivered",
  ]),
  expectedDeliveryDate: z.string().max(20).optional().default(""),
  deliveryType: z.string().max(200).optional().default(""),
  clientNote: z.string().max(600).optional().default(""),
  paymentStatus: z
    .enum(["pending", "partial", "paid"])
    .optional()
    .default("pending"),
  balanceNote: z.string().max(200).optional().default(""),
  flipbookSlug: z.string().max(120).optional().default(""),
});

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const rawBody = await req.json();
    const parsed = patchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid tracker payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const key = `order_tracker:${d.eventId}`;

    const { data: existingRow } = await db()
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    const prev = (existingRow?.value || {}) as Partial<OrderTrackerRecord>;
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);

    const stageDates: Partial<Record<OrderTrackerRecord["stage"], string>> = {
      ...(prev.stageDates || {}),
    };
    if (!stageDates[d.stage]) {
      stageDates[d.stage] = today;
    }

    const record: OrderTrackerRecord = {
      eventId: d.eventId,
      stage: d.stage,
      expectedDeliveryDate: d.expectedDeliveryDate.trim(),
      deliveryType: d.deliveryType.trim(),
      clientNote: d.clientNote.trim(),
      paymentStatus: d.paymentStatus,
      balanceNote: d.balanceNote.trim(),
      flipbookSlug: d.flipbookSlug.trim(),
      stageDates,
      updatedAt: nowIso,
    };

    const { error } = await db().from("settings").upsert(
      {
        key,
        value: record,
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, tracker: record });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save order status.",
      },
      { status: 500 }
    );
  }
}