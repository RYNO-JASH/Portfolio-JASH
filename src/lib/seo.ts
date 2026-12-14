import type { Metadata } from "next";
import type { DisciplineSlug } from "@/data/doors";
import { getRoomSpec } from "@/data/rooms";
import { SITE_CONFIG } from "@/data/siteConfig";

/**
 * Validates NEXT_PUBLIC_SITE_URL as a clean HTTP/HTTPS origin without credentials,
 * path, query, fragment, or local/preview hostnames.
 */
export function getSiteOrigin(): URL | undefined {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined;
    }
    if (parsed.username || parsed.password) {
      return undefined;
    }
    if ((parsed.pathname !== "/" && parsed.pathname !== "") || parsed.search || parsed.hash) {
      return undefined;
    }
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname.endsWith(".local")
    ) {
      return undefined;
    }
    return new URL(parsed.origin);
  } catch {
    return undefined;
  }
}

/**
 * Preview deployments remain non-indexable even when NEXT_PUBLIC_SITE_URL is set.
 */
export function isProductionIndexingEnabled(): boolean {
  const vercelEnv =
    process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV;
  if (vercelEnv === "preview" || vercelEnv === "development") {
    return false;
  }
  return Boolean(getSiteOrigin());
}

export const INDEXABLE_ROUTES = [
  "/home",
  "/ai-ml",
  "/full-stack",
  "/automation-systems",
  "/hardware-engineering",
  "/experimental-lab",
] as const;

export function buildRoomMetadata(slug: DisciplineSlug): Metadata {
  const spec = getRoomSpec(slug);
  const title = `${spec.door.title} — ${spec.studioName}`;
  const description = spec.heroTagline;
  const origin = getSiteOrigin();
  const canonical = origin ? new URL(spec.door.slug, origin).toString() : undefined;

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      type: "website",
      ...(canonical ? { url: canonical } : {}),
    },
  };
}
