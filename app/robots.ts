import type { MetadataRoute } from "next";
import { siteRobots } from "@/lib/site";
import { SITE } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return siteRobots(SITE.origin);
}
