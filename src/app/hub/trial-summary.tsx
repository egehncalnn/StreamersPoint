import { prefs as requestLocale } from "@/lib/locale";
import { tasks, reasons, type Answer } from "@/lib/trial";
import { addresses } from "@/lib/pilot";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
export async function TrialSummary({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const counts = await rows<Answer & { n: number }>(
    sql`select r.task,r.result,r.reason,count(*)::int n from pilot_responses r join users u on u.id=r.uid where lower(u.email) in (select jsonb_array_elements_text(${JSON.stringify(addresses())}::jsonb)) group by r.task,r.result,r.reason`,
  );
  const stats = tasks
    .map(([task, , en, tu]) => {
      const data = counts.filter((c) => c.task === task);
      const sum = (test: (c: Answer) => boolean) =>
        data.reduce((n, c) => n + (test(c) ? c.n : 0), 0);
      const issue = (Object.keys(reasons) as Answer["reason"][])
        .filter((k) => k !== "none")
        .map((k) => ({ reason: k, count: sum((c) => c.reason === k) }))
        .sort((a, b) => b.count - a.count)[0];
      return {
        task,
        title: t(en, tu),
        total: sum(() => true),
        alone: sum((c) => c.result === "alone"),
        help: sum((c) => c.result === "assisted"),
        stuck: sum((c) => c.result === "stuck"),
        issue,
      };
    })
    .sort((a, b) => b.stuck - a.stuck || b.help - a.help || b.total - a.total);
  return (
    <section className="sheet stack trialSummary">
      <h3>{t("Pilot usability", "Pilot kullanım sonuçları")}</h3>
      <small>
        {t(
          "Self-reported by current invitees. One response per account and task. Unrated tasks do not count as failures.",
          "Güncel davetlilerin beyanlarıdır. Her hesap görev başına tek yanıt verebilir. Yanıtsız görevler başarısız sayılmaz.",
        )}
      </small>
      {!counts.length ? (
        <p>
          {t(
            "No responses yet. Invited brands and creators can rate tasks in their dashboard.",
            "Henüz yanıt yok. Davetli markalar ve yayıncılar panelden görevleri değerlendirebilir.",
          )}
        </p>
      ) : (
        stats
          .filter((s) => s.total)
          .map((s) => (
            <div key={s.task} data-task={s.task} className="trialStat">
              <div className="row split">
                <b>{s.title}</b>
                <span>
                  {s.total} {t("responses", "yanıt")}
                </span>
              </div>
              <div className="trialBar" aria-hidden>
                {[s.alone, s.help, s.stuck].map((n, i) => (
                  <i key={i} style={{ width: (n / s.total) * 100 + "%" }} />
                ))}
              </div>
              <small>
                {t("Independent", "Tek başına")} {s.alone} ·{" "}
                {t("With help", "Yardımla")} {s.help} · {t("Stuck", "Takıldı")}{" "}
                {s.stuck}
              </small>
              {s.issue.count > 0 && (
                <div>
                  {t("Frequent obstacle", "Sık bildirilen engel")} ·{" "}
                  {spText(
                    reasons[s.issue.reason][0],
                    reasons[s.issue.reason][1],
                  )}{" "}
                  ({s.issue.count})
                </div>
              )}
            </div>
          ))
      )}
    </section>
  );
}
