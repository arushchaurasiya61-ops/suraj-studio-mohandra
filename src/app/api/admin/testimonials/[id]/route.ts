import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await req.json()) as {
      name?: string;
      event?: string;
      review?: string;
      rating?: number;
      active?: boolean;
    };

    const updates: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) updates.name = body.name.trim();
    if (typeof body.event === "string") updates.event = body.event.trim() || null;
    if (typeof body.review === "string" && body.review.trim()) updates.review = body.review.trim();
    if (typeof body.rating === "number") {
      updates.rating = Math.min(5, Math.max(1, Math.round(body.rating)));
    }
    if (typeof body.active === "boolean") updates.active = body.active;

    const { error } = await db().from("testimonials").update(updates).eq("id", id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { error } = await db().from("testimonials").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}