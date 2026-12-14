import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import { Hero } from "@/components/hero/Hero";
import { DisciplineDoors } from "@/components/doors/DisciplineDoors";
import { JourneyTimeline } from "@/components/journey/JourneyTimeline";
import { SITE_CONFIG } from "@/data/siteConfig";
import { getSiteOrigin } from "@/lib/seo";

const origin = getSiteOrigin();

export const metadata: Metadata = {
  title: { absolute: SITE_CONFIG.fullIdentity },
  description: SITE_CONFIG.positioning,
  ...(origin ? { alternates: { canonical: new URL("/home", origin).toString() } } : {}),
  openGraph: {
    title: SITE_CONFIG.fullIdentity,
    description: SITE_CONFIG.positioning,
    type: "website",
    ...(origin ? { url: new URL("/home", origin).toString() } : {}),
  },
};
import { SiteFooter } from "@/components/contact/SiteFooter";

export default function HomePage() {
  const hasPortraitAsset = fs.existsSync(
    path.join(process.cwd(), "public", "images", "portrait", "hero-portrait.webp"),
  );

  return (
    <>
      <main>
        <Hero hasPortraitAsset={hasPortraitAsset} />
        <DisciplineDoors />
        <JourneyTimeline />
      </main>
      <SiteFooter />
    </>
  );
}
