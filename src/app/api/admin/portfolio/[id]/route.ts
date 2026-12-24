import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  active: z.boolean().optional(),
  title: z.string().min(1).max(200).optional(),
  category: z.string().min(1).max(100).optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = patchSchema.parse(await req.json());

    const update: Record<string, unknown> = {};
    if (body.active !== undefined) update.active = body.active;
    if (body.title !== undefined) update.title = body.title;
    if (body.category !== undefined) update.category = body.category;
    if (body.sortOrder !== undefined) update.sort_order = body.sortOrder;

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    update.updated_at = new Date().toISOString();

    const { data, error } = await db()
      .from("portfolio")
      .update(update)
      .eq("id", id)
      .select("id,title,category,image_url,drive_file_id,active,sort_order,created_at")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: "Portfolio item not found." }, { status: 404 });

    return NextResponse.json({
      ok: true,
      item: {
        id: String(data.id),
        title: data.title || "",
        category: data.category || "",
        imageUrl: data.image_url || "",
        active: data.active !== false,
        sortOrder: data.sort_order || 0,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update portfolio item.";
    const status = message === "UNAUTHENTICATED" || message === "FORBIDDEN" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    const { error } = await db().from("portfolio").delete().eq("id", id);
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete portfolio item.";
    const status = message === "UNAUTHENTICATED" || message === "FORBIDDEN" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
