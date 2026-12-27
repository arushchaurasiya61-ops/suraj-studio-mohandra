import { db } from "@/lib/supabase";
import { FlipbookBuilderAdmin } from "@/components/FlipbookBuilderAdmin";
import type { FlipbookRecord } from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export default async function AdminFlipbooksPage() {
  const { data, error } = await db()
    .from("settings")
    .select("value,updated_at")
    .like("key", "flipbook:%")
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);

  const flipbooks: FlipbookRecord[] = (
    (data || []) as { value: FlipbookRecord }[]
  )
    .map((r) => r.value)
    .filter((v): v is FlipbookRecord => Boolean(v && v.id));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>3D Flipbook Studio</h1>
          <p className="muted">
            Manually build PhotoWeddify / Flipix style 3D curved page-turn E-Albums from your
            designed 12x36 Karizma sheets, with music, PIN lock &amp; printable box QR.
          </p>
        </div>
      </div>

      <FlipbookBuilderAdmin initialFlipbooks={flipbooks} />
    </>
  );
}