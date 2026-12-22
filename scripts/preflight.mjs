import { config } from "dotenv";
import nodemailer from "nodemailer";
import { existsSync } from "node:fs";
config({ path: [".env.local", ".env"], quiet: true });
const e = process.env;
const consoleCheck = (label, ok) => {
  console.log(ok ? "[OK]" : "[EKSİK]", label);
  if (!ok) process.exitCode = 1;
};
const root = URL.parse(e.BETTER_AUTH_URL || "");
consoleCheck(
  "HTTPS site adresi",
  root?.protocol === "https:" && root.origin === e.BETTER_AUTH_URL,
);
consoleCheck("Oturum anahtarı", e.BETTER_AUTH_SECRET?.length >= 32);
consoleCheck(
  "PostgreSQL yapılandırması",
  /^postgres(ql)?:\/\//.test(e.DATABASE_URL || ""),
);
const smtp = URL.parse(e.SMTP_URL || "");
const mail = !!(
  smtp?.protocol === "smtps:" &&
  smtp.hostname &&
  smtp.username &&
  smtp.password &&
  !smtp.search &&
  !smtp.hash &&
  e.MAIL_FROM
);
consoleCheck("SMTP ve gönderen adresi", mail);
consoleCheck("Kick ayarları", !!(e.KICK_CLIENT_ID && e.KICK_CLIENT_SECRET));

consoleCheck("Kapalı beta erişim koruması", e.SP_PRIVATE_BETA === "1");
const invited = (e.SP_PILOT_EMAILS || "")
  .split(/[,;\n]/)
  .map((x) => x.trim().toLowerCase())
  .filter(Boolean);
consoleCheck(
  "Kapalı pilot davet listesi",
  invited.length > 0 &&
    invited.every((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)),
);
console.log("Tekil davet sayısı", new Set(invited).size);
consoleCheck("İletişim adresi", !!e.CONTACT_EMAIL);
if (existsSync(".local/restore-check"))
  console.log("Yerel geri yükleme denemesi mevcut.");
if (process.argv.includes("--verify-mail") && mail) {
  try {
    const transport = nodemailer.createTransport(e.SMTP_URL);
    await transport.verify();
    transport.close();
    consoleCheck("Posta bağlantısı", true);
  } catch {
    consoleCheck("Posta bağlantısı", false);
  }
}
console.log(
  "Gerçek ödeme kapalıdır. Sağlayıcı hesapları ayrıca doğrulanmalıdır.",
);
