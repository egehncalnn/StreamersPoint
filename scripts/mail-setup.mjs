import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { configure, settings } from "./mail-settings.mjs";
if (!process.stdin.isTTY) {
  console.error("Eposta-Kur.cmd dosyasını çift tıklayın.");
  process.exit(1);
}
let hidden = false;
const out = new Writable({
  write(chunk, enc, cb) {
    if (!hidden) process.stdout.write(chunk);
    cb();
  },
});
const rl = createInterface({
  input: process.stdin,
  output: out,
  terminal: true,
  historySize: 0,
});
rl.on("SIGINT", () => process.exit(1));
try {
  console.log(
    "StreamersPoint · Yerel e-posta kurulumu\nSağlayıcınızın SSL/TLS 465 SMTP bilgilerini kullanın.\nBağlantılar yalnızca siteyi çalıştıran bilgisayarda açılır.\nSMTP bilgileri .env.local dosyasında saklanır. Bu dosyayı paylaşmayın.",
  );
  const host = (await rl.question("SMTP sunucusu > ")).trim();
  const from = (
    await rl.question("Yetkili gönderici e-posta adresi > ")
  ).trim();
  const user =
    (
      await rl.question(
        "SMTP kullanıcı adı (boş bırakırsanız gönderici adresi) > ",
      )
    ).trim() || from;
  process.stdout.write("SMTP parolası veya uygulama şifresi (gizli) > ");
  hidden = true;
  const password = await rl.question("");
  hidden = false;
  console.log();
  const values = settings(host, user, password, from);
  if (
    (
      await rl.question(
        "Deneme iletisi " +
          from +
          " adresine gönderilsin ve başarılıysa ayarlar kaydedilsin mi? [E/h] > ",
      )
    )
      .trim()
      .toLowerCase() !== "e"
  )
    process.exit(1);
  rl.close();
  console.log("Posta sunucusu kontrol ediliyor…");
  await configure(".env.local", values);
  console.log(
    "Sunucu deneme iletisini kabul etti. Gelen kutusunu ve spam klasörünü kontrol edin. Ayarlar kaydedildi. Site yeniden başlatılıyor.",
  );
} catch (e) {
  console.error(
    "Ayarlar kaydedilmedi.",
    e.code === "EAUTH"
      ? "SMTP kullanıcı adını ve uygulama parolasını kontrol edin."
      : e.code === "ENOENT"
        ? "Önce Baslat.cmd dosyasını çalıştırın."
        : e.message === "input"
          ? "Sunucu adı ve gönderen adresini kontrol edin."
          : e.code === "EENVELOPE"
            ? "Gönderici adresi reddedildi."
            : "Bağlantı, gönderim veya dosya işlemi başarısız. SSL/TLS 465 ve gönderici iznini kontrol edin.",
  );
  process.exitCode = 1;
} finally {
  rl.close();
}
