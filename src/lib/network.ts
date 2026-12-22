import { currentKick } from "./kick-owner";
import { sql, type SQL } from "drizzle-orm";
import { database } from "./db";
import { z } from "zod";
export type Row = Record<string, string | number | boolean | null>;
export async function rows<T = Row>(q: SQL) {
  return (await database().execute(q)).rows as T[];
}
export const money = (v: unknown) => {
  const n = BigInt(String(v ?? 0));
  return "$" + n / 100n + "." + String(n % 100n).padStart(2, "0");
};
export const cents = z
  .string()
  .regex(/^\d{1,9}(\.\d{1,2})?$/)
  .transform((s) => {
    const [n, d = ""] = s.split(".");
    return BigInt(n) * 100n + BigInt(d.padEnd(2, "0"));
  })
  .refine((n) => n > 0n);
import { types } from "./launch";
export const formats = types;
export const brief = z.object({
  goal: z.string().trim().min(2),
  platform: z.enum(["Kick", "Twitch", "Kick + Twitch"]),
  category: z.string().min(1),
  language: z.string().min(1),
  country: z.string().min(1),
  audience: z.string().min(1),
  format: z.enum(formats),
  deliverables: z.string().min(2),
  reporting: z.string().max(2400).optional(),
  conditions: z.string().min(2),
  minimum: z.coerce.number().int().min(0).max(99999999),
  landing: z.string().max(500).optional(),
  assets: z.union([z.literal(""), z.url({ protocol: /^https$/ })]),
});
export type Brief = z.infer<typeof brief>;
export { match, normalizeTag } from "./match";
export const publicCreator = sql`p.details->>'channel' ~* '^https://(www[.])?kick[.]com/' and not exists(select 1 from market_limits ml where ml.uid=p.user_id) and p.listed and p.details->>'age'='adult' and not coalesce(pref.paused,false)`;
export const opportunity = sql`(c.brief->>'platform') like 'Kick%' and not c.held and not exists(select 1 from market_limits ml where ml.uid=c.brand) and c.state in ('recruiting','published','active') and c.deadline>=current_date and exists(select 1 from brand_checks bc where bc.uid=c.brand) and (select count(*)<c.slots and coalesce(sum(pm.cents) filter(where pm.refunded is null),0)+c.fee<=c.total from payments pm join applications aa on aa.id=pm.deal where aa.campaign=c.id and pm.voided is null)`;
export const stats = sql`select uid,round(avg(viewers)) as avgview,max(viewers) peak,count(distinct started) sessions,count(*)::int samples,count(distinct (measured at time zone 'UTC')::date)::int active_days,max(measured) refreshed from metrics m join connections k using(uid,provider,external) join profiles p on p.user_id=m.uid where ${currentKick} and lower(m.slug)=lower(k.slug) and live and viewers is not null and measured<=now() and measured>now()-interval '30 days' group by uid`;
