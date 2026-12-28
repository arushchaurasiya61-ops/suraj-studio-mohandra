import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import { slugifyInvite, type InvitationRecord } from "@/lib/invitation-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "invitation:";
const RSVP_PREFIX = "invitation_rsvps:";
const WISHES_PREFIX = "invitation_wishes:";
const PHOTOS_PREFIX = "invitation_photos:";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await req.json()) as Partial<InvitationRecord>;

    const { data: existingRow, error: fetchErr } = await db()
      .from("settings")
      .select("value")
      .eq("key", `${PREFIX}${id}`)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existingRow?.value) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    }

    const current = existingRow.value as InvitationRecord;
    let nextSlug = current.slug;

    if (typeof body.slug === "string" && body.slug.trim()) {
      const candidate = slugifyInvite(body.slug);
      if (candidate !== current.slug) {
        const { data: allRows } = await db()
          .from("settings")
          .select("key,value")
          .like("key", `${PREFIX}%`);
        const conflict = (
          (allRows || []) as { key: string; value?: InvitationRecord }[]
        ).some((r) => r.key !== `${PREFIX}${id}` && r.value?.slug === candidate);
        if (conflict) {
          return NextResponse.json(
            { error: `Slug "${candidate}" is already used by another invitation.` },
            { status: 409 }
          );
        }
        nextSlug = candidate;
      }
    }

    const now = new Date().toISOString();
    const updated: InvitationRecord = {
      ...current,
      slug: nextSlug,
      published: typeof body.published === "boolean" ? body.published : current.published,
      templateStyle: body.templateStyle || current.templateStyle || "royal-silk-curtain",
      theme: body.theme || current.theme,
      headerMantra:
        typeof body.headerMantra === "string" ? body.headerMantra.trim() : current.headerMantra,
      groomName:
        typeof body.groomName === "string"
          ? body.groomName.trim() || current.groomName
          : current.groomName,
      groomParents:
        typeof body.groomParents === "string" ? body.groomParents.trim() : current.groomParents,
      brideName:
        typeof body.brideName === "string"
          ? body.brideName.trim() || current.brideName
          : current.brideName,
      brideParents:
        typeof body.brideParents === "string" ? body.brideParents.trim() : current.brideParents,
      weddingDate:
        typeof body.weddingDate === "string" ? body.weddingDate.trim() : current.weddingDate,
      weddingTime:
        typeof body.weddingTime === "string" ? body.weddingTime.trim() : current.weddingTime,
      venueName:
        typeof body.venueName === "string" ? body.venueName.trim() : current.venueName,
      venueAddress:
        typeof body.venueAddress === "string" ? body.venueAddress.trim() : current.venueAddress,
      mapsUrl: typeof body.mapsUrl === "string" ? body.mapsUrl.trim() : current.mapsUrl,
      hostFamily:
        typeof body.hostFamily === "string" ? body.hostFamily.trim() : current.hostFamily,
      inviteMessage:
        typeof body.inviteMessage === "string" ? body.inviteMessage.trim() : current.inviteMessage,
      whatsappNumber:
        typeof body.whatsappNumber === "string"
          ? body.whatsappNumber.trim()
          : current.whatsappNumber,
      guestListPin:
        typeof body.guestListPin === "string" ? body.guestListPin.trim() : current.guestListPin,
      couplePhotoUrl:
        typeof body.couplePhotoUrl === "string"
          ? body.couplePhotoUrl.trim()
          : current.couplePhotoUrl,
      ganeshImageUrl:
        typeof body.ganeshImageUrl === "string"
          ? body.ganeshImageUrl.trim()
          : current.ganeshImageUrl || "",
      preWeddingPhotos: Array.isArray(body.preWeddingPhotos)
        ? body.preWeddingPhotos
        : current.preWeddingPhotos || [],
      musicUrl: typeof body.musicUrl === "string" ? body.musicUrl.trim() : current.musicUrl,
      rsvpEnabled:
        typeof body.rsvpEnabled === "boolean" ? body.rsvpEnabled : current.rsvpEnabled,
      wishesEnabled:
        typeof body.wishesEnabled === "boolean"
          ? body.wishesEnabled
          : current.wishesEnabled ?? true,
      guestPhotosEnabled:
        typeof body.guestPhotosEnabled === "boolean"
          ? body.guestPhotosEnabled
          : current.guestPhotosEnabled ?? true,
      events: Array.isArray(body.events) ? body.events : current.events,
      updatedAt: now,
    };

    const { error } = await db().from("settings").upsert(
      {
        key: `${PREFIX}${id}`,
        value: updated,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, invitation: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Save failed" },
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

    await Promise.all([
      db().from("settings").delete().eq("key", `${PREFIX}${id}`),
      db().from("settings").delete().eq("key", `${RSVP_PREFIX}${id}`),
      db().from("settings").delete().eq("key", `${WISHES_PREFIX}${id}`),
      db().from("settings").delete().eq("key", `${PHOTOS_PREFIX}${id}`),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}