import { prefs as requestLocale } from "@/lib/locale";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
export async function Hours({
  id,
  n,
  tr,
}: {
  id: string;
  n: number;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const slots = await rows<{
    slot: number;
    days: number;
    samples: number;
    mean: number;
  }>(
    sql`select floor(extract(hour from m.measured at time zone 'UTC')/4)::int slot,count(distinct (m.measured at time zone 'UTC')::date)::int days,count(*)::int samples,round(avg(m.viewers))::int mean from metrics m join connections k using(uid,provider,external) where m.uid=${id} and m.provider='Kick' and m.live and m.viewers is not null and m.measured between (date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') - ${n - 1}::int*interval '1 day' and now() group by 1 order by mean desc,days desc,slot`,
  );
  if (!slots.length) return null;
  const qualified = slots.filter((x) => x.days >= 3 && x.samples >= 6),
    best = qualified[0];
  const label = (i: number) =>
    [i * 4, i * 4 + 4].map((x) => String(x).padStart(2, "0") + ":00").join("–");
  return (
    <section className="sheet stack spHours">
      <b>
        {spText(
          "Average viewers by time slot",
          "Saatlere göre ortalama izleyici",
        )}{" "}
        · UTC
      </b>
      {Array.from({ length: 6 }, (_, i) => {
        const x = slots.find((s) => s.slot === i);
        return (
          <div key={i}>
            <span>{label(i)}</span>
            <meter
              aria-label={label(i)}
              min={0}
              max={slots[0].mean || 1}
              value={x?.mean || 0}
            />
            <strong>{x?.mean ?? "—"}</strong>
            <small>
              {x
                ? x.days +
                  spText(" days · ", " gün · ") +
                  x.samples +
                  spText(" samples", " ölçüm")
                : "—"}
            </small>
          </div>
        );
      })}
      <small>
        {qualified.length >= 2 &&
          spText("Highest average", "En yüksek ortalama") +
            " · " +
            qualified
              .filter((x) => x.mean === best.mean)
              .map((x) => label(x.slot))
              .join(", ") +
            " UTC. "}
        {spText(
          "Comparison requires at least two slots with 3 days and 6 live samples each.",
          "Karşılaştırma için en az iki aralıkta ayrı ayrı 3 gün ve 6 canlı ölçüm gerekir.",
        )}
      </small>
    </section>
  );
}
