import { coverage } from "@/lib/collector";
import { prefs } from "@/lib/locale";
export async function Coverage({ id }: { id: string }) {
  const { t, lang } = await prefs(),
    c = await coverage(id);
  return (
    <details data-coverage="">
      <summary style={{ cursor: "pointer", fontSize: 14 }}>
        {t("30-day monitoring coverage", "30 günlük izleme kapsamı")} ·{" "}
        <b>
          {c.slots > 0 && c.percent === 0
            ? "<0.1"
            : c.percent.toLocaleString(lang)}
          %
        </b>
      </summary>
      <small>
        {c.slots.toLocaleString(lang)} / {(8640).toLocaleString(lang)} ·{" "}
        {t(
          "Five-minute windows with a live viewer count or offline status. Time before connection and missed checks reduce coverage.",
          "İzleyici sayısı veya çevrimdışı durumu alınan beş dakikalık aralıklar. Bağlantı öncesi süre ve kaçırılan kontroller kapsamı düşürür.",
        )}
      </small>
    </details>
  );
}
