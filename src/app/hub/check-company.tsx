import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import type { Evidence } from "./verify";
export async function CheckCompany({
  e,
  owner,
  tr,
}: {
  e: Evidence;
  owner: string;
  tr: boolean;
}) {
  const host = URL.parse(e.website)?.hostname.replace(/^www\./, "");
  if (!host) return null;
  const [result] = await rows(
    sql`select count(*)::int n from profiles p join memberships m on m.user_id=p.user_id and m.role='brand' where p.user_id<>${owner} and (regexp_replace(lower(split_part(split_part(p.details->>'website','/',3),':',1)),'^www[.]','')=${host} or (p.country=${e.country} and length(trim(${e.registration || ""}::text))>=4 and lower(trim(p.details->>'registration'))=lower(trim(${e.registration || ""}::text))))`,
  );
  if (!result.n) return null;
  return (
    <div className="reviewNote">
      <b>
        {tr ? "Benzer şirket kaydı" : "Similar company records"} · {result.n}
      </b>
      <p>
        {tr
          ? "Aynı site alan adı veya ülkedeki sicil referansı başka profillerde de geçiyor. Şube, ajans ve yetki durumunu ayrıca doğrula."
          : "Another profile uses the same host or national registration reference. Check branches, agency status and authority separately."}
      </p>
    </div>
  );
}
