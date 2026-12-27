export const SERVICE_CATEGORIES = [
  "Wedding & Events",
  "Films & Drone",
  "Portraits & Studio",
  "Editing & Restoration",
  "Albums & Printing",
  "Digital Invitations",
  "Other Services",
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export interface ServiceMetaEntry {
  category?: string;
  priceLabel?: string;
  featured?: boolean;
}

export interface ServicesMetaStore {
  whatsappNumber?: string;
  items?: Record<string, ServiceMetaEntry>;
}

export interface StudioServiceItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  sort_order: number;
  category: string;
  priceLabel: string;
  featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_SERVICES_WHATSAPP = "919752579532";

export function slugifyService(name: string): string {
  const base = (name || "service")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || `service-${Date.now().toString(36)}`;
}

const RAW_DEFAULT_SERVICES: { name: string; category: ServiceCategory; featured?: boolean }[] = [
  { name: "Wedding Photography", category: "Wedding & Events", featured: true },
  { name: "Candid Photography", category: "Wedding & Events", featured: true },
  { name: "Traditional Photography", category: "Wedding & Events" },
  { name: "Pre-Wedding Photography", category: "Wedding & Events", featured: true },
  { name: "Engagement Photography", category: "Wedding & Events" },
  { name: "Reception Photography", category: "Wedding & Events" },
  { name: "Bridal Photography", category: "Wedding & Events" },
  { name: "Groom Photography", category: "Wedding & Events" },
  { name: "Couple Photography", category: "Wedding & Events" },
  { name: "Birthday Photography", category: "Wedding & Events" },
  { name: "Baby Photography", category: "Portraits & Studio" },
  { name: "Maternity Photography", category: "Portraits & Studio" },
  { name: "Portrait Photography", category: "Portraits & Studio" },
  { name: "Family Photography", category: "Portraits & Studio" },
  { name: "Outdoor Photography", category: "Portraits & Studio" },
  { name: "Studio Photography", category: "Portraits & Studio" },
  { name: "Passport Photography", category: "Portraits & Studio" },
  { name: "Product Photography", category: "Portraits & Studio" },
  { name: "Event Photography", category: "Wedding & Events" },
  { name: "School Photography", category: "Wedding & Events" },
  { name: "College Photography", category: "Wedding & Events" },
  { name: "Corporate Photography", category: "Wedding & Events" },
  { name: "Drone Photography", category: "Films & Drone", featured: true },
  { name: "Drone Videography", category: "Films & Drone" },
  { name: "Wedding Videography", category: "Films & Drone" },
  { name: "Cinematic Wedding Films", category: "Films & Drone", featured: true },
  { name: "Traditional Wedding Videos", category: "Films & Drone" },
  { name: "Wedding Highlight Films", category: "Films & Drone" },
  { name: "Wedding Teasers", category: "Films & Drone" },
  { name: "Wedding Reels", category: "Films & Drone" },
  { name: "Instagram Reels", category: "Films & Drone" },
  { name: "Slow Motion Videos", category: "Films & Drone" },
  { name: "Video Editing", category: "Editing & Restoration" },
  { name: "Video Mixing", category: "Editing & Restoration" },
  { name: "Color Grading", category: "Editing & Restoration" },
  { name: "Photo Editing", category: "Editing & Restoration" },
  { name: "Professional Retouching", category: "Editing & Restoration" },
  { name: "Background Removal", category: "Editing & Restoration" },
  { name: "Old Photo Restoration", category: "Editing & Restoration" },
  { name: "Album Designing", category: "Albums & Printing", featured: true },
  { name: "Premium Wedding Albums", category: "Albums & Printing" },
  { name: "Karizma Albums", category: "Albums & Printing", featured: true },
  { name: "Photo Frames", category: "Albums & Printing" },
  { name: "Large Photo Frames", category: "Albums & Printing" },
  { name: "Canvas Prints", category: "Albums & Printing" },
  { name: "Lamination", category: "Albums & Printing" },
  { name: "Photo Printing", category: "Albums & Printing" },
  { name: "Passport Photo Printing", category: "Albums & Printing" },
  { name: "Digital Invitation Cards", category: "Digital Invitations" },
  { name: "Wedding Invitation Videos", category: "Digital Invitations" },
  { name: "Save The Date Videos", category: "Digital Invitations" },
];

export const DEFAULT_SERVICES_LIST: StudioServiceItem[] = RAW_DEFAULT_SERVICES.map(
  (item, idx) => ({
    id: `default-${idx + 1}`,
    name: item.name,
    slug: slugifyService(item.name),
    description:
      "Professional studio service with enquiry, booking and delivery support.",
    active: true,
    sort_order: idx + 1,
    category: item.category,
    priceLabel: "",
    featured: Boolean(item.featured),
  })
);