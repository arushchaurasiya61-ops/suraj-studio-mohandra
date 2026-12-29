import InteractionMotionGuard from "../components/InteractionMotionGuard";
import KeyboardFocusGuard from "../components/KeyboardFocusGuard";
import { CustomerAccountBar } from "@/components/CustomerAccountBar";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { PublicLayoutChrome } from "@/components/PublicLayoutChrome";
import {
  SecretAdminFloatingButton,
  SecretAdminTapArea,
} from "@/components/SecretAdminUnlock";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { WhatsAppButton } from "@/components/WhatsAppButton";

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://suraj-studio-mohandra.vercel.app";
const defaultTitle =
  "Suraj Studio Mohandra \u2014 Wedding Photography & Cinematic Films";
const defaultDescription =
  "Wedding photography, pre-wedding shoots, cinematic films, drone coverage and client galleries in Mohandra, Madhya Pradesh.";

export const viewport: Viewport = {
  themeColor: "#d4af37",
};

export const metadata: Metadata = {
  appleWebApp: {
    capable: true,
    title: "Suraj Studio",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | Suraj Studio Mohandra",
  },
  description: defaultDescription,
  keywords: [
    "wedding photographer Mohandra",
    "wedding photography Madhya Pradesh",
    "pre-wedding shoot Mohandra",
    "candid wedding photography",
    "cinematic wedding films",
    "wedding album design",
    "Suraj Studio Mohandra",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: defaultTitle,
    description: "Capturing Moments. Creating Memories. " + defaultDescription,
    type: "website",
    url: siteUrl,
    siteName: "Suraj Studio Mohandra",
    locale: "en_IN",
    images: [
      {
        url: "/images/home/hero-main.jpeg",
        alt: "Suraj Studio Mohandra - wedding photography and cinematic films",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/images/home/hero-main.jpeg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Suraj Studio Mohandra",
  description: defaultDescription,
  url: siteUrl,
  image: `${siteUrl}/images/home/hero-main.jpeg`,
  telephone: ["+919752579532", "+919131590791"],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Mohandra",
    addressRegion: "Madhya Pradesh",
    addressCountry: "IN",
  },
  areaServed: "Madhya Pradesh, India",
  sameAs: [
    "https://instagram.com/suraj_studio__01",
    "https://instagram.com/suraj_designes",
    "https://www.facebook.com/share/1JjgtnKTtz/",
  ],
  priceRange: "Enquire for pricing",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <PublicLayoutChrome
          header={<Navbar />}
          footer={
            <>
              <WhatsAppButton />
              <footer className="footer">
                <div className="container">
                  <SecretAdminTapArea>
                    <div className="logo">
                      SURAJ <b>STUDIO</b> MOHANDRA
                    </div>
                    <p className="muted">
                      Mohandra, Madhya Pradesh {"\u2022"} 9752579532 {"\u2022"} 9131590791
                    </p>
                    <small className="muted">
                      {"\u00A9"} 2026 Suraj Studio Mohandra. All Rights Reserved.
                    </small>
                  </SecretAdminTapArea>
                </div>
              </footer>
            </>
          }
        >
          {children}
        </PublicLayoutChrome>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <PwaInstallPrompt />
        <SecretAdminFloatingButton />
        <CustomerAccountBar />
        <script dangerouslySetInnerHTML={{ __html: "if(\"serviceWorker\" in navigator){navigator.serviceWorker.register(\"/sw.js\",{scope:\"/\"}).catch(function(){});}" }} />
              <KeyboardFocusGuard />
              <InteractionMotionGuard />
      </body>
    </html>
  );
}