import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Robotaxi thesis lab",
  description: "Browser-based Monte Carlo model for the Tesla Robotaxi thesis.",
  icons: { icon: "/uncertainty-mark.svg" },
};

// Let the sticky mobile Run bar respect device safe-area insets.
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" as="image" href="/robotaxi-outline.svg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
