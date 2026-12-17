import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Masjid-e-Tawheed Namaz Timings",
    short_name: "Masjid-e-Tawheed",
    description:
      "Daily Namaz & Jumah timings for Masjid-e-Tawheed (Ahle Hadees), Labbipet, Vijayawada - 10.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#053321",
    theme_color: "#07422b",
    icons: [
      {
        src: "/pwa-icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
