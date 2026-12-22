import { ownAccount } from "@/lib/access";
import { database } from "@/lib/db";
import { audit } from "@/lib/schema";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import { eq } from "drizzle-orm";
export async function GET() {
  const a = await ownAccount();
  if (!a) return new Response(null, { status: 401 });
  const events = await database()
    .select()
    .from(audit)
    .where(eq(audit.userId, a.user.id));
  return Response.json(
    {
      user: a.user,
      role: a.role,
      profile: a.profile,
      events,
      mailLocale: (
        await rows(sql`select locale from mail_locales where uid=${a.user.id}`)
      )[0]?.locale,
      activityDays: await rows(
        sql`select day,first_seen from activity_days where uid=${a.user.id}`,
      ),
      collections: await rows(
        sql`select label,p.handle from favorite_groups fg join profiles p on p.user_id=fg.target where fg.actor=${a.user.id}`,
      ),
      pilotResponses: await rows(
        sql`select task,result,reason,updated from pilot_responses where uid=${a.user.id}`,
      ),
      drafts: await rows(
        sql`select * from campaign_drafts where brand=${a.user.id}`,
      ),
      campaigns: await rows(
        sql`select * from campaigns where brand=${a.user.id}`,
      ),
      applications: await rows(
        sql`select * from applications where creator=${a.user.id}`,
      ),
      offers: await rows(
        sql`select * from revisions where author=${a.user.id}`,
      ),
      messages: await rows(
        sql`select * from messages where sender=${a.user.id}`,
      ),
      preferences: await rows(
        sql`select * from preferences where uid=${a.user.id}`,
      ),
      history: await rows(
        sql`select * from stream_history where uid=${a.user.id}`,
      ),
      metrics: await rows(sql`select * from metrics where uid=${a.user.id}`),
      reviews: await rows(sql`select * from reviews where owner=${a.user.id}`),
      settlements: await rows(
        sql`select pm.* from payments pm join applications a on a.id=pm.deal join campaigns c on c.id=a.campaign where c.brand=${a.user.id} or a.creator=${a.user.id}`,
      ),
      agreementHistory: await rows(
        sql`select l.deal,l.kind,l.note,l.proof,l.created from agreement_log l join applications a on a.id=l.deal join campaigns c on c.id=a.campaign where c.brand=${a.user.id} or a.creator=${a.user.id} order by l.id`,
      ),
      tickets: await rows(
        sql`select t.*,p.body,p.staff,p.created from tickets t join ticket_posts p on p.ticket=t.id where t.owner=${a.user.id} order by p.id`,
      ),
      ratings: await rows(
        sql`select f.* from brand_feedback f join applications a on a.id=f.deal join campaigns c on c.id=a.campaign where c.brand=${a.user.id}`,
      ),
      contracts: await rows(
        sql`select k.* from contracts k join applications a on a.id=k.deal join campaigns c on c.id=a.campaign where c.brand=${a.user.id} or a.creator=${a.user.id}`,
      ),
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": 'attachment; filename="streamerspoint.json"',
      },
    },
  );
}
