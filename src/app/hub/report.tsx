import { prefs as requestLocale } from "@/lib/locale";
import { performance } from "@/lib/campaign-data";
import { sql } from "drizzle-orm";
import { rows, money } from "@/lib/network";
import { Print, Live } from "./live";
export async function CampaignReport({
  tr,
  id,
  selected,
  days,
}: {
  tr: boolean;
  id: string;
  selected?: string;
  days: number;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const cs = await rows(
    sql`select id,title,total,starts::text starts,ends::text ends from campaigns where brand=${id} order by created desc`,
  );
  if (!cs.length)
    return (
      <a className="link" href="/hub?tab=create">
        {t("Create a campaign", "Kampanya oluştur")} →
      </a>
    );
  const c = cs.find((x) => x.id === selected) || cs[0],
    list = await performance(id, String(c.id), days);
  const repeat = await rows<{ handle: string; jobs: number }>(
    sql`select p.handle,count(distinct a.campaign)::int jobs from applications a join campaigns c on c.id=a.campaign join profiles p on p.user_id=a.creator join deliverables d on d.deal=a.id where c.brand=${id} and d.approved is not null group by p.handle having count(distinct a.campaign)>1 order by jobs desc,p.handle limit 20`,
  );
  const accepted = list.filter((x) => x.signed),
    visits = list.reduce((n, x) => n + (x.visits || 0), 0),
    hits = list.reduce((n, x) => n + (x.clicks || 0), 0);
  return (
    <article className="sheet document stack">
      <div className="row split">
        <span className="eyebrow">
          {t("Campaign Insights", "Kampanya performansı")} · StreamersPoint
        </span>
        <Print tr={tr} />
      </div>
      <Live interval={300000} />
      <h3>{c.title}</h3>
      <form action="/hub" className="row">
        <input type="hidden" name="tab" value="analytics" />
        <input type="hidden" name="days" value={days} />
        <select
          style={{ maxWidth: "100%" }}
          name="campaign"
          aria-label={t("Campaign", "Kampanya")}
          defaultValue={String(c.id)}
        >
          {cs.map((x) => (
            <option key={String(x.id)} value={String(x.id)}>
              {x.title}
            </option>
          ))}
        </select>
        <button className="btn">{t("Show", "Göster")}</button>
      </form>
      <small>
        {c.starts} → {c.ends} · {t("All agreements", "Tüm anlaşmalar")}
      </small>
      <div className="feeBoard">
        {[
          [t("Applications & invitations", "Başvuru ve davet"), list.length],
          [t("Agreements", "Anlaşma"), accepted.length],
          [
            t("Acceptance rate", "Anlaşma oranı"),
            list.length
              ? Math.round((100 * accepted.length) / list.length) + "%"
              : "—",
          ],
          [
            t("Test commitments", "Test taahhüdü"),
            money(accepted.reduce((n, x) => n + BigInt(x.cost ?? 0), 0n)),
          ],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="stack">
        <small>
          {t(
            "Committed share of this campaign budget",
            "Kampanya bütçesinin taahhüt edilen kısmı",
          )}{" "}
          · {money(c.total)} {t("total", "toplam")}
        </small>
        <progress
          aria-label={t("Budget used", "Kullanılan bütçe")}
          style={{ width: "100%", accentColor: "var(--violet)" }}
          max={Number(c.total)}
          value={accepted.reduce((n, x) => n + Number(x.cost || 0), 0)}
        />
      </div>
      <section className="evidence15" data-outcome="">
        <div className="row split">
          <b>{t("Delivery and coverage", "Teslimat ve ölçüm kapsamı")}</b>
          <small>
            {days} {t("days", "gün")} · UTC
          </small>
        </div>
        <div className="measureGrid">
          {[
            [
              t("Approved · all dates", "Onaylanan · tüm dönem"),
              accepted.filter((x) => x.approved).length +
                " / " +
                accepted.length,
            ],
            [
              t("Creators measured", "Ölçülen yayıncı"),
              accepted.filter((x) => Number(x.samples) > 0).length +
                " / " +
                accepted.length,
            ],
            [t("Page views", "Sayfa görüntüleme"), visits],
            [t("Outbound clicks", "Dış tıklama"), hits],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <small>
          {!accepted.length
            ? t(
                "Results appear once a contract is signed.",
                "İlk sözleşme imzalandığında sonuçlar burada görünür.",
              )
            : accepted.some((x) => !x.samples)
              ? t(
                  "Some channels have no shared observations in this window. A dash means unavailable.",
                  "Bazı kanallarda dönem içinde paylaşılmış ölçüm yok. Çizgi, verinin bulunmadığı anlamına gelir.",
                )
              : t(
                  "Each contracted creator has at least one shared live sample.",
                  "Sözleşmeli her yayıncı için en az bir canlı ölçüm var.",
                )}
        </small>
      </section>
      <b>
        {t("Clicks per 100 page views", "100 görüntüleme başına tıklama")} ·{" "}
        {visits ? ((100 * hits) / visits).toFixed(1) : "—"}
      </b>
      <small>
        {t(
          "Shared live samples from test funding within campaign dates, independent of the exact promotion time. Page and click counts can include repeats. Sales and unique reach are unavailable.",
          "Test fonlamasından itibaren kampanya tarihlerinde paylaşılan canlı ölçümler gösterilir. Tanıtım anı ayrıca ölçülmez. Görüntüleme ve tıklamalar tekrar içerebilir. Satış ve tekil erişim ölçülmüyor.",
        )}
      </small>
      <div style={{ overflowX: "auto", maxWidth: "100%" }}>
        <table className="results15">
          <thead>
            <tr>
              {[
                t("Creator", "Yayıncı"),
                t("Avg.", "Ort."),
                t("Peak", "Zirve"),
                t("Samples", "Ölçüm"),
                t("Views", "Görüntüleme"),
                t("Clicks", "Tıklama"),
                t("Days measured", "Ölçülen gün"),
                t("Delivery approved", "Teslimat onayı"),
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {accepted.map((x) => (
              <tr key={x.deal}>
                {[
                  [t("Creator", "Yayıncı"), "@" + x.handle],
                  [t("Avg.", "Ort."), x.avgview],
                  [t("Peak", "Zirve"), x.peak],
                  [t("Samples", "Ölçüm"), x.samples],
                  [t("Views", "Görüntüleme"), x.visits],
                  [t("Clicks", "Tıklama"), x.clicks],
                  [t("Days measured", "Ölçülen gün"), x.active_days],
                  [
                    t("Delivery approved", "Teslimat onayı"),
                    x.approved ? t("Yes", "Evet") : t("No", "Hayır"),
                  ],
                ].map(([label, value]) => (
                  <td data-label={label} key={label}>
                    {value ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row">
        {["xlsx", "csv"].map((k) => (
          <a
            className="btn"
            key={k}
            href={"/api/report?id=" + c.id + "&format=" + k + "&days=" + days}
          >
            {k === "csv" ? "CSV" : "Excel"}
          </a>
        ))}
      </div>
      <section className="stack">
        <b>
          {t(
            "Repeat partnerships · all campaigns",
            "Tekrar çalışılan yayıncılar · tüm kampanyalar",
          )}
        </b>
        <small>
          {t(
            "At least two campaigns with approved delivery. Top 20 by campaign count.",
            "Teslimatı onaylanan en az iki kampanya. Kampanya sayısına göre ilk 20.",
          )}
        </small>
        {repeat.length ? (
          repeat.map((r) => (
            <div className="row split" key={r.handle}>
              <strong>@{r.handle}</strong>
              <span>
                {r.jobs} {t("campaigns", "kampanya")}
              </span>
            </div>
          ))
        ) : (
          <small>
            {t(
              "No repeat partnerships yet.",
              "Henüz tekrarlanan iş birliği yok.",
            )}
          </small>
        )}
      </section>
    </article>
  );
}
