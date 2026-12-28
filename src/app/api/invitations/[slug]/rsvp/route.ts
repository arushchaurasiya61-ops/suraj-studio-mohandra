import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase";
import type {
  InvitationRecord,
  InvitationRsvpEntry,
} from "@/lib/invitation-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "invitation:";
const RSVP_PREFIX = "invitation_rsvps:";

const rsvpSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional().default(""),
  guests: z.number().int().min(1).max(30).default(1),
  attending: z.enum(["yes", "no"]).default("yes"),
  side: z.enum(["groom", "bride", "both"]).default("both"),
  message: z.string().trim().max(400).optional().default(""),
});

async function findInvitationBySlug(slug: string) {
  const { data, error } = await db()
    .from("settings")
    .select("key,value")
    .like("key", `${PREFIX}%`);

  if (error) throw new Error(error.message);
  return (
    ((data || []) as { key: string; value?: InvitationRecord }[]).find(
      (r) => r.value?.slug === slug && r.value?.published
    ) || null
  );
}

async function loadRsvps(inviteId: string): Promise<InvitationRsvpEntry[]> {
  const { data } = await db()
    .from("settings")
    .select("value")
    .eq("key", `${RSVP_PREFIX}${inviteId}`)
    .maybeSingle();
  return Array.isArray(data?.value) ? (data.value as InvitationRsvpEntry[]) : [];
}

// GET with ?pin=XXXX -> returns host guest list & headcount
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const pin = (req.nextUrl.searchParams.get("pin") || "").trim();

    const row = await findInvitationBySlug(slug);
    if (!row?.value) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    }

    const invite = row.value;
    const expectedPin = (invite.guestListPin || "").trim();
    if (!expectedPin || pin !== expectedPin) {
      return NextResponse.json(
        { error: "Incorrect Host PIN. Please check the password." },
        { status: 401 }
      );
    }

    const entries = await loadRsvps(invite.id);
    const attendingEntries = entries.filter((e) => e.attending === "yes");
    const totalGuests = attendingEntries.reduce((s, e) => s + Number(e.guests || 1), 0);

    return NextResponse.json({
      ok: true,
      totalResponses: entries.length,
      attendingFamilies: attendingEntries.length,
      totalGuests,
      declinedFamilies: entries.length - attendingEntries.length,
      entries,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not fetch guest list" },
      { status: 500 }
    );
  }
}

// POST -> Submit/replace RSVP OR count view
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    const row = await findInvitationBySlug(slug);
    if (!row?.value) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    }

    const invite = row.value;

    // Optional view counter ping
    if (raw.action === "view") {
      const updated = { ...invite, views: Number(invite.views || 0) + 1 };
      await db().from("settings").update({ value: updated }).eq("key", row.key);
      return NextResponse.json({ ok: true, views: updated.views });
    }

    if (!invite.rsvpEnabled) {
      return NextResponse.json(
        { error: "RSVP is closed for this invitation." },
        { status: 400 }
      );
    }

    const parsed = rsvpSchema.safeParse({
      ...raw,
      guests: Number(raw.guests || 1),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter your name." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await loadRsvps(invite.id);
    const now = new Date().toISOString();
    const normName = d.name.toLowerCase().replace(/\s+/g, " ");
    const normPhone = d.phone.replace(/\D/g, "").slice(-10);

    // Replace duplicate by normalized name or 10-digit phone
    const matchIdx = existing.findIndex((item) => {
      const itemName = item.name.toLowerCase().replace(/\s+/g, " ");
      const itemPhone = item.phone.replace(/\D/g, "").slice(-10);
      if (normPhone.length === 10 && itemPhone === normPhone) return true;
      return itemName === normName;
    });

    const entry: InvitationRsvpEntry = {
      id: matchIdx >= 0 ? existing[matchIdx].id : randomUUID(),
      name: d.name,
      phone: d.phone,
      guests: d.attending === "yes" ? d.guests : 0,
      attending: d.attending,
      side: d.side,
      message: d.message,
      createdAt: matchIdx >= 0 ? existing[matchIdx].createdAt : now,
      updatedAt: now,
    };

    const next = [...existing];
    if (matchIdx >= 0) {
      next[matchIdx] = entry;
    } else {
      next.unshift(entry);
    }

    const { error } = await db().from("settings").upsert(
      {
        key: `${RSVP_PREFIX}${invite.id}`,
        value: next,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({
      ok: true,
      replaced: matchIdx >= 0,
      entry,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save RSVP" },
      { status: 500 }
    );
  }
}