import { prefs } from "@/lib/locale";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
export async function Weekly({ id, tr }: { id: string; tr: boolean }) {
  const { t } = await prefs();
  const data = await rows<{
    recent: boolean;
    avg: number;
    peak: number;
    n: number;
    days: number;
  }>(
    sql`select m.measured>=now()-interval '7 days' recent,round(avg(m.viewers))::int avg,max(m.viewers) peak,count(distinct m.started)::int n,count(distinct (m.measured at time zone 'UTC')::date)::int days from metrics m join connections k using(uid,provider,external) where m.uid=${id} and m.provider='Kick' and lower(m.slug)=lower(k.slug) and m.live and m.viewers is not null and m.measured between now()-interval '14 days' and now() group by 1`,
  );
  const a = data.find((r) => r.recent),
    b = data.find((r) => !r.recent);
  return (
    <section className="sheet stack">
      <div className="row split">
        <b>{t("Weekly summary", "Haftalık özet")}</b>
        <a className="link" href="/hub?tab=analytics&days=7">
          {t("Analytics", "Analiz")} ↗
        </a>
      </div>
      {!a ? (
        <small>
          {t(
            "No live readings in the last 7 days.",
            "Son 7 günde canlı yayın ölçümü yok.",
          )}
        </small>
      ) : (
        <>
          <div className="spTiles">
            {[
              [t("Streams", "Yayın"), a.n],
              [t("Days", "Gün"), a.days],
              [t("Average", "Ortalama"), a.avg],
              [t("Peak", "Zirve"), a.peak],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <small>
            {t(
              "Average concurrent viewers · last 7 days vs previous 7",
              "Ortalama eşzamanlı izleyici · son 7 gün ve önceki 7 gün",
            )}{" "}
            · {a.avg} / {b?.avg ?? "—"}{" "}
            {b?.avg ? "(" + Math.round((a.avg / b.avg - 1) * 100) + "%)" : ""}
          </small>
        </>
      )}
    </section>
  );
}
