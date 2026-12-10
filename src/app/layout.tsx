import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://play-lost-signal.vercel.app"),
  title: "LOST SIGNAL | Intergalactic Worlds Expo 2026",
  description:
    "Group Pavilion showcasing 4 speculative extraterrestrial civilizations at the Intergalactic Worlds Expo, Hyper Island Campus, Week 51, 2026.",
  openGraph: {
    title: "LOST SIGNAL | Intergalactic Worlds Expo 2026",
    description:
      "Group Pavilion showcasing 4 speculative extraterrestrial civilizations at the Intergalactic Worlds Expo, Hyper Island Campus, Week 51, 2026.",
    url: "https://play-lost-signal.vercel.app",
    siteName: "LOST SIGNAL",
    type: "website",
    images: [
      {
        url: "/assets/og-image.webp",
        alt: "LOST SIGNAL — Chapter 1: Landing",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LOST SIGNAL | Intergalactic Worlds Expo 2026",
    description:
      "Group Pavilion showcasing 4 speculative extraterrestrial civilizations at the Intergalactic Worlds Expo, Hyper Island Campus, Week 51, 2026.",
    images: ["/assets/og-image.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-black select-none overflow-hidden">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
