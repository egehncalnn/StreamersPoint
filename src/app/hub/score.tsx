import { prefs as requestLocale } from "@/lib/locale";
import type { Rating } from "@/lib/ratings";
import "./score.css";
export async function Score({ r, tr }: { r: Rating; tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const parts = [
    [t("Regularity", "Yayın düzeni"), 20, r.regularity],
    [t("Viewer stability", "İzleyici istikrarı"), 20, r.stability],
    [t("Completed commitments", "Kampanya tamamlama"), 15, r.completion],
    [t("Linked account", "Hesap doğrulama"), 10, r.active ? 100 : null],
    [t("Engagement", "Etkileşim"), 25, null],
    [t("Organic growth", "Organik büyüme"), 10, null],
  ] as const;
  return (
    <section className="sheet stack spRating">
      <div className="row split">
        <div>
          <small>STREAMERSPOINT · {t("30 DAYS", "30 GÜN")}</small>
          <h3>SP Score · {t("Preliminary", "Ön puan")}</h3>
        </div>
        {r.value === null ? (
          <strong>{t("Insufficient data", "Veri yetersiz")}</strong>
        ) : (
          <div
            className="spDial"
            style={{
              background:
                "conic-gradient(var(--violet) " + r.value + "%,var(--line) 0)",
            }}
          >
            <b>{r.value}/100</b>
          </div>
        )}
      </div>
      <div className="spStats">
        {[
          [r.sessions, 3, t("streams", "yayın")],
          [r.days, 3, t("days", "gün")],
          [r.samples, 12, t("samples", "ölçüm")],
        ].map(([n, min, label]) => (
          <div key={label}>
            <b>
              {n} {label}
            </b>
            <small>
              {t("Minimum", "En az")} {min}
            </small>
            <progress max={min} value={Math.min(Number(n), Number(min))} />
          </div>
        ))}
      </div>
      {!r.active ? (
        <a href="/hub?tab=analytics" className="link">
          {t("Verify your channel", "Kanalını doğrula")} →
        </a>
      ) : (
        <small>
          {t(
            "Only streams with 3 or more viewer samples count. A positive average is required.",
            "En az 3 izleyici ölçümü olan yayınlar sayılır. İzleyici ortalaması sıfırdan büyük olmalı.",
          )}
        </small>
      )}
      <details>
        <summary>{t("How is it calculated?", "Nasıl hesaplanıyor?")}</summary>
        {parts.map(([name, w, v]) => (
          <div className="row split spPart" key={name}>
            <span>
              {name} · {w}%
            </span>
            <b>{v === null ? "—" : v + "/100"}</b>
          </div>
        ))}
        <p>
          {t(
            "Eight active days earn full regularity. Stability uses variation between stream averages. Completion covers completed and overdue undelivered contracts, all time. Missing signals are excluded and the remaining weights are scaled to 100.",
            "8 aktif gün düzen için tam puan getirir. İstikrar, yayın ortalamalarının değişimine dayanır. Tamamlama oranı tüm zamanlardaki tamamlanan ve süresi geçmiş teslim edilmemiş sözleşmeleri kapsar. Eksik veriler dışarıda bırakılır, kalan ağırlıklar 100’e ölçeklenir.",
          )}
        </p>
        <small>
          {t("Measured weight", "Ölçülen ağırlık")} ·{" "}
          {r.value === null ? "—" : r.coverage + " / 100"}
        </small>
      </details>
    </section>
  );
}
