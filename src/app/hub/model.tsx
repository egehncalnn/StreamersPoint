"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState } from "react";
import { cost } from "@/lib/launch";
import { splitUSD } from "@/lib/fees";
export function Model({ tr, rate }: { tr: boolean; rate: number }) {
  const spText = useLocaleText(false);
  const t = spText;
  const [values, set] = useState(["", "", "", ""]);
  const [value, count, fixed, variable] = values.map(cost);
  const unit = Number(splitUSD(value, rate).fee) - variable;
  const valid =
    values.every((s) => /^\d{1,8}([.,]\d{1,2})?$/.test(s)) &&
    /^\d{1,5}$/.test(values[1]) &&
    value > 0;
  const usd = (v: number) =>
    new Intl.NumberFormat(spText.lang === "en" ? "en-US" : spText.lang, {
      style: "currency",
      currency: "USD",
    }).format(v / 100);
  return (
    <section className="sheet stack">
      <h3>{t("Monthly cost model", "Aylık maliyet modeli")}</h3>
      <small>
        {t(
          "Hypothetical only. Current test fee",
          "Varsayımsal hesaplama. Mevcut test komisyonu",
        )}{" "}
        {tr ? "%" + rate / 100 : rate / 100 + "%"} · USD
      </small>
      <div className="spPlan">
        {[
          t("Average deal", "Ortalama anlaşma"),
          t("Deals per month", "Aylık işlem sayısı"),
          t("Monthly fixed costs", "Aylık sabit gider"),
          t("Cost per deal", "İşlem başı gider"),
        ].map((k, i) => (
          <label key={k}>
            {k}
            <input
              inputMode={i === 1 ? "numeric" : "decimal"}
              value={values[i]}
              onChange={(e) =>
                set(values.map((v, j) => (i === j ? e.target.value : v)))
              }
            />
          </label>
        ))}
      </div>
      <output aria-live="polite">
        {valid ? (
          <>
            {t("Contribution per deal", "İşlem başına katkı")}{" "}
            <b>{usd(unit)}</b>
            <p>
              {t(
                "Monthly balance after listed costs",
                "Girilen giderler sonrası aylık bakiye",
              )}{" "}
              <b>{usd(unit * (count / 100) - fixed)}</b>
            </p>
            {t("Deals to break even", "Başabaş işlem sayısı")}{" "}
            <b>
              {unit > 0
                ? Math.ceil(fixed / unit)
                : t("No positive contribution", "Pozitif katkı yok")}
            </b>
          </>
        ) : (
          t(
            "Enter all four assumptions. Use 0 for costs that do not apply.",
            "Dört varsayımı da gir. Olmayan giderler için 0 yaz.",
          )
        )}
      </output>
    </section>
  );
}
