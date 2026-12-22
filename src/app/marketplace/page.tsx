import { DirectoryFilters } from "./filters";
import {
  TrendingUp,
  Radio as Broadcast,
  BadgeCheck,
  CalendarCheck,
  Heart,
  SlidersHorizontal,
} from "lucide-react";
import { rising } from "@/lib/indicators";
import { verifiedKick } from "@/lib/kick-owner";
import {
  rows as fetchRows,
  opportunity,
  match,
  type Brief,
} from "@/lib/network";
import { inArray } from "drizzle-orm";
import { recentLive, notBlocked } from "@/lib/discovery";
import "./discover.css";
import { ratings } from "@/lib/ratings";
import Cards from "./cards";
import { visitor } from "@/lib/access";
import { and, eq, ilike, or, asc, sql } from "drizzle-orm";
import { database } from "@/lib/db";
import { membership, profiles as p } from "@/lib/schema";
import { prefs } from "@/lib/locale";
import { Search, Radio } from "lucide-react";
export default async function Directory({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const { tr, t } = await prefs(),
    params = await searchParams;
  const q = String(params.q || "")
      .slice(0, 60)
      .trim()
      .replace(/[\\%_]/g, "\\$&"),
    page = Math.min(10000, Math.max(1, parseInt(String(params.page)) || 1));
  const platform = ["Kick"].includes(String(params.platform))
    ? String(params.platform)
    : "";
  const filters = [
    "group",
    "language",
    "country",
    "category",
    "available",
    "verified",
    "min",
    "max",
    "rising",
    "frequency",
    "completed",
    "saved",
    "live",
  ];
  const value = (k: string) => String(params[k] || "").slice(0, 50);
  const num = (k: string) =>
    Math.min(100000000, Math.max(0, parseInt(value(k)) || 0));
  const shared = sql`exists(select 1 from preferences pr where pr.uid=${p.userId} and pr.metrics)`;
  const a = await visitor(),
    brand = a?.role === "brand" ? a.user.id : null;
  const campaigns = brand
    ? await fetchRows<{
        id: string;
        title: string;
        brief: Brief;
        fee: string;
        industry: string;
      }>(
        sql`select c.id,c.title,c.brief,c.fee,p.details->>'industry' industry from campaigns c join profiles p on p.user_id=c.brand where c.brand=${brand} and (${opportunity}) order by c.deadline,c.id`,
      )
    : [];
  const campaign = campaigns.find((c) => c.id === params.brief);
  const linked = verifiedKick(sql`"profiles"."user_id"`);
  const measure = (expr: ReturnType<typeof sql>) =>
    sql<
      number | null
    >`case when ${shared} and ${linked} then (select ${expr} from metrics mt join connections co on co.uid=mt.uid and mt.provider='Kick' and co.provider=mt.provider and lower(co.slug)=lower(mt.slug) where mt.uid=${p.userId} and co.external=mt.external and mt.live and mt.viewers is not null and mt.measured<=now() and mt.measured>now()-interval '30 days') end`;
  const avg = measure(sql`round(avg(mt.viewers))::int`);
  const selected = [
    ...new Set(
      String(params.compare || "")
        .split(",")
        .filter((h) => /^[a-zA-Z0-9_]{1,40}$/.test(h)),
    ),
  ].slice(0, 3);
  const live = sql<boolean>`${linked} and ${recentLive(sql`${p.userId}`)}`;
  const emerging = sql<boolean>`${linked} and ${shared} and ${rising}`;
  const favorite = sql<boolean>`exists(select 1 from links where actor=${brand} and target=${p.userId} and kind='favorite')`;
  const base = () =>
    database()
      .select({
        privateFields: campaign ? p.details : sql<null>`null`,
        samples: measure(sql`count(*)::int`),
        activeDays: measure(
          sql`count(distinct (mt.measured at time zone 'UTC')::date)::int`,
        ),
        linked,
        rising: emerging,
        live,
        avg,
        peak: measure(sql`max(mt.viewers)`),
        sessions: measure(sql`nullif(count(distinct mt.started),0)::int`),
        completed: sql<
          number | null
        >`case when ${shared} then (select count(*)::int from applications ap where ap.creator=${p.userId} and ap.state='completed') end`,
        favorite,
        name: p.display,
        handle: p.handle,
        country: p.country,
        avatar: p.avatar,
        channel: sql<string>`${p.details}->>'channel'`,
        platform: sql<string>`${p.details}->>'platform'`,
        bio: sql<string>`${p.details}->>'bio'`,
        languages: sql<string>`${p.details}->>'languages'`,
        categories: sql<string>`${p.details}->>'categories'`,
        available: sql<string>`${p.details}->>'available'`,
      })
      .from(p)
      .innerJoin(membership, eq(p.userId, membership.userId));
  const allowed = and(
    eq(membership.role, "creator"),
    eq(p.listed, true),
    sql`${p.details}->>'channel' ~* '^https://(www[.])?kick[.]com/'`,
    sql`${p.details}->>'age'='adult'`,
    notBlocked(sql`${p.userId}`, a?.user.id),
    sql`not exists(select 1 from market_limits ml where ml.uid=${p.userId})`,
    sql`not exists(select 1 from preferences pref where pref.uid=${p.userId} and pref.paused)`,
  );
  const picked = selected.length
    ? await base().where(and(allowed, inArray(p.handle, selected)))
    : [];
  const rows = await base()
    .where(
      and(
        allowed,
        value("live") ? live : undefined,
        value("rising") ? emerging : undefined,
        brand && value("saved") ? favorite : undefined,
        brand && value("group")
          ? sql`exists(select 1 from favorite_groups fg where fg.actor=${brand} and fg.target=${p.userId} and fg.label=${value("group")})`
          : undefined,
        value("available") ? sql`${p.details}->>'available'='yes'` : undefined,
        value("language")
          ? sql`${p.details}->>'languages' ilike ${"%" + value("language") + "%"}`
          : undefined,
        value("country")
          ? ilike(p.country, "%" + value("country") + "%")
          : undefined,
        value("category")
          ? sql`${p.details}->>'categories' ilike ${"%" + value("category") + "%"}`
          : undefined,
        value("verified") ? linked : undefined,
        num("completed")
          ? sql`${shared} and (select count(*) from applications ap where ap.creator=${p.userId} and ap.state='completed')>=${num("completed")}`
          : undefined,
        num("min") || num("max") || num("frequency")
          ? sql`${avg} between ${num("min")} and ${num("max") || 100000000} and coalesce(${measure(sql`count(distinct mt.started)::int`)},0)>=${num("frequency")}`
          : undefined,
        platform
          ? sql`${p.details}->>'platform' like ${"%" + platform + "%"}`
          : undefined,
        q
          ? or(
              ilike(p.display, "%" + q + "%"),
              ilike(p.handle, "%" + q + "%"),
              ilike(p.country, "%" + q + "%"),
              sql`${p.details}->>'categories' ilike ${"%" + q + "%"}`,
            )
          : undefined,
      ),
    )
    .orderBy(
      value("sort") === "verified"
        ? sql`${linked} desc, ${live} desc`
        : value("sort") === "live"
          ? sql`${live} desc`
          : value("sort") === "avg"
            ? sql`${avg} desc nulls last`
            : asc(p.handle),
      asc(p.handle),
    )
    .limit(13)
    .offset((page - 1) * 12);
  const scores = await ratings({
    handles: [...picked, ...rows.slice(0, 12)].map((r) => r.handle),
  });
  const card = ({ privateFields, ...r }: (typeof rows)[number]) => {
    const rating = scores.get(r.handle);
    const fit =
      campaign && privateFields
        ? match(campaign.brief, privateFields, r.country, r.avg, {
            fee: campaign.fee,
            industry: campaign.industry,
            rating,
          })
        : null;
    const eligible = !!(
      fit?.eligible &&
      r.linked &&
      campaign &&
      campaign.brief.platform.includes(
        URL.parse(r.channel)?.hostname.endsWith("twitch.tv")
          ? "Twitch"
          : "Kick",
      )
    );
    return {
      ...r,
      sp: rating?.value ?? null,
      tier: rating?.activity.tier ?? -1,
      fit: fit
        ? {
            eligible,
            preferred: fit.preferred,
            score: fit.score,
            missing: fit.missing,
          }
        : null,
    };
  };
  function url(n: number) {
    return (
      "?" +
      new URLSearchParams({
        ...Object.fromEntries(filters.map((k) => [k, value(k)])),
        q: String(params.q || ""),
        platform,
        sort: value("sort"),
        page: String(n),
        brief: campaign?.id || "",
      })
    );
  }
  return (
    <section className="wrap block discovery">
      <span className="eyebrow">{t("Marketplace", "Keşfet")}</span>
      <h2>{t("Find Creators", "Yayıncı bul")}</h2>
      <p>
        {t(
          "Only opted-in profiles appear. The Kick badge confirms channel ownership.",
          "Yalnızca listelenmeyi seçen profiller gösterilir. Kick rozeti kanal sahipliğini doğrular.",
        )}
      </p>
      {value("rising") && (
        <p>
          {t(
            "Under 500 average viewers. Last 14 days vs previous 14, up at least 20% and 5 viewers. Each period needs 12 readings across 3 days.",
            "Ortalama 500 izleyicinin altında. Son 14 günde önceki 14 güne göre en az %20 ve 5 izleyici artışı. Her dönemde en az 3 güne yayılmış 12 ölçüm gerekir.",
          )}
        </p>
      )}
      <DirectoryFilters key={"filters:" + url(page) + selected.join(",")}>
        {brand && value("group") && (
          <div className="row">
            <input type="hidden" name="group" value={value("group")} />
            <b>{value("group")}</b>
            <a href="/marketplace?saved=on">
              {t("Clear collection", "Koleksiyon filtresini kaldır")} ×
            </a>
          </div>
        )}
        {!!campaigns.length && (
          <div className="brief16">
            <label>
              {t(
                "Compare against an open campaign",
                "Açık kampanyaya göre karşılaştır",
              )}
              <select name="brief" defaultValue={campaign?.id || ""}>
                <option value="">
                  {t("No campaign", "Kampanyasız incele")}
                </option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn">
              {t("Update comparison", "Karşılaştırmayı güncelle")}
            </button>
          </div>
        )}
        <div className="browseQuick">
          {[
            ["rising", t("Rising creators", "Yükselenler")],
            ["live", t("Live now", "Şu an yayında")],
            ["verified", t("Verified channel", "Doğrulanmış kanal")],
            ["available", t("Available", "Müsait")],
            ...(brand ? [["saved", t("My favorites", "Favorilerim")]] : []),
          ].map(([name, label], i) => {
            const Icon = [
              TrendingUp,
              Broadcast,
              BadgeCheck,
              CalendarCheck,
              Heart,
            ][i];
            return (
              <label key={name}>
                <input
                  type="checkbox"
                  name={name}
                  defaultChecked={!!value(name)}
                />
                <Icon size={16} />
                {label}
              </label>
            );
          })}
          <a data-clear href="/marketplace">
            {t("Clear filters", "Filtreleri temizle")}
          </a>
        </div>
        <div className="row filters">
          <input
            type="search"
            name="q"
            maxLength={60}
            defaultValue={params.q}
            aria-label={t("Search", "Ara")}
            placeholder={t(
              "Name, country or category",
              "Ad, ülke veya kategori",
            )}
          />
          <span className="kickOnly">
            <i />
            Kick
          </span>
          <select
            aria-label={t("Sort", "Sırala")}
            name="sort"
            defaultValue={value("sort")}
          >
            <option value="">{t("Username", "Kullanıcı adı")}</option>
            <option value="verified">
              {t("Verified first", "Önce doğrulananlar")}
            </option>
            <option value="live">
              {t("Live first", "Önce canlı yayınlar")}
            </option>
            <option value="avg">
              {t("Avg. viewers ↓", "Ort. izleyici ↓")}
            </option>
          </select>
          <button className="btn primary">
            <Search />
            {t("Search", "Ara")}
          </button>
        </div>
        <details
          className="moreCriteria"
          open={filters.some(
            (k) =>
              !["verified", "available", "saved", "live", "rising"].includes(
                k,
              ) && value(k),
          )}
        >
          <summary>
            <SlidersHorizontal size={15} />
            {t("More filters", "Diğer filtreler")}
          </summary>
          <div className="tiles">
            {Object.entries({
              language: t("Language", "Dil"),
              country: t("Country", "Ülke"),
              category: t("Category", "Kategori"),
              min: t("Min avg viewers", "En az ortalama izleyici"),
              max: t("Max avg viewers", "En çok ortalama izleyici"),
              frequency: t("Min streams · 30d", "En az yayın · 30 gün"),
              completed: t("Min completed", "En az tamamlanan"),
            }).map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  name={k}
                  defaultValue={value(k)}
                  type={
                    ["language", "country", "category"].includes(k)
                      ? "text"
                      : "number"
                  }
                  min={0}
                />
              </label>
            ))}
          </div>
          <div className="row" style={{ marginTop: 18, flexWrap: "wrap" }}>
            <button className="btn">{t("Apply", "Uygula")}</button>
            <a data-clear className="link" href="/marketplace">
              {t("Clear", "Temizle")}
            </a>
          </div>
        </details>
        <p className="rangeError" role="alert">
          {t(
            "Maximum viewers must be at least the minimum.",
            "En yüksek izleyici sayısı en düşük değerden küçük olamaz.",
          )}
        </p>
      </DirectoryFilters>
      {rows.length > 0 && (
        <div className="foundRows">
          <span>
            {t("On this page", "Bu sayfada")} <b>{Math.min(rows.length, 12)}</b>
          </span>
          {page > 1 && <span>#{page}</span>}
        </div>
      )}
      {!rows.length ? (
        <div className="panel empty stack">
          <Radio className="big" />
          <h3>
            {q || page > 1 || filters.some((k) => value(k))
              ? t("No matches", "Eşleşme yok")
              : t("No public profiles yet", "Henüz açık profil yok")}
          </h3>
          <a
            className="link"
            href={
              q || page > 1 || filters.some((k) => value(k))
                ? "/marketplace?" +
                  new URLSearchParams({
                    brief: campaign?.id || "",
                    compare: selected.join(","),
                  })
                : "/access?mode=register&role=creator"
            }
          >
            {q || page > 1 || filters.some((k) => value(k))
              ? t("Clear filters", "Filtreleri temizle")
              : t("Set up your profile", "Profilini hazırla")}
          </a>
          <a className="link" href="/demo">
            {t(
              "Try matching with sample profiles",
              "Örnek profillerle eşleştirmeyi dene",
            )}
          </a>
        </div>
      ) : null}
      <Cards
        key={url(page) + selected.join(",")}
        previous={page > 1 ? url(page - 1) : ""}
        next={rows.length > 12 ? url(page + 1) : ""}
        picked={picked.map(card)}
        items={rows.slice(0, 12).map(card)}
        brief={campaign?.title}
        brand={!!brand}
        tr={tr}
      />
    </section>
  );
}
