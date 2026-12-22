import { probe } from "./watch.mjs";
import { readFileSync, statSync } from "node:fs";
import { parseEnv } from "node:util";
import { spawnSync } from "node:child_process";
import { lookup } from "node:dns/promises";
import { setTimeout as delay } from "node:timers/promises";
import { validate } from "./server-config.mjs";
import { smoke } from "./smoke.mjs";
const mode = process.argv[2] || "check";
let step = "Sunucu ayar dosyası";
function compose(label, ...args) {
  step = label;
  const result = spawnSync(
    "docker",
    ["compose", "--env-file", ".env.server", "-f", "compose.json", ...args],
    { stdio: "inherit", windowsHide: true },
  );
  if (result.error || result.status !== 0) throw Error();
  console.log("[OK]", label);
}
async function run() {
  if (!["check", "deploy", "verify"].includes(mode)) throw Error();
  const file = ".env.server";
  const env = parseEnv(readFileSync(file, "utf8"));
  const errors = validate(env);
  if (errors.length) {
    console.error("Eksik veya hatalı alanlar", errors.join(", "));
    throw Error();
  }
  step = "Dosya erişimi";
  if (process.platform !== "win32" && statSync(file).mode & 0o077)
    throw Error();
  step = "Çakışan ortam ayarları";
  if (
    Object.keys(env).some(
      (k) => process.env[k] !== undefined && process.env[k] !== env[k],
    )
  )
    throw Error();
  const root = "https://" + env.SP_HOST;
  step = "DNS";
  await lookup(env.SP_HOST);
  console.log("[OK] DNS", root);
  if (mode !== "verify") {
    compose("Docker Compose", "version");
    compose("Yapılandırma", "config", "-q");
    if (mode === "check") return;
    compose("Uygulama imajı", "build", "app");
    const once = ["run", "--rm", "--no-deps", "-T"];
    compose(
      "Caddy",
      ...once,
      "proxy",
      "caddy",
      "validate",
      "--config",
      "/etc/caddy/Caddyfile",
    );
    compose(
      "SMTP",
      ...once,
      "app",
      "node",
      "scripts/preflight.mjs",
      "--verify-mail",
    );
    compose("Kick API", ...once, "app", "node", "scripts/check-kick.mjs");
    compose("PostgreSQL", "up", "-d", "--wait", "--wait-timeout", "180", "db");
    compose(
      "Geçiş öncesi yedek",
      ...once,
      "--entrypoint",
      "sh",
      "backup",
      "/backup.sh",
      "once",
    );
    compose(
      "Uygulama ve yedekleme",
      "up",
      "-d",
      "--wait",
      "--wait-timeout",
      "240",
      "app",
      "backup",
    );
    compose("HTTPS sunucusu", "up", "-d", "--wait", "proxy");
  }
  step = "HTTPS ve kapalı beta doğrulaması";
  for (let n = 0; n < 12; n++) {
    try {
      step = "HTTPS ve kapalı beta doğrulaması";
      await smoke(root);
      step = "Kick ölçüm görevi";
      if ((await probe(root)) !== "ok")
        throw Object.assign(Error(), { code: "HEALTH" });
      console.log("[OK] Kick ölçüm görevi");
      console.log("[OK] HTTPS, beş dil, veritabanı ve kapalı beta", root);
      return;
    } catch (e) {
      if (n === 11 || mode === "verify") {
        console.error(e.code || "HTTPS");
        throw e;
      }
      await delay(5000);
    }
  }
}
run().catch(() => {
  console.error("İşlem durdu ·", step);
  process.exitCode = 1;
});
