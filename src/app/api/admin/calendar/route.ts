import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  CREW_DIRECTORY_KEY,
  SHOOT_DUTY_PREFIX,
  type CrewMember,
  type ShootDutyRecord,
} from "@/lib/shoot-calendar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const roleEnum = z.enum([
  "Lead Photographer",
  "Candid Photographer",
  "Cinematographer",
  "Traditional Video",
  "Drone Pilot",
  "LED / Live Setup",
  "Video Editor",
  "Assistant",
]);

const assignmentSchema = z.object({
  id: z.string().min(1),
  crewId: z.string().optional().default(""),
  crewName: z.string().trim().min(1).max(100),
  role: roleEnum,
  phone: z.string().trim().max(24).optional().default(""),
  agreedFee: z.number().min(0).max(500000).default(0),
  paidAmount: z.number().min(0).max(500000).default(0),
  paymentStatus: z.enum(["unpaid", "partial", "paid"]).default("unpaid"),
  dutyNote: z.string().trim().max(240).optional().default(""),
});

const saveShootSchema = z.object({
  action: z.literal("save_shoot"),
  id: z.string().optional(),
  title: z.string().trim().min(2, "Enter shoot title").max(160),
  clientName: z.string().trim().max(120).optional().default(""),
  clientPhone: z.string().trim().max(24).optional().default(""),
  eventId: z.string().optional().default(""),
  eventCode: z.string().optional().default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid YYYY-MM-DD date required"),
  startTime: z.string().trim().max(40).optional().default("09:00 AM"),
  endTime: z.string().trim().max(40).optional().default(""),
  venue: z.string().trim().max(200).optional().default(""),
  shootType: z.string().trim().max(100).optional().default("Wedding Shoot"),
  status: z.enum(["Scheduled", "Confirmed", "Completed", "Cancelled"]).default("Scheduled"),
  assignments: z.array(assignmentSchema).default([]),
  notes: z.string().trim().max(600).optional().default(""),
});

const deleteShootSchema = z.object({
  action: z.literal("delete_shoot"),
  id: z.string().min(1),
});

const saveCrewListSchema = z.object({
  action: z.literal("save_crew_list"),
  crew: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(2).max(100),
      role: roleEnum,
      phone: z.string().trim().max(24).optional().default(""),
      defaultRate: z.number().min(0).max(500000).default(0),
      upiId: z.string().trim().max(100).optional().default(""),
      notes: z.string().trim().max(240).optional().default(""),
    })
  ),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const raw = await req.json();

    if (raw?.action === "save_crew_list") {
      const parsed = saveCrewListSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid crew data." },
          { status: 400 }
        );
      }
      const now = new Date().toISOString();
      const { error } = await db().from("settings").upsert(
        {
          key: CREW_DIRECTORY_KEY,
          value: parsed.data.crew,
          updated_at: now,
        },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, crew: parsed.data.crew as CrewMember[] });
    }

    if (raw?.action === "delete_shoot") {
      const parsed = deleteShootSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid shoot id." }, { status: 400 });
      }
      const { error } = await db()
        .from("settings")
        .delete()
        .eq("key", `${SHOOT_DUTY_PREFIX}${parsed.data.id}`);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    }

    const parsed = saveShootSchema.safeParse({ ...raw, action: "save_shoot" });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid shoot schedule details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const id = d.id && d.id.trim() ? d.id.trim() : randomUUID();
    const key = `${SHOOT_DUTY_PREFIX}${id}`;
    const now = new Date().toISOString();

    const { data: existingRow } = await db()
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    const prev = existingRow?.value as Partial<ShootDutyRecord> | undefined;

    const record: ShootDutyRecord = {
      id,
      title: d.title,
      clientName: d.clientName,
      clientPhone: d.clientPhone,
      eventId: d.eventId,
      eventCode: d.eventCode,
      date: d.date,
      startTime: d.startTime,
      endTime: d.endTime,
      venue: d.venue,
      shootType: d.shootType,
      status: d.status,
      assignments: d.assignments.map((a) => ({
        ...a,
        paymentStatus:
          a.agreedFee > 0 && a.paidAmount >= a.agreedFee
            ? "paid"
            : a.paidAmount > 0
              ? "partial"
              : a.paymentStatus,
      })),
      notes: d.notes,
      createdAt: prev?.createdAt || now,
      updatedAt: now,
    };

    const { error } = await db().from("settings").upsert(
      { key, value: record, updated_at: now },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, shoot: record });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Calendar update failed." },
      { status: 500 }
    );
  }
}