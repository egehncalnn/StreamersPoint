import { Coverage } from "../../coverage";
import { Favorite } from "../../marketplace/cards";
import { BadgeCheck, ArrowUpRight, CalendarDays, Layers } from "lucide-react";
import "../../hub/studio25.css";
import { prefs as requestLocale } from "@/lib/locale";
import { types, typeLabels } from "@/lib/launch";
import { trust } from "@/lib/indicators";
import { Passport } from "../passport";
import { currentKick } from "@/lib/kick-owner";
import { recentLive, notBlocked } from "@/lib/discovery";
import { Share } from "../../share";
import { Print } from "../../hub/live";
import { levelName } from "@/lib/activity";
import { ratings } from "@/lib/ratings";
import { Fit } from "../../hub/recommend";
import { visitor } from "@/lib/access";
import { prefs } from "@/lib/locale";
import {
  rows,
  publicCreator,
  stats,
  opportunity,
  match,
  money,
} from "@/lib/network";
import { sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Form, Note } from "../../hub/forms";
import { date, type Campaign } from "../../hub/queries";
export default async function Profile({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const spText = (await requestLocale()).t;
  const { handle } = await params,
    a = await visitor(),
    { t, tr } = await prefs();
  const [p] = await rows<{
    user_id: string;
    live: boolean;
    display: string;
    country: string;
    avatar: string;
    cover: string;
    details: Record<string, string>;
    metrics: boolean;
    portfolio: boolean;
    updated: string;
    provider: string;
    samples: number;
    active_days: number;
    avgview: number;
    peak: number;
    refreshed: string;
    n: number;
  }>(
    sql`select p.*,${recentLive(sql`p.user_id`)} as live,pref.metrics,pref.portfolio,s.samples,s.active_days,s.avgview,s.peak,s.refreshed,k.updated,k.provider,(select count(*) from applications where creator=p.user_id and state='completed') n from profiles p left join preferences pref on pref.uid=p.user_id left join (${stats}) s on s.uid=p.user_id left join connections k on k.uid=p.user_id and ${currentKick} where ${publicCreator} and ${notBlocked(sql`p.user_id`, a?.user.id)} and p.handle=${handle}`,
  );
  if (!p) notFound();
  const rating = p.metrics
    ? (await ratings({ handles: [handle] })).get(handle)
    : undefined;
  const d = p.details,
    brand = a?.role === "brand",
    agency = a?.role === "agency";
  const saved =
    brand &&
    !!(
      await rows(
        sql`select 1 from links where actor=${a.user.id} and target=${p.user_id} and kind='favorite'`,
      )
    ).length;
  const cs = brand
    ? await rows<Campaign>(
        sql`select * from campaigns c where brand=${a.user.id} and ${opportunity}`,
      )
    : [];
  const [feedback] =
    d.kit === "yes"
      ? await rows(
          sql`select count(*) n,count(distinct c.brand) brands,avg(stars) score,round(avg(stars),1) stars from brand_feedback f join applications a on a.id=f.deal join campaigns c on c.id=a.campaign join brand_checks bc on bc.uid=c.brand join payments pm on pm.deal=a.id where a.creator=${p.user_id} and pm.refunded is null and pm.paid is not null and pm.voided is null`,
        )
      : [];
  const [work] =
    d.kit === "yes" && p.updated && p.metrics
      ? await rows(
          sql`select count(*)::int approved,count(distinct c.brand)::int partners from applications a join campaigns c on c.id=a.campaign join brand_checks bc on bc.uid=c.brand join deliverables d on d.deal=a.id join payments pm on pm.deal=a.id where a.creator=${p.user_id} and d.approved is not null and pm.refunded is null and pm.voided is null and pm.paid is not null`,
        )
      : [];
  const portfolio =
    p.portfolio && p.metrics && p.updated && d.kit === "yes"
      ? await rows(
          sql`select c.brief->>'format' format,to_char(del.approved at time zone 'UTC','YYYY-MM') period,count(*)::int n from applications a join campaigns c on c.id=a.campaign join brand_checks bc on bc.uid=c.brand join payments pm on pm.deal=a.id join deliverables del on del.deal=a.id where a.creator=${p.user_id} and a.state='completed' and del.approved is not null and pm.refunded is null and pm.paid is not null and pm.voided is null group by 1,2 order by 2 desc,1 limit 12`,
        )
      : [];
  const trustScore =
    feedback && p.updated
      ? trust(
          Number(feedback.score),
          Number(feedback.brands),
          Number(feedback.n),
        )
      : null;
  return (
    <section className="wrap narrow block stack profile25">
      <article className="document stack kit">
        <div className="row split">
          <span className="eyebrow">
            StreamersPoint · {t("Media kit", "Medya kiti")}
          </span>
          <div className="row">
            <Share path={"/creator/" + handle} tr={tr} />
            <Print tr={tr} />
          </div>
        </div>
        <section className="kickIdentity" data-color={d.kitColor}>
          {p.cover && <img className="cover" src={p.cover} alt="" />}
          {p.avatar ? (
            <img className="avatar" src={p.avatar} alt="" />
          ) : (
            <span className="kickLetter">
              {p.display.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <h2>{p.display}</h2>
            {p.updated && p.live && (
              <a
                className="link"
                href={p.details.channel}
                target="_blank"
                rel="noreferrer"
              >
                ● {t("Live now · Watch", "Şu an yayında · İzle")} ↗
              </a>
            )}
            <span className="eyebrow">
              @{handle} · {p.country} · {d.languages}
            </span>
          </div>
          {!p.cover && (
            <svg
              className="wave25"
              viewBox="0 0 680 190"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {Array.from({ length: 28 }, (_, i) => (
                <path
                  key={i}
                  d={`M 0 ${150 + i * 3} Q 210 ${20 + i * 7} 345 ${120 + i * 3} T 710 ${i * 6 - 70}`}
                />
              ))}
            </svg>
          )}
        </section>
        <div className="identity25">
          <div>
            <b data-ready={d.available === "yes"}>
              <i />
              {d.available === "yes"
                ? t("Available", "Müsait")
                : t("Unavailable", "Müsait değil")}
            </b>
            {d.categories && <span>{d.categories}</span>}
          </div>
          <a className="btn" href={d.channel} target="_blank" rel="noreferrer">
            {d.platform}
            <ArrowUpRight size={15} />
          </a>
        </div>
        {d.bio && <p className="bio25">{d.bio}</p>}
        <div className="tools25">
          {p.updated ? (
            <small>
              <BadgeCheck size={17} />
              {t("Kick verified", "Kick doğrulandı")} ·{" "}
              {t("Last check", "Son kontrol")} {date(p.updated)}
            </small>
          ) : (
            <small>{t("Channel unverified", "Kanal doğrulanmadı")}</small>
          )}
          {brand && (
            <div className="actions25">
              <Favorite tr={tr} item={{ handle, favorite: saved }} />
              {!!cs.length && (
                <a className="btn primary" href={"#offer-" + cs[0].id}>
                  {t("Campaigns", "Kampanyalar")} · {cs.length} ↓
                </a>
              )}
            </div>
          )}
        </div>
        {p.updated && p.metrics && (
          <div className="sheet stats25">
            <div className="highlights25">
              <p>
                {t("Completed", "Tamamlanan")} · {p.n}
              </p>
              {rating && rating.activity.tier >= 0 && (
                <b>
                  {spText(
                    levelName(rating.activity.tier, tr),
                    levelName(rating.activity.tier, tr),
                  )}
                </b>
              )}
              {rating?.value != null && (
                <p>
                  SP Score · {t("Preliminary", "Ön puan")} · {rating.value}/100
                </p>
              )}
            </div>
            {p.refreshed ? (
              <section className="evidence15" data-kit-measurements="">
                <div className="row split">
                  <b>
                    {p.provider} · {t("Last 30 days", "Son 30 gün")}
                  </b>
                  <small>
                    {t("Last live sample", "Son canlı ölçüm")} ·{" "}
                    {date(p.refreshed)}
                  </small>
                </div>
                <Coverage id={p.user_id} />
                <div className="measureGrid">
                  {[
                    [t("Average viewers", "Ort. izleyici"), p.avgview],
                    [t("Peak viewers", "Zirve izleyici"), p.peak],
                    [t("Days measured", "Ölçülen gün"), p.active_days],
                    [t("Live samples", "Canlı ölçüm"), p.samples],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
                <small>
                  {t(
                    "Average of recorded concurrent viewer counts. Missing observations are excluded. Days use UTC.",
                    "Kaydedilen eşzamanlı izleyici sayılarının ortalamasıdır. Eksik ölçümler hesaba katılmaz. Günler UTC’ye göre sayılır.",
                  )}
                </small>
              </section>
            ) : (
              <small>
                {t(
                  "No live viewer samples in the last 30 days.",
                  "Son 30 günde canlı izleyici ölçümü yok.",
                )}
              </small>
            )}
            {rating?.active && d.kit === "yes" && (
              <Passport tr={tr} r={rating} />
            )}{" "}
          </div>
        )}
        {d.kit === "yes" && (
          <>
            {d.schedule && (
              <div className="sheet">
                <b className="row">
                  <CalendarDays size={17} />
                  {t("Streaming schedule", "Yayın takvimi")}
                </b>
                <p>{d.schedule}</p>
              </div>
            )}
            {[1, 2, 3].some((i) => d["service" + i]) && (
              <section className="sheet packages25">
                <h3>
                  <Layers size={17} />
                  {t("Sponsorship packages", "Sponsorluk paketleri")}
                </h3>
                {[1, 2, 3].map(
                  (i) =>
                    d["service" + i] && (
                      <div className="row split" key={i}>
                        <b>{d["service" + i]}</b>
                        <strong className="link">
                          {money(Math.round(Number(d["price" + i]) * 100))}
                        </strong>
                      </div>
                    ),
                )}
              </section>
            )}{" "}
            {work && Number(work.approved) > 0 && (
              <section className="sheet proof25">
                <h3>
                  {t(
                    "Approved test collaborations",
                    "Onaylı test iş birlikleri",
                  )}
                </h3>
                <div className="row split">
                  <small>{t("Deliveries", "Teslimatlar")}</small>
                  <b>{work.approved}</b>
                </div>
                <div className="row split">
                  <small>
                    {t(
                      "Distinct verified brands",
                      "Farklı doğrulanmış markalar",
                    )}
                  </small>
                  <b>{work.partners}</b>
                </div>
              </section>
            )}
            {portfolio.length > 0 && (
              <section className="sheet stack">
                <h3>
                  {t(
                    "Portfolio · test campaigns",
                    "Portföy · test kampanyaları",
                  )}
                </h3>
                {portfolio.map((x) => (
                  <div className="row split" key={String(x.period) + x.format}>
                    <span>
                      {x.period} ·{" "}
                      {t(
                        String(x.format),
                        typeLabels[types.indexOf(String(x.format))] ||
                          String(x.format),
                      )}
                    </span>
                    <strong>
                      {x.n} {t("approved", "onaylı")}
                    </strong>
                  </div>
                ))}
              </section>
            )}
            {trustScore !== null && (
              <section className="sheet stack">
                <b>Trust Score · {trustScore}/100</b>
                <small>
                  {t(
                    "Test agreements only. Mean brand rating × 20, from at least three verified brands. Refunds excluded.",
                    "Yalnızca test anlaşmaları. En az üç doğrulanmış markanın verdiği puanların ortalaması × 20. İadeler hariç.",
                  )}
                </small>
              </section>
            )}
            {feedback?.stars && (
              <div className="sheet row split">
                <b>
                  {t("Verified brand ratings", "Doğrulanmış marka puanları")} ·{" "}
                  {feedback.n}
                </b>
                <strong>{feedback.stars}/5</strong>
              </div>
            )}
          </>
        )}
      </article>
      {agency ? (
        <Form
          op="invite"
          fields={{ handle }}
          label={t("Invite to agency", "Ajansa davet et")}
          back="/hub?tab=contacts"
        />
      ) : (
        !a && (
          <a className="btn primary" href="/access?mode=register&role=brand">
            {t("Join as a brand", "Marka olarak katıl")}
          </a>
        )
      )}
      {brand && !cs.length && (
        <a className="btn" href="/hub?tab=create">
          {t(
            "Create a campaign to make an offer",
            "Teklif için kampanya oluştur",
          )}
        </a>
      )}
      {cs.map((c) => {
        const m = match(
          c.brief,
          d,
          p.country,
          p.metrics && p.avgview != null ? Number(p.avgview) : null,
          { fee: c.fee, rating },
        );
        return (
          <div id={"offer-" + c.id} className="panel stack" key={c.id}>
            <h3>
              {c.title} · {money(c.fee)}
            </h3>
            <Fit m={m} tr={tr} />
            {m.eligible && p.updated && (
              <Form
                op="direct"
                fields={{ handle, campaign: c.id }}
                back="/hub?tab=deals"
                label={t("Send sponsorship offer", "Sponsorluk teklifi gönder")}
              >
                <Note
                  label={t("Terms and expectations", "Koşullar ve beklentiler")}
                />
              </Form>
            )}
          </div>
        );
      })}
    </section>
  );
}
