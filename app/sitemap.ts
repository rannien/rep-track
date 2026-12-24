import type { MetadataRoute } from "next";
import { siteSitemap } from "@/lib/site";
import { SITE } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return siteSitemap(SITE);
}
