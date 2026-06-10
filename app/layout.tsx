import type { Metadata, Viewport } from "next";
import { Fraunces, Karla } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  axes: ["SOFT", "WONK", "opsz"],
});

const karla = Karla({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "ParkFinder Canada — Find your next green escape",
  description:
    "Discover national parks, provincial parks, playgrounds, and picnic spots across Ontario on a live map powered by OpenStreetMap.",
};

export const viewport: Viewport = {
  themeColor: "#16301F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${karla.variable}`}>
      <body className="font-body bg-cream text-forest antialiased">
        {children}
      </body>
    </html>
  );
}
