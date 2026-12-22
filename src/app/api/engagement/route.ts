import { access } from "@/lib/access";
import { privateBeta } from "@/lib/pilot";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import { promotion } from "@/lib/promotion";
import { trusted } from "@/lib/auth";
export async function POST(r: Request) {
  if (
    !trusted(r) ||
    !Number(r.headers.get("content-length")) ||
    Number(r.headers.get("content-length")) > 48
  )
    return new Response(null, { status: 403 });
  if (privateBeta() && !(await access()))
    return new Response(null, { status: 403 });
  const [code, what] = (await r.text()).split(" ");
  if (!["visit", "click"].includes(what) || !(await promotion(code)))
    return new Response(null, { status: 404 });
  await rows(
    sql`insert into promo_counts(code,visits,clicks) values(${code},${what === "visit" ? 1 : 0},${what === "click" ? 1 : 0}) on conflict(code,day) do update set visits=promo_counts.visits+excluded.visits,clicks=promo_counts.clicks+excluded.clicks`,
  );
  return new Response(null, { status: 204 });
}
