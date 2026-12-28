import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  createDefaultEvents,
  slugifyInvite,
  type InvitationRecord,
  type InvitationRsvpEntry,
  type InvitationTemplateStyle,
  type InvitationThemeId,
} from "@/lib/invitation-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "invitation:";
const RSVP_PREFIX = "invitation_rsvps:";

export async function GET() {
  try {
    await requireAdmin();
    const [invRes, rsvpRes] = await Promise.all([
      db()
        .from("settings")
        .select("key,value,updated_at")
        .like("key", `${PREFIX}%`)
        .order("updated_at", { ascending: false }),
      db()
        .from("settings")
        .select("key,value")
        .like("key", `${RSVP_PREFIX}%`),
    ]);

    if (invRes.error) throw new Error(invRes.error.message);

    const rsvpMap: Record<string, InvitationRsvpEntry[]> = {};
    for (const row of (rsvpRes.data || []) as { key: string; value?: unknown }[]) {
      const id = row.key.replace(RSVP_PREFIX, "");
      rsvpMap[id] = Array.isArray(row.value)
        ? (row.value as InvitationRsvpEntry[])
        : [];
    }

    const invitations: InvitationRecord[] = (
      (invRes.data || []) as { value?: InvitationRecord }[]
    )
      .map((r) => r.value)
      .filter((v): v is InvitationRecord => Boolean(v && v.id));

    return NextResponse.json({ ok: true, invitations, rsvpMap });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load invitations" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as Partial<InvitationRecord>;

    const groomName = (body.groomName || "").trim();
    const brideName = (body.brideName || "").trim();
    if (!groomName || !brideName) {
      return NextResponse.json(
        { error: "Groom Name and Bride Name are required." },
        { status: 400 }
      );
    }

    const baseSlug = slugifyInvite(body.slug || `${groomName}-weds-${brideName}`);
    const { data: existingRows } = await db()
      .from("settings")
      .select("value")
      .like("key", `${PREFIX}%`);

    const usedSlugs = new Set(
      ((existingRows || []) as { value?: InvitationRecord }[])
        .map((r) => r.value?.slug)
        .filter(Boolean)
    );

    let finalSlug = baseSlug;
    let counter = 2;
    while (usedSlugs.has(finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const weddingDate = (body.weddingDate || now.slice(0, 10)).trim();

    const record: InvitationRecord = {
      id,
      slug: finalSlug,
      published: body.published ?? true,
      views: 0,
      templateStyle:
        (body.templateStyle as InvitationTemplateStyle) || "royal-scroll-story",
      theme: (body.theme as InvitationThemeId) || "parchment-botanical",
      headerMantra: (
        body.headerMantra ||
        "\u0950 \u0936\u094D\u0930\u0940 \u0917\u0923\u0947\u0936\u093E\u092F \u0928\u092E\u0903"
      ).trim(),
      groomName,
      groomParents: (body.groomParents || "").trim(),
      brideName,
      brideParents: (body.brideParents || "").trim(),
      weddingDate,
      weddingTime: (body.weddingTime || "07:00 PM onwards").trim(),
      venueName: (body.venueName || "Wedding Garden, Mohandra").trim(),
      venueAddress: (body.venueAddress || "Mohandra, Panna, Madhya Pradesh").trim(),
      mapsUrl: (
        body.mapsUrl ||
        "https://www.google.com/maps/search/?api=1&query=Mohandra%2C+Madhya+Pradesh"
      ).trim(),
      hostFamily: (body.hostFamily || "With Love & Blessings from Family").trim(),
      inviteMessage: (
        body.inviteMessage ||
        "Together with our families, we joyfully invite you to share in our happiness and bless us as we begin our new journey together."
      ).trim(),
      whatsappNumber: (body.whatsappNumber || "").trim(),
      guestListPin: (body.guestListPin || "2027").trim(),
      couplePhotoUrl: (body.couplePhotoUrl || "").trim(),
      ganeshImageUrl: (body.ganeshImageUrl || "").trim(),
      preWeddingPhotos: Array.isArray(body.preWeddingPhotos)
        ? body.preWeddingPhotos
        : [],
      musicUrl: (body.musicUrl || "").trim(),
      rsvpEnabled: body.rsvpEnabled ?? true,
      wishesEnabled: body.wishesEnabled ?? true,
      guestPhotosEnabled: body.guestPhotosEnabled ?? true,
      events:
        Array.isArray(body.events) && body.events.length > 0
          ? body.events
          : createDefaultEvents(weddingDate),
      createdAt: now,
      updatedAt: now,
    };

    const { error } = await db().from("settings").upsert(
      {
        key: `${PREFIX}${id}`,
        value: record,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, invitation: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create invitation" },
      { status: 500 }
    );
  }
}