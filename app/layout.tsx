import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://edouardcherry.com"),
  title: "Hong Kong et Japon 2026 — itinéraire jour par jour",
  description:
    "Un programme détaillé pour deux voyageurs, de Bruxelles à Hong Kong puis au Japon, du 3 au 25 août 2026.",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    title: "Hong Kong et Japon 2026 — itinéraire jour par jour",
    description:
      "23 jours, 2 voyageurs : itinéraire quotidien, vols confirmés, étapes, repas et conseils pratiques.",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hong Kong et Japon 2026 — itinéraire jour par jour",
    description:
      "23 jours, 2 voyageurs : itinéraire quotidien, vols confirmés, étapes, repas et conseils pratiques.",
    images: ["/og.png"],
  },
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
