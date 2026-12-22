import { sql, type SQL } from "drizzle-orm";
export const currentKick = sql`k.provider='Kick' and k.updated between now()-interval '24 hours' and now() and k.last_error is distinct from 'channel' and lower(split_part(split_part(p.details->>'channel','?',1),'#',1)) in ('https://kick.com/'||lower(k.slug),'https://kick.com/'||lower(k.slug)||'/','https://www.kick.com/'||lower(k.slug),'https://www.kick.com/'||lower(k.slug)||'/')`;
export function verifiedKick(uid: SQL) {
  return sql<boolean>`exists(select 1 from profiles p join connections k on k.uid=p.user_id where p.user_id=${uid} and ${currentKick})`;
}
export const lockKick = (uid: unknown) =>
  sql`select k.external from profiles p join connections k on k.uid=p.user_id where p.user_id=${uid} and p.details->>'age'='adult' and ${currentKick} for share of p,k`;
