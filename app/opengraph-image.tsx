import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SPLASH_BACKGROUND } from "@/lib/splash";
import { SITE_NAME } from "@/lib/site";

export const alt = "Rep Track — log every set and see what you lifted last time";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Hand-synced counterparts: --foreground and --muted-foreground (light) in app/globals.css.
const FOREGROUND = "#15110d";
const MUTED_FOREGROUND = "#6d6863";

export default async function OpengraphImage() {
  const icon = await readFile(join(process.cwd(), "public", "icon.svg"));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 36,
        backgroundColor: SPLASH_BACKGROUND.light,
      }}
    >
      {/* oxlint-disable-next-line next/no-img-element -- Satori renders a plain <img>, not next/image */}
      <img
        src={`data:image/svg+xml;base64,${icon.toString("base64")}`}
        width={200}
        height={200}
        alt=""
      />
      <div style={{ fontSize: 96, color: FOREGROUND }}>{SITE_NAME}</div>
      <div style={{ fontSize: 40, color: MUTED_FOREGROUND }}>
        Log every set. See what you lifted last time.
      </div>
    </div>,
    size,
  );
}
