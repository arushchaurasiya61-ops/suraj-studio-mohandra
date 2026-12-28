import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      name?: string;
      event?: string;
      review?: string;
      rating?: number;
      active?: boolean;
    };

    const name = (body.name || "").trim();
    const review = (body.review || "").trim();
    if (!name || !review) {
      return NextResponse.json(
        { error: "Client name and review text are required." },
        { status: 400 }
      );
    }

    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));

    const { data, error } = await db()
      .from("testimonials")
      .insert({
        name,
        event: (body.event || "").trim() || null,
        review,
        rating,
        active: body.active !== false,
      })
      .select("id,name,event,review,rating,photo_url,active,created_at")
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json(
      {
        ok: true,
        testimonial: {
          id: String(data.id),
          name: String(data.name || ""),
          event: String(data.event || ""),
          review: String(data.review || ""),
          rating: Number(data.rating || 5),
          photo_url: data.photo_url ? String(data.photo_url) : null,
          active: data.active !== false,
          created_at: data.created_at ? String(data.created_at) : undefined,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not add review" },
      { status: 500 }
    );
  }
}