import { parseSiteConfig } from "./site";

// Resolved at module load so a malformed SITE_URL or SITE_INDEXABLE fails the build, not a request.
export const SITE = parseSiteConfig(process.env);
