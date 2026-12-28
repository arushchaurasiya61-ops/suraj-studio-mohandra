import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-session";
import type {
  InvitationRecord,
  InvitationWishEntry,
} from "@/lib/invitation-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "invitation:";
const WISHES_PREFIX = "invitation_wishes:";

const wishSchema = z.object({
  name: z.string().trim().min(2).max(80),
  message: z.string().trim().min(3).max(400),
});

async function findInvitationBySlug(slug: string): Promise<InvitationRecord | null> {
  const { data, error } = await db()
    .from("settings")
    .select("value")
    .like("key", `${PREFIX}%`);
  if (error) throw new Error(error.message);
  return (
    ((data || []) as { value?: InvitationRecord }[]).find(
      (r) => r.value?.slug === slug && r.value?.published
    )?.value || null
  );
}

async function readWishes(inviteId: string): Promise<InvitationWishEntry[]> {
  const { data } = await db()
    .from("settings")
    .select("value")
    .eq("key", `${WISHES_PREFIX}${inviteId}`)
    .maybeSingle();
  return Array.isArray(data?.value) ? (data.value as InvitationWishEntry[]) : [];
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const inv = await findInvitationBySlug(slug);
    if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const wishes = await readWishes(inv.id);
    return NextResponse.json({ ok: true, wishes });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load wishes" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const inv = await findInvitationBySlug(slug);
    if (!inv) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    if (inv.wishesEnabled === false) {
      return NextResponse.json({ error: "Wishes are closed." }, { status: 400 });
    }

    const parsed = wishSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter your name and wish." },
        { status: 400 }
      );
    }

    const existing = await readWishes(inv.id);
    const now = new Date().toISOString();
    const entry: InvitationWishEntry = {
      id: randomUUID(),
      name: parsed.data.name,
      message: parsed.data.message,
      createdAt: now,
    };

    const next = [entry, ...existing].slice(0, 150);
    const { error } = await db().from("settings").upsert(
      {
        key: `${WISHES_PREFIX}${inv.id}`,
        value: next,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, wish: entry, wishes: next }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not send wish" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const wishId = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!wishId) return NextResponse.json({ error: "Missing wish id" }, { status: 400 });

    const { data } = await db()
      .from("settings")
      .select("value")
      .like("key", `${PREFIX}%`);
    const inv = ((data || []) as { value?: InvitationRecord }[]).find(
      (r) => r.value?.slug === slug || r.value?.id === slug
    )?.value;
    if (!inv) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });

    const existing = await readWishes(inv.id);
    const next = existing.filter((w) => w.id !== wishId);
    await db().from("settings").upsert(
      {
        key: `${WISHES_PREFIX}${inv.id}`,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    return NextResponse.json({ ok: true, wishes: next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}