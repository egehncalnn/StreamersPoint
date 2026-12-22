import { Check, ArrowRight, Radio, ShieldCheck } from "lucide-react";
import { prefs } from "@/lib/locale";
import { ownChannel } from "@/lib/kick";
export async function KickStart({
  channel,
  verified,
  allowed,
  count,
}: {
  channel: string;
  verified: boolean;
  allowed: boolean;
  count?: number;
}) {
  const { t } = await prefs();
  const slug = URL.parse(channel)?.pathname.split("/")[1] || "";
  const valid = !!slug && ownChannel(channel, slug);
  const ready = !!(
    process.env.KICK_CLIENT_ID && process.env.KICK_CLIENT_SECRET
  );
  const next = verified && allowed;
  return (
    <section className="launch28" data-verified={verified}>
      <div className="row split">
        <span className="channel28">
          <Radio size={17} /> Kick {valid && " · @" + slug}
        </span>
        <a href="/onboarding" className="link">
          {t("Edit profile", "Profili düzenle")}
        </a>
      </div>
      <h2>
        {verified
          ? t("Kick channel verified.", "Kick kanalın doğrulandı.")
          : t("Connect your Kick channel", "Kick kanalını bağla")}
      </h2>
      <ol>
        {[
          t("Verified email", "Doğrulanmış e-posta"),
          t("Profile", "Profil"),
          t("Kick permission", "Kick izni"),
        ].map((label, i) => (
          <li
            key={label}
            aria-current={i === 2 && !verified ? "step" : undefined}
          >
            {i !== 2 || verified ? <Check size={15} /> : <span>3</span>}
            {label}
          </li>
        ))}
      </ol>
      {!verified && (
        <p>
          {!valid
            ? t(
                "Save your Kick URL first.",
                "Önce Kick bağlantını profiline kaydet.",
              )
            : !ready
              ? t(
                  "Kick is not configured on this server. Your channel link is saved.",
                  "Kanal bağlantın kaydedildi. Sunucuda Kick API ayarları eksik.",
                )
              : t(
                  "Sign in on Kick with this channel and approve read access. Live measurements start after connection.",
                  "Bu kanalın sahibi olan hesapla Kick’e giriş yap ve okuma izni ver. Canlı yayın ölçümleri bağlantıdan sonra başlar.",
                )}
        </p>
      )}
      {next && (
        <p>
          {count === 0
            ? t(
                "No eligible campaigns yet. Browse open briefs or adjust your preferences.",
                "Şu anda başvurabileceğin kampanya yok. Açık ilanları inceleyebilir veya tercihlerini düzenleyebilirsin.",
              )
            : t(
                "Review fees, deadlines and requirements before applying.",
                "Başvurmadan önce ücreti, son tarihi ve kampanya koşullarını incele.",
              )}
        </p>
      )}
      <div className="row">
        {!verified && valid && ready && (
          <a href="/api/kick" className="btn connect28">
            <ShieldCheck size={18} />
            {t("Continue with Kick", "Kick ile devam et")}
            <ArrowRight size={17} />
          </a>
        )}
        {next && (
          <a className="btn primary" href="/hub?tab=campaigns&start=eligible">
            {count === 0
              ? t("Open campaigns", "Açık kampanyalar")
              : t("Explore opportunities", "Fırsatları keşfet")}
            {!!count && " · " + count}
            <ArrowRight size={17} />
          </a>
        )}
        {!verified && !ready && (
          <a className="btn" href="/hub?tab=support">
            {t("Open a ticket", "Destek talebi oluştur")}
          </a>
        )}
        {!valid && (
          <a className="btn" href="/onboarding">
            {t("Profile URL", "Profil bağlantısı")}
          </a>
        )}
        {count === undefined && (
          <a className="link" href="/hub?tab=analytics">
            {t("Open Analytics", "Analizi aç")} ↗
          </a>
        )}
      </div>
    </section>
  );
}
