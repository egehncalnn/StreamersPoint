import { sql } from "drizzle-orm";
import { rows } from "./network";
export async function heartbeat(saved: number) {
  await rows(sql`insert into collector_status(provider,heartbeat,last_sample) values('Kick',now(),case when ${saved}::int>0 then now() end)
on conflict(provider) do update set heartbeat=excluded.heartbeat,last_sample=coalesce(excluded.last_sample,collector_status.last_sample)`);
}
export async function collector() {
  const [state] = await rows<{
    running: boolean;
    delayed: number;
    failed: number;
    heartbeat: string | null;
    last_sample: string | null;
  }>(sql`
 select coalesce(s.heartbeat>now()-interval '3 minutes',false) running,s.heartbeat,s.last_sample,
 (select count(*)::int from connections where provider='Kick' and sync_after<now()-interval '5 minutes') delayed,
 (select count(*)::int from connections where provider='Kick' and last_error in ('provider','sync') and (updated is null or updated<now()-interval '12 minutes')) failed
 from (values('Kick')) t(provider) left join collector_status s using(provider)`);
  return { ...state, ready: state.running && !state.delayed && !state.failed };
}
export async function coverage(uid: string) {
  const [r] = await rows<{
    slots: number;
  }>(sql`select count(distinct floor(extract(epoch from m.measured)/300))::int slots
 from metrics m join connections k using(uid,provider,external)
 where m.uid=${uid} and m.provider='Kick' and lower(m.slug)=lower(k.slug)
 and m.measured>=date_bin(interval '5 minutes',now(),timestamptz '2000-01-01 00:00:00+00')-interval '720 hours'
 and m.measured<date_bin(interval '5 minutes',now(),timestamptz '2000-01-01 00:00:00+00')
 and (not m.live or m.viewers is not null)`);
  return { slots: r.slots, percent: Math.floor((r.slots * 1000) / 8640) / 10 };
}
