import type { ResolvingMetadata } from "next";
import { describe, expect, it } from "vitest";
import {
  AI_SEARCH_CRAWLERS,
  AI_TRAINING_CRAWLERS,
  DEFAULT_SITE_URL,
  SITE_NAME,
  SITE_PAGES,
  SITE_PATHS,
  canonicalUrl,
  generatePageMetadata,
  homeJsonLd,
  pageMetadata,
  parseSiteConfig,
  serializeJsonLd,
  siteLlmsTxt,
  siteRobots,
  siteSitemap,
  type SitePath,
} from "./site";

const ORIGIN = new URL("https://example.com");
const INDEXABLE_PATHS = SITE_PATHS.filter((path) => SITE_PAGES[path].indexable);
const NON_INDEXABLE_PATHS = SITE_PATHS.filter((path) => !SITE_PAGES[path].indexable);

describe("parseSiteConfig", () => {
  it("defaults to the default origin and indexable", () => {
    const config = parseSiteConfig({});

    expect(config.origin.origin).toBe(DEFAULT_SITE_URL);
    expect(config.indexable).toBe(true);
  });

  it.each(["https://example.com", "https://example.com/"])("accepts the bare origin %s", (raw) => {
    const config = parseSiteConfig({ SITE_URL: raw });

    expect(config.origin.origin).toBe("https://example.com");
  });

  it.each([
    ["http scheme", "http://example.com"],
    ["a path", "https://example.com/app"],
    ["a query", "https://example.com/?a=1"],
    ["a hash", "https://example.com/#top"],
    ["userinfo", "https://user:pw@example.com"],
    ["an unparseable string", "not a url"],
    ["an empty string", ""],
  ])("rejects SITE_URL with %s, naming the variable", (_label, raw) => {
    expect(() => parseSiteConfig({ SITE_URL: raw })).toThrow(/SITE_URL/);
  });

  it.each([
    ["true", true],
    ["false", false],
  ])("maps SITE_INDEXABLE %s to %s", (raw, expected) => {
    expect(parseSiteConfig({ SITE_INDEXABLE: raw }).indexable).toBe(expected);
  });

  it.each(["yes", "FALSE", ""])("rejects SITE_INDEXABLE %j, naming the variable", (raw) => {
    expect(() => parseSiteConfig({ SITE_INDEXABLE: raw })).toThrow(/SITE_INDEXABLE/);
  });
});

// A stub of Next's resolving parent: only the awaited openGraph is read.
const parentWith = (resolved: object) => Promise.resolve(resolved) as unknown as ResolvingMetadata;

describe("pageMetadata", () => {
  it.each(SITE_PATHS)(
    "describes %s with its own title, canonical, open graph and twitter card",
    (path) => {
      const { title, description } = SITE_PAGES[path];

      const metadata = pageMetadata(path);

      expect(metadata.title).toBe(title);
      expect(metadata.description).toBe(description);
      expect(metadata.alternates?.canonical).toBe(path);
      expect(metadata.openGraph).toEqual({
        type: "website",
        siteName: SITE_NAME,
        locale: "en_US",
        url: path,
        title,
        description,
      });
      expect(metadata.twitter).toEqual({ card: "summary_large_image" });
    },
  );

  it.each(NON_INDEXABLE_PATHS)("marks %s noindex but followable", (path) => {
    expect(pageMetadata(path).robots).toEqual({ index: false, follow: true });
  });

  it.each(INDEXABLE_PATHS)("leaves robots to the layout on %s", (path) => {
    expect("robots" in pageMetadata(path)).toBe(false);
  });
});

describe("generatePageMetadata", () => {
  it("keeps the page metadata and inherits the parent's open graph images", async () => {
    const images = [{ url: "/opengraph-image" }];

    const metadata = await generatePageMetadata("/history")(
      {},
      parentWith({ openGraph: { images } }),
    );

    expect(metadata).toEqual({
      ...pageMetadata("/history"),
      openGraph: { ...pageMetadata("/history").openGraph, images },
    });
  });

  it("yields undefined images when the parent has no open graph", async () => {
    const metadata = await generatePageMetadata("/stats")({}, parentWith({}));

    expect(metadata.openGraph).toMatchObject({ title: SITE_PAGES["/stats"].title });
    expect(metadata.openGraph?.images).toBeUndefined();
  });
});

describe("canonicalUrl", () => {
  it("drops the trailing slash for the root", () => {
    expect(canonicalUrl("/", ORIGIN)).toBe("https://example.com");
  });

  it("builds an absolute URL for other paths", () => {
    expect(canonicalUrl("/history", ORIGIN)).toBe("https://example.com/history");
  });
});

