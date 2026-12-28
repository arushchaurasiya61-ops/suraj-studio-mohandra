import { STUDIO_PACKAGES, type StudioPackage } from "@/lib/packages";

export interface AboutSectionCard {
  id: string;
  heading: string;
  body: string;
}

export interface FaqEntry {
  id: string;
  q: string;
  a: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  event: string;
  review: string;
  rating: number;
  photo_url?: string | null;
  active: boolean;
  created_at?: string;
}

export interface WebsiteContentData {
  home: {
    pillText: string;
    heroLine1: string;
    heroLine2: string;
    heroGoldLine: string;
    heroTagline: string;
    heroSubtext: string;
    heroImage: string;
    instagram1Label: string;
    instagram1Url: string;
    instagram2Label: string;
    instagram2Url: string;
    facebookLabel: string;
    facebookUrl: string;
    finalCtaHeading: string;
    finalCtaText: string;
    finalCtaButton: string;
  };
  packagesIntro: {
    heading: string;
    description: string;
  };
  packages: StudioPackage[];
  about: {
    pageTitle: string;
    cards: AboutSectionCard[];
    closingText: string;
  };
  contact: {
    intro: string;
    phone1: string;
    phone2: string;
    whatsapp: string;
    address: string;
    mapsUrl: string;
    faqs: FaqEntry[];
  };
}

export const DEFAULT_WEBSITE_CONTENT: WebsiteContentData = {
  home: {
    pillText: "BLACK \u2022 GOLD \u2022 CINEMATIC",
    heroLine1: "SURAJ PHOTOGRAPHY",
    heroLine2: "& DESIGN STUDIO",
    heroGoldLine: "MOHANDRA",
    heroTagline: "Wedding \u2022 Pre-Wedding \u2022 Cinematic Films \u2022 Photography",
    heroSubtext:
      "Premium photography and design experiences crafted for unforgettable memories.",
    heroImage: "/images/home/hero-main.jpeg",
    instagram1Label: "Instagram @suraj_studio__01",
    instagram1Url: "https://instagram.com/suraj_studio__01",
    instagram2Label: "Instagram @suraj_designes",
    instagram2Url: "https://instagram.com/suraj_designes",
    facebookLabel: "Facebook",
    facebookUrl: "https://www.facebook.com/share/1JjgtnKTtz/",
    finalCtaHeading:
      "At Suraj Studio Mohandra, we preserve emotions, stories and memories.",
    finalCtaText:
      "From the first enquiry to final album selection, the platform is designed around a premium, secure and mobile-friendly client journey.",
    finalCtaButton: "Book Your Event",
  },
  packagesIntro: {
    heading: "Simple packages for every function",
    description:
      "From traditional coverage to a complete pre-wedding + wedding story. Starting prices are shown below \u2014 the final quote depends on your dates, location and coverage days.",
  },
  packages: STUDIO_PACKAGES.map((p) => ({
    ...p,
    features: [...p.features],
  })),
  about: {
    pageTitle: "About Suraj Studio Mohandra",
    cards: [
      {
        id: "about-1",
        heading: "Based in Mohandra, focused on your story",
        body: "Suraj Studio Mohandra is a photography, filmmaking and design studio based in Mohandra, Madhya Pradesh. We tell wedding stories through both the moments everyone comes to see and the smaller ones you might miss: a glance before the ceremony, a laugh between portraits, or your family together in one frame.",
      },
      {
        id: "about-2",
        heading: "Room to be yourselves",
        body: "We offer direction when it helps, whether that means easing into a pre-wedding shoot or getting everyone together for a family portrait. Then we step back for the candid moments, so you can spend more of the day with the people you came to celebrate with.",
      },
      {
        id: "about-3",
        heading: "From the first frame to the finished album",
        body: "Photography, cinematic films, editing, prints and album design are all available through one studio. Start with the coverage you want, then choose how you'd like to revisit it, from a digital gallery to a printed album you can share with family.",
      },
    ],
    closingText:
      "Tell us what you're celebrating and check availability for your date.",
  },
  contact: {
    intro:
      "Not sure what coverage you need? Tell us what you're planning. We're based in Mohandra, Madhya Pradesh.",
    phone1: "9752579532",
    phone2: "9131590791",
    whatsapp: "919752579532",
    address: "Mohandra, Madhya Pradesh, India",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Mohandra%2C+Madhya+Pradesh",
    faqs: [
      {
        id: "faq-1",
        q: "Do you have wedding packages?",
        a: "Yes \u2014 Silver (\u20B927,000), Gold (\u20B963,000) and Royal (\u20B985,000) starting prices for weddings, plus a Pre-Wedding Shoot package from \u20B922,000. See the Packages page for full inclusions.",
      },
      {
        id: "faq-2",
        q: "How do I book Suraj Studio Mohandra?",
        a: "Send an enquiry through the booking form or WhatsApp with your event date, location and the services you would like. We will check availability and discuss coverage and pricing.",
      },
      {
        id: "faq-3",
        q: "Do I need to pay an advance?",
        a: "Ask us about payment terms before booking \u2014 we will share the advance and balance details for your event.",
      },
      {
        id: "faq-4",
        q: "When will I receive my photos and films?",
        a: "Ask for an estimated delivery date for each item included in your booking. We will share expected timelines for edited photos, films and printed albums.",
      },
      {
        id: "faq-5",
        q: "Is a printed wedding album included?",
        a: "We offer printed wedding albums and album design. Ask whether an album is included in your quote or can be added separately.",
      },
      {
        id: "faq-6",
        q: "Do you cover weddings outside Mohandra?",
        a: "Share your venue and event dates so we can check whether we can cover your location.",
      },
      {
        id: "faq-7",
        q: "Can I add drone coverage to my booking?",
        a: "Ask about drone photography or videography when you share your venue details. Drone coverage depends on venue rules, required permissions and weather at the time of the event.",
      },
    ],
  },
};

