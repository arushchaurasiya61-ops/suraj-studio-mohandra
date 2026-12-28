import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Suraj Studio Mohandra",
    short_name: "Suraj Studio",
    description:
      "Wedding Photography, Client Galleries, AI Selfie Photo Finder, 3D Flipbooks, Photo Frames & Live Order Tracking — Suraj Studio Mohandra.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#090806",
    theme_color: "#d4af37",
    orientation: "portrait",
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
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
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
      {
        name: "Studio Admin",
        short_name: "Admin",
        url: "/admin",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}