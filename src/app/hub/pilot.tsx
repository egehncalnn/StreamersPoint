import { prefs as requestLocale } from "@/lib/locale";
import { verifiedKick } from "@/lib/kick-owner";
import { TrialSummary } from "./trial-summary";
import { sql } from "drizzle-orm";
import { addresses, privateBeta } from "@/lib/pilot";
import { rows } from "@/lib/network";
import { CheckCircle2, CircleDashed, LockKeyhole } from "lucide-react";
import "./pilot.css";
export async function Pilot({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const list = addresses(),
    closed = privateBeta(),
    e = process.env;
  const [n] = await rows<Record<string, number>>(sql`
with cohort as (
select u.id,u.email_verified,m.role from users u
left join memberships m on m.user_id=u.id
where lower(u.email) in (select jsonb_array_elements_text(${JSON.stringify(list)}::jsonb))
)
select count(*)::int registered,
count(*) filter(where email_verified)::int verified,
count(*) filter(where role in ('creator','brand','agency'))::int profiles,
count(*) filter(where role='creator' and ${verifiedKick(sql`cohort.id`)})::int linked,
count(*) filter(where role='brand' and exists(select 1 from brand_checks b where b.uid=cohort.id))::int brands
from cohort`);
  const [f] = await rows<Record<string, number>>(sql`
with invited as (
select id from users where lower(email) in (select jsonb_array_elements_text(${JSON.stringify(list)}::jsonb))
), outcomes as (
 select c.id,c.brand,count(a.id)>0 applied,count(k.deal)>0 agreed,count(d.approved)>0 delivered
 from campaigns c join invited i on c.brand=i.id
 left join applications a on a.campaign=c.id and a.creator in (select id from invited)
 left join contracts k on k.deal=a.id
 left join deliverables d on d.deal=k.deal
 where c.state in ('published','recruiting','active','completed','disputed')
 group by c.id,c.brand
)
select count(*)::int total,count(*) filter(where applied)::int applied,
count(*) filter(where agreed)::int agreed,count(*) filter(where delivered)::int delivered,
count(distinct brand) filter(where delivered)::int brands,
(select count(*)::int from (select brand from outcomes where delivered group by brand having count(*)>=2) r) recurring
from outcomes`);
  const metrics: [string, number][] = [
    [t("Campaigns in scope", "Kapsamdaki kampanyalar"), f.total],
    [t("With an application", "Başvuru alan"), f.applied],
    [t("With a contract", "Sözleşme yapılan"), f.agreed],
    [t("With an approved delivery", "Teslimatı onaylanan"), f.delivered],
  ];
  const stages: [string, number][] = [
    [t("Invited addresses", "Davet listesindeki adresler"), list.length],
    [t("Accounts created", "Oluşturulan hesaplar"), n.registered],
    [t("Email verified", "E-postası doğrulananlar"), n.verified],
    [t("Participant profiles", "Katılımcı profilleri"), n.profiles],
  ];
  const checks: [string, boolean][] = [
    [t("Private access", "Kapalı erişim"), closed],
    [t("Invitation list", "Davet listesi"), !!list.length],
    [
      t("HTTPS address", "HTTPS adresi"),
      e.BETTER_AUTH_URL?.startsWith("https://") || false,
    ],
    ["PostgreSQL", !!e.DATABASE_URL],
    [t("Outgoing mail", "Giden posta"), !!(e.SMTP_URL && e.MAIL_FROM)],
    ["Kick", !!(e.KICK_CLIENT_ID && e.KICK_CLIENT_SECRET)],
    [t("Contact address", "İletişim adresi"), !!e.CONTACT_EMAIL],
  ];
  return (
    <div className="control stack pilotBoard">
      <div className="sheet stack">
        <b className="row">
          <LockKeyhole size={18} />
          {closed
            ? t("Private beta", "Kapalı beta")
            : list.length
              ? t("Invitation-only signup", "Davetli kayıt")
              : t("Open registration", "Açık kayıt")}
        </b>
        <p>
          {closed
            ? list.length
              ? t(
                  "The directory, media kits and campaign links require an invited, verified account.",
                  "Dizin, medya kitleri ve kampanya bağlantıları yalnızca davetli ve doğrulanmış hesaplara açık.",
                )
              : t(
                  "No participants can enter until the list is set.",
                  "Liste boş olduğu için katılımcı girişi kapalı.",
                )
            : t(
                "Public profiles and campaign links remain accessible without signing in.",
                "Açık profiller ve kampanya bağlantıları giriş yapmadan görüntülenebilir.",
              )}
        </p>
      </div>
      <div className="pilotColumns">
        <section className="sheet stack">
          <h3>{t("Participation", "Katılım")}</h3>
          {stages.map(([label, v]) => (
            <div key={label}>
              <div className="row split">
                <span>{label}</span>
                <b>{v}</b>
              </div>
              <progress aria-label={label} value={v} max={list.length || 1} />
            </div>
          ))}
          <div className="row split">
            <span>{t("Linked creators", "Kanal bağlayan yayıncı")}</span>
            <b>{n.linked}</b>
          </div>
          <div className="row split">
            <span>{t("Verified brands", "Doğrulanan marka")}</span>
            <b>{n.brands}</b>
          </div>
          <small>
            {t(
              "Only accounts on the invitation list are counted.",
              "Yalnızca davet listesindeki hesaplar sayılır.",
            )}
          </small>
        </section>
        <section className="sheet stack">
          <div className="row split">
            <h3>{t("Configuration", "Yapılandırma")}</h3>
            <b>
              {checks.filter((x) => x[1]).length} / {checks.length}
            </b>
          </div>
          {checks.map(([label, ok]) => (
            <div className="row split" key={label}>
              <span>{label}</span>
              <small className="row" data-ready={ok}>
                {ok ? <CheckCircle2 size={15} /> : <CircleDashed size={15} />}
                {ok ? t("Set", "Ayarlı") : t("Missing", "Eksik")}
              </small>
            </div>
          ))}
          <small>
            {t(
              "These settings do not confirm a live connection.",
              "Ayarların bulunması bağlantının çalıştığını doğrulamaz.",
            )}
          </small>
        </section>
      </div>
      <TrialSummary tr={tr} />
      <section className="sheet stack outcomes">
        <h3>{t("Pilot outcomes", "Pilot sonuçları")}</h3>
        <small>
          {t(
            "Current invite list, both parties. All dates. Excludes drafts, review and cancelled campaigns. A single qualifying deal counts the campaign once at each stage. Test flows only.",
            "Her iki taraf da güncel davet listesinden. Tüm tarihler dahil. Taslaklar, incelemedekiler ve iptaller hariç. Her aşamada bir işlemin o aşamaya ulaşması yeterli. Kampanya bir kez sayılır. Test işlemleridir.",
          )}
        </small>
        {metrics.map(([key, value]) => (
          <div key={key}>
            <div className="row split">
              <span>{key}</span>
              <b data-count={value}>
                {value}
                {f.total > 0
                  ? " · " + Math.round((value * 100) / f.total) + "%"
                  : ""}
              </b>
            </div>
            <progress aria-label={key} max={f.total || 1} value={value} />
          </div>
        ))}
        <div className="row split">
          <span>
            {t(
              "Brands with approved deliveries in 2+ campaigns",
              "En az iki kampanyada teslimat onaylayan markalar",
            )}
          </span>
          <b>{f.brands ? f.recurring + " / " + f.brands : "—"}</b>
        </div>
        <small>
          {t(
            "Base for repeat use is brands with at least one approved delivery. This measures usage, not revenue.",
            "Tekrar kullanımın paydası en az bir teslimatı onaylanan markalardır. Bu ölçüm kullanımı gösterir. Gelir ölçülmez.",
          )}
        </small>
        <p>
          {!f.total
            ? t(
                "Publish the first pilot brief to begin.",
                "Ölçüme başlamak için ilk pilot kampanyayı yayımla.",
              )
            : f.total > f.applied
              ? t(
                  "Review targeting on campaigns without applications.",
                  "Başvuru almayan kampanyaların hedefleme koşullarını incele.",
                )
              : f.applied > f.agreed
                ? t(
                    "Review applications still waiting for agreement.",
                    "Anlaşmaya dönüşmeyen başvuruları incele.",
                  )
                : f.agreed > f.delivered
                  ? t(
                      "Review open deliveries and deadlines.",
                      "Teslimat bekleyen anlaşmaları ve son tarihleri kontrol et.",
                    )
                  : t(
                      "Ask participants what would bring them back.",
                      "Katılımcılardan ikinci bir iş birliği için neye ihtiyaç duyduklarını öğren.",
                    )}
        </p>
      </section>
    </div>
  );
}
