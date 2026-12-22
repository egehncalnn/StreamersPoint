import { currentKick } from "./kick-owner";
import { rows } from "./network";
import { sql } from "drizzle-orm";
export type Performance = {
  handle: string;
  signed: boolean;
  approved: boolean;
  observed: string | null;
  active_days: number | null;
  state: string;
  deal: string;
  visits: number | null;
  clicks: number | null;
  avgview: number | null;
  peak: number | null;
  samples: number | null;
  streams: number | null;
  cost: string | null;
  paid: string | null;
};
export async function performance(
  brand: string,
  cid: string,
  n: number | null,
) {
  return rows<Performance>(sql`select p.handle,kc.deal is not null signed,dd.approved is not null approved,m.observed,m.active_days,a.state,a.id deal,h.visits,h.clicks,m.avgview,m.peak,m.samples,m.streams,case when pm.refunded is not null then 0 when pm.voided is null then pm.cents end cost,pm.paid
from applications a join campaigns c on c.id=a.campaign join profiles p on p.user_id=a.creator
left join contracts kc on kc.deal=a.id left join deliverables dd on dd.deal=kc.deal left join preferences prefs on prefs.uid=a.creator left join payments pm on pm.deal=a.id
left join promo_links l on l.deal=a.id
left join lateral(select sum(visits)::int visits,sum(clicks)::int clicks from promo_counts where code=l.code ${n ? sql`and day>=(now() at time zone 'UTC')::date-${n - 1}::integer` : sql``}) h on true
left join lateral(select max(mt.measured) observed,count(distinct (mt.measured at time zone 'UTC')::date)::int active_days,round(avg(viewers))::int avgview,max(viewers) peak,count(viewers)::int samples,count(distinct started)::int streams from metrics mt join connections k using(uid,provider,external) where ${currentKick} and lower(mt.slug)=lower(k.slug) and mt.uid=a.creator and mt.measured<=now() and live and viewers is not null and mt.measured>=greatest(pm.funded,c.starts::timestamp at time zone 'UTC') and mt.measured<((c.ends+1)::timestamp at time zone 'UTC') ${n ? sql`and mt.measured>=((now() at time zone 'UTC')::date-${n - 1}::integer)::timestamp at time zone 'UTC'` : sql``} and position(mt.provider in c.brief->>'platform')>0) m on prefs.metrics and not prefs.paused and p.listed and p.details->>'age'='adult' and pm.funded is not null and pm.voided is null and not exists(select 1 from market_limits where uid=a.creator) and not exists(select 1 from links where kind='block' and ((actor=a.creator and target=c.brand) or (actor=c.brand and target=a.creator)))
where c.brand=${brand} and c.id=${cid} order by a.created desc`);
}
