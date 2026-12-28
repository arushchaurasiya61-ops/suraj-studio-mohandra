"use client";

import { useEffect, useRef, useState } from "react";
import type {
  InvitationRecord,
  InvitationRsvpEntry,
} from "@/lib/invitation-types";

export interface InviteTemplateProps {
  invitation: Omit<InvitationRecord, "guestListPin"> & { hasGuestPin?: boolean };
  studioName: string;
  studioPhone: string;
  initialWishes?: { id: string; name: string; message: string; createdAt: string }[];
  initialGuestPhotos?: { id: string; url: string; uploadedBy: string; createdAt: string }[];
  isPreview?: boolean;
}

export function cleanWhatsAppDigits(phone: string): string {
  const d = (phone || "").replace(/\D/g, "");
  if (!d) return "";
  return d.length === 10 ? `91${d}` : d;
}

export function buildInviteCalendarUrl(
  inv: Omit<InvitationRecord, "guestListPin">
): string {
  const compact = (inv.weddingDate || "").replace(/-/g, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${inv.groomName} & ${inv.brideName} — Wedding Invitation`,
    details: `${inv.inviteMessage}\nVenue: ${inv.venueName}, ${inv.venueAddress}`,
    location: `${inv.venueName}, ${inv.venueAddress}`,
  });
  if (compact.length === 8) {
    params.set("dates", `${compact}T133000Z/${compact}T183000Z`);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function useInviteActions(
  invitation: Omit<InvitationRecord, "guestListPin"> & { hasGuestPin?: boolean },
  isPreview = false
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [musicOn, setMusicOn] = useState(false);

  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    mins: 0,
    secs: 0,
    past: false,
  });

  // RSVP state
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpDone, setRsvpDone] = useState<{
    name: string;
    guests: number;
    attending: "yes" | "no";
    replaced: boolean;
  } | null>(null);

  // Host PIN state
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [hostLoading, setHostLoading] = useState(false);
  const [hostError, setHostError] = useState("");
  const [hostSummary, setHostSummary] = useState<{
    totalResponses: number;
    attendingFamilies: number;
    totalGuests: number;
    declinedFamilies: number;
    entries: InvitationRsvpEntry[];
  } | null>(null);

  useEffect(() => {
    if (isPreview) return;
    void fetch(`/api/invitations/${invitation.slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "view" }),
    }).catch(() => {});
  }, [invitation.slug, isPreview]);

  useEffect(() => {
    if (!invitation.weddingDate) return;
    const targetMs = new Date(`${invitation.weddingDate}T19:00:00+05:30`).getTime();
    if (Number.isNaN(targetMs)) return;

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setCountdown({ days: 0, hours: 0, mins: 0, secs: 0, past: true });
        return;
      }
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
        past: false,
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [invitation.weddingDate]);

  function startMusic() {
    if (audioRef.current && invitation.musicUrl) {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => {});
    }
  }

  function toggleMusic() {
    if (!audioRef.current) return;
    if (musicOn) {
      audioRef.current.pause();
      setMusicOn(false);
    } else {
      startMusic();
    }
  }

  async function submitRsvp(payload: {
    name: string;
    phone: string;
    guests: number;
    attending: "yes" | "no";
    side: "groom" | "bride" | "both";
    message: string;
  }) {
    setRsvpBusy(true);
    setRsvpError("");
    try {
      if (isPreview) {
        setRsvpDone({
          name: payload.name,
          guests: payload.attending === "yes" ? payload.guests : 0,
          attending: payload.attending,
          replaced: false,
        });
        return;
      }
      const res = await fetch(`/api/invitations/${invitation.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "RSVP submit failed");
      setRsvpDone({
        name: payload.name,
        guests: payload.attending === "yes" ? payload.guests : 0,
        attending: payload.attending,
        replaced: Boolean(data.replaced),
      });
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : "RSVP failed");
    } finally {
      setRsvpBusy(false);
    }
  }

  async function unlockHostList(pin: string) {
    setHostLoading(true);
    setHostError("");
    try {
      const res = await fetch(
        `/api/invitations/${invitation.slug}/rsvp?pin=${encodeURIComponent(pin.trim())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid PIN");
      setHostSummary(data);
    } catch (err) {
      setHostError(err instanceof Error ? err.message : "Wrong PIN");
    } finally {
      setHostLoading(false);
    }
  }

  return {
    audioRef,
    musicOn,
    startMusic,
    toggleMusic,
    countdown,
    rsvpBusy,
    rsvpError,
    rsvpDone,
    submitRsvp,
    hostModalOpen,
    setHostModalOpen,
    hostLoading,
    hostError,
    setHostError,
    hostSummary,
    unlockHostList,
  };
}