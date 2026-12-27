import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
} from "@/lib/flipbook-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BRANDING_KEY = "flipbook_global_branding";

export async function GET() {
  try {
    await requireAdmin();
    const { data, error } = await db()
      .from("settings")
      .select("value")
      .eq("key", BRANDING_KEY)
      .maybeSingle();

    if (error) throw new Error(error.message);

    const branding: FlipbookGlobalBranding = {
      ...DEFAULT_STUDIO_BRANDING,
      ...((data?.value as Partial<FlipbookGlobalBranding>) || {}),
    };

    return NextResponse.json({ ok: true, branding });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load studio branding" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as Partial<FlipbookGlobalBranding>;

    const branding: FlipbookGlobalBranding = {
      studioName: (body.studioName || DEFAULT_STUDIO_BRANDING.studioName).trim(),
      studioPhone: (body.studioPhone || "").trim(),
      logoDataUrl: typeof body.logoDataUrl === "string" ? body.logoDataUrl : "",
    };

    const { error } = await db().from("settings").upsert(
      {
        key: BRANDING_KEY,
        value: branding,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, branding });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save studio branding" },
      { status: 500 }
    );
  }
}