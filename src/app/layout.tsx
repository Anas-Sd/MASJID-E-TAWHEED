import type { Metadata, Viewport } from "next";
import {
  Amiri,
  Cinzel,
  Noto_Naskh_Arabic,
  Noto_Sans_Telugu,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-sans",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display",
});

const arabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["500", "600", "700"],
  variable: "--font-arabic",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["700"],
  variable: "--font-bismillah",
});

const telugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-telugu",
});

export const metadata: Metadata = {
  title: "Masjid-e-Tawheed (Ahle Hadees) — Namaz Timings",
  description:
    "Daily Namaz & Jumah timings for Masjid-e-Tawheed (Ahle Hadees), Labbipet, Vijayawada - 10.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/pwa-icon/192", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Masjid-e-Tawheed",
  },
};

export const viewport: Viewport = {
  themeColor: "#07422b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${cinzel.variable} ${arabic.variable} ${amiri.variable} ${telugu.variable}`}
    >
      <body className="bg-[#052e1e] text-[#11241a] antialiased selection:bg-[#d4af37]/30">
        {children}
      </body>
    </html>
  );
}
