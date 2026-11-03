import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Robotaxi thesis lab",
  description: "Browser-based Monte Carlo model for the Tesla Robotaxi thesis.",
  icons: { icon: "/uncertainty-mark.svg" },
};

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
