export type InvitationTemplateStyle =
  | "zardozi-curtain"
  | "royal-scroll"
  | "jharokha-palace"
  | "wax-envelope"
  | "shahi-darbar"
  | "royal-scroll-story"
  | "royal-silk-curtain";

export type InvitationThemeId =
  | "parchment-botanical"
  | "lavender-peacock"
  | "jaipur-lotus"
  | "jodhpur-sapphire"
  | "banarasi-ivory"
  | "wine-velvet"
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
  dressCodeLabel?: string;
  dressCodeColors?: string[];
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

export interface InvitationWishEntry {
  id: string;
  name: string;
  message: string;
  createdAt: string;
}

export interface InvitationGuestPhoto {
  id: string;
  url: string;
  uploadedBy: string;
  createdAt: string;
}

export interface InvitationRecord {
  id: string;
  slug: string;
  published: boolean;
  views: number;
  templateStyle?: InvitationTemplateStyle;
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
  ganeshImageUrl?: string;
  preWeddingPhotos?: string[];
  musicUrl: string;
  rsvpEnabled: boolean;
  wishesEnabled?: boolean;
  guestPhotosEnabled?: boolean;
  events: InvitationEventItem[];
  createdAt: string;
  updatedAt: string;
}

export interface InvitationThemeConfig {
  name: string;
  badge: string;
  isDark: boolean;
  outerBg: string;
  curtainBg: string;
  curtainShadow: string;
  envelopeBg: string;
  cardBg: string;
  parchmentBg: string;
  surfaceBg: string;
  ribbonColor: string;
  ribbonDark: string;
  accent: string;
  accentSoft: string;
  gold: string;
  textPrimary: string;
  textMuted: string;
  borderColor: string;
  petalColors: string[];
  heroSky: string;
}

export const DRESS_CODE_PRESETS: { label: string; colors: string[] }[] = [
  { label: "Yellow & White", colors: ["#e8c547", "#f7e8a4", "#ffffff"] },
  { label: "Jewel tones & sparkle", colors: ["#2b2d5c", "#8f2448", "#d49b35"] },
  { label: "Royal pastels", colors: ["#f4c7d0", "#c9e4de", "#f7e3af"] },
  { label: "Mehendi emerald", colors: ["#1b6b4c", "#74b49b", "#e8c547"] },
  { label: "Traditional red & gold", colors: ["#9e1c2e", "#d4a13f", "#f9ebd2"] },
];

