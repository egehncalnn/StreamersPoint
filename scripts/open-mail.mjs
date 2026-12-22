import { readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
const dir = ".local/mail/links";
const file =
  existsSync(dir) &&
  readdirSync(dir)
    .filter((s) => /^\d{13}\.html$/.test(s))
    .sort()
    .at(-1);
if (!file || Date.now() - Number(file.slice(0, 13)) >= 3600000) {
  console.error(
    "Güncel doğrulama iletisi bulunamadı. Giriş ekranında Yeniden doğrula seçeneğini kullanın.",
  );
  process.exit(1);
}
try {
  const r = await fetch("http://127.0.0.1:3000/api/health", {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok || (await r.json()).service !== "StreamersPoint") throw Error();
} catch {
  console.error("Siteye ulaşılamıyor. Önce Baslat.cmd dosyasını çalıştırın.");
  process.exit(1);
}
const result = spawnSync("explorer.exe", [resolve(dir, file)], {
  windowsHide: true,
});
if (result.error) {
  console.error(
    "Yerel bağlantı açılamadı. .local/mail/links klasörünü kontrol edin.",
  );
  process.exit(1);
}
