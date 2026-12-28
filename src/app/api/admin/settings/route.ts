import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  DEFAULT_STUDIO_SETTINGS,
  STUDIO_SETTINGS_KEY,
  mergeStudioSettings,
  type StudioSettingsData,
} from "@/lib/studio-settings";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
} from "@/lib/flipbook-types";
import {
  DEFAULT_SERVICES_WHATSAPP,
  type ServicesMetaStore,
} from "@/lib/default-services";
import { WEBSITE_CONTENT_KEY } from "@/lib/website-content";
import {
  mergeWebsiteContent,
  type WebsiteContentData,
} from "@/lib/website-content-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [mainRes, brandRes] = await Promise.all([
      db()
        .from("settings")
        .select("value")
        .eq("key", STUDIO_SETTINGS_KEY)
        .maybeSingle(),
      db()
        .from("settings")
        .select("value")
        .eq("key", "flipbook_global_branding")
        .maybeSingle(),
    ]);

    if (mainRes.error) throw new Error(mainRes.error.message);

    const merged = mergeStudioSettings(
      (mainRes.data?.value as Partial<StudioSettingsData>) || null
    );
    const brand = (brandRes.data?.value || {}) as Partial<FlipbookGlobalBranding>;

    // Pre-fill logo or studio name from flipbook branding if not yet saved in studio_settings
    if (!merged.profile.logoDataUrl && brand.logoDataUrl) {
      merged.profile.logoDataUrl = brand.logoDataUrl;
    }

    return NextResponse.json({ ok: true, settings: merged });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      reset?: boolean;
      syncAllModules?: boolean;
      settings?: Partial<StudioSettingsData>;
    };

    const nextSettings = body.reset
      ? DEFAULT_STUDIO_SETTINGS
      : mergeStudioSettings(body.settings || null);

    const now = new Date().toISOString();

    const { error: saveErr } = await db().from("settings").upsert(
      {
        key: STUDIO_SETTINGS_KEY,
        value: nextSettings,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (saveErr) throw new Error(saveErr.message);

    // Sync profile into Flipbooks Branding, Services WhatsApp, and Website Contact Page
    if (body.syncAllModules !== false) {
      const p = nextSettings.profile;
      const cleanWa =
        (p.whatsapp || p.phone1 || DEFAULT_SERVICES_WHATSAPP).replace(/\D/g, "");
      const normalizedWa = cleanWa.length === 10 ? `91${cleanWa}` : cleanWa;

      const [svcMetaRes, webContentRes] = await Promise.all([
        db().from("settings").select("value").eq("key", "services_meta").maybeSingle(),
        db().from("settings").select("value").eq("key", WEBSITE_CONTENT_KEY).maybeSingle(),
      ]);

      const nextFlipbookBrand: FlipbookGlobalBranding = {
        studioName: p.studioName || DEFAULT_STUDIO_BRANDING.studioName,
        studioPhone: p.phone1 || p.whatsapp || "",
        logoDataUrl: p.logoDataUrl || "",
      };

      const existingSvcMeta = (svcMetaRes.data?.value || {}) as ServicesMetaStore;
      const nextSvcMeta: ServicesMetaStore = {
        ...existingSvcMeta,
        whatsappNumber: normalizedWa || DEFAULT_SERVICES_WHATSAPP,
      };

      const existingWeb = mergeWebsiteContent(
        (webContentRes.data?.value as Partial<WebsiteContentData>) || null
      );
      const nextWeb: WebsiteContentData = {
        ...existingWeb,
        contact: {
          ...existingWeb.contact,
          phone1: p.phone1 || existingWeb.contact.phone1,
          phone2: p.phone2,
          whatsapp: normalizedWa || existingWeb.contact.whatsapp,
          address: p.address || existingWeb.contact.address,
          mapsUrl: p.mapsUrl || existingWeb.contact.mapsUrl,
        },
      };

      await Promise.all([
        db().from("settings").upsert(
          {
            key: "flipbook_global_branding",
            value: nextFlipbookBrand,
            updated_at: now,
          },
          { onConflict: "key" }
        ),
        db().from("settings").upsert(
          {
            key: "services_meta",
            value: nextSvcMeta,
            updated_at: now,
          },
          { onConflict: "key" }
        ),
        db().from("settings").upsert(
          {
            key: WEBSITE_CONTENT_KEY,
            value: nextWeb,
            updated_at: now,
          },
          { onConflict: "key" }
        ),
      ]);
    }

    return NextResponse.json({ ok: true, settings: nextSettings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save settings" },
      { status: 500 }
    );
  }
}