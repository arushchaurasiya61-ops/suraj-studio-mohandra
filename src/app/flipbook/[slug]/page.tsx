import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { FlipbookViewer3D } from "@/components/FlipbookViewer3D";
import type { FlipbookRecord } from "@/lib/flipbook-types";

export const dynamic = "force-dynamic";

export default async function PublicFlipbookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { data, error } = await db()
    .from("settings")
    .select("value")
    .like("key", "flipbook:%");

  if (error) throw new Error(error.message);

  const match = ((data || []) as { value?: FlipbookRecord }[]).find(
    (r) => r.value?.slug === slug && r.value?.published
  )?.value;

  if (!match) notFound();

  const hasPin = Boolean(match.pin && match.pin.trim().length > 0);
  const safeAlbum: Omit<FlipbookRecord, "pin"> = {
    ...match,
    sheets: hasPin ? [] : match.sheets,
  };

  return <FlipbookViewer3D initialFlipbook={safeAlbum} requiresPin={hasPin} />;
}