export type StudioPackage = {
  id: string;
  name: string;
  tagline: string;
  price: number;
  features: string[];
  featured?: boolean;
};

export const STUDIO_PACKAGES: StudioPackage[] = [
  {
    id: "silver",
    name: "Silver Package",
    tagline: "Traditional Wedding Coverage",
    price: 27000,
    features: [
      "Traditional photography & videography (1 day)",
      "Karizma album — 30 sheets",
      "Private online client gallery",
    ],
  },
  {
    id: "gold",
    name: "Gold Package",
    tagline: "Candid + Cinematic",
    price: 63000,
    featured: true,
    features: [
      "Candid photography + cinematic teaser & full film",
      "Drone aerial coverage",
      "Premium acrylic album — 40 sheets",
      "Private online client gallery",
    ],
  },
  {
    id: "royal",
    name: "Royal Package",
    tagline: "Complete Wedding Story",
    price: 85000,
    features: [
      "Everything in the Gold Package",
      "Pre-wedding candid photos + 3-minute cinematic song",
      "Pre-wedding drone reel shoot",
      "Private online client gallery",
    ],
  },
  {
    id: "pre-wedding",
    name: "Pre-Wedding Shoot",
    tagline: "Candid + Cinematic Song",
    price: 22000,
    features: [
      "Pre-wedding candid photos + 3-minute cinematic song",
      "Pre-wedding drone reel shoot",
      "Private online client gallery",
    ],
  },
];

export function formatRupees(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export function packageWhatsAppUrl(pkg: StudioPackage) {
  const text = `Hello Suraj Studio Mohandra, I want details about the ${pkg.name} (${formatRupees(pkg.price)}).`;
  return `https://wa.me/919752579532?text=${encodeURIComponent(text)}`;
}
