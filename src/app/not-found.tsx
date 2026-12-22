import { prefs } from "@/lib/locale";
export default async function Missing() {
  const { t } = await prefs();
  return (
    <section className="wrap narrow block">
      <article className="sheet stack">
        <span className="eyebrow">StreamersPoint · 404</span>
        <h1>{t("Page unavailable", "Sayfa bulunamadı")}</h1>
        <p>
          {t(
            "The address may be incorrect or the page is no longer public.",
            "Adres yanlış olabilir veya sayfa artık herkese açık olmayabilir.",
          )}
        </p>
        <div className="row">
          <a className="btn primary" href="/">
            {t("Home", "Ana sayfa")}
          </a>
          <a className="btn" href="/help">
            {t("Help center", "Yardım merkezi")}
          </a>
        </div>
      </article>
    </section>
  );
}
