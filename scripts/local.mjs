import fs from "node:fs";
import { spawnSync, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
const dir = ".local",
  url = "http://127.0.0.1:3000",
  action = process.argv[2] || "start";
fs.mkdirSync(dir, { recursive: true });
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "");
function fingerprint() {
  const h = createHash("sha256");
  function visit(f) {
    const st = fs.statSync(f);
    if (st.isDirectory())
      for (const n of fs.readdirSync(f).sort()) visit(f + "/" + n);
    else h.update(f).update(fs.readFileSync(f));
  }
  for (const f of [
    "src",
    "public",
    "migrations",
    "package.json",
    "package-lock.json",
    "next.config.mjs",
    "tsconfig.json",
    ".env.local",
  ])
    if (fs.existsSync(f)) visit(f);
  return h.digest("hex");
}
async function occupied() {
  const server = createServer();
  return new Promise((r) => {
    server.once("error", () => r(true));
    server.listen(3000, "127.0.0.1", () => server.close(() => r(false)));
  });
}
async function status() {
  try {
    const res = await fetch(url + "/api/health", {
      signal: AbortSignal.timeout(5000),
    });
    return res.ok && (await res.json()).service === "StreamersPoint";
  } catch {
    return false;
  }
}
function run(args) {
  const x = spawnSync(process.execPath, args, {
    stdio: "inherit",
    windowsHide: true,
  });
  if (x.status !== 0)
    throw Error("İşlem tamamlanamadı. Üstteki hata kaydını inceleyin.");
}
function open() {
  if (!process.env.SP_NO_BROWSER)
    spawn(process.execPath, ["scripts/open-local.cjs"], {
      windowsHide: true,
      stdio: "ignore",
    }).unref();
}
async function main() {
  if (
    process.env.DATABASE_URL ||
    /^DATABASE_URL=.+/m.test(read(".env.local"))
  ) {
    throw Error(
      "Bu başlatıcı yerel PGlite sürümü içindir. PostgreSQL için npm run start kullanın.",
    );
  }
  const alive = await occupied(),
    session = read(dir + "/active");
  const managed = /^[a-f0-9-]{36}$/.test(session) && alive && (await status());
  if (action === "status") {
    console.log(
      "Site ve veritabanı",
      (await status()) ? "çalışıyor" : "erişilemiyor",
    );
    console.log("Yönetilen yerel sunucu", managed ? "evet" : "hayır");
    console.log("Son yedek", read(dir + "/backup-state") || "yok");
    console.log(
      "Son geri yükleme denemesi",
      read(dir + "/restore-check") || "yok",
    );
    const env = (await import("dotenv")).parse(read(".env.local"));
    for (const [k, a, b] of [
      ["Kick", "KICK_CLIENT_ID", "KICK_CLIENT_SECRET"],
      ["E-posta", "SMTP_URL", "MAIL_FROM"],
    ])
      console.log(k, env[a] && env[b] ? "ayarlar mevcut" : "yapılandırılmadı");
    return;
  }
  if (action === "verify") {
    run(["scripts/recovery.mjs"]);
    return;
  }
  if (alive) {
    if (!managed)
      throw Error(
        "3000 numaralı bağlantı başka bir işlemde. Hiçbir işlem kapatılmadı.",
      );
    if (
      action === "start" &&
      read(dir + "/sources") === fingerprint() &&
      read(dir + "/build") === read(".next/BUILD_ID")
    )
      return open();
    const op = action === "backup" ? "backup" : "stop",
      file = dir + "/" + session + "." + op;
    fs.writeFileSync(file, "1");
    for (let i = 0; i < 120; i++) {
      await delay(500);
      if (op === "backup" && !fs.existsSync(file)) {
        console.log(read(dir + "/backup-state"));
        return;
      }
      if (op === "stop" && !(await occupied())) {
        console.log("Site durduruldu.");
        break;
      }
    }
    if (await occupied())
      throw Error("İşlem zaman aşımına uğradı. Durum ekranını kontrol edin.");
  }
  if (action === "stop") return;
  if (action === "backup") throw Error("Manuel yedek için önce siteyi açın.");
  if (
    !fs.existsSync("node_modules/next/package.json") ||
    read(dir + "/lockstamp") !==
      createHash("sha256")
        .update(fs.readFileSync("package-lock.json"))
        .digest("hex")
  ) {
    const npm = spawnSync("cmd.exe", ["/d", "/c", "npm.cmd ci"], {
      stdio: "inherit",
      windowsHide: true,
    });
    if (npm.status !== 0)
      throw Error(
        "Paket kurulumu başarısız. İnternet bağlantısını kontrol edin.",
      );
    fs.writeFileSync(
      dir + "/lockstamp",
      createHash("sha256")
        .update(fs.readFileSync("package-lock.json"))
        .digest("hex"),
    );
  }
  run(["--import", "tsx", "scripts/setup.ts"]);
  const stamp = fingerprint();
  if (
    !read(".next/BUILD_ID") ||
    read(dir + "/sources") !== stamp ||
    read(dir + "/build") !== read(".next/BUILD_ID")
  ) {
    run(["node_modules/next/dist/bin/next", "build", "--webpack"]);
    fs.writeFileSync(dir + "/sources", fingerprint());
    fs.writeFileSync(dir + "/build", read(".next/BUILD_ID"));
  }
  const key = randomUUID();
  const out = fs.openSync(resolve(dir, "server.log"), "a");
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3000",
    ],
    {
      env: {
        ...process.env,
        SP_LOCAL_SERVICE: key,
        NEXT_TELEMETRY_DISABLED: "1",
      },
      windowsHide: true,
      detached: true,
      stdio: ["ignore", out, out],
    },
  );
  child.unref();
  fs.closeSync(out);
  for (let i = 0; i < 45; i++) {
    await delay(600);
    if ((await status()) && read(dir + "/active") === key) {
      console.log("StreamersPoint hazır", url);
      open();
      return;
    }
    if (child.exitCode !== null) break;
  }
  throw Error(
    "Açılış doğrulanamadı. .local/server.log dosyasını kontrol edin.",
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
