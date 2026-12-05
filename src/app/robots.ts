import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/reports",
          "/landing-a",
          "/landing-b",
          "/checkout",
          "/blog",
          "/privacy",
          "/terms",
          "/refund",
          "/contact",
          "/disclaimer",
        ],
        disallow: ["/api/", "/dashboard/admin", "/auth/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
