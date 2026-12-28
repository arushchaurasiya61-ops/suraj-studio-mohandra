import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  PRINT_CATALOG_KEY,
  PRINT_ORDER_PREFIX,
  mergePrintCatalog,
  type PrintCatalogItem,
  type PrintOrderRecord,
} from "@/lib/print-orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateOrderSchema = z.object({
  action: z.literal("update_order"),
  id: z.string().uuid(),
  status: z.enum(["new", "editing", "printing", "ready", "delivered", "cancelled"]).optional(),
  paymentStatus: z.enum(["unpaid", "advance", "paid"]).optional(),
  adminNote: z.string().max(400).optional(),
});

const updateCatalogSchema = z.object({
  action: z.literal("update_catalog"),
  catalog: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(2).max(120),
      size: z.string().min(1).max(60),
      category: z.enum(["Frame", "Print", "Passport", "Restoration", "Gift"]),
      price: z.number().min(1).max(100000),
      unitLabel: z.string().min(1).max(40),
      description: z.string().max(240),
      hasFrameFinish: z.boolean(),
      popular: z.boolean().optional(),
      imageUrl: z.string().max(1500).optional().default(""),
    })
  ).min(1),
});

export async function GET() {
  try {
    await requireAdmin();
    const [ordersRes, catRes] = await Promise.all([
      db()
        .from("settings")
        .select("value,updated_at")
        .like("key", `${PRINT_ORDER_PREFIX}%`)
        .order("updated_at", { ascending: false }),
      db()
        .from("settings")
        .select("value")
        .eq("key", PRINT_CATALOG_KEY)
        .maybeSingle(),
    ]);

    if (ordersRes.error) throw new Error(ordersRes.error.message);

    const orders: PrintOrderRecord[] = (
      (ordersRes.data || []) as { value?: PrintOrderRecord }[]
    )
      .map((r) => r.value)
      .filter((v): v is PrintOrderRecord => Boolean(v && v.id))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

    const catalog: PrintCatalogItem[] = mergePrintCatalog(catRes.data?.value);
    return NextResponse.json({ ok: true, orders, catalog });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load print orders." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();

    if (body?.action === "update_catalog") {
      const parsed = updateCatalogSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid catalog rates." },
          { status: 400 }
        );
      }
      const now = new Date().toISOString();
      const { error } = await db().from("settings").upsert(
        {
          key: PRINT_CATALOG_KEY,
          value: parsed.data.catalog,
          updated_at: now,
        },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, catalog: parsed.data.catalog });
    }

    const parsed = updateOrderSchema.safeParse({ ...body, action: "update_order" });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order update." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const key = `${PRINT_ORDER_PREFIX}${d.id}`;
    const { data: existingRow, error: fetchErr } = await db()
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existingRow?.value) {
      return NextResponse.json({ error: "Print order not found." }, { status: 404 });
    }

    const current = existingRow.value as PrintOrderRecord;
    const now = new Date().toISOString();
    const updated: PrintOrderRecord = {
      ...current,
      status: d.status ?? current.status,
      paymentStatus: d.paymentStatus ?? current.paymentStatus,
      adminNote: typeof d.adminNote === "string" ? d.adminNote.trim() : current.adminNote,
      updatedAt: now,
    };

    const { error } = await db().from("settings").upsert(
      { key, value: updated, updated_at: now },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const id = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!id) return NextResponse.json({ error: "Missing order id" }, { status: 400 });

    const { error } = await db()
      .from("settings")
      .delete()
      .eq("key", `${PRINT_ORDER_PREFIX}${id}`);
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 500 }
    );
  }
}