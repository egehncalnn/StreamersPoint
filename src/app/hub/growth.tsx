import { prefs as requestLocale } from "@/lib/locale";
import { sql } from "drizzle-orm";
import { rows } from "@/lib/network";
import { difference } from "@/lib/agenda";
export async function Growth({
  id,
  provider,
  n,
  tr,
}: {
  id: string;
  provider: string;
  n: number;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  type Period = {
    recent: boolean;
    mean: number;
    peak: number;
    days: number;
    streams: number;
    samples: number;
  };
  const history = await rows<Period>(sql`with observations as (
select (m.measured at time zone 'UTC')::date as observed_day,m.started,m.viewers from metrics m join connections k using(uid,provider,external)
where m.uid=${id} and m.provider=${provider} and m.live and m.viewers is not null and m.measured>=((now() at time zone 'UTC')::date-${2 * n}::int)::timestamp at time zone 'UTC' and m.measured<((now() at time zone 'UTC')::date)::timestamp at time zone 'UTC'
) select observed_day>=(now() at time zone 'UTC')::date-${n}::int as recent,round(avg(viewers))::int mean,max(viewers)::int peak,count(distinct started)::int streams,count(distinct observed_day)::int as days,count(*)::int samples from observations group by 1`);
  const before = history.find((v) => !v.recent),
    current = history.find((v) => v.recent);
  if (!current && !before) return null;
  const labels = [
    ["mean", t("Average viewers", "Ortalama izleyici")],
    ["peak", t("Peak viewers", "Zirve izleyici")],
    ["days", t("Active days", "Yayın günü")],
    ["streams", t("Observed streams", "Gözlenen yayın")],
  ] as const;
  const fmt = new Intl.NumberFormat(
    spText.lang === "en" ? "en-GB" : spText.lang,
    {
      maximumFractionDigits: 1,
      signDisplay: "exceptZero",
    },
  );
  return (
    <section className="sheet stack periodGrowth">
      <b>
        {t("Period comparison", "Dönem karşılaştırması")} · {n}{" "}
        {t("days", "gün")}
      </b>
      <small>
        {t(
          "Previous → latest complete UTC days. Today is excluded. Days without data are not zero.",
          "Önceki → son tamamlanan UTC günleri. Bugün hariçtir. Ölçümsüz günler sıfır sayılmaz.",
        )}
      </small>
      <div className="trendColumns">
        {labels.map(([key, label]) => {
          const a = before?.[key],
            b = current?.[key],
            d = difference(a, b);
          const max = Math.max(a || 0, b || 0, 1);
          return (
            <div key={key}>
              <small>{label}</small>
              <b>
                {a ?? "—"} → {b ?? "—"}
              </b>
              <div className="miniTracks" aria-hidden>
                {[a, b].map((v, i) => (
                  <i key={i} style={{ width: ((v || 0) * 100) / max + "%" }} />
                ))}
              </div>
              <span>{d === null ? "—" : fmt.format(d) + "%"}</span>
            </div>
          );
        })}
      </div>
      <small>
        {t("Viewer samples", "İzleyici ölçümleri")} · {before?.samples ?? "—"} →{" "}
        {current?.samples ?? "—"}
      </small>
    </section>
  );
}
