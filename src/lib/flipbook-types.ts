export type FlipbookSheetType =
  | "front_cover"
  | "spread"
  | "single"
  | "back_cover";

export type FlipbookTheme =
  | "obsidian-gold"
  | "royal-velvet"
  | "warm-wood"
  | "ivory-studio";

export type FlipbookFormat = "12x36" | "12x24" | "portrait";

export interface FlipbookSheet {
  id: string;
  url: string;
  storagePath?: string;
  fileName: string;
  type: FlipbookSheetType;
  label?: string;
  width?: number;
  height?: number;
}

export interface FlipbookRecord {
  id: string;
  slug: string;
  title: string;
  coupleName: string;
  eventDate: string;
  subtitle?: string;
  format: FlipbookFormat;
  theme: FlipbookTheme;
  pin?: string;
  musicUrl?: string;
  soundEnabled: boolean;
  protectImages: boolean;
  published: boolean;
  views: number;
  sheets: FlipbookSheet[];
  createdAt: string;
  updatedAt: string;
}

export interface FlipbookGlobalBranding {
  studioName: string;
  studioPhone: string;
  logoDataUrl?: string;
}

export const DEFAULT_STUDIO_BRANDING: FlipbookGlobalBranding = {
  studioName: "Suraj Studio Mohandra",
  studioPhone: "",
  logoDataUrl: "",
};

export function slugifyFlipbook(input: string): string {
  const base = (input || "wedding-album")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || `album-${Date.now().toString(36)}`;
}

export const FLIPBOOK_THEMES: Record<
  FlipbookTheme,
  { name: string; bgClass: string; accent: string; subtitle: string }
> = {
  "obsidian-gold": {
    name: "Obsidian Gold",
    bgClass:
      "bg-[radial-gradient(ellipse_at_top,_#262015_0%,_#0d0b08_55%,_#050505_100%)]",
    accent: "#eab308",
    subtitle: "Signature dark luxury studio table",
  },
  "royal-velvet": {
    name: "Royal Velvet",
    bgClass:
      "bg-[radial-gradient(ellipse_at_top,_#34131c_0%,_#17070c_60%,_#090305_100%)]",
    accent: "#f59e0b",
    subtitle: "Deep wedding maroon velvet backdrop",
  },
  "warm-wood": {
    name: "Warm Walnut Wood",
    bgClass:
      "bg-[radial-gradient(ellipse_at_top,_#3b281c_0%,_#1e130c_60%,_#0e0805_100%)]",
    accent: "#fbbf24",
    subtitle: "Classic wooden album table finish",
  },
  "ivory-studio": {
    name: "Minimal Ivory",
    bgClass:
      "bg-[radial-gradient(ellipse_at_top,_#f4efe6_0%,_#e6dfd3_60%,_#d6cdc0_100%)]",
    accent: "#92400e",
    subtitle: "Bright daylight gallery surface",
  },
};

export function getPageDimensions(format: FlipbookFormat): {
  width: number;
  height: number;
} {
  if (format === "12x24") return { width: 520, height: 520 };
  if (format === "portrait") return { width: 460, height: 620 };
  return { width: 600, height: 400 };
}