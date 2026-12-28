import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase";
import { hasGalleryAccess } from "@/lib/gallery-access";
import {
  AI_CONFIG_PREFIX,
  AI_INDEX_PREFIX,
  AI_LEADS_PREFIX,
  DEFAULT_AI_CONFIG,
  type AiEventConfig,
  type AiFaceIndexStore,
  type AiGuestLead,
} from "@/lib/ai-face-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const leadSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  phone: z.string().trim().min(8, "Enter a valid mobile number").max(20),
  matchedCount: z.number().int().min(0).max(5000).optional().default(0),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const { data: event } = await db()
      .from("events")
      .select("id,password_protected,expiry_date,visibility")
      .eq("id", eventId)
      .maybeSingle();

    if (!event || event.visibility === "private") {
      return NextResponse.json({ error: "Gallery not available." }, { status: 404 });
    }
    if (event.expiry_date && new Date(event.expiry_date).getTime() < Date.now()) {
      return NextResponse.json({ error: "Gallery expired." }, { status: 410 });
    }
    if (!(await hasGalleryAccess(event.id, event.password_protected === true))) {
      return NextResponse.json({ error: "Gallery access required." }, { status: 401 });
    }

    const [cfgRes, idxRes] = await Promise.all([
      db().from("settings").select("value").eq("key", `${AI_CONFIG_PREFIX}${eventId}`).maybeSingle(),
      db().from("settings").select("value").eq("key", `${AI_INDEX_PREFIX}${eventId}`).maybeSingle(),
    ]);

    const config: AiEventConfig = {
      ...DEFAULT_AI_CONFIG,
      ...((cfgRes.data?.value as Partial<AiEventConfig>) || {}),
    };
    const indexStore = (idxRes.data?.value as AiFaceIndexStore | null) || null;
    const entries = indexStore?.entries || {};

    return NextResponse.json({
      ok: true,
      config,
      entries,
      indexedPhotoCount: Object.keys(entries).length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not load face index." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const { data: event } = await db()
      .from("events")
      .select("id,event_name,password_protected,visibility")
      .eq("id", eventId)
      .maybeSingle();

    if (!event || event.visibility === "private") {
      return NextResponse.json({ error: "Gallery not available." }, { status: 404 });
    }
    if (!(await hasGalleryAccess(event.id, event.password_protected === true))) {
      return NextResponse.json({ error: "Gallery access required." }, { status: 401 });
    }

    const parsed = leadSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter your name and WhatsApp number." },
        { status: 400 }
      );
    }

    const key = `${AI_LEADS_PREFIX}${eventId}`;
    const { data: existingRow } = await db()
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    const prev: AiGuestLead[] = Array.isArray(existingRow?.value)
      ? (existingRow.value as AiGuestLead[])
      : [];

    const cleanPhone = parsed.data.phone.replace(/\D/g, "").slice(-10);
    const now = new Date().toISOString();

    const matchIdx = prev.findIndex(
      (x) => cleanPhone.length === 10 && x.phone.replace(/\D/g, "").slice(-10) === cleanPhone
    );

    const entry: AiGuestLead = {
      id: matchIdx >= 0 ? prev[matchIdx].id : randomUUID(),
      eventId,
      eventName: String(event.event_name || "Event"),
      name: parsed.data.name,
      phone: parsed.data.phone,
      matchedCount: parsed.data.matchedCount,
      createdAt: now,
    };

    const next = [...prev];
    if (matchIdx >= 0) next[matchIdx] = entry;
    else next.unshift(entry);

    const { error } = await db().from("settings").upsert(
      { key, value: next.slice(0, 500), updated_at: now },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, lead: entry }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save guest details." },
      { status: 500 }
    );
  }
}