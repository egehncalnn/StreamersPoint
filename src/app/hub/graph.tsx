"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState } from "react";
import type { Day } from "@/lib/series";
export function Graph({ tr, days }: { tr: boolean; days: Day[] }) {
  const spText = useLocaleText(false);
  const [mode, set] = useState<"mean" | "peak">("mean"),
    [idx, pick] = useState<number | null>(null);
  const t = spText;
  const max = Math.max(1, ...days.map((x) => x[mode] ?? 0)),
    limit = Math.ceil(max / 4) * 4;
  const day =
    idx === null
      ? days
          .slice()
          .reverse()
          .find((d) => d[mode] != null)
      : days[idx];
  const fmt = (s: string) =>
    new Date(s + "T00:00Z").toLocaleDateString(
      spText.lang === "en" ? "en-GB" : spText.lang,
      {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      },
    );
  return (
    <div className="series">
      <div className="row split">
        <b>{t("Audience by day", "Günlük izleyici")}</b>
        <div className="seg">
          {(["mean", "peak"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={mode === k}
              onClick={() => set(k)}
            >
              {k === "peak" ? t("Peak", "Zirve") : t("Average", "Ortalama")}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite">
        {day
          ? (idx === null ? t("Latest · ", "Son ölçüm · ") : "") +
            fmt(day.day) +
            " · " +
            (day[mode] ?? "—") +
            " · " +
            day.samples +
            t(" samples", " ölçüm")
          : t(
              "Select a day to inspect its samples.",
              "Ölçümleri görmek için bir gün seç.",
            )}
      </p>
      <div className="plot" onMouseLeave={() => pick(null)}>
        {[0, 1, 2, 3, 4].map((k) => (
          <span className="gridline" style={{ bottom: k * 25 + "%" }} key={k}>
            <small>
              {new Intl.NumberFormat(spText.lang, {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format((limit * k) / 4)}
            </small>
          </span>
        ))}
        {days.map((d, i) => (
          <button
            type="button"
            key={d.day}
            className={i === idx ? "column selected" : "column"}
            onMouseEnter={() => pick(i)}
            onClick={() => pick(i)}
            onFocus={() => pick(i)}
            aria-label={fmt(d.day) + " · " + (d[mode] ?? "—")}
          >
            {d[mode] != null && (
              <span
                style={{
                  height: Math.max(0.9, (Number(d[mode]) / limit) * 100) + "%",
                }}
              />
            )}
          </button>
        ))}
      </div>
      <div className="row split axis">
        {[0, 0.33, 0.66, 1].map((x) => (
          <small key={x}>
            {fmt(days[Math.round(x * (days.length - 1))].day)}
          </small>
        ))}
      </div>
    </div>
  );
}
