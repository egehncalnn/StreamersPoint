import { prefs } from "@/lib/locale";
import { trusted } from "@/lib/auth";
import { access } from "@/lib/access";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
export async function POST(req: Request) {
  if (!trusted(req)) return new Response(null, { status: 403 });
  const a = await access();
  if (
    !a ||
    !["creator", "brand"].includes(a.role) ||
    a.profile?.details.age === "minor"
  )
    return new Response(null, { status: 403 });
  const { lang } = await prefs();
  await rows(
    sql`insert into mail_locales(uid,locale) values(${a.user.id},${lang}) on conflict(uid) do update set locale=excluded.locale where mail_locales.locale<>excluded.locale`,
  );
  await rows(
    sql`insert into activity_days(uid,day) values(${a.user.id},(now() at time zone 'UTC')::date) on conflict do nothing`,
  );
  return new Response(null, { status: 204 });
}
