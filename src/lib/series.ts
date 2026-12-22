import { rows } from "./network";
import { sql } from "drizzle-orm";
export type Day = {
  day: string;
  mean: number | null;
  peak: number | null;
  samples: number;
};
export async function report(id: string, n: number, provider = "Kick") {
  const from = sql`(date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') - (${n - 1}::integer * interval '1 day')`;
  const [connection] = await rows(
    sql`select slug,last_error,updated,sync_after from connections where provider=${provider} and uid=${id}`,
  );
  const [last] = await rows(
    sql`select viewers,measured,live,category from metrics where external=(select external from connections where uid=${id} and provider=${provider}) and uid=${id} and provider=${provider} and measured<=now() order by measured desc,id desc limit 1`,
  );
  const [summary] = await rows(
    sql`select round(avg(viewers)) mean,max(viewers) peak,count(distinct started) streams,count(viewers) samples,count(*) records from (select viewers,started from metrics where external=(select external from connections where uid=${id} and provider=${provider}) and uid=${id} and provider=${provider} and measured<=now() and measured>=${from} and live) v`,
  );
  const days = await rows<Day>(
    sql`with daily as (select (measured at time zone 'UTC')::date d,round(avg(viewers),1)::float8 mean,max(viewers) peak,count(viewers)::int samples from metrics where external=(select external from connections where uid=${id} and provider=${provider}) and uid=${id} and provider=${provider} and live and measured<=now() and measured>=${from} group by 1) select to_char(x,'YYYY-MM-DD') AS "day",mean,peak,coalesce(samples,0) samples from generate_series(((${from}) at time zone 'UTC'),now() at time zone 'UTC',interval '1 day') x left join daily on x::date=d order by x`,
  );
  const [health] =
    await rows(sql`with samples as (select *,lag(measured) over w prev,lag(started) over w prior,lag(live) over w was_live from metrics where uid=${id} and provider=${provider} and external=(select external from connections where uid=${id} and provider=${provider}) and measured<=now() and measured>=${from} window w as (order by measured,id))
select count(distinct (measured at time zone 'UTC')::date) filter(where live) days,
count(*) filter(where measured-prev>interval '12 minutes') gaps,round(sum(extract(epoch from measured-prev)/60) filter(where live and was_live and started=prior and measured-prev<=interval '12 minutes')) minutes, min(measured) first from samples`);
  const sessions = await rows(
    sql`select v.*,(select min(m.measured) from metrics m where m.uid=${id} and m.provider=${provider} and m.external=(select external from connections where uid=${id} and provider=${provider}) and m.measured>v.latest and (not m.live or (m.started is not null and m.started<>v.started))) ended_by from (select started,max(measured) latest,round(avg(viewers)) mean,max(viewers) peak,count(viewers) samples,(array_agg(category order by measured desc))[1] category from metrics where external=(select external from connections where uid=${id} and provider=${provider}) and uid=${id} and provider=${provider} and live and started is not null and measured<=now() and measured>=${from} group by started order by latest desc limit 40) v order by v.latest desc`,
  );
  return { health, days, summary, sessions, last, connection };
}

export async function kickPeriods(id: string) {
  return rows<{
    days: number;
    mean: number | null;
    peak: number | null;
    streams: number;
    samples: number;
    active: number;
    checks: number;
  }>(sql`
 with periods as (select n,(date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')-(n-1)*interval '1 day' as since from (values(7),(30),(90)) p(n)),
 observations as (select m.measured,m.live,m.started,m.viewers from metrics m join connections k using(uid,provider,external)
 where m.uid=${id} and m.provider='Kick' and lower(m.slug)=lower(k.slug) and m.measured<=now() and m.measured>=(select min(since) from periods))
 select p.n as days,round(avg(viewers) filter(where live),1)::float8 as mean,max(viewers) filter(where live) as peak,
 (count(distinct started) filter(where live))::int as streams,(count(viewers) filter(where live))::int as samples,
 (count(distinct (measured at time zone 'UTC')::date) filter(where live))::int as active,count(measured)::int as checks
 from periods p left join observations on measured>=p.since group by p.n order by p.n`);
}
