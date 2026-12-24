import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import { BOOKING_STATUSES } from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
});

const idSchema = z.string().uuid();

function errorResponse(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;
  const status =
    message === "UNAUTHENTICATED" || message === "FORBIDDEN"
      ? 401
      : message === "NOT_FOUND"
        ? 404
        : 400;
  return NextResponse.json({ error: message }, { status });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const id = idSchema.parse((await context.params).id);
    const body = updateSchema.parse(await req.json());

    const { data, error } = await db()
      .from("bookings")
      .update({
        status: body.status,
        // bookings table has no updated_at trigger, so set it here.
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id,status,updated_at")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error("NOT_FOUND");

    return NextResponse.json({ ok: true, booking: data });
  } catch (error) {
    return errorResponse(error, "Booking update failed.");
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const id = idSchema.parse((await context.params).id);

    const { data, error } = await db()
      .from("bookings")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error("NOT_FOUND");

    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "Booking delete failed.");
  }
}
