import type { Metadata, MetadataRoute, ResolvingMetadata } from "next";

export const SITE_NAME = "Rep Track";
export const DEFAULT_SITE_URL = "https://rep-track-ten.vercel.app";

export type SiteConfig = {
  origin: URL;
  indexable: boolean;
};

export const SITE_PATHS = [
  "/",
  "/history",
  "/stats",
  "/records",
  "/compare",
  "/settings",
  "/planner",
] as const;

export type SitePath = (typeof SITE_PATHS)[number];

type SitePage = {
  title: string;
  description: string;
  indexable: boolean;
};

// Every page except the plan server-renders an empty state (all training data
// lives in the visitor's localStorage), so only "/" has anything to index.
export const SITE_PAGES: Record<SitePath, SitePage> = {
  "/": {
    title: "Rep Track — Weekly Training Plan & Workout Log",
    description:
      "Follow a weekly training plan and log every set with its weight and reps. Each set shows what you lifted last time, so you can chase progressive overload.",
    indexable: true,
  },
  "/history": {
    title: "Session History",
    description:
      "Every training day you've logged, most recent first, with the sets you hit for each exercise. Edit or delete sessions, and export or restore a backup.",
    indexable: false,
  },
  "/stats": {
    title: "Statistics",
    description:
      "How your training stacks up across sessions and exercises: volume and reps per session, per-exercise and per-muscle totals, and estimated 1RM trends.",
    indexable: false,
  },
  "/records": {
    title: "Personal Records",
    description:
      "The heaviest set you've actually lifted for each exercise across your whole history, ready to share with a training partner.",
    indexable: false,
  },
  "/compare": {
    title: "Compare",
    description:
      "See how you stack up against a training partner: import a backup they exported from Rep Track and compare records and volume. It stays on this device.",
    indexable: false,
  },
  "/settings": {
    title: "Settings",
    description:
      "Choose your training plan, light or dark theme, kg or lb units, and rest-timer length. Everything is stored locally in your browser on this device.",
    indexable: false,
  },
  "/planner": {
    title: "Planner",
    description:
      "Build your own training plans from the WWWorkout exercise catalogue: add training days, pick exercises, and set the sets and reps for each one.",
    indexable: false,
  },
};

const LLMS_SUMMARY =
  "Rep Track is a workout tracker for a weekly training plan: log each set's weight and reps, see what you lifted last time, and follow your volume, stats and personal records.";

const LLMS_DETAILS =
  "It runs entirely in the browser. Training data is stored in the device's localStorage: there is no account, no server-side storage and no public API, so every page except the plan shows only the visiting device's own data.";

export const AI_TRAINING_CRAWLERS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export const AI_SEARCH_CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
];

export function parseSiteConfig(env: Readonly<Record<string, string | undefined>>): SiteConfig {
  return {
    origin: parseSiteUrl(env.SITE_URL ?? DEFAULT_SITE_URL),
    indexable: parseIndexable(env.SITE_INDEXABLE),
  };
}

function parseSiteUrl(raw: string): URL {
  const url = URL.canParse(raw) ? new URL(raw) : null;
  if (url === null || url.protocol !== "https:" || url.href !== `${url.origin}/`)
    throw new Error(`SITE_URL must be a bare https origin like ${DEFAULT_SITE_URL}`);
  return url;
}

function parseIndexable(raw: string | undefined): boolean {
  if (raw === undefined || raw === "true") return true;
  if (raw === "false") return false;
  throw new Error(`SITE_INDEXABLE must be "true" or "false", got "${raw}"`);
}

// Matches how Next renders alternates.canonical and og:url: the root carries no trailing slash.
export function canonicalUrl(path: SitePath, origin: URL): string {
  return path === "/" ? origin.origin : new URL(path, origin).href;
}

export function pageMetadata(path: SitePath): Metadata {
  const { title, description, indexable } = SITE_PAGES[path];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title,
      description,
    },
    twitter: { card: "summary_large_image" },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
  };
}

// A page's own openGraph replaces the layout's wholesale, dropping the root opengraph-image.
export function generatePageMetadata(path: SitePath) {
  return async (_props: unknown, parent: ResolvingMetadata): Promise<Metadata> => {
    const metadata = pageMetadata(path);
    const { openGraph } = await parent;
    return { ...metadata, openGraph: { ...metadata.openGraph, images: openGraph?.images } };
  };
}

export function siteRobots(origin: URL): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" },
      { userAgent: AI_SEARCH_CRAWLERS, allow: "/" },
    ],
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}

export function siteSitemap({ origin, indexable }: SiteConfig): MetadataRoute.Sitemap {
  if (!indexable) return [];
  return SITE_PATHS.filter((path) => SITE_PAGES[path].indexable).map((path) => ({
    url: canonicalUrl(path, origin),
  }));
}

export function siteLlmsTxt(origin: URL): string {
  const link = (path: SitePath) =>
    `- [${SITE_PAGES[path].title}](${canonicalUrl(path, origin)}): ${SITE_PAGES[path].description}`;
  const primary = SITE_PATHS.filter((path) => SITE_PAGES[path].indexable);
  const deviceLocal = SITE_PATHS.filter((path) => !SITE_PAGES[path].indexable);

  return [
    `# ${SITE_NAME}`,
    "",
    `> ${LLMS_SUMMARY}`,
    "",
    LLMS_DETAILS,
    "",
    "## App",
    "",
    ...primary.map(link),
    "",
    "## Optional",
    "",
    ...deviceLocal.map(link),
    "",
  ].join("\n");
}

// For an inline <script>: "<" is escaped so no value can close the tag.
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function homeJsonLd(origin: URL): string {
  const homeUrl = canonicalUrl("/", origin);
  const websiteId = `${homeUrl}#website`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        url: homeUrl,
        inLanguage: "en",
      },
      {
        "@type": "WebApplication",
        "@id": `${homeUrl}#app`,
        name: SITE_NAME,
        url: homeUrl,
        description: SITE_PAGES["/"].description,
        applicationCategory: "HealthApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isPartOf: { "@id": websiteId },
      },
    ],
  };
  return serializeJsonLd(graph);
}
