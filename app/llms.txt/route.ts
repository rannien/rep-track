import { siteLlmsTxt } from "@/lib/site";
import { SITE } from "@/lib/site-config";

export const dynamic = "force-static";

export function GET() {
  return new Response(siteLlmsTxt(SITE.origin), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
