"use client";

import type {
  InvitationGuestPhoto,
  InvitationRecord,
  InvitationWishEntry,
} from "@/lib/invitation-types";
import { RoyalScrollInviteClient } from "@/components/RoyalScrollInviteClient";
import { WeddingInviteClient } from "@/components/WeddingInviteClient";

export function InviteRenderer({
  invitation,
  studioName,
  studioPhone,
  initialWishes = [],
  initialGuestPhotos = [],
  isPreview = false,
}: {
  invitation: Omit<InvitationRecord, "guestListPin"> & { hasGuestPin?: boolean };
  studioName: string;
  studioPhone: string;
  initialWishes?: InvitationWishEntry[];
  initialGuestPhotos?: InvitationGuestPhoto[];
  isPreview?: boolean;
}) {
  if (invitation.templateStyle === "royal-scroll-story") {
    return (
      <RoyalScrollInviteClient
        invitation={invitation}
        studioName={studioName}
        studioPhone={studioPhone}
        initialWishes={initialWishes}
        initialGuestPhotos={initialGuestPhotos}
        isPreview={isPreview}
      />
    );
  }

  return (
    <WeddingInviteClient
      invitation={invitation}
      studioName={studioName}
      studioPhone={studioPhone}
      isPreview={isPreview}
    />
  );
}