export const INVITATION_THEMES: Record<InvitationThemeId, InvitationThemeConfig> = {
  "parchment-botanical": {
    name: "Royal Parchment & Botanical",
    badge: "Viral Scroll",
    isDark: false,
    outerBg: "linear-gradient(180deg, #dcd3bc 0%, #e7e0cc 50%, #d4cab0 100%)",
    curtainBg: "linear-gradient(135deg, #f3ecda 0%, #dfd4b8 42%, #efe7d2 74%, #cfc2a1 100%)",
    curtainShadow: "rgba(92, 74, 42, 0.28)",
    envelopeBg: "linear-gradient(145deg, #b89652 0%, #7c5c26 100%)",
    cardBg: "linear-gradient(180deg, #f7f4e8 0%, #f3efe0 55%, #f8f5ea 100%)",
    parchmentBg: "linear-gradient(180deg, #fcfaf2 0%, #f4efe0 100%)",
    surfaceBg: "rgba(142, 114, 62, 0.08)",
    ribbonColor: "#8b5a2b",
    ribbonDark: "#5c3917",
    accent: "#4d361d",
    accentSoft: "#c2923c",
    gold: "#c6963d",
    textPrimary: "#3d2c19",
    textMuted: "#7c6b54",
    borderColor: "rgba(186, 152, 92, 0.50)",
    petalColors: ["#d45b79", "#eab2bf", "#d9a24b", "#f4cad4"],
    heroSky: "linear-gradient(180deg, #ece8d8 0%, #f5f0e1 55%, #e8dfc8 100%)",
  },
  "lavender-peacock": {
    name: "Lavender Peacock Silk",
    badge: "Signature",
    isDark: false,
    outerBg: "linear-gradient(180deg, #321a3d 0%, #563268 50%, #261230 100%)",
    curtainBg: "linear-gradient(135deg, #e5cef5 0%, #c8a2e6 38%, #debdf2 72%, #b98cd9 100%)",
    curtainShadow: "rgba(74, 29, 99, 0.35)",
    envelopeBg: "linear-gradient(145deg, #b88ad8 0%, #7d4c9c 100%)",
    cardBg: "linear-gradient(180deg, #f8effc 0%, #eedcf7 45%, #f5e6fa 100%)",
    parchmentBg: "linear-gradient(180deg, #fffbfe 0%, #f9f0fc 100%)",
    surfaceBg: "rgba(130, 62, 150, 0.08)",
    ribbonColor: "#9c4789",
    ribbonDark: "#6a245c",
    accent: "#7a2e72",
    accentSoft: "#c9964a",
    gold: "#d4a44e",
    textPrimary: "#45194a",
    textMuted: "#7a4e82",
    borderColor: "rgba(212, 164, 78, 0.62)",
    petalColors: ["#d46a92", "#f3b3c8", "#c88ed9", "#f8d9e6"],
    heroSky: "linear-gradient(180deg, #e8d2f4 0%, #f4dce8 52%, #f9e6d2 100%)",
  },
  "jaipur-lotus": {
    name: "Jaipur Lotus Pink",
    badge: "Royal Pink",
    isDark: false,
    outerBg: "linear-gradient(180deg, #4b1529 0%, #752440 50%, #3a0f1f 100%)",
    curtainBg: "linear-gradient(135deg, #fddce7 0%, #f4b2c8 40%, #fbd0de 72%, #e695b1 100%)",
    curtainShadow: "rgba(122, 31, 65, 0.32)",
    envelopeBg: "linear-gradient(145deg, #d1648c 0%, #962f58 100%)",
    cardBg: "linear-gradient(180deg, #fff5f8 0%, #fde5ee 50%, #fff1f5 100%)",
    parchmentBg: "linear-gradient(180deg, #ffffff 0%, #fff5f8 100%)",
    surfaceBg: "rgba(173, 47, 94, 0.07)",
    ribbonColor: "#b82d63",
    ribbonDark: "#7d163e",
    accent: "#9e2153",
    accentSoft: "#d4a14c",
    gold: "#d9a441",
    textPrimary: "#4c1229",
    textMuted: "#87435d",
    borderColor: "rgba(217, 164, 65, 0.60)",
    petalColors: ["#e05382", "#f9a8c4", "#f5cf86", "#ffdce8"],
    heroSky: "linear-gradient(180deg, #fbd7e4 0%, #fde7db 56%, #f9e4c5 100%)",
  },
  "jodhpur-sapphire": {
    name: "Jodhpur Peacock Blue",
    badge: "Regal Blue",
    isDark: true,
    outerBg: "linear-gradient(180deg, #06152b 0%, #0d2a52 50%, #051124 100%)",
    curtainBg: "linear-gradient(135deg, #1d4e89 0%, #102e59 42%, #245fa3 72%, #0c2447 100%)",
    curtainShadow: "rgba(2, 10, 26, 0.55)",
    envelopeBg: "linear-gradient(145deg, #1b4b8a 0%, #0c274f 100%)",
    cardBg: "linear-gradient(180deg, #0c2344 0%, #081831 55%, #0e284d 100%)",
    parchmentBg: "linear-gradient(180deg, #fdfaf2 0%, #f4ecd9 100%)",
    surfaceBg: "rgba(234, 195, 102, 0.10)",
    ribbonColor: "#d4a33b",
    ribbonDark: "#8f6717",
    accent: "#f0c869",
    accentSoft: "#93c5fd",
    gold: "#e5ba57",
    textPrimary: "#f8f4e8",
    textMuted: "#b9cde4",
    borderColor: "rgba(229, 186, 87, 0.52)",
    petalColors: ["#f0c869", "#93c5fd", "#fde68a", "#e0f2fe"],
    heroSky: "linear-gradient(180deg, #133566 0%, #2c558c 55%, #c58b67 100%)",
  },
  "banarasi-ivory": {
    name: "Banarasi Ivory & Marigold",
    badge: "Classic",
    isDark: false,
    outerBg: "linear-gradient(180deg, #3b240c 0%, #5c3a14 50%, #2e1b08 100%)",
    curtainBg: "linear-gradient(135deg, #fdf3df 0%, #f0d7a8 42%, #f9e8c7 74%, #e0be82 100%)",
    curtainShadow: "rgba(92, 58, 20, 0.30)",
    envelopeBg: "linear-gradient(145deg, #c98c2e 0%, #8f5813 100%)",
    cardBg: "linear-gradient(180deg, #fffbf2 0%, #f7ead1 55%, #fff8eb 100%)",
    parchmentBg: "linear-gradient(180deg, #ffffff 0%, #fdf6e6 100%)",
    surfaceBg: "rgba(168, 98, 22, 0.08)",
    ribbonColor: "#b85d19",
    ribbonDark: "#7a3608",
    accent: "#9c4711",
    accentSoft: "#d49b35",
    gold: "#cf932a",
    textPrimary: "#3e1f08",
    textMuted: "#7a5332",
    borderColor: "rgba(207, 147, 42, 0.62)",
    petalColors: ["#f59e0b", "#fbbf24", "#e0533c", "#fde68a"],
    heroSky: "linear-gradient(180deg, #fae8c8 0%, #fbd6a4 55%, #f5be84 100%)",
  },
  "wine-velvet": {
    name: "Royal Wine & Champagne",
    badge: "Velvet",
    isDark: true,
    outerBg: "linear-gradient(180deg, #210713 0%, #3d0f24 50%, #19040e 100%)",
    curtainBg: "linear-gradient(135deg, #6e1c41 0%, #450d26 42%, #7d244c 72%, #3a0a1f 100%)",
    curtainShadow: "rgba(18, 2, 10, 0.6)",
    envelopeBg: "linear-gradient(145deg, #6e1c41 0%, #3d0c22 100%)",
    cardBg: "linear-gradient(180deg, #320b1d 0%, #210612 55%, #370d20 100%)",
    parchmentBg: "linear-gradient(180deg, #fff9f5 0%, #f7e9e4 100%)",
    surfaceBg: "rgba(242, 204, 143, 0.09)",
    ribbonColor: "#d9a75a",
    ribbonDark: "#966926",
    accent: "#f3cb83",
    accentSoft: "#f5b8c8",
    gold: "#e6b868",
    textPrimary: "#fdf5f0",
    textMuted: "#dfb9c8",
    borderColor: "rgba(230, 184, 104, 0.50)",
    petalColors: ["#e15b84", "#f5b8c8", "#f3cb83", "#fda4af"],
    heroSky: "linear-gradient(180deg, #4b142d 0%, #7a2849 55%, #d69878 100%)",
  },
  "royal-crimson": {
    name: "Udaipur Royal Crimson",
    badge: "Traditional",
    isDark: false,
    outerBg: "linear-gradient(180deg, #2d060b 0%, #4b0b15 50%, #240409 100%)",
    curtainBg: "linear-gradient(135deg, #961b2c 0%, #630c18 42%, #ab2235 72%, #520913 100%)",
    curtainShadow: "rgba(38, 3, 8, 0.55)",
    envelopeBg: "linear-gradient(145deg, #871625 0%, #4f0912 100%)",
    cardBg: "linear-gradient(180deg, #fffaf3 0%, #f8ede0 55%, #fff6ea 100%)",
    parchmentBg: "linear-gradient(180deg, #fffdf9 0%, #faf0e4 100%)",
    surfaceBg: "rgba(135, 22, 37, 0.07)",
    ribbonColor: "#d9a441",
    ribbonDark: "#946818",
    accent: "#9e1c2e",
    accentSoft: "#c9963a",
    gold: "#d4a13f",
    textPrimary: "#330a10",
    textMuted: "#6f444a",
    borderColor: "rgba(201, 150, 58, 0.58)",
    petalColors: ["#d43b52", "#f4a5b5", "#e5b85c", "#f9d6dc"],
    heroSky: "linear-gradient(180deg, #f8d8d4 0%, #fae4cf 55%, #f5cf9f 100%)",
  },
  "obsidian-gold": {
    name: "Obsidian Maharaja Gold",
    badge: "Luxury Dark",
    isDark: true,
    outerBg: "linear-gradient(180deg, #090806 0%, #1a150d 50%, #070605 100%)",
    curtainBg: "linear-gradient(135deg, #2b2316 0%, #14100a 42%, #332919 72%, #0e0b06 100%)",
    curtainShadow: "rgba(0, 0, 0, 0.72)",
    envelopeBg: "linear-gradient(145deg, #2b2214 0%, #110d07 100%)",
    cardBg: "linear-gradient(180deg, #16130e 0%, #0d0b08 60%, #17130d 100%)",
    parchmentBg: "linear-gradient(180deg, #fffaf0 0%, #f5ebd4 100%)",
    surfaceBg: "rgba(234, 179, 8, 0.09)",
    ribbonColor: "#d9a536",
    ribbonDark: "#8c6514",
    accent: "#eab308",
    accentSoft: "#fde68a",
    gold: "#eab308",
    textPrimary: "#fff7e6",
    textMuted: "#c2b499",
    borderColor: "rgba(234, 179, 8, 0.48)",
    petalColors: ["#eab308", "#fde68a", "#c88a1e", "#fff1c2"],
    heroSky: "linear-gradient(180deg, #221b10 0%, #3d2e17 56%, #946b2c 100%)",
  },
  "emerald-palace": {
    name: "Emerald Palace Gold",
    badge: "Royal Green",
    isDark: true,
    outerBg: "linear-gradient(180deg, #041c15 0%, #083428 50%, #03140f 100%)",
    curtainBg: "linear-gradient(135deg, #11523f 0%, #072c21 42%, #15614b 72%, #052119 100%)",
    curtainShadow: "rgba(1, 14, 10, 0.65)",
    envelopeBg: "linear-gradient(145deg, #0f4737 0%, #051c15 100%)",
    cardBg: "linear-gradient(180deg, #092a21 0%, #061e17 60%, #0b3025 100%)",
    parchmentBg: "linear-gradient(180deg, #fdfbf4 0%, #f3efe0 100%)",
    surfaceBg: "rgba(229, 184, 75, 0.09)",
    ribbonColor: "#d9a93f",
    ribbonDark: "#8c681a",
    accent: "#e5b84b",
    accentSoft: "#f7dc8e",
    gold: "#e5b84b",
    textPrimary: "#f7f3e8",
    textMuted: "#b6cfc6",
    borderColor: "rgba(229, 184, 75, 0.48)",
    petalColors: ["#e5b84b", "#f7dc8e", "#6ee7b7", "#fef3c7"],
    heroSky: "linear-gradient(180deg, #0c392c 0%, #1b5c49 55%, #b59457 100%)",
  },
  "ivory-rose": {
    name: "Ivory Blush Rose",
    badge: "Pastel",
    isDark: false,
    outerBg: "linear-gradient(180deg, #3c1c26 0%, #5c2a39 50%, #2f141c 100%)",
    curtainBg: "linear-gradient(135deg, #fce8ee 0%, #ebc2d0 42%, #f9dde6 74%, #dfa8bc 100%)",
    curtainShadow: "rgba(92, 42, 57, 0.30)",
    envelopeBg: "linear-gradient(145deg, #9c4762 0%, #632437 100%)",
    cardBg: "linear-gradient(180deg, #fffdfd 0%, #fceff2 55%, #fff9fa 100%)",
    parchmentBg: "linear-gradient(180deg, #ffffff 0%, #fff7f9 100%)",
    surfaceBg: "rgba(157, 63, 92, 0.07)",
    ribbonColor: "#a84463",
    ribbonDark: "#6e233b",
    accent: "#9d3f5c",
    accentSoft: "#c98f5c",
    gold: "#cf9955",
    textPrimary: "#3b1723",
    textMuted: "#7a4c5b",
    borderColor: "rgba(201, 143, 92, 0.54)",
    petalColors: ["#e78da8", "#f7c2d2", "#dfb16b", "#fde2ea"],
    heroSky: "linear-gradient(180deg, #f9e1e9 0%, #fbe9e2 55%, #f7d9c4 100%)",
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

const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const WEEKDAYS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

export function ordinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1: return `${day}st`;
    case 2: return `${day}nd`;
    case 3: return `${day}rd`;
    default: return `${day}th`;
  }
}

