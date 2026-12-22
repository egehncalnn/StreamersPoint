import {currentKick} from "./kick-owner";
import { activity } from "./activity";
import { sql } from "drizzle-orm";
import { rows, publicCreator } from "./network";
export type Evidence = {
  handle: string;
  weekCounts?: number[];
  days: number;
  sessions: number;
  samples: number;
  mean: number;
  spread: number;
  finished: number;
  due: number;
  active: boolean;
};
const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
export function rate(e: Evidence) {
  const ready =
    e.active &&
    e.sessions >= 3 &&
    e.days >= 3 &&
    e.samples >= 12 &&
    e.mean > 0 &&
    Number.isFinite(e.spread);
  const regularity = clamp((e.days * 100) / 8);
  const stability = ready ? clamp(100 * (1 - e.spread / e.mean)) : null;
  const completion = e.due > 0 ? clamp((100 * e.finished) / e.due) : null;
  const coverage = 50 + (completion === null ? 0 : 15);
  const value =
    stability === null
      ? null
      : clamp(
          (20 * regularity + 20 * stability + 15 * (completion ?? 0) + 1000) /
            coverage,
        );
  return {
    ...e,
    regularity,
    stability,
    completion,
    coverage,
    value,
    activity: activity({ ...e, value, completion }),
  };
}
export type Rating = ReturnType<typeof rate>;
export async function ratings(
  filter: { owner: string } | { handles: string[] },
) {
  if ("handles" in filter && !filter.handles.length)
    return new Map<string, Rating>();
  const evidence = await rows<Evidence>(sql`
with target as (
select p.user_id uid,p.handle,k.provider,k.external from profiles p
join memberships ms on ms.user_id=p.user_id and ms.role='creator'
left join connections k on k.uid=p.user_id and ${currentKick}
left join preferences pref on pref.uid=p.user_id
where ${
    "owner" in filter
      ? sql`p.user_id=${filter.owner}`
      : sql`${publicCreator} and pref.metrics and p.handle in (${sql.join(
          filter.handles.map((h) => sql`${h}`),
          sql`,`,
        )})`
  }
), streams as (
select t.uid,m.started,min(m.measured at time zone 'UTC')::date AS stream_day,count(*) n,avg(m.viewers) audience
from target t join metrics m using(uid,provider,external)
where m.measured<=now() and m.live and m.viewers is not null and m.started is not null and m.measured>now()-interval '30 days'
group by t.uid,t.provider,t.external,m.started having count(*)>=3
), weekly as (
select t.uid,m.started,min(m.measured at time zone 'UTC')::date as first_day
from target t join metrics m using(uid,provider,external)
where m.measured<=now() and m.live and m.started is not null and m.viewers is not null and m.measured >= (date_trunc('day',now() at time zone 'UTC')-interval '55 days') at time zone 'UTC'
group by t.uid,t.provider,t.external,m.started having count(*)>=3
), grouped as (
select uid,7-(((now() at time zone 'UTC')::date-first_day)/7) as bucket,count(*)::int as n from weekly group by uid,bucket
), history as (
select uid,count(*) sessions,count(distinct stream_day) days,sum(n) samples,avg(audience) mean,stddev_pop(audience) spread from streams group by uid
), jobs as (
select a.creator uid,count(*) filter(where a.state='completed') finished,count(*) due
from applications a join contracts x on x.deal=a.id join campaigns c on c.id=a.campaign
join (select distinct uid from target) t on t.uid=a.creator where a.state='completed' or (a.state='accepted' and c.ends<current_date and c.state not in ('cancelled','disputed') and not exists(select 1 from deliverables d where d.deal=a.id)) group by a.creator
)
select t.handle,array(select coalesce(g.n,0) from generate_series(0,7) w(i) left join grouped g on g.uid=t.uid and g.bucket=w.i order by w.i) as "weekCounts",t.linked active,coalesce(h.sessions,0)::int sessions,coalesce(h.days,0)::int days,coalesce(h.samples,0)::int samples,coalesce(h.mean,0)::float8 mean,coalesce(h.spread,0)::float8 spread,coalesce(j.finished,0)::int finished,coalesce(j.due,0)::int due
from (select distinct uid,handle,bool_or(external is not null) linked from target group by uid,handle) t left join history h using(uid) left join jobs j using(uid)`);
  return new Map(evidence.map((e) => [e.handle, rate(e)]));
}