export function cleanPhoneDigits(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits || "919752579532";
}

export function formatInr(value: number): string {
  return `\u20B9${Number(value || 0).toLocaleString("en-IN")}`;
}

export function buildPackageWaUrl(pkg: StudioPackage, whatsapp: string): string {
  const wa = cleanPhoneDigits(whatsapp);
  const text = `Hello Suraj Studio Mohandra, I want details about the ${pkg.name} (${formatInr(pkg.price)}).`;
  return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
}

export function mergeWebsiteContent(
  raw?: Partial<WebsiteContentData> | null
): WebsiteContentData {
  if (!raw || typeof raw !== "object") return DEFAULT_WEBSITE_CONTENT;
  return {
    home: {
      ...DEFAULT_WEBSITE_CONTENT.home,
      ...(raw.home || {}),
    },
    packagesIntro: {
      ...DEFAULT_WEBSITE_CONTENT.packagesIntro,
      ...(raw.packagesIntro || {}),
    },
    packages:
      Array.isArray(raw.packages) && raw.packages.length > 0
        ? raw.packages
        : DEFAULT_WEBSITE_CONTENT.packages,
    about: {
      ...DEFAULT_WEBSITE_CONTENT.about,
      ...(raw.about || {}),
      cards:
        Array.isArray(raw.about?.cards) && raw.about.cards.length > 0
          ? raw.about.cards
          : DEFAULT_WEBSITE_CONTENT.about.cards,
    },
    contact: {
      ...DEFAULT_WEBSITE_CONTENT.contact,
      ...(raw.contact || {}),
      faqs:
        Array.isArray(raw.contact?.faqs) && raw.contact.faqs.length > 0
          ? raw.contact.faqs
          : DEFAULT_WEBSITE_CONTENT.contact.faqs,
    },
  };
}