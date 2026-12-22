export const dynamic = "force-dynamic";
import { privateBeta } from "@/lib/pilot";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: privateBeta()
        ? "/"
        : [
            "/api/",
            "/hub",
            "/workspace",
            "/security",
            "/access",
            "/onboarding",
            "/creator/",
            "/brand/",
          ],
    },
    sitemap: privateBeta()
      ? undefined
      : new URL(
          "/sitemap.xml",
          process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000",
        ).href,
  };
}
