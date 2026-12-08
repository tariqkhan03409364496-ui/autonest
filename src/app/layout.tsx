import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "AutoNest",
  openGraph: { type: "website", siteName: "AutoNest", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
  // Preview copies of the site must never appear in Google.
  robots: process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" ? { index: false, follow: false } : undefined,
  title: {
    default: "AutoNest | Buy and Sell Cars in Pakistan",
    template: "%s | AutoNest",
  },
  description:
    "AutoNest is Pakistan's marketplace for buying and selling new and used cars, with verified sellers and admin-approved listings.",
};

export const viewport: Viewport = {
  themeColor: "#08142a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