describe("siteSitemap", () => {
  const config = { origin: ORIGIN, indexable: true };

  it("lists exactly the indexable pages as canonical URLs", () => {
    const sitemap = siteSitemap(config);

    expect(sitemap).toEqual(INDEXABLE_PATHS.map((path) => ({ url: canonicalUrl(path, ORIGIN) })));
    expect(sitemap.length).toBeGreaterThan(0);
  });

  it("omits every non-indexable page", () => {
    const urls = siteSitemap(config).map((entry) => entry.url);

    for (const path of NON_INDEXABLE_PATHS) {
      expect(urls).not.toContain(canonicalUrl(path, ORIGIN));
    }
  });

  it("is empty when the site is not indexable", () => {
    const sitemap = siteSitemap({ origin: ORIGIN, indexable: false });

    expect(sitemap).toEqual([]);
  });
});

describe("siteRobots", () => {
  const robots = siteRobots(ORIGIN);
  const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];

  const agentsWhere = (matches: (rule: (typeof rules)[number]) => boolean) =>
    rules.filter(matches).flatMap((rule) => rule.userAgent);

  it("blocks every AI training crawler from the whole site", () => {
    const blocked = agentsWhere((rule) => rule.disallow === "/");

    expect(blocked).toEqual(AI_TRAINING_CRAWLERS);
  });

  it("allows search engines and every AI search crawler", () => {
    const allowed = agentsWhere((rule) => rule.allow === "/");

    expect(allowed).toEqual(["*", ...AI_SEARCH_CRAWLERS]);
  });

  it("never blocks a page from the general or AI search crawlers", () => {
    const blocked = agentsWhere((rule) => rule.disallow !== undefined);

    expect(blocked).not.toContain("*");
    for (const crawler of AI_SEARCH_CRAWLERS) {
      expect(blocked).not.toContain(crawler);
    }
  });

  it("points at the absolute sitemap URL", () => {
    expect(robots.sitemap).toBe("https://example.com/sitemap.xml");
  });
});

describe("siteLlmsTxt", () => {
  const text = siteLlmsTxt(ORIGIN);
  const lines = text.split("\n");
  const linkLine = (path: SitePath) =>
    `- [${SITE_PAGES[path].title}](${canonicalUrl(path, ORIGIN)}): ${SITE_PAGES[path].description}`;

  it("opens with the site heading and a summary quote", () => {
    expect(lines[0]).toBe("# Rep Track");
    expect(lines.some((line) => line.startsWith("> "))).toBe(true);
  });

  it("lists indexable pages under App and the rest under Optional", () => {
    const appAt = lines.indexOf("## App");
    const optionalAt = lines.indexOf("## Optional");

    expect(appAt).toBeGreaterThan(-1);
    expect(optionalAt).toBeGreaterThan(appAt);
    expect(lines.slice(appAt, optionalAt).filter((line) => line.startsWith("- "))).toEqual(
      INDEXABLE_PATHS.map(linkLine),
    );
    expect(lines.slice(optionalAt).filter((line) => line.startsWith("- "))).toEqual(
      NON_INDEXABLE_PATHS.map(linkLine),
    );
  });

  it("mentions every page exactly once with an absolute URL on the given origin", () => {
    const links = lines.filter((line) => line.startsWith("- ["));

    expect(links).toHaveLength(SITE_PATHS.length);
    for (const path of SITE_PATHS) {
      expect(links.filter((line) => line === linkLine(path))).toHaveLength(1);
    }
    for (const [, url] of text.matchAll(/\]\((.*?)\)/g)) {
      expect(url.startsWith("https://example.com")).toBe(true);
    }
  });
});

describe("homeJsonLd", () => {
  const json = homeJsonLd(ORIGIN);
  // JSON.parse returns any; the shape is asserted by the tests below.
  const graph = JSON.parse(json)["@graph"] as Record<string, unknown>[];
  const website = graph.find((node) => node["@type"] === "WebSite");
  const app = graph.find((node) => node["@type"] === "WebApplication");

  it("contains a WebSite and a WebApplication with distinct ids", () => {
    expect(website).toBeDefined();
    expect(app).toBeDefined();
    expect(website?.["@id"]).not.toBe(app?.["@id"]);
  });

  it("links the application to the website", () => {
    expect(app?.isPartOf).toEqual({ "@id": website?.["@id"] });
  });

  it("uses the canonical root URL", () => {
    expect(website?.url).toBe("https://example.com");
    expect(app?.url).toBe("https://example.com");
    expect(website?.["@id"]).toBe("https://example.com#website");
  });
});

describe("serializeJsonLd", () => {
  const hostile = { name: "</script><script>alert(1)</script>" };

  it("leaves no '<' that could close the inline script", () => {
    const serialized = serializeJsonLd(hostile);

    expect(serialized).not.toContain("<");
  });

  it("still parses back to the original value", () => {
    const serialized = serializeJsonLd(hostile);

    expect(JSON.parse(serialized)).toEqual(hostile);
  });
});
