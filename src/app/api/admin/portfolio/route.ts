import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().min(1).max(200),
  category: z.string().min(1).max(100),
  imageUrl: z
    .string()
    .min(1)
    .max(2000)
    .refine(
      (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
      "Image URL must start with / or http(s)://"
    ),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const { data, error } = await db()
      .from("portfolio")
      .select("id,title,category,image_url,drive_file_id,active,sort_order,created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ items: data || [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load portfolio.";
    const status = message === "UNAUTHENTICATED" || message === "FORBIDDEN" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());

    const { data, error } = await db()
      .from("portfolio")
      .insert({
        title: body.title,
        category: body.category,
        image_url: body.imageUrl,
        sort_order: body.sortOrder ?? 0,
        active: true,
      })
      .select("id,title,category,image_url,drive_file_id,active,sort_order,created_at")
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json(
      {
        ok: true,
        item: {
          id: String(data.id),
          title: data.title || "",
          category: data.category || "",
          imageUrl: data.image_url || "",
          active: data.active !== false,
          sortOrder: data.sort_order || 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to add portfolio item.";
    const status = message === "UNAUTHENTICATED" || message === "FORBIDDEN" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
