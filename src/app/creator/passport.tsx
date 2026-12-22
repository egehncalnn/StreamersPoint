import { prefs as requestLocale } from "@/lib/locale";
import type { Rating } from "@/lib/ratings";
import { BadgeCheck } from "lucide-react";
export async function Passport({ tr, r }: { tr: boolean; r: Rating }) {
  const spText = (await requestLocale()).t;
  const weeks = r.weekCounts || [],
    max = Math.max(1, ...weeks),
    t = spText;
  return (
    <section className="spPassport stack">
      <div className="row split">
        <b className="row">
          <BadgeCheck /> Creator Passport
        </b>
        <small>{t("Last 8 weeks", "Son 8 hafta")} · UTC</small>
      </div>
      <div className="spWeeks">
        {weeks.map((n, i) => (
          <div key={i}>
            <strong>{n || "—"}</strong>
            <div
              style={{ height: (n / max) * 54 + 3, opacity: n ? 1 : 0.17 }}
            />
            <small>
              {i === 0
                ? t("Oldest", "İlk")
                : i === 7
                  ? t("Latest", "Son")
                  : i + 1}
            </small>
          </div>
        ))}
      </div>
      <small>
        {t(
          "Streams per week with at least three live samples. A dash means no qualifying observations.",
          "Haftalık yayın sayısı en az üç canlı ölçümü olan yayınları kapsar. Çizgi, yeterli ölçüm bulunmadığını gösterir.",
        )}
      </small>
      {r.value !== null && (
        <details>
          <summary>
            {t("How SP Score works", "SP Score nasıl hesaplanır?")}
          </summary>
          <p>
            {t("Regularity", "Düzen")} {r.regularity}/100 ·{" "}
            {t("Stability", "İstikrar")} {r.stability}/100 ·{" "}
            {t("Completion", "Tamamlama")} {r.completion ?? "—"}
            {r.completion != null ? "%" : ""}
          </p>
          <small>
            {t(
              "Based on the last 30 days of broadcasts and eligible commitments. The preliminary score uses available factors only.",
              "Son 30 günlük yayınları ve değerlendirilebilen taahhütleri kapsar. Ön puan yalnızca mevcut bileşenlere dayanır.",
            )}
          </small>
        </details>
      )}
    </section>
  );
}
