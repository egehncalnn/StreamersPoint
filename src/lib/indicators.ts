import { sql } from "drizzle-orm";
export function trust(stars: number, brands: number, count: number) {
  return brands >= 3 &&
    count >= 3 &&
    Number.isFinite(stars) &&
    stars >= 1 &&
    stars <= 5
    ? Math.round(stars * 20)
    : null;
}
export const rising = sql<boolean>`exists(
select 1 from (select m.measured>now()-interval '14 days' recent,avg(m.viewers) mean
from metrics m join connections co using(uid,provider,external)
where m.uid="profiles"."user_id" and m.provider='Kick' and lower(co.slug)=lower(m.slug) and m.live and m.viewers is not null and m.measured between now()-interval '28 days' and now()
group by 1 having count(*)>=12 and count(distinct (m.measured at time zone 'UTC')::date)>=3) periods
having count(*)=2 and min(mean)>0 and max(mean) filter(where recent)<500 and max(mean) filter(where recent)>=1.2*max(mean) filter(where not recent) and max(mean) filter(where recent)-max(mean) filter(where not recent)>=5)`;
