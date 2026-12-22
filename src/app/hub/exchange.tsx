"use client";
import { useText } from "@/app/language";
import { useState, useEffect, type ReactNode } from "react";
import {
  Search,
  Users,
  Eye,
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  ListFilter,
  Columns3,
  ArrowUpRight,
  CircleCheck,
} from "lucide-react";
import { types, typeLabels } from "@/lib/launch";
import "./exchange.css";

type Listing = {
  checked: boolean;
  id: string;
  title: string;
  brand: string;
  logo: string | null;
  platform: string;
  format: string;
  category: string;
  language: string;
  country: string;
  deadline: string;
  fee: number;
  status: string;
  needsAudience: boolean;
  score: number;
  eligible: boolean;
  preferred: boolean;
  applied: boolean;
  detail: ReactNode;
  goal: string;
  slots: number;
  minimum: number;
};
const dollars = (c: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: c % 100 ? 2 : 0,
  }).format(c / 100);
const split = (v: string) =>
  v
    .split(/[,;]/)
    .map((x) => x.trim())
    .filter(Boolean);
const search = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ı", "i")
    .trim();
const defaults = {
  query: "",
  platform: "",
  category: "",
  language: "",
  country: "",
  format: "",
  minimum: "",
  order: "fit",
  eligible: false,
  preferred: false,
};
export function Exchange({
  start,
  items,
  tr,
  restriction,
  applied,
}: {
  start?: boolean;
  applied: boolean;
  items: Listing[];
  tr: boolean;
  restriction: string;
}) {
  const t = useText(tr);
  const [f, set] = useState({
      ...defaults,
      eligible:
        !!start && !applied && items.some((x) => x.eligible && !x.applied),
    }),
    [expanded, expand] = useState<string[]>([]),
    [page, more] = useState(1),
    [history, show] = useState(applied);
  const update = (v: Partial<typeof defaults>) => {
    set({ ...f, ...v });
    more(1);
  };
  useEffect(() => {
    const target = location.hash.slice(1);
    if (!target.startsWith("campaign-")) return;
    const id = target.slice(9);
    expand([id]);
    more(Infinity);
    requestAnimationFrame(() =>
      document.getElementById(target)?.scrollIntoView(),
    );
  }, []);
  const any = t("Any", "Tümü");
  const fmt = (v: string) =>
    t(v, typeLabels[(types as readonly string[]).indexOf(v)] || v);
  const options = (
    key: "language" | "category" | "country" | "format" | "platform",
    label: string,
  ) => {
    const vs =
      key === "platform"
        ? ["Kick"]
        : [...new Set(items.flatMap((x) => split(x[key])))]
            .filter((x) => x !== "*")
            .sort();
    return (
      <label>
        {label}
        <select
          value={f[key]}
          onChange={(e) => update({ [key]: e.target.value })}
        >
          <option value="">{any}</option>
          {vs.map((v) => (
            <option key={v} value={v}>
              {key === "format" ? fmt(v) : v}
            </option>
          ))}
        </select>
      </label>
    );
  };
  const list = items
    .filter(
      (x) =>
        x.applied === history &&
        (!f.eligible || x.eligible) &&
        (!f.preferred || x.preferred) &&
        x.fee >= Number(f.minimum) * 100 &&
        x.platform.includes(f.platform) &&
        (["language", "category", "country", "format"] as const).every(
          (k) => !f[k] || split(x[k]).some((v) => v === "*" || v === f[k]),
        ) &&
        search(
          [x.title, x.brand, x.category, x.goal, fmt(x.format)].join(" "),
        ).includes(search(f.query)),
    )
    .sort(
      (a, b) =>
        (f.order === "fee"
          ? b.fee - a.fee
          : f.order === "fit"
            ? Number(b.eligible) - Number(a.eligible) || b.score - a.score
            : 0) || a.deadline.localeCompare(b.deadline),
    );
  return (
    <div className="exchange stack">
      <div className="marketTabs">
        {[false, true].map((h) => (
          <button
            key={String(h)}
            aria-pressed={h === history}
            onClick={() => {
              set(defaults);
              more(1);
              show(h);
            }}
          >
            {h
              ? t("Applications & offers", "Başvuru ve tekliflerim")
              : t("Open campaigns", "Açık kampanyalar")}{" "}
            <span>{items.filter((x) => x.applied === h).length}</span>
          </button>
        ))}
      </div>
      {start && !history && !items.some((x) => x.eligible) && (
        <p className="reviewNote">
          {t(
            "No eligible campaigns yet. Browse open briefs or adjust your preferences.",
            "Şu anda başvurabileceğin kampanya yok. Açık ilanları inceleyebilir veya tercihlerini düzenleyebilirsin.",
          )}
        </p>
      )}
      {restriction && <p className="reviewNote">{restriction}</p>}
      <div className="marketFilters sheet stack">
        <div className="marketSearch">
          <Search />
          <input
            type="search"
            aria-label={t("Search campaigns", "Kampanya ara")}
            placeholder={t(
              "Search by brand, campaign or category",
              "Marka, kampanya veya kategori ara",
            )}
            value={f.query}
            onChange={(e) => update({ query: e.target.value })}
          />
        </div>
        <div className="marketGrid">
          {options("platform", "Platform")}
          {options("category", t("Category", "Kategori"))}
          {options("language", t("Language", "Dil"))}
          {options("country", t("Country", "Ülke"))}
          {options("format", t("Format", "İçerik türü"))}
          <label>
            {t("Min. fee ($)", "En az ücret ($)")}
            <input
              type="number"
              min="0"
              step=".01"
              placeholder="0"
              value={f.minimum}
              onChange={(e) => update({ minimum: e.target.value })}
            />
          </label>
        </div>
        <div className="row split">
          <div className="row">
            {!history && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={f.eligible}
                  onChange={(e) => update({ eligible: e.target.checked })}
                />
                {t("Eligible to apply", "Başvurabileceklerim")}
              </label>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={f.preferred}
                onChange={(e) => update({ preferred: e.target.checked })}
              />
              {t("Meets my fee preference", "Ücret tercihime uygun")}
            </label>
          </div>
          <button
            className="link row"
            onClick={() => {
              set(defaults);
              more(1);
            }}
          >
            <ListFilter />
            {t("Reset", "Filtreleri sıfırla")}
          </button>
        </div>
      </div>
      <div className="row split">
        <b aria-live="polite">
          {list.length} {t("results", "sonuç")}
        </b>
        <select
          className="sortBy"
          aria-label={t("Sort", "Sıralama")}
          value={f.order}
          onChange={(e) => update({ order: e.target.value })}
        >
          <option value="fit">{t("Best fit", "En iyi eşleşme")}</option>
          <option value="fee">{t("Highest fee", "En yüksek ücret")}</option>
          <option value="date">{t("Closing soon", "Son tarih yakın")}</option>
        </select>
      </div>
      {!list.length && (
        <div className="sheet stack">
          <h3>
            {items.some((x) => x.applied === history)
              ? t(
                  "No matches. Try fewer filters.",
                  "Eşleşme yok. Filtreleri azaltmayı dene.",
                )
              : history
                ? t(
                    "No applications or offers yet.",
                    "Henüz başvuru veya teklif yok.",
                  )
                : t(
                    "No new campaigns are open yet.",
                    "Şu an başvuruya açık yeni kampanya yok.",
                  )}
          </h3>
          <a className="link" href="/onboarding">
            {t("Edit matching preferences", "Eşleşme tercihlerini düzenle")} →
          </a>
        </div>
      )}
      {list.slice(0, page * 10).map((x) => {
        const open = expanded.includes(x.id);
        return (
          <article
            className="sheet listing stack"
            key={x.id}
            id={"campaign-" + x.id}
          >
            <div className="row split">
              <div className="row">
                {x.logo ? (
                  <img src={x.logo} alt="" width="38" height="38" />
                ) : (
                  <span className="monogram">{x.brand.slice(0, 1)}</span>
                )}
                <b>{x.brand}</b>
                {x.checked && <BadgeCheck className="verifiedMark" />}
              </div>
              <span className="fitMark">
                <meter
                  aria-label={t("Fit", "Uyum")}
                  min={0}
                  max={100}
                  value={x.score}
                />
                {t("Fit", "Uyum")} {x.score}/100
              </span>
            </div>
            <div className="listingTitle">
              <div>
                <h3>{x.title}</h3>
                <div className="tags25">
                  {[
                    x.platform,
                    fmt(x.format),
                    x.category,
                    x.language,
                    x.country,
                  ].map((v, i) =>
                    v && v !== "*" ? <span key={i}>{v}</span> : null,
                  )}
                </div>
              </div>
              <div className="fee25">
                <strong>{dollars(x.fee)}</strong>
                <small>{t("per creator", "yayıncı başına")}</small>
              </div>
            </div>
            <p>{x.goal}</p>
            <div className="facts25">
              <span>
                <CalendarDays />
                {t("Deadline", "Son tarih")}{" "}
                <time dateTime={x.deadline}>
                  {new Intl.DateTimeFormat(t.lang, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(x.deadline + "T00:00:00Z"))}
                </time>
              </span>
              <span>
                <Users />
                {x.slots} {t("slots", "kontenjan")}
              </span>
              {x.minimum > 0 && (
                <span>
                  <Eye />
                  {x.minimum.toLocaleString(t.lang)}+ {t("viewers", "izleyici")}
                </span>
              )}
            </div>
            <div className="row split marketFoot">
              {history ? (
                <span>{x.status}</span>
              ) : x.eligible ? (
                <span className="row ok25">
                  <CircleCheck />
                  {t("Eligible", "Başvurabilirsin")}
                </span>
              ) : (
                <small>
                  {!restriction && x.needsAudience
                    ? t(
                        "Viewer threshold not met",
                        "Asgari izleyici koşulu karşılanmıyor",
                      )
                    : t("Ineligible", "Başvuruya uygun değil")}
                </small>
              )}
              <button
                className="btn"
                aria-expanded={open}
                aria-controls={"brief-" + x.id}
                onClick={() =>
                  expand(
                    open
                      ? expanded.filter((v) => v !== x.id)
                      : [...expanded, x.id],
                  )
                }
              >
                {open ? t("Close", "Kapat") : t("Details", "Detaylar")}
                <ChevronDown />
              </button>
            </div>
            <div id={"brief-" + x.id} hidden={!open}>
              {x.detail}
            </div>
          </article>
        );
      })}
      {list.length > page * 10 && (
        <button className="btn" onClick={() => more(page + 1)}>
          {t("Show more", "Daha fazla göster")}
        </button>
      )}
    </div>
  );
}

export type Applicant = {
  id: string;
  handle: string;
  profile: boolean;
  status: string;
  note: string;
  fee: string;
  date: string;
  platform: string;
  category: string;
  languages: string;
  country: string;
  avg: number | null;
  score: number | null;
  available: string;
  reasons: ReactNode;
};
export function Compare({
  people,
  tr,
  title,
}: {
  people: Applicant[];
  tr: boolean;
  title: string;
}) {
  const t = useText(tr);
  const [ids, choose] = useState<string[]>([]),
    [query, find] = useState(""),
    [status, filter] = useState(""),
    [order, sort] = useState("recent");
  const visible = people
    .filter(
      (p) =>
        (!status || p.status === status) &&
        search(p.handle + " " + p.note).includes(search(query)),
    )
    .sort((a, b) =>
      order === "fit"
        ? (b.score ?? -1) - (a.score ?? -1)
        : order === "avg"
          ? (b.avg ?? -1) - (a.avg ?? -1)
          : 0,
    );
  const selected = ids.map((id) => people.find((x) => x.id === id)!);
  const link = (p: Applicant) => (
    <a className="link row" href={"/hub?tab=deals&deal=" + p.id}>
      {t("View thread", "Görüşmeyi aç")}
      <ArrowUpRight />
    </a>
  );
  const fields: [string, (p: Applicant) => ReactNode][] = [
    [t("Campaign fit", "Kampanya uyumu"), (p) => p.reasons || "—"],
    [t("Avg. viewers · 30d", "Ort. izleyici · 30 gün"), (p) => p.avg ?? "—"],
    ["Platform", (p) => p.platform],
    [t("Categories", "Kategoriler"), (p) => p.category],
    [t("Languages", "Diller"), (p) => p.languages],
    [t("Country", "Ülke"), (p) => p.country],
    [t("Availability", "Müsaitlik"), (p) => p.available],
    [t("Latest offer", "Son teklif"), (p) => p.fee],
    [t("Status", "Durum"), (p) => p.status],
    [t("Opening note", "İlk mesaj"), (p) => p.note],
    [t("Date", "Tarih"), (p) => p.date],
    [t("Details", "Ayrıntılar"), link],
  ];
  return (
    <section className="stack exchange" id="applicants">
      <a className="link" href="/hub?tab=campaigns">
        ← {t("All campaigns", "Tüm kampanyalar")}
      </a>
      <h3>{title}</h3>
      <div className="sheet stack">
        <div className="row split">
          <b className="row">
            <Columns3 />
            {t("Compare applicants", "Başvuruları karşılaştır")} · {ids.length}
            /3
          </b>
          {!!ids.length && (
            <button className="link" onClick={() => choose([])}>
              {t("Clear selection", "Seçimi temizle")}
            </button>
          )}
        </div>
        <small>
          {t(
            "Select up to three people. A dash means unavailable or private. Fit uses current profile details and shared data.",
            "En fazla üç kişi seç. Çizgi, paylaşılmayan veya bulunmayan verileri gösterir. Uyum puanı güncel profil ve paylaşılan verilere dayanır.",
          )}
        </small>
        <div className="peopleTools">
          <input
            type="search"
            aria-label={t("Search applicants", "Başvurularda ara")}
            placeholder={t("Username or note", "Kullanıcı adı veya not")}
            value={query}
            onChange={(e) => find(e.target.value)}
          />
          <select
            aria-label={t("Status", "Durum")}
            value={status}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">{t("All statuses", "Tüm durumlar")}</option>
            {[...new Set(people.map((p) => p.status))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label={t("Sort", "Sıralama")}
            value={order}
            onChange={(e) => sort(e.target.value)}
          >
            <option value="recent">{t("Most recent", "En yeni")}</option>
            <option value="fit">{t("Highest fit", "En iyi eşleşme")}</option>
            <option value="avg">{t("Avg. viewers", "Ort. izleyici")}</option>
          </select>
        </div>
        <div className="candidateList">
          {visible.map((p) => (
            <div key={p.id} className="candidate">
              <label className="check">
                <input
                  type="checkbox"
                  disabled={ids.length >= 3 && !ids.includes(p.id)}
                  checked={ids.includes(p.id)}
                  onChange={(e) =>
                    choose(
                      e.target.checked
                        ? [...ids, p.id]
                        : ids.filter((v) => v !== p.id),
                    )
                  }
                />
                @{p.handle}
              </label>
              <small>{p.status}</small>
              <b>{p.score === null ? "—" : p.score + "/100"}</b>
              <span>{p.fee}</span>
              {link(p)}
            </div>
          ))}
          {!visible.length && <p>{t("No results", "Sonuç yok")}</p>}
        </div>
      </div>
      {!!selected.length && (
        <div className="matrix" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>{t("Criteria", "Ölçütler")}</th>
                {selected.map((p) => (
                  <th key={p.id}>
                    {p.profile ? (
                      <a className="link" href={"/creator/" + p.handle}>
                        @{p.handle} ↗
                      </a>
                    ) : (
                      "@" + p.handle
                    )}
                    <button
                      className="link"
                      onClick={() => choose(ids.filter((id) => id !== p.id))}
                    >
                      {t("Remove", "Çıkar")}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(([name, get]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {selected.map((p) => (
                    <td key={p.id}>{get(p) || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
