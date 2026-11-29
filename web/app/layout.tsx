import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { SwRegister } from "@/components/sw-register";
import "./globals.css";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });

// Neutral title on every page: no sensitive information in tab titles (MASTER_PROMPT §11).
export const metadata: Metadata = {
  title: "SAPA Remaja",
  description: "Refleksi kesejahteraan remaja dan dukungan dari guru BK & Puskesmas. Bukan diagnosis.",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/brand/sapa-icon-32.png", sizes: "32x32" }, { url: "/brand/sapa-icon-192.png", sizes: "192x192" }], apple: "/brand/sapa-icon-180.png" },
};

export const viewport: Viewport = { themeColor: "#f3f0ff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${outfit.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-white focus:p-3">
          Lewati ke konten
        </a>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
