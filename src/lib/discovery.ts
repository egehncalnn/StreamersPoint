import { sql, type SQL } from "drizzle-orm";
// Never infer live status from an old broadcast or a disconnected account.
export function recentLive(uid: SQL) {
  return sql<boolean>`exists(select 1 from connections conn join preferences prefs on prefs.uid=conn.uid and prefs.metrics and not prefs.paused
cross join lateral (select m.live,m.measured from metrics m where m.uid=conn.uid and m.provider=conn.provider and m.external=conn.external and lower(m.slug)=lower(conn.slug) order by m.measured desc,m.id desc limit 1) latest
where conn.uid=${uid} and conn.provider ='Kick' and conn.last_error is null and latest.live and latest.measured between now()-interval '10 minutes' and now())`;
}
export function notBlocked(uid: SQL, viewer?: string) {
  return viewer
    ? sql`not exists(select 1 from links l where l.kind='block' and ((l.actor=${uid} and l.target=${viewer}) or (l.target=${uid} and l.actor=${viewer})))`
    : sql`true`;
}
