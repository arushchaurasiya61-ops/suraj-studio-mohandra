export type InvitationThemeId =
  | "royal-crimson"
  | "obsidian-gold"
  | "emerald-palace"
  | "ivory-rose";

export interface InvitationEventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  note?: string;
}

export interface InvitationRsvpEntry {
  id: string;
  name: string;
  phone: string;
  guests: number;
  attending: "yes" | "no";
  side: "groom" | "bride" | "both";
  message: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvitationRecord {
  id: string;
  slug: string;
  published: boolean;
  views: number;
  theme: InvitationThemeId;
  headerMantra: string;
  groomName: string;
  groomParents: string;
  brideName: string;
  brideParents: string;
  weddingDate: string;
  weddingTime: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  hostFamily: string;
  inviteMessage: string;
  whatsappNumber: string;
  guestListPin: string;
  couplePhotoUrl: string;
  musicUrl: string;
  rsvpEnabled: boolean;
  events: InvitationEventItem[];
  createdAt: string;
  updatedAt: string;
}

export interface InvitationThemeConfig {
  name: string;
  outerBg: string;
  cardBg: string;
  envelopeBg: string;
  surfaceBg: string;
  accent: string;
  accentSoft: string;
  textPrimary: string;
  textMuted: string;
  borderColor: string;
  petalColors: string[];
}

export const INVITATION_THEMES: Record<InvitationThemeId, InvitationThemeConfig> = {
  "royal-crimson": {
    name: "Royal Crimson & Ivory",
    outerBg: "linear-gradient(180deg, #2d060b 0%, #4b0b15 50%, #240409 100%)",
    cardBg: "linear-gradient(180deg, #fffaf3 0%, #f8ede0 55%, #fff6ea 100%)",
    envelopeBg: "linear-gradient(145deg, #6e0f1c 0%, #460811 100%)",
    surfaceBg: "rgba(110, 15, 28, 0.06)",
    accent: "#9e1c2e",
    accentSoft: "#c9963a",
    textPrimary: "#330a10",
    textMuted: "#6f444a",
    borderColor: "rgba(201, 150, 58, 0.55)",
    petalColors: ["#d43b52", "#f4a5b5", "#e5b85c", "#f9d6dc"],
  },
  "obsidian-gold": {
    name: "Obsidian Royal Gold",
    outerBg: "linear-gradient(180deg, #090806 0%, #1a150d 50%, #070605 100%)",
    cardBg: "linear-gradient(180deg, #16130e 0%, #0d0b08 60%, #17130d 100%)",
    envelopeBg: "linear-gradient(145deg, #261f12 0%, #110d07 100%)",
    surfaceBg: "rgba(234, 179, 8, 0.08)",
    accent: "#eab308",
    accentSoft: "#fde68a",
    textPrimary: "#fff7e6",
    textMuted: "#c2b499",
    borderColor: "rgba(234, 179, 8, 0.45)",
    petalColors: ["#eab308", "#fde68a", "#c88a1e", "#fff1c2"],
  },
  "emerald-palace": {
    name: "Emerald Palace Gold",
    outerBg: "linear-gradient(180deg, #041c15 0%, #083428 50%, #03140f 100%)",
    cardBg: "linear-gradient(180deg, #092a21 0%, #061e17 60%, #0b3025 100%)",
    envelopeBg: "linear-gradient(145deg, #0d3d2f 0%, #051c15 100%)",
    surfaceBg: "rgba(234, 179, 8, 0.08)",
    accent: "#e5b84b",
    accentSoft: "#f7dc8e",
    textPrimary: "#f7f3e8",
    textMuted: "#b6cfc6",
    borderColor: "rgba(229, 184, 75, 0.45)",
    petalColors: ["#e5b84b", "#f7dc8e", "#6ee7b7", "#fef3c7"],
  },
  "ivory-rose": {
    name: "Ivory Blush Rose",
    outerBg: "linear-gradient(180deg, #3c1c26 0%, #5c2a39 50%, #2f141c 100%)",
    cardBg: "linear-gradient(180deg, #fffdfd 0%, #fceff2 55%, #fff9fa 100%)",
    envelopeBg: "linear-gradient(145deg, #8f3d56 0%, #632437 100%)",
    surfaceBg: "rgba(157, 63, 92, 0.07)",
    accent: "#9d3f5c",
    accentSoft: "#c98f5c",
    textPrimary: "#3b1723",
    textMuted: "#7a4c5b",
    borderColor: "rgba(201, 143, 92, 0.50)",
    petalColors: ["#e78da8", "#f7c2d2", "#dfb16b", "#fde2ea"],
  },
};

export function slugifyInvite(input: string): string {
  const base = (input || "wedding-invite")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || `invite-${Date.now().toString(36)}`;
}

export function formatInviteDate(iso?: string | null): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return iso;
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const mo = months[Number(m[2]) - 1] || m[2];
  return `${m[3]} ${mo} ${m[1]}`;
}

export function createDefaultEvents(weddingDate: string): InvitationEventItem[] {
  const baseDate = weddingDate || new Date().toISOString().slice(0, 10);
  return [
    {
      id: "ev-haldi",
      title: "Haldi & Mehendi",
      date: baseDate,
      time: "11:00 AM onwards",
      venue: "Family Residence",
      note: "Yellow & festive traditional attire",
    },
    {
      id: "ev-sangeet",
      title: "Sangeet & Ring Ceremony",
      date: baseDate,
      time: "06:30 PM onwards",
      venue: "Main Lawn",
      note: "Music, dance & celebrations",
    },
    {
      id: "ev-wedding",
      title: "Baraat & Shubh Vivah",
      date: baseDate,
      time: "08:00 PM onwards",
      venue: "Wedding Garden",
      note: "Dinner & blessings",
    },
  ];
}