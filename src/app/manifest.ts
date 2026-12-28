import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  const data = {
    id: "/",
    name: "Suraj Studio Mohandra",
    short_name: "Suraj Studio",
    description:
      "Wedding Photography, Client Galleries, AI Selfie Photo Finder, 3D Flipbooks, Photo Frames & Live Order Tracking - Suraj Studio Mohandra.",
    start_url: "/",
    scope: "/",
    lang: "en-IN",
    dir: "ltr",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#090806",
    theme_color: "#d4af37",
    orientation: "portrait-primary",
    prefer_related_applications: false,
    categories: ["photography", "lifestyle", "business"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/icons/screenshot-mobile.png",
        sizes: "540x960",
        type: "image/png",
        form_factor: "narrow",
        label: "Suraj Studio Mohandra Mobile App",
      },
      {
        src: "/icons/screenshot-desktop.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
        label: "Suraj Studio Mohandra Studio Portal",
      },
    ],
    shortcuts: [
      {
        name: "Client Gallery",
        short_name: "Gallery",
        url: "/gallery",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Order Photo Frames",
        short_name: "Frames",
        url: "/order-prints",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Track Album Order",
        short_name: "Track",
        url: "/track",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };

  return data as MetadataRoute.Manifest;
}