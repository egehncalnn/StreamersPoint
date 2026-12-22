import { participant, privateBeta } from "@/lib/pilot";
import { Exit } from "../controls";
import { prefs } from "@/lib/locale";
import { current, localMail, providers } from "@/lib/auth";
import { redirect } from "next/navigation";
import Form from "./form";
export default async function Access({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const { tr, t } = await prefs();
  const session = await current();
  if (session) {
    if (participant(session.user.email)) redirect("/workspace");
    return (
      <section className="wrap narrow block">
        <article className="sheet stack">
          <span className="eyebrow">
            StreamersPoint · {t("Private beta", "Kapalı beta")}
          </span>
          <h1>{t("Invitation required", "Davet gerekiyor")}</h1>
          <p>
            {t(
              "This account is outside the current pilot. Sign out and use your invited address. You can still manage your account.",
              "Bu hesap mevcut pilot grubunda yer almıyor. Çıkış yapıp davet aldığın adresle giriş yapabilirsin. Hesap ayarlarına erişimin devam ediyor.",
            )}
          </p>
          <a href="/security" className="btn">
            {t("Account security", "Hesap güvenliği")}
          </a>
          <Exit tr={tr} />
        </article>
      </section>
    );
  }
  const p = await searchParams;
  return (
    <Form
      tr={tr}
      local={localMail()}
      pilot={privateBeta() || !!process.env.SP_PILOT_EMAILS?.trim()}
      social={Object.keys(providers())}
      mode={p.mode === "pilot" ? "login" : p.mode || "login"}
      initial={p.role}
      token={p.token}
      error={!!p.error}
    />
  );
}
