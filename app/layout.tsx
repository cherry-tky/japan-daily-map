import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Japan Daily Map",
  description: "A detailed day-by-day Japan itinerary.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
