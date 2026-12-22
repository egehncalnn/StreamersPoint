"use client";
import { useText as useLocaleText } from "@/app/language";
import { plan, MAX_SLOTS } from "@/lib/plan";
import { useState } from "react";
export function Planner({ tr }: { tr: boolean }) {
  const spText = useLocaleText(false);
  const [total, set] = useState(""),
    [rate, fee] = useState(""),
    [slots, count] = useState("1");
  const { budget, unit, num, capacity } = plan(total, rate, slots) ?? {
    budget: 0,
    unit: 0,
    num: 0,
    capacity: 0,
  };
  const usd = (n: number) =>
    new Intl.NumberFormat(spText.lang === "en" ? "en-US" : spText.lang, {
      style: "currency",
      currency: "USD",
    }).format(n / 100);
  const t = spText;
  return (
    <details className="sheet">
      <summary>
        {t("Plan a campaign budget", "Kampanya bütçesini planla")}
      </summary>
      <div className="spPlan">
        {(
          [
            [t("Budget", "Bütçe"), total, set],
            [t("Fee per creator", "Yayıncı başına ücret"), rate, fee],
            [t("Creators", "Yayıncı sayısı"), slots, count],
          ] as const
        ).map(([label, value, update], i) => (
          <label key={i}>
            {label}
            {i < 2 ? " · USD" : ""}
            <input
              type="number"
              min={1}
              step={i === 2 ? 1 : 0.01}
              max={i === 2 ? MAX_SLOTS : 999999999.99}
              value={value}
              onChange={(e) => update(e.target.value)}
            />
          </label>
        ))}
      </div>
      <output aria-live="polite">
        {budget && unit && num ? (
          <>
            {t("Total", "Toplam")} <b>{usd(num * unit)}</b> ·{" "}
            {budget >= num * unit
              ? t("Remaining", "Kalan")
              : t("Over budget", "Bütçe aşımı")}{" "}
            <b>{usd(Math.abs(budget - num * unit))}</b> ·{" "}
            {t("Capacity", "Kapasite")} {capacity}
          </>
        ) : (
          t(
            "Minimum budget and fee $1. Choose 1–500 creators.",
            "Bütçe ve ücret en az 1 USD olmalı. 1–500 yayıncı seç.",
          )
        )}
      </output>
    </details>
  );
}
