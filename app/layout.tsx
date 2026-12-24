import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PlanProvider } from "@/components/plan-provider";
import { RestTimerProvider } from "@/components/rest-timer-provider";
import { SeasonStamp } from "@/components/season-stamp";
import { ServiceWorkerRegistrar } from "@/components/service-worker";
import { SessionProvider } from "@/components/session-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { UnitProvider } from "@/components/unit-provider";
import { getCatalog, getPlans } from "@/lib/catalog-source";
import { splashStartupImages } from "@/lib/splash";
import { DEFAULT_PLAN_ID, PLAN_INIT_SCRIPT } from "@/lib/plans";
import { SITE_NAME, SITE_PAGES } from "@/lib/site";
import { SITE } from "@/lib/site-config";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: SITE.origin,
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_PAGES["/"].description,
  robots: { index: SITE.indexable, follow: SITE.indexable },
  generator: "v0.app",
  icons: {
    // The icon carries its own solid indigo tile, so one set works for both
    // light and dark browser chrome.
    icon: [
      { url: "/icon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-icon.png",
  },
  appleWebApp: {
    // iOS home-screen launch: chrome-less, matching the standalone manifest.
    capable: true,
    title: "Rep Track",
    statusBarStyle: "default",
    startupImage: splashStartupImages(),
  },
  other: { "apple-mobile-web-app-capable": "yes" },
};

// The brand tint for the mobile status bar / installed title bar, per OS
// appearance. It tracks the OS rather than the in-app class — a user forcing
// the theme opposite their OS gets a slightly mismatched tint, accepted for
// staying out of Next's head management. The dark value ≈ the dark
// --background (oklch(0.145 0 0)).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4b50d5" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [plans, catalog] = await Promise.all([getPlans(), getCatalog()]);

  return (
    // suppressHydrationWarning (one level deep) because the init scripts add
    // the "dark" class and rewrite data-plan before hydration, so <html>'s
    // attributes legitimately differ from the server HTML. data-plan is
    // rendered here rather than left to the script so a no-JS or
    // blocked-storage visitor still gets one plan revealed, not none.
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} bg-background`}
      data-plan={DEFAULT_PLAN_ID}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        {/* First in <body>: parser-blocking, so the stored theme applies
            before first paint — no light flash on a dark preference. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Same reasoning for the plan: / renders every plan and CSS reveals
            one, so this must run before paint or the wrong routine flashes. */}
        <script dangerouslySetInnerHTML={{ __html: PLAN_INIT_SCRIPT }} />
        <ThemeProvider>
          {/* UnitProvider wraps SessionProvider: the undo toast it renders
              formats weights, so it needs the unit context. */}
          <UnitProvider>
            <SessionProvider>
              <RestTimerProvider>
                {/* Innermost on purpose: React applies this provider's
                    hydrated flag in the same re-render that delivers
                    SessionProvider's loaded sessions, so the inactive plan's
                    panels — which PlanPanels drops in that very render — never
                    render against a loaded session list. */}
                <PlanProvider plans={plans} catalog={catalog}>
                  {children}
                </PlanProvider>
              </RestTimerProvider>
            </SessionProvider>
          </UnitProvider>
        </ThemeProvider>
        {/* Site footer on every page. Emoji are decorative for assistive
            tech; the sr-only words make it read "Made with love and AI for
            humans". */}
        <footer className="mx-auto w-full max-w-5xl px-4 pb-8 text-center text-xs text-muted-foreground sm:px-6">
          Made with{" "}
          <span aria-hidden="true" data-season-hide="halloween thanksgiving christmas">
            ❤️
          </span>
          <span aria-hidden="true" data-season-only="halloween">
            🎃
          </span>
          <span aria-hidden="true" data-season-only="thanksgiving">
            🦃
          </span>
          <span aria-hidden="true" data-season-only="christmas">
            🎁
          </span>
          <span className="sr-only">love</span> and <span aria-hidden="true">🤖</span>
          <span className="sr-only">AI</span> for <span aria-hidden="true">👥</span>
          <span className="sr-only">humans</span>
        </footer>
        <SeasonStamp />
        <ServiceWorkerRegistrar />
        {/* Dev-safe unconditionally: @vercel/analytics runs in debug mode
            outside production and sends nothing. */}
        <Analytics />
      </body>
    </html>
  );
}
