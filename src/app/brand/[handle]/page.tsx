import { required } from "@/lib/access";
import { notFound } from "next/navigation";
import { opportunity, rows, money } from "@/lib/network";
import { notBlocked } from "@/lib/discovery";
import { prefs } from "@/lib/locale";
import { sql } from "drizzle-orm";
import { BadgeCheck } from "lucide-react";
export const metadata = { robots: { index: false, follow: false } };
export default async function Brand({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const a = await required(),
    { handle } = await params,
    { t } = await prefs();
  if (!(
    (a.role === "creator" && a.profile?.details.age === "adult") ||
    (a.role === "brand" && a.profile?.handle === handle)
  ))
    notFound();
  const [p] = await rows<{
    uid: string;
    display: string;
    country: string;
    avatar: string;
    website: string;
    industry: string;
    reviewed: string;
  }>(
    sql`select p.user_id uid,p.display,p.country,p.avatar,p.details->>'website' website,p.details->>'industry' industry,bc.reviewed from profiles p join brand_checks bc on bc.uid=p.user_id join memberships m on m.user_id=p.user_id and m.role='brand' where p.handle=${handle} and ${notBlocked(sql`p.user_id`, a.user.id)} and not exists(select 1 from market_limits where uid=p.user_id)`,
  );
  if (!p) notFound();
  const campaigns = await rows(
    sql`select c.title,c.id,c.fee,c.deadline::text deadline,c.brief->>'category' category from campaigns c where c.brand=${p.uid} and ${opportunity} order by c.deadline`,
  );
  if (!campaigns.length && a.role !== "brand") notFound();
  const site = URL.parse(p.website);
  return (
    <article className="wrap narrow block stack">
      <section className="kickIdentity" data-color="ocean">
        {p.avatar && <img src={p.avatar} className="avatar" alt="" />}
        <div>
          <small className="row">
            <BadgeCheck size={18} />
            {t("Verified brand", "Doğrulanmış marka")} ·{" "}
            {new Date(p.reviewed).toISOString().slice(0, 10)}
          </small>
          <h2>{p.display}</h2>
          <span>
            {p.country} · {p.industry}
          </span>
        </div>
      </section>
      {site?.protocol === "https:" && (
        <a className="link" target="_blank" rel="noreferrer" href={site.origin}>
          {site.hostname} ↗
        </a>
      )}
      <h3>
        {t("Open campaigns", "Açık kampanyalar")} · {campaigns.length}
      </h3>
      {campaigns.map((c) => (
        <a
          className="sheet stack"
          href={
            a.role === "brand"
              ? "/hub?tab=campaigns"
              : "/hub?tab=campaigns#campaign-" + c.id
          }
          key={String(c.id)}
        >
          <b>{c.title} ↗</b>
          <small>
            {c.category} · {money(c.fee)} · {t("Apply by", "Son başvuru")}{" "}
            {c.deadline}
          </small>
        </a>
      ))}
    </article>
  );
}
