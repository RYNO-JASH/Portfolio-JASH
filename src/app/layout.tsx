import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { SmoothScrollProvider } from "@/providers/SmoothScrollProvider";
import { OverlayProvider } from "@/providers/OverlayProvider";
import { DoorTransitionProvider } from "@/providers/DoorTransitionProvider";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ThemePullCord } from "@/components/theme/ThemePullCord";
import { BackToTop } from "@/components/ui/BackToTop";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { SITE_CONFIG } from "@/data/siteConfig";
import { getSiteOrigin, isProductionIndexingEnabled } from "@/lib/seo";
import "@/styles/globals.css";

const onest = localFont({
  src: "../../node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-onest",
  display: "swap",
});

const siteOrigin = getSiteOrigin();
const allowIndexing = isProductionIndexingEnabled();

export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: siteOrigin } : {}),
  title: {
    default: SITE_CONFIG.fullIdentity,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.positioning,
  ...(!allowIndexing ? { robots: { index: false, follow: false } } : {}),
  openGraph: {
    title: SITE_CONFIG.fullIdentity,
    description: SITE_CONFIG.positioning,
    type: "website",
  },
};

const themeInitScript = `
(function() {
  try {
    var stored = window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    var mode = stored === "dark" || stored === "light"
      ? stored
      : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.dataset.mode = mode;
    document.documentElement.style.colorScheme = mode;
  } catch (e) {
    document.documentElement.dataset.mode = "light";
  }
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={onest.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <SmoothScrollProvider>
            <DoorTransitionProvider>
              <OverlayProvider>
                <div id="app-shell">
                  <SiteHeader />
                  <ThemePullCord />
                  {children}
                  <BackToTop />
                </div>
              </OverlayProvider>
            </DoorTransitionProvider>
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
