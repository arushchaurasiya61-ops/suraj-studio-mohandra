import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import { slugifyFlipbook, type FlipbookRecord } from "@/lib/flipbook-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "flipbook:";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const { data, error } = await db()
      .from("settings")
      .select("value")
      .eq("key", `${PREFIX}${id}`)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data?.value) {
      return NextResponse.json({ error: "Flipbook not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, flipbook: data.value });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load flipbook" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await req.json()) as Partial<FlipbookRecord>;

    const { data: existingRow, error: fetchErr } = await db()
      .from("settings")
      .select("value")
      .eq("key", `${PREFIX}${id}`)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existingRow?.value) {
      return NextResponse.json({ error: "Flipbook not found" }, { status: 404 });
    }

    const current = existingRow.value as FlipbookRecord;
    let nextSlug = current.slug;

    if (typeof body.slug === "string" && body.slug.trim()) {
      const candidate = slugifyFlipbook(body.slug);
      if (candidate !== current.slug) {
        const { data: allRows } = await db()
          .from("settings")
          .select("key,value")
          .like("key", `${PREFIX}%`);
        const conflict = ((allRows || []) as { key: string; value?: FlipbookRecord }[]).some(
          (r) => r.key !== `${PREFIX}${id}` && r.value?.slug === candidate
        );
        if (conflict) {
          return NextResponse.json(
            { error: `Slug "${candidate}" is already used by another flipbook.` },
            { status: 409 }
          );
        }
        nextSlug = candidate;
      }
    }

    const now = new Date().toISOString();
    const updated: FlipbookRecord = {
      ...current,
      slug: nextSlug,
      title: typeof body.title === "string" ? body.title.trim() || current.title : current.title,
      coupleName:
        typeof body.coupleName === "string"
          ? body.coupleName.trim() || current.coupleName
          : current.coupleName,
      eventDate: typeof body.eventDate === "string" ? body.eventDate : current.eventDate,
      subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() : current.subtitle,
      format: body.format || current.format,
      theme: body.theme || current.theme,
      pin: typeof body.pin === "string" ? body.pin.trim() : current.pin,
      musicUrl: typeof body.musicUrl === "string" ? body.musicUrl.trim() : current.musicUrl,
      soundEnabled:
        typeof body.soundEnabled === "boolean" ? body.soundEnabled : current.soundEnabled,
      protectImages:
        typeof body.protectImages === "boolean" ? body.protectImages : current.protectImages,
      published: typeof body.published === "boolean" ? body.published : current.published,
      sheets: Array.isArray(body.sheets) ? body.sheets : current.sheets,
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
    return NextResponse.json({ ok: true, flipbook: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save flipbook" },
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

    const { data: existingRow } = await db()
      .from("settings")
      .select("value")
      .eq("key", `${PREFIX}${id}`)
      .maybeSingle();

    const record = existingRow?.value as FlipbookRecord | undefined;
    if (record?.sheets?.length) {
      const storagePaths = record.sheets
        .map((s) => s.storagePath)
        .filter((p): p is string => Boolean(p));
      if (storagePaths.length > 0) {
        await db().storage.from("flipbooks").remove(storagePaths).catch(() => {});
      }
    }

    const { error } = await db()
      .from("settings")
      .delete()
      .eq("key", `${PREFIX}${id}`);

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete flipbook" },
      { status: 500 }
    );
  }
}