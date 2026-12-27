import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { FlipbookViewer3D } from "@/components/FlipbookViewer3D";
import {
  DEFAULT_STUDIO_BRANDING,
  type FlipbookGlobalBranding,
  type FlipbookRecord,
} from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export default async function PublicFlipbookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [fbRes, brandRes] = await Promise.all([
    db().from("settings").select("value").like("key", "flipbook:%"),
    db()
      .from("settings")
      .select("value")
      .eq("key", "flipbook_global_branding")
      .maybeSingle(),
  ]);

  if (fbRes.error) throw new Error(fbRes.error.message);

  const match = ((fbRes.data || []) as { value?: FlipbookRecord }[]).find(
    (r) => r.value?.slug === slug && r.value?.published
  )?.value;

  if (!match) notFound();

  const studioBranding: FlipbookGlobalBranding = {
    ...DEFAULT_STUDIO_BRANDING,
    ...((brandRes.data?.value as Partial<FlipbookGlobalBranding>) || {}),
  };

  const hasPin = Boolean(match.pin && match.pin.trim().length > 0);
  const safeAlbum: Omit<FlipbookRecord, "pin"> = {
    ...match,
    sheets: hasPin ? [] : match.sheets,
  };

  return (
    <FlipbookViewer3D
      initialFlipbook={safeAlbum}
      studioBranding={studioBranding}
      requiresPin={hasPin}
    />
  );
}