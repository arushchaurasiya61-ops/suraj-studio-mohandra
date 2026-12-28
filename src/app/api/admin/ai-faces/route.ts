import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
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

const saveConfigSchema = z.object({
  action: z.literal("save_config"),
  eventId: z.string().uuid(),
  enabled: z.boolean(),
  privacyMode: z.enum(["full", "selfie_only"]),
  requireLead: z.boolean(),
});

const appendIndexSchema = z.object({
  action: z.literal("append_index"),
  eventId: z.string().uuid(),
  entries: z.record(z.string(), z.array(z.array(z.number()))),
});

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const eventId = (req.nextUrl.searchParams.get("eventId") || "").trim();
    if (!eventId) {
      return NextResponse.json({ error: "eventId required." }, { status: 400 });
    }

    const [cfgRes, idxRes, leadsRes] = await Promise.all([
      db().from("settings").select("value").eq("key", `${AI_CONFIG_PREFIX}${eventId}`).maybeSingle(),
      db().from("settings").select("value").eq("key", `${AI_INDEX_PREFIX}${eventId}`).maybeSingle(),
      db().from("settings").select("value").eq("key", `${AI_LEADS_PREFIX}${eventId}`).maybeSingle(),
    ]);

    const config: AiEventConfig = {
      ...DEFAULT_AI_CONFIG,
      ...((cfgRes.data?.value as Partial<AiEventConfig>) || {}),
    };
    const indexStore = (idxRes.data?.value as AiFaceIndexStore | null) || null;
    const entries = indexStore?.entries || {};
    const indexedPhotoIds = Object.keys(entries);
    const totalFaces = Object.values(entries).reduce((sum, arr) => sum + (arr?.length || 0), 0);
    const leads: AiGuestLead[] = Array.isArray(leadsRes.data?.value)
      ? (leadsRes.data.value as AiGuestLead[])
      : [];

    return NextResponse.json({
      ok: true,
      config,
      indexedPhotoIds,
      indexedPhotoCount: indexedPhotoIds.length,
      totalFaces,
      leads,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load AI Face state." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const raw = await req.json();
    const now = new Date().toISOString();

    if (raw?.action === "save_config") {
      const parsed = saveConfigSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid AI config." }, { status: 400 });
      }
      const cfg: AiEventConfig = {
        enabled: parsed.data.enabled,
        privacyMode: parsed.data.privacyMode,
        requireLead: parsed.data.requireLead,
        updatedAt: now,
      };
      const { error } = await db().from("settings").upsert(
        {
          key: `${AI_CONFIG_PREFIX}${parsed.data.eventId}`,
          value: cfg,
          updated_at: now,
        },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, config: cfg });
    }

    if (raw?.action === "append_index") {
      const parsed = appendIndexSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid face index batch." }, { status: 400 });
      }
      const key = `${AI_INDEX_PREFIX}${parsed.data.eventId}`;
      const { data: existingRow } = await db()
        .from("settings")
        .select("value")
        .eq("key", key)
        .maybeSingle();

      const prev = (existingRow?.value as AiFaceIndexStore | null)?.entries || {};
      const mergedEntries: Record<string, number[][]> = {
        ...prev,
        ...parsed.data.entries,
      };

      const nextStore: AiFaceIndexStore = {
        eventId: parsed.data.eventId,
        entries: mergedEntries,
        updatedAt: now,
      };

      const { error } = await db().from("settings").upsert(
        { key, value: nextStore, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);

      // Automatically enable AI Selfie Search on event once faces are indexed
      const cfgKey = `${AI_CONFIG_PREFIX}${parsed.data.eventId}`;
      const { data: cfgRow } = await db().from("settings").select("value").eq("key", cfgKey).maybeSingle();
      if (!cfgRow?.value) {
        await db().from("settings").upsert(
          {
            key: cfgKey,
            value: { ...DEFAULT_AI_CONFIG, enabled: true, updatedAt: now },
            updated_at: now,
          },
          { onConflict: "key" }
        );
      }

      const indexedPhotoIds = Object.keys(mergedEntries);
      const totalFaces = Object.values(mergedEntries).reduce(
        (sum, arr) => sum + (arr?.length || 0),
        0
      );

      return NextResponse.json({
        ok: true,
        indexedPhotoCount: indexedPhotoIds.length,
        totalFaces,
      });
    }

    if (raw?.action === "clear_index" && typeof raw.eventId === "string") {
      await db()
        .from("settings")
        .delete()
        .eq("key", `${AI_INDEX_PREFIX}${raw.eventId}`);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI Face update failed." },
      { status: 500 }
    );
  }
}