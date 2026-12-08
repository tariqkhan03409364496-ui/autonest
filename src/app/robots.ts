import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  // Only the real website is open to search engines, never preview copies.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/admin", "/checkout", "/api/", "/auth/", "/login", "/register", "/forgot-password", "/reset-password", "/compare"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
