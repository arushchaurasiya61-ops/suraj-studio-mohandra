import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  DEFAULT_WEBSITE_CONTENT,
  mergeWebsiteContent,
  type WebsiteContentData,
} from "@/lib/website-content-types";
import { WEBSITE_CONTENT_KEY } from "@/lib/website-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const { data, error } = await db()
      .from("settings")
      .select("value")
      .eq("key", WEBSITE_CONTENT_KEY)
      .maybeSingle();

    if (error) throw new Error(error.message);
    const content = mergeWebsiteContent(
      (data?.value as Partial<WebsiteContentData>) || null
    );
    return NextResponse.json({ ok: true, content });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load content" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      reset?: boolean;
      content?: Partial<WebsiteContentData>;
    };

    const nextContent = body.reset
      ? DEFAULT_WEBSITE_CONTENT
      : mergeWebsiteContent(body.content || null);

    const { error } = await db().from("settings").upsert(
      {
        key: WEBSITE_CONTENT_KEY,
        value: nextContent,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, content: nextContent });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save content" },
      { status: 500 }
    );
  }
}