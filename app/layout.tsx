import type { Metadata, Viewport } from "next";
import "@fontsource/archivo/500.css";
import "@fontsource/archivo/700.css";
import "@fontsource/archivo/800.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mon suivi forme",
  description: "Sport, nutrition et sommeil, synchronisés depuis Garmin et Strava.",
  appleWebApp: { capable: true, title: "Ma forme", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0f3d3e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
