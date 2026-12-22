"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { levelName } from "@/lib/activity";
import { useState } from "react";
import "../hub/archive.css";
import { Heart } from "lucide-react";
export function Favorite({
  item,
  tr,
}: {
  item: Pick<Item, "handle" | "favorite">;
  tr: boolean;
}) {
  const spText = useLocaleText(false);
  const [saved, set] = useState(item.favorite),
    [busy, working] = useState(false),
    [failed, error] = useState(false);
  async function toggle() {
    working(true);
    error(false);
    try {
      const data = new FormData();
      data.set("op", saved ? "remove" : "favorite");
      data.set("handle", item.handle);
      data.set("back", "/marketplace");
      const response = await fetch("/api/network", {
        method: "POST",
        body: data,
        headers: { accept: "application/json" },
      });
      if (!response.ok || !(await response.json()).ok) throw Error();
      set(!saved);
      if (saved && new URL(location.href).searchParams.get("saved"))
        location.reload();
    } catch {
      error(true);
    } finally {
      working(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="btn saveCreator"
        aria-pressed={saved}
        disabled={busy}
        onClick={toggle}
      >
        <Heart fill={saved ? "currentColor" : "none"} size={16} />
        {saved
          ? spText("Remove favorite", "Favorilerden çıkar")
          : spText("Save to favorites", "Favorilere ekle")}
      </button>
      {failed && (
        <small role="alert">
          {spText("Not saved. Try again.", "Kaydedilemedi. Tekrar dene.")}
        </small>
      )}
    </>
  );
}
type Result = {
  eligible: boolean;
  preferred: boolean;
  score: number;
  missing: string[];
};
function MatchPanel({
  result,
  tr,
  linked,
}: {
  result: Result;
  tr: boolean;
  linked: boolean;
}) {
  const spText = useLocaleText(false);
  const names: Record<string, string> = {
    Category: "Kategori",
    Language: "Dil",
    Country: "Ülke",
    Availability: "Müsaitlik",
    "Audience size": "İzleyici eşiği",
    Budget: "Ücret",
    Industry: "Sektör",
    Format: "Biçim",
    Audience: "Kitle",
  };
  const s = !linked
    ? spText("Unverified channel", "Kanal doğrulanmadı")
    : !result.eligible
      ? spText("Requirements not met", "Koşullar sağlanmıyor")
      : !result.preferred
        ? spText("Fee mismatch", "Ücret tercihi farklı")
        : spText("Meets requirements", "Koşullara uygun");
  return (
    <div className="fit16" data-match={result.eligible && result.preferred}>
      <b>{s}</b>
      {result.eligible && (
        <span>
          {spText("Brand Match", "Kampanya uyumu")} · {result.score}/100
        </span>
      )}
      {result.missing.length > 0 ? (
        <small>
          {spText("Missing or different", "Eksik veya farklı")} ·{" "}
          {result.missing.map((k) => spText(k, names[k] || k)).join(", ")}
        </small>
      ) : linked && !result.eligible ? (
        <small>
          {spText("Main platform mismatch", "Ana kanal platformu farklı")}
        </small>
      ) : null}
    </div>
  );
}
type Item = {
  rising: boolean;
  fit: Result | null;
  samples: number | null;
  activeDays: number | null;
  tier: number;
  sp: number | null;
  name: string;
  handle: string;
  country: string;
  avatar: string | null;
  channel: string;
  platform: string;
  bio: string;
  languages: string;
  categories: string;
  available: string;
  linked: boolean;
  favorite: boolean;
  live: boolean;
  avg: number | null;
  peak: number | null;
  sessions: number | null;
  completed: number | null;
};
export default function Cards({
  brief,
  items,
  picked,
  previous,
  next,
  tr,
  brand,
}: {
  brief?: string;
  items: Item[];
  picked: Item[];
  previous: string;
  next: string;
  tr: boolean;
  brand: boolean;
}) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const [diff, only] = useState(false);
  const [chosen, set] = useState<string[]>(() => picked.map((p) => p.handle));
  const selected = chosen
    .map((handle) => [...items, ...picked].find((r) => r.handle === handle)!)
    .filter(Boolean);
  const link = (path: string) =>
    path + "&compare=" + encodeURIComponent(chosen.join(","));
  const change = (handles: string[]) => {
    set(handles);
    const url = new URL(location.href);
    if (handles.length) url.searchParams.set("compare", handles.join(","));
    else url.searchParams.delete("compare");
    history.replaceState(history.state, "", url);
  };
  const labels = [
    t("Avg. viewers", "Ort. izleyici"),
    t("Peak", "Zirve"),
    t("Streams", "Yayın"),
    t("Completed deals · All time", "Tamamlanan işler · Tümü"),
    "Platform",
    t("Categories", "Kategoriler"),
    t("Languages", "Diller"),
    t("Country", "Ülke"),
    t("Available", "Müsait"),
    t("SP Score · Preliminary", "SP Score · Ön puan"),
    t("Level", "Seviye"),
    t("Live now", "Şu an yayında"),
    t("Channel verified", "Kanal doğrulandı"),
    t("Live samples", "Canlı ölçüm"),
    t("Days measured", "Ölçülen gün"),
  ];
  const averages = selected.flatMap((r) =>
    r.linked &&
    r.avg != null &&
    Number(r.activeDays) >= 3 &&
    Number(r.samples) >= 6
      ? [r.avg]
      : [],
  );
  const values = (r: Item) => [
    r.avg,
    r.peak,
    r.sessions,
    r.completed,
    r.platform,
    r.categories,
    r.languages,
    r.country,
    r.available === "yes" ? t("Yes", "Evet") : t("No", "Hayır"),
    r.sp,
    spText(levelName(r.tier, tr), levelName(r.tier, tr)) || "—",
    r.live ? t("Live", "Canlı") : "—",
    r.linked ? t("Yes", "Evet") : "—",
    r.samples,
    r.activeDays,
  ];
  const same = (i: number) =>
    new Set(selected.map((r) => values(r)[i] ?? "—")).size === 1;
  const fitDiff =
    !!brief &&
    new Set(selected.map((r) => JSON.stringify([r.fit, r.linked]))).size > 1;
  return (
    <div className="stack">
      <input
        type="hidden"
        form="creatorFilters"
        name="compare"
        value={chosen.join(",")}
      />
      <div className="row split">
        <small>
          {t(
            "Last 30 days. Live status requires a shared reading within 10 minutes. A dash means unavailable or private.",
            "Son 30 gün. Canlı etiketi için son 10 dakika içinde paylaşılmış ölçüm gerekir. Çizgi, gizli veya eksik veriyi gösterir.",
          )}
        </small>
        <b>
          {t("Compare", "Karşılaştır")} · {selected.length}/3
        </b>
      </div>
      {brief && (
        <div className="row split">
          <b>{brief}</b>
          <small>
            {t(
              "Fit compares preferences. A score does not predict sales.",
              "Uyum tercihleri karşılaştırır. Puan satış tahmini yapmaz.",
            )}
          </small>
        </div>
      )}{" "}
      {selected.length > 0 && (
        <div className="sheet stack">
          <div className="row split">
            <h3>
              {selected.length === 1
                ? t("Select another creator", "Bir yayıncı daha seç")
                : t("Comparison", "Karşılaştırma")}
            </h3>
            <button className="btn" onClick={() => change([])}>
              {t("Clear selection", "Seçimi kaldır")}
            </button>
          </div>
          <div className="browseQuick">
            {selected.map((r) => (
              <button
                type="button"
                key={r.handle}
                onClick={() => change(chosen.filter((h) => h !== r.handle))}
              >
                @{r.handle} ×
              </button>
            ))}
          </div>
          {selected.length > 1 && (
            <small>
              {averages.length === selected.length ? (
                <>
                  {t(
                    "30-day average concurrent viewers per channel",
                    "Kanal başına son 30 günlük ortalama eşzamanlı izleyici",
                  )}{" "}
                  · {Math.min(...averages)}–{Math.max(...averages)}.{" "}
                  {t(
                    "Historical range only. Audiences may overlap.",
                    "Geçmiş ölçüm aralığıdır. Kitleler örtüşebilir.",
                  )}
                </>
              ) : (
                t(
                  "For a range, each channel needs shared verified measurements on 3 days with 6 samples.",
                  "Aralık için her kanalda 3 güne yayılan en az 6 doğrulanmış, paylaşılan ölçüm gerekir.",
                )
              )}
            </small>
          )}
          {selected.length > 1 && (
            <button
              type="button"
              className="toggle16"
              aria-pressed={diff}
              onClick={() => only(!diff)}
            >
              {diff
                ? t("Show all criteria", "Tüm kriterleri göster")
                : t("Show differences only", "Yalnızca farkları göster")}
            </button>
          )}{" "}
          {selected.length > 1 && (
            <div className="archiveTable">
              <table>
                <thead>
                  <tr>
                    <th />
                    {selected.map((r) => (
                      <th key={r.handle}>
                        <a className="link" href={"/creator/" + r.handle}>
                          @{r.handle}
                        </a>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {diff && !fitDiff && labels.every((_, i) => same(i)) && (
                    <tr>
                      <td colSpan={selected.length + 1}>
                        {t(
                          "No differences in the displayed criteria.",
                          "Görünen kriterlerde fark yok.",
                        )}
                      </td>
                    </tr>
                  )}{" "}
                  {brief && (!diff || fitDiff) && (
                    <tr>
                      <td>{t("Campaign fit", "Kampanya uyumu")}</td>
                      {selected.map((r) => (
                        <td key={r.handle}>
                          {r.fit && (
                            <MatchPanel
                              result={r.fit}
                              tr={tr}
                              linked={r.linked}
                            />
                          )}
                        </td>
                      ))}
                    </tr>
                  )}
                  {labels.map((l, i) =>
                    diff && same(i) ? null : (
                      <tr key={l}>
                        <td>{l}</td>
                        {selected.map((r) => (
                          <td key={r.handle}>{values(r)[i] ?? "—"}</td>
                        ))}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <div className="cards">
        {items.map((r) => {
          const checked = chosen.includes(r.handle);
          return (
            <article
              className="panel stack"
              style={{
                borderColor: checked ? "var(--violet)" : undefined,
                overflowWrap: "anywhere",
              }}
              key={r.handle}
            >
              <div className="row">
                {!r.avatar && (
                  <span className="profileInitial">
                    {r.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                {r.avatar && (
                  <img
                    className="avatar"
                    loading="lazy"
                    alt=""
                    src={r.avatar}
                  />
                )}
                <div>
                  <a className="link" href={"/creator/" + r.handle}>
                    <h3>{r.name} ↗</h3>
                  </a>
                  {r.live && <b className="livePill">● {t("Live", "Canlı")}</b>}
                  <small>@{r.handle}</small> · {r.country}
                </div>
              </div>
              <strong>
                <span className="kickSeal" data-ok={r.linked}>
                  {r.linked
                    ? t("✓ Verified Kick channel", "✓ Kick doğrulandı")
                    : t("Kick · Unverified", "Kick · Doğrulanmadı")}
                </span>{" "}
                ·{" "}
                {values(r)[8] === t("Yes", "Evet")
                  ? t("Available", "Müsait")
                  : t("Unavailable", "Müsait değil")}
              </strong>
              <p>
                {r.categories} · {r.languages}
              </p>
              <p>{r.bio}</p>
              {r.fit && <MatchPanel result={r.fit} tr={tr} linked={r.linked} />}
              {r.rising && (
                <small className="link">
                  ↗ {t("Rising creator", "Yükselen yayıncı")} · 14{" "}
                  {t("days", "gün")}
                </small>
              )}
              {r.tier >= 0 && (
                <strong>
                  {spText(levelName(r.tier, tr), levelName(r.tier, tr))}
                </strong>
              )}
              {r.sp !== null && (
                <b className="link">
                  SP Score · {t("Preliminary", "Ön puan")} · {r.sp}/100
                </b>
              )}
              {r.linked && (
                <div
                  className="row split"
                  style={{
                    background: "var(--soft)",
                    borderRadius: 14,
                    padding: 12,
                  }}
                >
                  {labels.slice(0, 3).map((l, i) => (
                    <div key={l}>
                      <small>{l}</small>
                      <h3>{values(r)[i] ?? "—"}</h3>
                    </div>
                  ))}
                </div>
              )}
              {r.linked && r.samples != null && (
                <small>
                  {r.samples} {t("live readings", "canlı ölçüm")} ·{" "}
                  {r.activeDays} {t("days", "gün")}
                </small>
              )}
              <div className="row split" style={{ marginTop: "auto" }}>
                <a
                  className="link"
                  href={r.channel}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("Open channel", "Kanalı aç")} ↗
                </a>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && chosen.length >= 3}
                    onChange={() =>
                      change(
                        checked
                          ? chosen.filter((h) => h !== r.handle)
                          : [...chosen, r.handle],
                      )
                    }
                  />
                  {t("Compare", "Karşılaştır")}
                </label>
              </div>
              {brand && <Favorite item={r} tr={tr} />}
            </article>
          );
        })}
      </div>
      <div className="row">
        {previous && (
          <a className="btn" href={link(previous)}>
            {t("Previous", "Önceki")}
          </a>
        )}
        {next && (
          <a className="btn" href={link(next)}>
            {t("Next", "Sonraki")}
          </a>
        )}
      </div>
    </div>
  );
}
