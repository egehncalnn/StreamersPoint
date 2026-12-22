export async function smoke(root, request = fetch) {
  function check(value, code) {
    if (!value) throw Object.assign(Error(code), { code });
  }
  check(new URL(root).origin === root && root.startsWith("https://"), "HTTPS");
  const get = (path, headers = {}) =>
    request(root + path, {
      headers,
      signal: AbortSignal.timeout(12000),
      redirect: "manual",
    });
  const health = await get("/api/health");
  check(
    health.ok && health.headers.get("cache-control")?.includes("no-store"),
    "HEALTH",
  );
  const data = await health.json();
  check(data.service === "StreamersPoint" && data.ready === true, "DB");
  const robots = await get("/robots.txt");
  check(
    robots.ok && /^Disallow:\s*\/\s*$/im.test(await robots.text()),
    "ROBOTS",
  );
  for (const lang of ["en", "tr", "de", "es", "pt"]) {
    const r = await get("/", { cookie: "lang=" + lang });
    check(
      r.ok &&
        r.headers.get("strict-transport-security") &&
        r.headers.get("x-robots-tag")?.includes("noindex"),
      "HEADERS",
    );
    const body = await r.text();
    check(
      body.includes('<html lang="' + lang + '"') &&
        body.includes("StreamersPoint") &&
        !body.includes("data-dgst="),
      "LANG_" + lang,
    );
  }
  const guard = await get("/api/kick");
  check(guard.status === 403, "KICK_GUARD");
}
