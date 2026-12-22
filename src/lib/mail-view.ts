const translations: Record<string, string[]> = {
  tr: [
    "E-postamı doğrula",
    "StreamersPoint hesabını etkinleştirmek için e-posta adresini doğrula. Bağlantı bir saat geçerlidir.",
    "Şifremi yenile",
    "Yeni şifreni belirlemek için bir saat içinde bağlantıyı aç. Bu isteği sen yapmadıysan iletiyi yok say.",
    "Hesabımı kalıcı olarak sil",
    "Bu işlem hesabını kalıcı olarak siler.",
    "Oturumları incele",
    "Yeni bir tarayıcıdan giriş yapıldı.",
    "Silme isteğini sen yapmadıysan bağlantıyı açma.",
    "Bu bağlantıyı kimseyle paylaşma.",
    "Yerel test",
    "Bildirim",
  ],
  en: [
    "Verify email",
    "Verify your email to activate your StreamersPoint account. This link expires in one hour.",
    "Reset password",
    "Choose a new password within one hour. If you did not request this, ignore this email.",
    "Confirm deletion",
    "This link permanently deletes your account.",
    "Review sessions",
    "A new browser signed in.",
    "Only open this link if you requested account deletion.",
    "Keep this link private.",
    "Local test",
    "Notification",
  ],
  de: [
    "E-Mail bestätigen",
    "Dieser Link ist eine Stunde gültig.",
    "Passwort zurücksetzen",
    "Öffne den Link, um dein Passwort zurückzusetzen.",
    "Endgültiges Löschen bestätigen",
    "Dieser Link löscht dein Konto dauerhaft.",
    "Sitzungen prüfen",
    "Anmeldung über einen neuen Browser.",
    "Öffne den Link nur, wenn du die Löschung selbst beantragt hast.",
    "Teile diesen Link mit niemandem.",
    "Lokaler Test",
    "Benachrichtigung",
  ],
  es: [
    "Verificar correo electrónico",
    "Este enlace caduca en una hora.",
    "Restablecer contraseña",
    "Abre el enlace para restablecer tu contraseña.",
    "Confirmar eliminación definitiva",
    "Este enlace elimina tu cuenta de forma permanente.",
    "Revisar sesiones",
    "Se inició sesión desde un navegador nuevo.",
    "No abras el enlace si no solicitaste eliminar tu cuenta.",
    "No compartas este enlace.",
    "Prueba local",
    "Notificación",
  ],
  pt: [
    "Verificar e-mail",
    "Este link expira em uma hora.",
    "Redefinir senha",
    "Abra o link para redefinir sua senha.",
    "Confirmar exclusão permanente",
    "Este link exclui sua conta permanentemente.",
    "Revisar sessões",
    "Houve um acesso por um novo navegador.",
    "Não abra o link se você não solicitou a exclusão.",
    "Não compartilhe este link.",
    "Teste local",
    "Notificação",
  ],
};
export function mailCopy(subject: string, lang: string) {
  const x = Object.hasOwn(translations, lang) ? translations[lang] : undefined;
  if (!x) return;
  const i = subject.startsWith("Verify email")
    ? 0
    : subject.startsWith("Reset password")
      ? 2
      : subject.startsWith("Confirm permanent")
        ? 4
        : 6;
  return {
    action: x[i],
    detail: x[i + 1],
    warning: x[i === 4 ? 8 : 9],
    test: x[10],
    notification: x[11],
  };
}
const escapeHtml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function mailView(
  subject: string,
  body: string,
  origin: string,
  local = false,
  lang = "en",
) {
  const url = URL.parse(body.split("\n").at(-1) || "");
  if (
    !url ||
    url.origin !== origin ||
    url.username ||
    url.password ||
    !["http:", "https:"].includes(url.protocol)
  )
    throw Error("Invalid mail address");
  const copy = mailCopy(subject, lang);
  const link = escapeHtml(url.href);
  const verify = subject.startsWith("Verify email"),
    reset = subject.startsWith("Reset password"),
    remove = subject.startsWith("Confirm permanent");
  const action = verify
    ? "E-postamı doğrula / Verify email"
    : reset
      ? "Şifremi yenile / Reset password"
      : remove
        ? "Kalıcı silmeyi onayla / Confirm deletion"
        : "Oturumları incele / Review sessions";
  const detail = verify
    ? "Bu bağlantı bir saat geçerlidir. / This link expires in one hour."
    : reset
      ? "Şifreni yenilemek için bağlantıyı aç. / Follow the link to reset your password."
      : remove
        ? "Bu bağlantı hesabını kalıcı olarak siler. / This link permanently deletes your account."
        : "Yeni bir tarayıcıdan giriş yapıldı. / A new browser signed in.";
  return `<!doctype html><html lang="${copy ? lang : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>StreamersPoint</title></head>
<body style="margin:0;background:#0b0b11;color:#f8f7ff;font:16px/1.55 Arial,sans-serif;padding:32px 12px"><div style="max-width:510px;margin:auto;background:#16151e;border:1px solid #373346;border-radius:16px;padding:30px">
<strong style="color:#beaaff">StreamersPoint${local ? " · " + (copy?.test || "Yerel test / Local test") : ""}</strong><h1 style="font-size:22px">${escapeHtml(copy?.action || subject)}</h1>
<p>${copy?.detail || detail}</p><a style="background:#6940d8;color:#fff;border-radius:8px;display:inline-block;padding:12px 17px;text-decoration:none;font-weight:bold" href="${link}">${copy?.action || action} →</a>
<p style="font-size:13px;color:#ccc8dd">${copy?.warning || (remove ? "Silme talebi sana ait değilse bağlantıyı açma. / Do not open this link if you did not request deletion." : "Bağlantıyı paylaşma. / Keep this link private.")}</p>
<p style="word-break:break-all;font-size:12px;color:#bdb8cc">${link}</p></div></body></html>`;
}
