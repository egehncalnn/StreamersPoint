"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState } from "react";
import { splitUSD } from "@/lib/fees";
import { cost } from "@/lib/launch";
export function Scenario({ tr, rate }: { tr: boolean; rate: number }) {
  const spText = useLocaleText(false);
  const t = spText;
  const [amount, setAmount] = useState("100"),
    [deals, setDeals] = useState("3"),
    [fee, setFee] = useState(String(rate / 100));
  const cents = cost(amount),
    count = Number(deals),
    bp = cost(fee);
  const valid =
    cents > 0 &&
    /^\d{1,5}$/.test(deals) &&
    count >= 1 &&
    bp <= 10000 &&
    /^\d{1,3}([.,]\d{1,2})?$/.test(fee);
  const format = (n: bigint) =>
    "$" + n / 100n + "." + String(n % 100n).padStart(2, "0");
  const totals = (v: number) => {
    const split = splitUSD(cents, v);
    return [split.gross, split.fee, split.net].map((n) =>
      format(n * BigInt(count)),
    );
  };
  return (
    <details className="scenario16">
      <summary>
        {t(
          "Compare commission scenarios",
          "Komisyon senaryolarını karşılaştır",
        )}
      </summary>
      <p>
        {t(
          "Illustrative completed deals at the same price. Nothing is saved. Excludes refunds, taxes and payment provider fees.",
          "Aynı tutarda tamamlanmış örnek işlemler. Kaydedilmez. İadeler, vergiler ve ödeme sağlayıcı ücretleri hariç.",
        )}
      </p>
      <div className="scenarioGrid">
        {(
          [
            [t("Per deal · USD", "İşlem başına · USD"), amount, setAmount],
            [t("Deals", "İşlem sayısı"), deals, setDeals],
            [t("Alternative rate · %", "Alternatif oran · %"), fee, setFee],
          ] as const
        ).map(([label, value, set], i) => (
          <label key={label}>
            {label}
            <input
              value={value}
              inputMode={i === 1 ? "numeric" : "decimal"}
              onChange={(e) => set(e.target.value)}
              maxLength={12}
            />
          </label>
        ))}
      </div>
      <div aria-live="polite">
        {valid ? (
          [rate, bp].map((v, i) => (
            <div key={i}>
              <h4>
                {i
                  ? t("Alternative", "Alternatif")
                  : t("Current rate", "Mevcut oran")}{" "}
                · {v / 100}%
              </h4>
              <div className="scenarioGrid">
                {totals(v).map((n, j) => (
                  <div key={j}>
                    <small>
                      {
                        [
                          t("Volume", "Hacim"),
                          t("Service fee", "Hizmet bedeli"),
                          t("Creator share", "Yayıncı payı"),
                        ][j]
                      }
                    </small>
                    <b>{n}</b>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <p role="alert">
            {t(
              "Enter a positive amount, 1–99999 deals and a rate between 0 and 100 with up to two decimal places.",
              "Pozitif bir tutar, 1–99999 işlem ve en fazla iki ondalık basamaklı 0–100 arası oran gir.",
            )}
          </p>
        )}
      </div>
    </details>
  );
}