export function formatInviteDate(iso?: string | null): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return iso;
  const mo = FULL_MONTHS[Number(m[2]) - 1] || m[2];
  return `${Number(m[3])} ${mo} ${m[1]}`;
}

export function formatScrollDateParts(iso?: string | null): {
  ordinal: string;
  shortMonth: string;
  year: string;
  weekday: string;
  compact: string;
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  if (!m) {
    return {
      ordinal: "21st",
      shortMonth: "Feb",
      year: "2027",
      weekday: "Sunday",
      compact: iso || "21st Feb 2027, Sunday",
    };
  }
  const y = Number(m[1]);
  const moIdx = Number(m[2]) - 1;
  const d = Number(m[3]);
  const ord = ordinalDay(d);
  const sm = SHORT_MONTHS[moIdx] || m[2];
  const wd = WEEKDAYS[new Date(y, moIdx, d).getDay()] || "";
  return {
    ordinal: ord,
    shortMonth: sm,
    year: String(y),
    weekday: wd,
    compact: `${ord} ${sm} ${y}${wd ? `, ${wd}` : ""}`,
  };
}

export function getWeekdayName(iso?: string | null): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return "";
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return WEEKDAYS[dt.getDay()] || "";
}

export function extractCityLabel(venueAddress?: string | null, venueName?: string | null): string {
  const src = (venueAddress || venueName || "").trim();
  if (!src) return "INDIA";
  const parts = src.split(",").map((p) => p.trim()).filter(Boolean);
  return (parts[0] || src).slice(0, 22);
}

