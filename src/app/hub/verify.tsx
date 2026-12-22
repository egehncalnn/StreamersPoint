import { prefs as requestLocale } from "@/lib/locale";
import {
  BadgeCheck,
  Clock3,
  Building2,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { Form, Note } from "./forms";
import { date } from "./queries";
import { domainMatch, validUrl } from "@/lib/launch";
export type Evidence = {
  display: string;
  website: string;
  email: string;
  contact: string;
  industry: string;
  registration: string;
  country: string;
  link?: string;
};
export type Verification = {
  reviewed: string | null;
  id: number | null;
  created: string;
  decision: string | null;
  outcome: string | null;
};
export async function Company({ e, tr }: { e: Evidence; tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText;
  return (
    <>
      <dl className="companyFacts">
        {[
          [t("Company", "Şirket"), e.display],
          [t("Country", "Ülke"), e.country],
          [
            t("Sector", "Sektör"),
            tr
              ? (
                  {
                    education: "Eğitim",
                    technology: "Teknoloji",
                    gaming: "Oyun",
                    sports: "Spor",
                    arts: "Sanat",
                  } as Record<string, string>
                )[e.industry] || e.industry
              : t(e.industry, e.industry),
          ],
          [t("Contact", "İletişim"), e.contact],
          [t("Account email", "Hesap e-postası"), e.email],
          [t("Registry reference", "Sicil referansı"), e.registration],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="row">
        {[e.website, e.link].map((link, i) =>
          link && validUrl(link) ? (
            <a
              className="link row"
              key={i}
              href={link}
              target="_blank"
              rel="noopener noreferrer"
            >
              {i ? t("Evidence", "Kanıt") : t("Website", "Web sitesi")} ·{" "}
              {new URL(link).hostname}
              <ArrowUpRight />
            </a>
          ) : null,
        )}
      </div>
      <small>
        {domainMatch(e.email, e.website)
          ? t(
              "Email and website domains match. Verify the applicant’s authority separately.",
              "E-posta ve site alan adları eşleşiyor. Temsil yetkisi ayrıca incelenir.",
            )
          : t(
              "Domains differ. Include a public reference confirming your affiliation.",
              "Alan adları farklı. Şirket bağlantısını gösteren herkese açık bir kaynak gerekli.",
            )}
      </small>
    </>
  );
}
export async function Verify({
  tr,
  status: s,
  e,
  compact = false,
}: {
  tr: boolean;
  status: Verification;
  e: Evidence;
  compact?: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const open = !!s.id && !s.decision;
  const Icon = s.reviewed ? BadgeCheck : open ? Clock3 : Building2;
  const label = s.reviewed
    ? t("Verified brand", "Doğrulanmış marka")
    : open
      ? t("Under review", "İncelemede")
      : s.decision
        ? t("Update requested", "Güncelleme gerekli")
        : t("Verify your brand", "Markanı doğrula");
  const ready = !!e.contact && !!e.industry && validUrl(e.website || "");
  return (
    <section className="sheet stack proofBox">
      <div className="row split">
        <div className="row">
          <Icon />
          <h3>{label}</h3>
        </div>
        {compact ? (
          <a className="link row" href="/hub?tab=verification">
            {t("View details", "Ayrıntılar")} →
          </a>
        ) : (
          <a className="link" href="/onboarding">
            {t("Edit company", "Şirket bilgilerini düzenle")}
          </a>
        )}
      </div>
      {s.reviewed ? (
        <small>
          {t("Approved", "Onaylandı")} · {date(s.reviewed)}
        </small>
      ) : open ? (
        <small>
          #{s.id} · {t("Submitted", "Gönderildi")} · {date(s.created)}
        </small>
      ) : (
        <p>
          {t(
            "You can prepare campaigns now. Publication requires company verification and campaign approval.",
            "Kampanya hazırlayabilirsin. Yayına açmak için şirket doğrulaması ve kampanya onayı gerekiyor.",
          )}
        </p>
      )}
      {!compact && (
        <>
          {s.decision && (s.reviewed || s.outcome !== "approved") && (
            <div className="reviewNote">
              {t("Latest decision", "Son karar")} · {s.decision}
            </div>
          )}
          <Company e={e} tr={tr} />
          <small>
            {t(
              "Changing company identity or contact details requires a new review. New applications pause until approval.",
              "Şirket kimliği veya iletişim bilgileri değişirse yeniden inceleme gerekir. Onaya kadar kampanyalar yeni başvuru almaz.",
            )}
          </small>
          {!s.reviewed &&
            !open &&
            (ready ? (
              <Form
                op="verifyBrand"
                back="/hub?tab=verification"
                label={t("Request verification", "Doğrulama talebi gönder")}
              >
                <h3 className="row">
                  <ShieldCheck />
                  {t(
                    "Authority to represent the company",
                    "Şirketi temsil yetkisi",
                  )}
                </h3>
                <p>
                  {t(
                    "Link to a public company directory, team page or registry entry. Do not include identity documents or private links.",
                    "Herkese açık ekip sayfası, şirket rehberi veya sicil kaydı ekle. Kimlik belgesi veya gizli bağlantı paylaşma.",
                  )}
                </p>
                <label>
                  {t("Public reference", "Herkese açık kanıt bağlantısı")}
                  <input
                    required
                    type="url"
                    name="evidence"
                    pattern="https://.+"
                    placeholder="https://"
                    maxLength={500}
                  />
                </label>
                <Note
                  label={t(
                    "Your role and how to verify it",
                    "Şirketteki görevin ve nasıl doğrulanabileceği",
                  )}
                />
                <label className="check">
                  <input type="checkbox" name="confirm" required />
                  {t(
                    "I am authorized to represent this company.",
                    "Şirketi temsil etmeye yetkiliyim.",
                  )}
                </label>
              </Form>
            ) : (
              <a className="btn" href="/onboarding">
                {t("Complete company profile", "Şirket profilini tamamla")}
              </a>
            ))}
          <a className="link" href="/hub?tab=reviews">
            {t("Review history", "İnceleme geçmişi")} →
          </a>
        </>
      )}
    </section>
  );
}
