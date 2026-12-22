import test from "node:test";
import assert from "node:assert/strict";
import { smoke } from "../scripts/smoke.mjs";
test("Release verification fails on unhealthy database, wrong locale, missing private beta headers or open callback", async () => {
  for (const fault of ["", "db", "locale", "robots", "header", "callback"]) {
    const run = () =>
      smoke("https://sp.example.test", async (url, opts) => {
        const u = String(url);
        if (u.endsWith("/api/health"))
          return Response.json(
            { ready: fault !== "db", service: "StreamersPoint" },
            { headers: { "cache-control": "no-store" } },
          );
        if (u.endsWith("/robots.txt"))
          return new Response(
            fault === "robots" ? "Disallow: /hub" : "Disallow: /",
          );
        if (u.endsWith("/api/kick"))
          return new Response(null, {
            status: fault === "callback" ? 200 : 403,
          });
        const lang =
          fault === "locale"
            ? "en"
            : new Headers(opts?.headers).get("cookie")?.slice(5);
        return new Response('<html lang="' + lang + '">StreamersPoint</html>', {
          headers: {
            "x-robots-tag": "noindex",
            "strict-transport-security":
              fault === "header" ? "" : "max-age=86400",
          },
        });
      });
    if (fault) await assert.rejects(run);
    else await run();
  }
});
