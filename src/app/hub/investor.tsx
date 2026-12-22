import { prefs as requestLocale } from "@/lib/locale";
import { sql } from "drizzle-orm";
import { addresses } from "@/lib/pilot";
import { rows } from "@/lib/network";
import { Pitch } from "./pitch";
import { Model } from "./model";
import { currentKick } from "@/lib/kick-owner";
export async function Investor({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText,
    list = addresses();
  const [n] = await rows<Record<string, number>>(sql`
with cohort as (select u.id,u.created_at,u.email_verified,m.role from users u left join memberships m on m.user_id=u.id where m.role is distinct from 'admin' and lower(u.email) in (select jsonb_array_elements_text(${JSON.stringify(list)}::jsonb))),
active as (select * from cohort where email_verified and role in ('creator','brand')),
jobs as (select c.id,c.brand,count(k.deal)>0 signed,count(d.approved)>0 done from campaigns c join active b on b.role='brand' and c.brand=b.id left join applications a on a.campaign=c.id and a.creator in(select id from active where role='creator') left join contracts k on k.deal=a.id left join deliverables d on d.deal=k.deal where c.state in ('published','recruiting','active','completed','disputed') group by c.id,c.brand)
select (select commission from settings limit 1) rate,count(*)::int registered,
count(*) filter(where email_verified)::int verified,
count(*) filter(where created_at>now()-interval '28 days')::int recent,
count(*) filter(where created_at<=now()-interval '28 days' and created_at>now()-interval '56 days')::int prior,
(select count(*)::int from active) profiles,
(select count(*)::int from active a join profiles p on p.user_id=a.id join connections k on k.uid=a.id where a.role='creator' and ${currentKick}) channels,
(select count(*)::int from active where role='creator') creators,
(select count(*)::int from active where created_at<=now()-interval '14 days') eligible,
(select count(*)::int from active u where u.created_at<=now()-interval '14 days' and (exists(select 1 from audit_log l where l.user_id=u.id and l.event in ('session','new_device') and l.created_at>=u.created_at+interval '7 days' and l.created_at<u.created_at+interval '14 days') or exists(select 1 from activity_days ad where ad.uid=u.id and ad.first_seen>=u.created_at+interval '7 days' and ad.first_seen<u.created_at+interval '14 days'))) retained,
(select count(*)::int from jobs) campaigns,
(select count(*)::int from jobs where signed) signed,
(select count(*)::int from jobs where done) approved,
(select count(distinct brand)::int from jobs where done) partners,
(select count(*)::int from (select brand from jobs where done group by brand having count(*)>1) repeats)
from cohort`);
  const metrics = [
    [
      t("Registration per invited address", "Davet listesinden kayda"),
      n.registered,
      list.length,
    ],
    [
      t("Verified email per account", "Kayıttan e-posta doğrulamaya"),
      n.verified,
      n.registered,
    ],
    [
      t(
        "Creator or brand profile per account",
        "Kayıttan yayıncı veya marka profiline",
      ),
      n.profiles,
      n.registered,
    ],
    [
      t("Connected creators", "Kanalını bağlayan yayıncılar"),
      n.channels,
      n.creators,
    ],
    [t("Second-week return", "İkinci hafta dönüşü"), n.retained, n.eligible],
    [
      t("Campaigns with a contract", "Sözleşmeli kampanya"),
      n.signed,
      n.campaigns,
    ],
    [
      t("Campaigns with approved delivery", "Teslimatı onaylanan kampanya"),
      n.approved,
      n.campaigns,
    ],
    [
      t(
        "Brands with repeat deliveries",
        "Birden fazla kampanyada teslimat onaylayan markalar",
      ),
      n.repeats,
      n.partners,
    ],
  ] as const;
  return (
    <div className="stack spInvestor">
      <Pitch tr={tr} />
      <article className="sheet stack">
        <div className="row split">
          <b>{t("Pilot results", "Pilot sonuçları")}</b>
          <small>{new Date().toISOString().slice(0, 10)} UTC</small>
        </div>
        <p>
          {t(
            "Current invitation list only. Campaigns cover published and later stages with invited brands. Agreements and deliveries count invited creators only. All payments are simulated.",
            "Yalnızca güncel davet listesi. Kampanyalar davetli markaların yayımlanan ve sonraki aşamalara geçen kampanyalarını kapsar. Anlaşma ve teslimatlarda yalnızca davetli yayıncılar sayılır. Tüm ödemeler simülasyondur.",
          )}
        </p>
        {!list.length ? (
          <p className="reviewNote">
            {t(
              "No invited participants yet. Rates will appear once data exists.",
              "Henüz davetli yok. Veri oluştuğunda oranlar görünecek.",
            )}
          </p>
        ) : (
          <>
            <h3>{t("New accounts", "Yeni kayıtlar")}</h3>
            <p>
              {t("Last 28 days", "Son 28 gün")} <b>{n.recent}</b> ·{" "}
              {t("Previous 28 days", "Önceki 28 gün")} <b>{n.prior}</b> ·{" "}
              {t("Change", "Değişim")}{" "}
              {n.prior
                ? Math.round(((n.recent - n.prior) * 100) / n.prior) + "%"
                : "—"}
            </p>
          </>
        )}
        {metrics.map(([label, a, b]) => (
          <div className="spRate" key={label}>
            <span>{label}</span>
            <progress aria-label={label} max={b || 1} value={a} />
            <small>
              {a} / {b}
            </small>
            <b>{b ? Math.round((100 * a) / b) + "%" : "—"}</b>
          </div>
        ))}
        <small>
          {t(
            "Second-week return counts verified creator and brand accounts at least 14 days old with a new session or a visible workspace 7 to 14 days after registration. A dash means there is no denominator.",
            "İkinci hafta dönüşü, kaydından en az 14 gün geçen doğrulanmış yayıncı ve markaların 7. gün ile 14. gün arasında yeniden giriş yapmasını veya paneli açmasını sayar. Payda yoksa çizgi görünür.",
          )}
        </small>
      </article>
      <Model tr={tr} rate={n.rate} />
    </div>
  );
}
