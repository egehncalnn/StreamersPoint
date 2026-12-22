import { prefs as requestLocale } from "@/lib/locale";
import { levelName, targets } from "@/lib/activity";
import { type Rating } from "@/lib/ratings";
import { CalendarDays, ChevronRight } from "lucide-react";
import "./activity.css";
export async function Activity({
  r,
  tr,
  paused,
}: {
  r: Rating;
  tr: boolean;
  paused: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const { tier, weeks, counts } = r.activity;
  const next = targets[tier + 1];
  const fmt = (d: number) =>
    new Date(Date.now() - 86400000 * d).toLocaleDateString(
      spText.lang === "en" ? "en-GB" : spText.lang,
      { timeZone: "UTC", month: "short", day: "numeric" },
    );
  return (
    <section className="sheet stack rhythm">
      <div className="row split">
        <div>
          <small className="row">
            <CalendarDays />
            {t("Weekly activity", "Haftalık yayın düzeni")}
          </small>
          <h3>
            {paused
              ? t("On a break", "Arada")
              : spText(levelName(tier, tr), levelName(tier, tr)) ||
                t("Awaiting activity", "Yayın bekleniyor")}
          </h3>
        </div>
        <a href="/hub?tab=settings" className="link row">
          {paused
            ? t("Manage break", "Arayı yönet")
            : t("Take a break", "Ara ver")}
          <ChevronRight />
        </a>
      </div>
      {paused ? (
        <p>
          {t(
            "Your listing and recommendations are hidden. The last 56 days are recalculated when you return.",
            "Profilin ve önerilerin gizlendi. Döndüğünde seviye son 56 güne göre hesaplanır.",
          )}
        </p>
      ) : !r.active ? (
        <a className="link" href="/hub?tab=analytics">
          {t(
            "Verify your channel to start tracking",
            "Takibi başlatmak için kanalını doğrula",
          )}{" "}
          →
        </a>
      ) : (
        <>
          <div className="row split">
            <b>
              {weeks}/8 {t("active weeks", "aktif hafta")}
            </b>
            <small>{t("One stream per week", "Hedef haftada bir yayın")}</small>
          </div>
          <div className="weeks">
            {counts.map((n, i) => (
              <div
                className={n ? "observed" : ""}
                key={i}
                title={fmt(55 - i * 7) + " – " + fmt(49 - i * 7) + " UTC"}
              >
                <b>{n || "–"}</b>
                <small>{fmt(55 - i * 7)}</small>
              </div>
            ))}
          </div>
          <small>
            {t(
              "Streams by week, starting on the dates shown (UTC). Each stream needs three live samples.",
              "Tarihler yedi günlük dönemlerin başlangıcını gösterir (UTC). Her yayın için üç canlı ölçüm gerekir.",
            )}
          </small>
          {next && (
            <strong>
              {t("Next", "Sıradaki")} ·{" "}
              {spText(levelName(tier + 1, tr), levelName(tier + 1, tr))}
            </strong>
          )}
          <details>
            <summary>{t("Level requirements", "Seviye koşulları")}</summary>
            {targets.map((g, i) => (
              <div className="row split tierLine" key={i}>
                <b>{spText(levelName(i, tr), levelName(i, tr))}</b>
                <span>
                  {g.weeks} {t("weeks", "hafta")}
                  {g.score > 0 ? " · SP ≥ " + g.score : ""}
                  {g.jobs > 0
                    ? " · " +
                      g.jobs +
                      t(" completed", " tamamlanan iş") +
                      " · ≥ " +
                      g.completion +
                      "%"
                    : ""}
                </span>
              </div>
            ))}
            <p>
              {t(
                "Levels use the last eight weeks, preliminary SP Score and all-time campaign completion. Follower counts are excluded.",
                "Seviyede son sekiz haftanın düzeni, SP ön puanı ve tüm zamanların kampanya tamamlama oranı kullanılır. Takipçi sayısı hesaba katılmaz.",
              )}
            </p>
          </details>
        </>
      )}
    </section>
  );
}
