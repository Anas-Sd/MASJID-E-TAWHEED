import type { Metadata, Viewport } from "next";
import "./globals.css";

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cinzel:wght@700;800&family=Noto+Naskh+Arabic:wght@500;600;700&family=Noto+Sans+Telugu:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__mtInstallPrompt=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__mtInstallPrompt=e;});window.addEventListener("appinstalled",function(){window.__mtInstallPrompt=null;});`,
          }}
        />
      </head>
      <body className="bg-[#052e1e] text-[#11241a] antialiased selection:bg-[#d4af37]/30">
        {children}
      </body>
    </html>
  );
}
