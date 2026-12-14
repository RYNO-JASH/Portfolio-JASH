import type { MetadataRoute } from "next";
import { getSiteOrigin, isProductionIndexingEnabled } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  const allowIndexing = isProductionIndexingEnabled();

  if (!allowIndexing || !origin) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dev/"],
      },
    ],
    sitemap: new URL("/sitemap.xml", origin).toString(),
  };
}
