import { rows } from "./network";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { ownLanding } from "./launch";
export async function promotion(code: string) {
  if (!z.uuid().safeParse(code).success) return;
  const [r] = await rows(
    sql`select c.title,c.brief->>'landing' link,p.display,p.details->>'website' site from promo_links l join applications a on a.id=l.deal join campaigns c on c.id=a.campaign join profiles p on p.user_id=c.brand join brand_checks bc on bc.uid=c.brand join payments pm on pm.deal=a.id where l.code=${code} and c.state='active' and not c.held and pm.funded is not null and pm.voided is null and pm.refunded is null and (now() at time zone 'UTC')::date between c.starts and c.ends and not exists(select 1 from reviews where deal=a.id and kind='dispute' and decision is null) and not exists(select 1 from market_limits where uid in (c.brand,a.creator))`,
  );
  if (r && ownLanding(String(r.link), String(r.site)))
    return {
      link: String(r.link),
      title: String(r.title),
      name: String(r.display),
    };
}
