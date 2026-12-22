import { prefs as requestLocale } from "@/lib/locale";
import { Form, Note } from "./forms";
import { parseSignal } from "@/lib/signals";
import { date } from "./queries";
export async function SignalView({
  body,
  tr,
  owner,
  review,
  closed,
}: {
  owner: boolean;
  review: string;
  closed: boolean;
  body: string;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const s = parseSignal(body);
  if (!s) return <p>{body}</p>;
  const t = spText;
  const peak = Math.max(...s.samples, 1);
  const title =
    s.pattern === "plateau"
      ? t(
          "Stable spike followed by a drop",
          "Sabit yüksek izleyici sayısının ardından ani düşüş",
        )
      : s.pattern === "cycles"
        ? t("Repeated spikes and returns", "Tekrarlayan yükseliş ve düşüşler")
        : s.pattern === "jump"
          ? t("Sudden rise", "Ani izleyici artışı")
          : s.pattern === "surge"
            ? t("Consecutive high readings", "Art arda yüksek ölçüm")
            : t("Rapid return to baseline", "Hızlı düşüş ve normale dönüş");
  return (
    <div className="stack">
      <strong style={{ color: "var(--warn)" }}>
        {s.elevated || s.pattern === "surge"
          ? t("Elevated risk · manual review", "Yüksek risk · manuel inceleme")
          : t("Review required", "İnceleme gerekli")}
        {s.repeat &&
          t(" · Repeated within 30 days", " · Son 30 günde tekrarladı")}
      </strong>
      <div className="row split">
        <h3>{title}</h3>
        <small>
          {s.provider} · @{s.channel}
        </small>
      </div>
      <div className="row split">
        <span>
          {t("Median", "Medyan")} <b>{s.baseline}</b>
        </span>
        <span>
          {t("Peak", "Zirve")} <b>{peak}</b>
        </span>
        <span>
          {t("Peak vs median", "Zirve / medyan")}{" "}
          <b>{s.baseline > 0 ? (peak / s.baseline).toFixed(1) + "×" : "—"}</b>
        </span>
        <span>
          {t("Latest", "Son ölçüm")} <b>{s.samples.at(-1)}</b>
        </span>
      </div>
      <small>
        {t(
          "An unusual pattern is not proof of fake viewers.",
          "Olağandışı ölçümler tek başına sahte izleyici kanıtı değildir.",
        )}
      </small>
      {s.pattern === "cycles" && (
        <small>
          {t(
            "At least three isolated peaks in the last 12 continuous samples, each followed by a return near baseline.",
            "Son 12 kesintisiz ölçümde en az üç ayrı zirve ve her birinin ardından olağan seviyeye dönüş görüldü.",
          )}
        </small>
      )}
      <div className="trace" aria-hidden>
        {s.samples.map((v, i) => (
          <i
            key={i}
            title={String(v)}
            style={{
              height: Math.max(2, (100 * v) / peak) + "%",
              background:
                v >= Math.max(s.baseline * 5, s.baseline + 50)
                  ? "var(--warn)"
                  : "var(--violet)",
            }}
          />
        ))}
      </div>
      <small>
        {t("Stream start", "Yayın başlangıcı")} · {date(s.started)}
        <br />
        {t("Last flagged sample", "Son işaretlenen ölçüm")} · {date(s.observed)}
      </small>
      <details>
        <summary>
          {t("View sample values", "Ölçümleri göster")} ({s.samples.length})
        </summary>
        <p>{s.samples.join(" → ")}</p>
      </details>
      <p>
        {t(
          "A raid or a featured placement may explain the change. No automatic penalty applies.",
          "Başka bir yayından gelen izleyiciler veya kanalın öne çıkarılması bu değişimi açıklayabilir. Otomatik yaptırım uygulanmaz.",
        )}
      </p>
      {s.explanation && (
        <p>
          <b>{t("Creator statement", "Yayıncı açıklaması")}</b> ·{" "}
          {s.explanation}
        </p>
      )}
      {s.appeal && (
        <>
          <p>
            <b>{t("First decision", "İlk karar")}</b> · {s.initialDecision}
          </p>
          <p>
            <b>{t("Appeal", "İtiraz")}</b> · {s.appeal}
          </p>
        </>
      )}
      {owner && !s.appeal && (closed || !s.explanation) && (
        <Form
          op={closed ? "appeal" : "explain"}
          label={
            closed
              ? t("Appeal decision", "Karara itiraz et")
              : t("Add context", "Açıklama ekle")
          }
          fields={{ review }}
          back="/hub?tab=reviews&filter=signals"
        >
          <Note
            label={t(
              "Share context with the review team. Omit personal information.",
              "İnceleme ekibine bilgi ver. Kişisel bilgilerini ekleme.",
            )}
          />
        </Form>
      )}
    </div>
  );
}
