import type { MetadataRoute } from "next";
import {
  INDEXABLE_ROUTES,
  getSiteOrigin,
  isProductionIndexingEnabled,
} from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();
  if (!isProductionIndexingEnabled() || !origin) return [];

  return INDEXABLE_ROUTES.map((route) => ({
    url: new URL(route, origin).toString(),
    changeFrequency: "monthly",
    priority: route === "/home" ? 1.0 : 0.8,
  }));
}
