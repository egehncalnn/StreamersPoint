export const dynamic = "force-dynamic";
import { privateBeta } from "@/lib/pilot";
export default function sitemap() {
  return privateBeta()
    ? []
    : [
        "/",
        "/marketplace",
        "/kick",
        "/demo",
        "/help",
        ...["en", "tr", "de", "es", "pt"].map((l) => "/company?lang=" + l),
      ].map((path) => ({
        url: new URL(
          path,
          process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000",
        ).href,
      }));
}
