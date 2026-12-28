import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase";
import {
  PRINT_CATALOG_KEY,
  PRINT_ORDER_PREFIX,
  RETOUCHING_FEE,
  mergePrintCatalog,
  type PrintOrderRecord,
} from "@/lib/print-orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your name").max(120),
  phone: z.string().trim().min(8, "Enter a valid mobile number").max(20),
  productId: z.string().trim().min(1),
  frameFinish: z.string().trim().max(80).optional().default("Classic Black Wood"),
  quantity: z.number().int().min(1).max(100).default(1),
  retouchingAdded: z.boolean().optional().default(false),
  deliveryMode: z.enum(["pickup", "delivery"]).default("pickup"),
  deliveryAddress: z.string().trim().max(300).optional().default(""),
  notes: z.string().trim().max(600).optional().default(""),
  photoUrls: z.array(z.string().url()).min(1, "Please upload at least 1 photo").max(10),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse({
      ...body,
      quantity: Number(body?.quantity || 1),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid print order details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data: catalogRow } = await db()
      .from("settings")
      .select("value")
      .eq("key", PRINT_CATALOG_KEY)
      .maybeSingle();

    const catalog = mergePrintCatalog(catalogRow?.value);
    const product = catalog.find((p) => p.id === d.productId);
    if (!product) {
      return NextResponse.json({ error: "Selected print/frame item not found." }, { status: 404 });
    }

    const id = randomUUID();
    const orderCode = `PRT-${Math.floor(100000 + Math.random() * 900000)}`;
    const now = new Date().toISOString();
    const retouchFee = d.retouchingAdded ? RETOUCHING_FEE : 0;
    const totalAmount = product.price * d.quantity + retouchFee;

    const record: PrintOrderRecord = {
      id,
      orderCode,
      customerName: d.customerName,
      phone: d.phone,
      productId: product.id,
      productName: product.name,
      productSize: product.size,
      frameFinish: product.hasFrameFinish ? d.frameFinish : "Standard Finish",
      quantity: d.quantity,
      unitPrice: product.price,
      retouchingAdded: d.retouchingAdded,
      retouchingFee: retouchFee,
      deliveryMode: d.deliveryMode,
      deliveryAddress: d.deliveryMode === "delivery" ? d.deliveryAddress : "Studio Pickup",
      totalAmount,
      notes: d.notes,
      photoUrls: d.photoUrls,
      status: "new",
      paymentStatus: "unpaid",
      adminNote: "",
      createdAt: now,
      updatedAt: now,
    };

    const { error } = await db().from("settings").upsert(
      {
        key: `${PRINT_ORDER_PREFIX}${id}`,
        value: record,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, order: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not place print order." },
      { status: 500 }
    );
  }
}