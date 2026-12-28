export interface StudioSettingsData {
  profile: {
    studioName: string;
    tagline: string;
    ownerName: string;
    phone1: string;
    phone2: string;
    whatsapp: string;
    email: string;
    address: string;
    mapsUrl: string;
    openingHours: string;
    logoDataUrl: string;
  };
  galleryDefaults: {
    watermarkEnabled: boolean;
    watermarkText: string;
    defaultVisibility: "unlisted" | "password" | "public" | "private";
    allowOptimizedDownload: boolean;
    allowOriginalDownload: boolean;
    defaultExpiryDays: number;
    defaultAlbumLimit: number;
    defaultExtraPhotoRate: number;
  };
  billing: {
    invoicePrefix: string;
    upiId: string;
    gstin: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    terms: string;
  };
}

export interface SystemHealthStats {
  events: number;
  photos: number;
  bookings: number;
  albumSelections: number;
  flipbooks: number;
  services: number;
  testimonials: number;
  driveConnected: boolean;
  driveConnectedAt?: string | null;
}

export const STUDIO_SETTINGS_KEY = "studio_settings";

export const DEFAULT_STUDIO_SETTINGS: StudioSettingsData = {
  profile: {
    studioName: "Suraj Studio Mohandra",
    tagline: "Wedding Photography, Cinematic Films & Luxury Albums",
    ownerName: "Suraj Studio",
    phone1: "9752579532",
    phone2: "9131590791",
    whatsapp: "919752579532",
    email: "",
    address: "Mohandra, Madhya Pradesh, India",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Mohandra%2C+Madhya+Pradesh",
    openingHours: "9:00 AM - 8:30 PM (All Days)",
    logoDataUrl: "",
  },
  galleryDefaults: {
    watermarkEnabled: true,
    watermarkText: "SURAJ STUDIO MOHANDRA",
    defaultVisibility: "unlisted",
    allowOptimizedDownload: true,
    allowOriginalDownload: false,
    defaultExpiryDays: 90,
    defaultAlbumLimit: 200,
    defaultExtraPhotoRate: 50,
  },
  billing: {
    invoicePrefix: "SSM-",
    upiId: "",
    gstin: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    terms:
      "50% advance required for date confirmation. Remaining payment before final album & video delivery.",
  },
};

export function mergeStudioSettings(
  raw?: Partial<StudioSettingsData> | null
): StudioSettingsData {
  if (!raw || typeof raw !== "object") return DEFAULT_STUDIO_SETTINGS;
  return {
    profile: {
      ...DEFAULT_STUDIO_SETTINGS.profile,
      ...(raw.profile || {}),
    },
    galleryDefaults: {
      ...DEFAULT_STUDIO_SETTINGS.galleryDefaults,
      ...(raw.galleryDefaults || {}),
    },
    billing: {
      ...DEFAULT_STUDIO_SETTINGS.billing,
      ...(raw.billing || {}),
    },
  };
}