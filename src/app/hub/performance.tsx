import { prefs as requestLocale } from "@/lib/locale";
import { notBlocked } from "@/lib/discovery";
import { currentKick } from "@/lib/kick-owner";
import { CampaignReport } from "./report";
import { KickPanel } from "./kick-panel";
import { sql } from "drizzle-orm";
import { rows, publicCreator } from "@/lib/network";
import { type Deal } from "./queries";
export async function Analytics({
  campaign,
  tr,
  id,
  creator,
  days,
  ds,
}: {
  campaign?: string;
  tr: boolean;
  id: string;
  creator: boolean;
  days: number;
  ds: Deal[];
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const n = [7, 30, 90, 365].includes(days) ? days : 30;
  const ranking = await rows(
    sql`select p.handle,p.country,count(distinct m.started) n from profiles p join preferences pref on pref.uid=p.user_id join metrics m on m.uid=p.user_id join connections k on k.uid=m.uid and k.provider=m.provider and k.external=m.external where ${currentKick} and lower(m.slug)=lower(k.slug) and ${notBlocked(sql`p.user_id`, id)} and ${publicCreator} and pref.rankings and pref.metrics and m.measured<=now() and m.live and m.started is not null and m.measured>now()-${n}*interval '1 day' group by p.handle,p.country order by n desc,p.handle limit 20`,
  );
  const done = ds.filter((d) => d.state === "completed");
  return (
    <>
      {creator ? (
        <>
          <KickPanel id={id} tr={tr} days={n} />
        </>
      ) : (
        <>
          <CampaignReport tr={tr} id={id} selected={campaign} days={n} />
          <div className="row">
            {[7, 30, 90, 365].map((x) => (
              <a
                className={"btn " + (n === x ? "primary" : "")}
                href={
                  "?tab=analytics&days=" +
                  x +
                  "&campaign=" +
                  encodeURIComponent(campaign || "")
                }
                key={x}
              >
                {x} {t("days", "gün")}
              </a>
            ))}
          </div>
        </>
      )}
      <div className="sheet">
        <h3>
          {t(
            "Completed partnerships · all time",
            "Tamamlanan iş birlikleri · tüm zamanlar",
          )}{" "}
          · {done.length}
        </h3>
        <progress max={ds.length || 1} value={done.length} />
        {done.length > 0 && (
          <p>
            {t(
              "Achievement · First completed campaign",
              "Başarı · İlk tamamlanan kampanya",
            )}
          </p>
        )}
      </div>
      <h3>
        {t(
          "Opt-in rankings · distinct observed streams",
          "Gönüllü sıralama · gözlemlenen farklı yayınlar",
        )}
      </h3>
      {!ranking.length && (
        <p>{t("Not enough measurements.", "Yeterli ölçüm yok.")}</p>
      )}
      {ranking.map((p, i) => (
        <a
          className="sheet"
          key={String(p.handle)}
          href={"/creator/" + p.handle}
        >
          {i + 1}. @{p.handle} · {p.country} · {p.n}
        </a>
      ))}
    </>
  );
}
