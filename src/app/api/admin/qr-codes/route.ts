import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CUSTOM_QR_KEY = "custom_qr_codes";

export interface SavedCustomQr {
  id: string;
  label: string;
  url: string;
  title: string;
  subtitle: string;
  footerTitle: string;
  footerSubtitle: string;
  createdAt: string;
}

async function readSavedList(): Promise<SavedCustomQr[]> {
  const { data, error } = await db()
    .from("settings")
    .select("value")
    .eq("key", CUSTOM_QR_KEY)
    .maybeSingle();

  if (error) throw new Error(error.message);
  const raw = data?.value;
  return Array.isArray(raw) ? (raw as SavedCustomQr[]) : [];
}

async function writeSavedList(list: SavedCustomQr[]) {
  const { error } = await db().from("settings").upsert(
    {
      key: CUSTOM_QR_KEY,
      value: list,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  if (error) throw new Error(error.message);
}

export async function GET() {
  try {
    await requireAdmin();
    const items = await readSavedList();
    return NextResponse.json({ ok: true, items });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load saved QR codes" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as Partial<SavedCustomQr>;

    const url = (body.url || "").trim();
    const title = (body.title || "").trim();
    if (!url || !title) {
      return NextResponse.json(
        { error: "QR Title and Target URL are required." },
        { status: 400 }
      );
    }

    const list = await readSavedList();
    const item: SavedCustomQr = {
      id: randomUUID(),
      label: (body.label || title).trim(),
      url,
      title,
      subtitle: (body.subtitle || "SURAJ STUDIO MOHANDRA").trim(),
      footerTitle: (body.footerTitle || "SCAN TO VIEW").trim(),
      footerSubtitle: (body.footerSubtitle || "DIGITAL ACCESS").trim(),
      createdAt: new Date().toISOString(),
    };

    const next = [item, ...list].slice(0, 100);
    await writeSavedList(next);
    return NextResponse.json({ ok: true, item, items: next }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save QR preset" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing QR id" }, { status: 400 });
    }

    const list = await readSavedList();
    const next = list.filter((x) => x.id !== id);
    await writeSavedList(next);
    return NextResponse.json({ ok: true, items: next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete QR preset" },
      { status: 500 }
    );
  }
}