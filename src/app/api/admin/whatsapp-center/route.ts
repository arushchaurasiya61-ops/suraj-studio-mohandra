import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  DEFAULT_WA_TEMPLATES,
  WA_CONFIG_KEY,
  WA_LOGS_KEY,
  WA_TEMPLATES_KEY,
  type WaSentLog,
  type WaTemplate,
} from "@/lib/whatsapp-center";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categoryEnum = z.enum([
  "inquiry",
  "booking",
  "gallery",
  "album",
  "payment",
  "print",
  "invitation",
  "occasion",
]);

const saveTemplatesSchema = z.object({
  action: z.literal("save_templates"),
  templates: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(2).max(100),
      category: categoryEnum,
      body: z.string().trim().min(5).max(2000),
      isCustom: z.boolean().optional(),
    })
  ).min(1),
});

const logSentSchema = z.object({
  action: z.literal("log_sent"),
  contactKey: z.string().max(160),
  contactName: z.string().trim().min(1).max(120),
  phone: z.string().max(30).optional().default(""),
  templateId: z.string().max(80),
  templateName: z.string().max(120),
  messagePreview: z.string().max(500),
});

const saveConfigSchema = z.object({
  action: z.literal("save_config"),
  reviewUrl: z.string().trim().max(500).optional().default(""),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const raw = await req.json();
    const now = new Date().toISOString();

    if (raw?.action === "reset_templates") {
      const { error } = await db().from("settings").upsert(
        { key: WA_TEMPLATES_KEY, value: DEFAULT_WA_TEMPLATES, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, templates: DEFAULT_WA_TEMPLATES });
    }

    if (raw?.action === "save_templates") {
      const parsed = saveTemplatesSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid templates data." },
          { status: 400 }
        );
      }
      const { error } = await db().from("settings").upsert(
        { key: WA_TEMPLATES_KEY, value: parsed.data.templates, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, templates: parsed.data.templates as WaTemplate[] });
    }

    if (raw?.action === "save_config") {
      const parsed = saveConfigSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid review URL." }, { status: 400 });
      }
      const { error } = await db().from("settings").upsert(
        {
          key: WA_CONFIG_KEY,
          value: { reviewUrl: parsed.data.reviewUrl },
          updated_at: now,
        },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, reviewUrl: parsed.data.reviewUrl });
    }

    if (raw?.action === "clear_logs") {
      const { error } = await db().from("settings").upsert(
        { key: WA_LOGS_KEY, value: [], updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, logs: [] });
    }

    if (raw?.action === "log_sent") {
      const parsed = logSentSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid log payload." }, { status: 400 });
      }
      const { data: existingRow } = await db()
        .from("settings")
        .select("value")
        .eq("key", WA_LOGS_KEY)
        .maybeSingle();

      const prev = Array.isArray(existingRow?.value)
        ? (existingRow.value as WaSentLog[])
        : [];
      const entry: WaSentLog = {
        id: randomUUID(),
        contactKey: parsed.data.contactKey,
        contactName: parsed.data.contactName,
        phone: parsed.data.phone,
        templateId: parsed.data.templateId,
        templateName: parsed.data.templateName,
        messagePreview: parsed.data.messagePreview.slice(0, 320),
        sentAt: now,
      };
      const next = [entry, ...prev].slice(0, 200);
      const { error } = await db().from("settings").upsert(
        { key: WA_LOGS_KEY, value: next, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, logs: next });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "WhatsApp Center request failed." },
      { status: 500 }
    );
  }
}