export function buildMonthCalendarGrid(iso?: string | null): {
  monthLabel: string;
  year: number;
  highlightDay: number;
  cells: (number | null)[];
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  const now = new Date();
  const year = m ? Number(m[1]) : now.getFullYear();
  const monthIdx = m ? Number(m[2]) - 1 : now.getMonth();
  const highlightDay = m ? Number(m[3]) : now.getDate();

  const firstDayOfMonth = new Date(year, monthIdx, 1).getDay();
  const mondayOffset = (firstDayOfMonth + 6) % 7;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < mondayOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return {
    monthLabel: FULL_MONTHS[monthIdx] || "February",
    year,
    highlightDay,
    cells,
  };
}

export function createDefaultEvents(weddingDate: string): InvitationEventItem[] {
  const baseDate = weddingDate || new Date().toISOString().slice(0, 10);
  return [
    {
      id: "ev-sangeet",
      title: "Sangeet",
      date: baseDate,
      time: "07:00 PM onwards",
      venue: "Main Lawn",
      note: "A night of song, dance, laughter and unforgettable memories",
      dressCodeLabel: "Jewel tones & sparkle",
      dressCodeColors: ["#2b2d5c", "#8f2448", "#d49b35"],
    },
    {
      id: "ev-haldi",
      title: "Haldi",
      date: baseDate,
      time: "11:00 AM onwards",
      venue: "Courtyard / Poolside",
      note: "Join us for a bright and joyful morning filled with turmeric and smiles",
      dressCodeLabel: "Yellow & White",
      dressCodeColors: ["#e8c547", "#f7e8a4", "#ffffff"],
    },
    {
      id: "ev-wedding",
      title: "Shubh Vivah",
      date: baseDate,
      time: "07:00 PM onwards",
      venue: "Wedding Garden",
      note: "Baraat & Varmala followed by dinner and blessings",
      dressCodeLabel: "Royal pastels",
      dressCodeColors: ["#f4c7d0", "#c9e4de", "#f7e3af"],
    },
  ];
}