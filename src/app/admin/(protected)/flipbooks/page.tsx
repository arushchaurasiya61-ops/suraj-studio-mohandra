import { db } from "@/lib/supabase";
import { FlipbookBuilderAdmin } from "@/components/FlipbookBuilderAdmin";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
  type FlipbookRecord,
} from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export default async function AdminFlipbooksPage() {
  const [fbRes, brandRes] = await Promise.all([
    db()
      .from("settings")
      .select("value,updated_at")
      .like("key", "flipbook:%")
      .order("updated_at", { ascending: false }),
    db()
      .from("settings")
      .select("value")
      .eq("key", "flipbook_global_branding")
      .maybeSingle(),
  ]);

  if (fbRes.error) throw new Error(fbRes.error.message);

  const flipbooks: FlipbookRecord[] = (
    (fbRes.data || []) as { value: FlipbookRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is FlipbookRecord => Boolean(v && v.id));

  const initialBranding: FlipbookGlobalBranding = {
    ...DEFAULT_STUDIO_BRANDING,
    ...((brandRes.data?.value as Partial<FlipbookGlobalBranding>) || {}),
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>3D Flipbook Studio</h1>
          <p className="muted">
            Manually build PhotoWeddify / Flipix style 3D curved page-turn E-Albums with your
            global Studio Branding, Mobile Number &amp; Luxury Gold QR Card.
          </p>
        </div>
      </div>

      <FlipbookBuilderAdmin
        initialFlipbooks={flipbooks}
        initialBranding={initialBranding}
      />
    </>
  );
}