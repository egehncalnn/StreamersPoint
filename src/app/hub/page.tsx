import { KickStart } from "../start28";
import { prefs as requestLocale } from "@/lib/locale";
import { Operations } from "./operations";
import { Visit } from "./visit";
import { Weekly } from "./weekly";
import { Install } from "../install";
import { Investor } from "./investor";
import { CheckCompany } from "./check-company";
import { Collections, Labels } from "./collections";
import { Planner } from "./planner";
import { currentKick, verifiedKick } from "@/lib/kick-owner";
import { Trial } from "./trial";
import "./trial.css";
import { addresses } from "@/lib/pilot";
import type { Answer } from "@/lib/trial";
import { ListChecks } from "lucide-react";
import { Focus } from "./focus";
import { Ideas, ideas } from "./ideas";
import { MoreMenu, Desk, Schedule, Zone } from "./desk";
import { cookies } from "next/headers";
import { agenda, formatTime } from "@/lib/agenda";
import { CalendarDays } from "lucide-react";
import { Control, Reason } from "./control";
import {
  Headphones,
  Building2,
  ScanEye,
  ScrollText,
  UserCog,
  Landmark,
} from "lucide-react";
import { Agreement, Contracts, Cases, Amounts } from "./agreements";
import { splitUSD } from "@/lib/fees";
import { FileSignature, Scale } from "lucide-react";
import { Center, Pulse } from "./inbox";
import { Exchange, Compare } from "./exchange";
import "./launch.css";
import { randomUUID } from "node:crypto";
import { Verify, Company, type Evidence, type Verification } from "./verify";
import { Wizard } from "./wizard";
import { pick, initial, type Fields } from "@/lib/launch";
import { BadgeCheck } from "lucide-react";
import { Activity } from "./activity";
import { SignalView } from "./signal";
import { Score } from "./score";
import { ratings } from "@/lib/ratings";
import { Fit, ForCreator, Suggested } from "./recommend";
import { BrandBoard } from "./brand";
import { KickPanel } from "./kick-panel";
import { permissions } from "@/lib/staff";
import { required } from "@/lib/access";
import { prefs } from "@/lib/locale";
import {
  rows,
  money,
  stats,
  opportunity,
  match,
  publicCreator,
} from "@/lib/network";
import { sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import {
  LayoutDashboard,
  Radio,
  Layers,
  Plus,
  MessageSquare,
  Wallet,
  Settings2,
  Bell,
  Users,
  ChartColumn,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Form, Note } from "./forms";
import { deals, state, type Campaign } from "./queries";
import { Thread } from "./thread";
import { Print } from "./live";
import { Analytics } from "./performance";
import { Exit } from "../controls";
export default async function Hub({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const spText = (await requestLocale()).t;
  const a = await required(),
    { t, tr } = await prefs(),
    q = await searchParams;
  const { role, profile: p } = a,
    id = a.user.id,
    admin = role === "admin",
    creator = role === "creator",
    brand = role === "brand",
    agency = role === "agency";
  if (!role) redirect("/onboarding");
  if (admin && !a.user.twoFactorEnabled) redirect("/security");
  const rights = await permissions(id, admin);
  const tab = q.tab || "overview",
    back =
      "/hub?tab=" +
      encodeURIComponent(tab) +
      (tab === "reviews" && q.filter === "signals" ? "&filter=signals" : "");
  const [limit] = admin
    ? []
    : await rows(sql`select reason from market_limits where uid=${id}`);
  const requested = (await cookies()).get("spzone")?.value || "UTC";
  const zone = Intl.supportedValuesOf("timeZone").includes(requested)
    ? requested
    : "UTC";
  const date = (v: unknown) => formatTime(v, tr, zone, spText.lang);
  const ds = await deals(id);
  const cs = await rows<Campaign>(
    sql`select c.*,p.handle as "brandHandle",p.details->>'industry' industry, (select case when count(distinct ra.creator)>=3 then round(avg(rf.stars),1)::text end from creator_feedback rf join applications ra on ra.id=rf.deal join campaigns rc on rc.id=ra.campaign join payments rp on rp.deal=rf.deal where rc.brand=c.brand and rp.paid is not null and rp.refunded is null and rp.voided is null) "brandStars",exists(select 1 from brand_checks where uid=c.brand) checked,p.avatar logo,p.display name,c.deadline::text deadline,c.starts::text starts,c.ends::text ends,(${opportunity}) as open from campaigns c join profiles p on p.user_id=c.brand where ${rights.moderate ? sql`true` : brand ? sql`brand=${id}` : sql`(${opportunity}) or exists(select 1 from applications where creator=${id} and campaign=c.id)`} order by c.created desc`,
  );

  const [status] = brand
    ? await rows<Verification>(
        sql`select (select reviewed from brand_checks where uid=${id}) reviewed,r.id,r.decision,r.created,r.outcome from (select 1) x left join lateral (select * from reviews where owner=${id} and kind='verification' order by id desc limit 1) r on true`,
      )
    : [];
  const company: Evidence = {
    display: p?.display || "",
    country: p?.country || "",
    industry: p?.details.industry || "",
    website: p?.details.website || "",
    registration: p?.details.registration || "",
    email: a.user.email,
    contact: p?.details.contact || "",
  };
  const drafts =
    brand && ["campaigns", "create"].includes(tab)
      ? await rows<{
          id: string;
          revision: number;
          modified: string;
          data: Fields;
        }>(
          sql`select id,data,revision,modified from campaign_drafts where brand=${id} order by modified desc`,
        )
      : [];
  const draft = drafts.find((d) => d.id === q.edit);
  const returned = cs.find(
    (c) => brand && c.brand === id && c.state === "draft" && c.id === q.edit,
  );
  const editor =
    draft?.data ??
    (returned
      ? pick({
          ...returned.brief,
          title: returned.title,
          minimum: String(returned.brief.minimum),
          total: money(returned.total).slice(1),
          fee: money(returned.fee).slice(1),
          slots: String(returned.slots),
          deadline: returned.deadline,
          starts: returned.starts,
          ends: returned.ends,
        })
      : ((brand && p && q.idea
          ? ideas(p.details, t).find((v) => v.format === q.idea)
          : undefined) ?? initial));
  const [pref] = await rows(sql`select * from preferences where uid=${id}`);
  const [metric] = await rows(sql`select * from (${stats}) s where uid=${id}`);

  const rating =
    creator && p && ["overview", "analytics", "campaigns"].includes(tab)
      ? (await ratings({ owner: id })).get(p.handle)
      : undefined;
  const fit = (c: Campaign) =>
    match(
      c.brief,
      p!.details,
      p!.country,
      metric?.avgview == null ? null : Number(metric.avgview),
      { fee: c.fee, rating, industry: c.industry },
    );
  const blocked = creator
    ? new Set(
        (
          await rows(
            sql`select case when actor=${id} then target else actor end other from links where kind='block' and (actor=${id} or target=${id})`,
          )
        ).map((r) => r.other),
      )
    : new Set();
  const kickVerified =
    creator && !!(await rows(sql`select ${verifiedKick(sql`${id}`)} ok`))[0].ok;
  const canRecommend =
    kickVerified &&
    creator &&
    !limit &&
    p?.details.age === "adult" &&
    !pref?.paused &&
    rating?.active;
  const recommended = canRecommend
    ? cs
        .filter(
          (c) =>
            c.open &&
            !blocked.has(c.brand) &&
            !ds.some((d) => d.campaign === c.id) &&
            c.brief.platform.includes(
              URL.parse(p!.details.channel)?.hostname.endsWith("twitch.tv")
                ? "Twitch"
                : "Kick",
            ),
        )
        .map((c) => ({ c, m: fit(c) }))
        .filter(
          (x) =>
            x.m.eligible &&
            x.m.preferred &&
            (!pref?.exact_match ||
              !x.m.missing.some((k) =>
                [
                  "Category",
                  "Country",
                  "Language",
                  "Industry",
                  "Format",
                  "Audience",
                ].includes(k),
              )),
        )
        .sort(
          (a, b) =>
            b.m.score - a.m.score || a.c.deadline.localeCompare(b.c.deadline),
        )
    : [];
  const selectedCampaign = brand
    ? cs.find((c) => c.brand === id && c.open && c.id === q.suggest)
    : undefined;

  const comparing =
    brand && tab === "campaigns"
      ? cs.find((c) => c.brand === id && c.id === q.compare)
      : undefined;
  const profiles = comparing
    ? await rows<{
        handle: string;
        country: string;
        details: Record<string, string>;
        average: string | null;
      }>(
        sql`select p.handle,p.country,p.details,case when pref.metrics then s.avgview end average
from applications a join campaigns c on a.campaign=c.id join profiles p on p.user_id=a.creator
left join preferences pref on pref.uid=p.user_id left join (${stats}) s on s.uid=p.user_id
where c.id=${comparing.id} and c.brand=${id} and exists(select 1 from connections k where k.uid=p.user_id and ${currentKick}) and ${publicCreator}
and not exists(select 1 from links l where l.kind='block' and ((l.actor=p.user_id and l.target=c.brand) or (l.target=p.user_id and l.actor=c.brand)))`,
      )
    : [];
  const profileMap = new Map(profiles.map((x) => [x.handle, x]));
  const restriction = limit
    ? t("New sponsorships restricted", "Yeni iş birlikleri kısıtlandı")
    : p?.details.age !== "adult"
      ? t(
          "Applications require an adult creator account.",
          "Başvuru için yetişkin yayıncı hesabı gerekiyor.",
        )
      : pref?.paused
        ? t(
            "Resume your profile to apply.",
            "Başvurmak için profilini yeniden etkinleştir.",
          )
        : creator && !kickVerified
          ? t(
              "Verify your Kick channel in Analytics before applying.",
              "Başvurmadan önce Analiz bölümünde Kick kanalını doğrula.",
            )
          : "";
  const notices = await rows(
    sql`select * from notices where recipient=${id} and not exists(select 1 from preferences where uid=${id} and not alerts) order by created desc,id desc`,
  );
  const signals = q.filter === "signals",
    companies = q.filter === "companies";
  const reviews = await rows(
    sql`select r.*,p.handle,m.role,p.details->>'website' website,p.details->>'registration' registration from reviews r left join memberships m on m.user_id=r.owner left join profiles p on p.user_id=r.owner where r.kind<>'dispute' and (${q.filter !== "report"} or r.kind='report') and (${!q.owner} or p.handle=${q.owner || ""}) and (r.kind=any(${"{" + rights.kinds.join(",") + "}"}::text[]) or r.owner=${id}) and (${!signals} or r.kind='signal') and (${!companies} or (r.kind='verification' and m.role='brand')) order by (r.decision is null) desc,r.id desc`,
  );
  const pending = Number(
    (
      await rows(
        sql`select count(*) n from reviews where kind='signal' and decision is null and (owner=${id} or ${rights.moderate})`,
      )
    )[0].n,
  );
  const contacts = await rows<{
    kind: string;
    groups: string[];
    handle: string;
    display: string;
    country: string;
    platform: string;
    categories: string;
    languages: string;
    avgview: number | null;
    sessions: number | null;
  }>(
    sql`select array(select fg.label from favorite_groups fg where fg.actor=${id} and fg.target=l.target and l.actor=${id} order by fg.label) as groups,l.kind,p.handle,p.display,p.country,p.details->>'platform' platform,p.details->>'categories' categories,p.details->>'languages' languages,s.avgview,s.sessions from links l join profiles p on p.user_id=case when l.actor=${id} then l.target else l.actor end left join preferences pref on pref.uid=p.user_id left join (${stats}) s on s.uid=p.user_id and (pref.metrics or l.kind='authorized') and exists(select 1 from connections k where k.uid=p.user_id and ${currentKick}) where (l.actor=${id} and l.kind in ('block','favorite','invite','authorized') or l.target=${id} and l.kind in ('invite','authorized')) and (l.kind='block' or not exists(select 1 from links blocked where blocked.kind='block' and ((blocked.actor=l.actor and blocked.target=l.target) or (blocked.target=l.actor and blocked.actor=l.target)))) and (l.kind not in ('favorite','invite') or l.target=${id} or (${publicCreator})) and (l.kind<>'authorized' or l.actor=${id} or p.details->>'age'='adult') and not (l.kind='invite' and exists(select 1 from links l2 where l2.kind='authorized' and l2.target=l.actor and l2.actor=l.target)) order by p.handle`,
  );
  const activeCases = rights.kinds.includes("dispute")
    ? Number(
        (
          await rows(
            sql`select count(*) n from reviews where kind='dispute' and decision is null`,
          )
        )[0].n,
      )
    : ds.filter((d) => d.claim).length;
  const today = new Date().toISOString().slice(0, 10);
  const events =
    (brand || creator) && ["overview", "calendar"].includes(tab)
      ? agenda(cs, ds, brand, today)
      : [];
  const trial =
    (creator || brand) && addresses().includes(a.user.email.toLowerCase());
  const nav = [
    [
      "overview",
      admin
        ? t("Admin center", "Yönetim merkezi")
        : t("Overview", "Genel bakış"),
      LayoutDashboard,
      true,
    ],
    ["system", t("System status", "Sistem durumu"), Radio, rights.superuser],
    [
      "investor",
      t("Investor overview", "Yatırımcı paneli"),
      ChartColumn,
      rights.superuser,
    ],
    [
      "pilot",
      t("Beta readiness", "Beta hazırlığı"),
      ShieldCheck,
      rights.superuser,
    ],
    ["members", t("Members", "Kullanıcılar"), Users, rights.moderate],
    [
      "companies",
      t("Brands", "Markalar"),
      Building2,
      rights.kinds.includes("verification"),
    ],
    [
      "integrity",
      t("Channel integrity", "Yayıncı denetimi"),
      ScanEye,
      rights.moderate,
    ],
    [
      "income",
      t("Platform revenue", "Platform gelirleri"),
      Landmark,
      rights.finance,
    ],
    ["staff", t("Team access", "Ekip yetkileri"), UserCog, rights.superuser],
    [
      "records",
      t("Audit log", "İşlem kayıtları"),
      ScrollText,
      rights.superuser,
    ],
    ["trial", t("Pilot tasks", "Pilot görevleri"), ListChecks, trial],
    [
      "support",
      t("Support", "Destek talepleri"),
      Headphones,
      !admin || rights.kinds.includes("report"),
    ],
    [
      "campaigns",
      creator
        ? t("Campaign market", "Kampanya pazarı")
        : t("Campaigns", "Kampanyalar"),
      Layers,
      !agency && (!admin || rights.moderate),
    ],
    [
      "verification",
      t("Brand verification", "Marka doğrulama"),
      BadgeCheck,
      brand,
    ],
    ["calendar", t("Calendar", "Takvim"), CalendarDays, brand || creator],
    ["create", t("Create campaign", "Kampanya oluştur"), Plus, brand],
    [
      "deals",
      t("Offers & messages", "Teklif ve mesajlar") +
        (ds.some((d) => d.unread)
          ? " · " + ds.reduce((n, d) => n + d.unread, 0)
          : ""),
      MessageSquare,
      brand || creator,
    ],
    [
      "contracts",
      t("Agreements", "Sözleşmeler"),
      FileSignature,
      brand || creator,
    ],
    [
      "cases",
      t("Resolution center", "Çözüm merkezi") +
        (activeCases ? " · " + activeCases : ""),
      Scale,
      brand || creator || rights.kinds.includes("dispute"),
    ],
    [
      "budget",
      brand ? t("Budget", "Bütçe") : t("Earnings", "Kazançlar"),
      Wallet,
      brand || creator,
    ],
    [
      "contacts",
      agency
        ? t("Portfolio", "Portföy")
        : brand
          ? t("Favorites", "Favoriler")
          : t("Agencies", "Ajanslar"),
      Users,
      !admin,
    ],
    ["analytics", t("Analytics", "Analiz"), ChartColumn, creator || brand],
    [
      "reviews",
      t("Reviews", "İncelemeler") + (pending ? " · " + pending : ""),
      ShieldCheck,
      !admin || rights.kinds.length > 0,
    ],
    [
      "notifications",
      t("Notifications", "Bildirimler") +
        " · " +
        notices.filter((n) => !n.seen).length,
      Bell,
      true,
    ],
    ["settings", t("Settings", "Ayarlar"), Settings2, true],
  ] as const;
  const order = [
    "overview",
    "campaigns",
    "create",
    "deals",
    "calendar",
    "contacts",
    "analytics",
    "contracts",
    "budget",
    "cases",
    "verification",
    "reviews",
    "notifications",
    "trial",
    "support",
    "settings",
  ];
  const sections = nav.filter((n) => n[3]);
  if (!admin)
    sections.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  const active = nav.find((n) => n[0] === tab && n[3]);
  if (!active) redirect("/hub");
  const sum = (paid: boolean) =>
    ds
      .filter((d) => !paid || d.paid)
      .reduce(
        (n, d) =>
          n +
          (creator && d.cents
            ? splitUSD(d.cents, d.commission).net
            : BigInt(d.cents || 0)),
        0n,
      );
  const total = cs
    .filter((c) => c.state !== "cancelled")
    .reduce((n, c) => n + BigInt(c.total), 0n);
  const EmptyIcon = active[2];
  const empty = (
    <div className="spBlank">
      <EmptyIcon />
      <p>{t("No records yet.", "Henüz kayıt yok.")}</p>
      {(creator || brand) &&
        ["contacts", "contracts", "deals", "campaigns"].includes(tab) && (
          <a
            className="link"
            href={
              brand
                ? "/marketplace"
                : "/hub?tab=" + (kickVerified ? "campaigns" : "analytics")
            }
          >
            {brand
              ? t("Find creators", "Yayıncı bul")
              : kickVerified
                ? t("Explore campaigns", "Kampanyaları keşfet")
                : t("Check your channel", "Kanalını kontrol et")}{" "}
            →
          </a>
        )}
    </div>
  );
  const button = (
    op: string,
    label: string,
    fields: Record<string, string>,
  ) => <Form op={op} fields={fields} back={back} label={label} />;
  const tile = (label: string, v: string | number) => (
    <div className="sheet">
      <small>{label}</small>
      <h3>{v}</h3>
    </div>
  );
  const link = (k: string, label: string) => (
    <a className="btn" href={"/hub?tab=" + k}>
      {label}
      <ArrowRight />
    </a>
  );
  const threads = ds
    .filter((d) => !d.archived || q.archive)
    .map((d) => (
      <a
        className="sheet row split threadRow"
        key={d.id}
        href={"/hub?tab=deals&deal=" + d.id}
      >
        <span>
          <b>{d.title}</b>
          {d.unread > 0 && <strong className="newCount">{d.unread}</strong>}
          <small> · {brand ? "@" + d.handle : d.name}</small>
          <small className="excerpt">{d.lastbody || d.note}</small>
          <small>
            {date(d.activity)}{" "}
            {d.turn === id &&
              ["applied", "changes", "offered"].includes(d.state) &&
              t(" · Your turn", " · Yanıt sırası sende")}
          </small>
        </span>
        <span className="link">
          {spText(state(d.state, tr), state(d.state, tr))}{" "}
          {d.amount && money(d.amount)} →
        </span>
      </a>
    ));
  const selected = ds.find((d) => d.id === q.deal);
  return (
    <div className="wrap console">
      {(brand || (creator && p?.details.age === "adult")) && <Visit />}
      <aside className="stack">
        <Pulse tr={tr} />
        <b className="row">
          <Radio />
          {admin
            ? t("Administration", "Yönetim")
            : p?.display || String(rights.scope)}
        </b>
        <nav>
          {sections.map(
            ([key, title, Icon, on]) =>
              on && (
                <a
                  key={key}
                  aria-current={key === tab ? "page" : undefined}
                  data-separator={
                    !admin && ["contracts", "notifications"].includes(key)
                  }
                  className={"row " + (key === tab ? "current" : "")}
                  href={"/hub?tab=" + key}
                >
                  <Icon />
                  {title}
                </a>
              ),
          )}
          {!admin && (
            <a className="row" href="/workspace">
              <Settings2 />
              {t("My profile", "Profilim")}
            </a>
          )}
        </nav>
        <Exit tr={tr} />
      </aside>
      <section className="stack">
        <span className="eyebrow">
          {t("Workspace", "Panelim")} /{" "}
          {tr
            ? {
                creator: "Yayıncı",
                brand: "Marka",
                agency: "Ajans",
                admin: "Yönetici",
              }[role]
            : t(role, role)}
        </span>
        <Desk
          title={active[1]}
          tr={tr}
          current={tab}
          links={[
            ...sections.map(([key, name, Icon]) => ({
              key,
              name,
              icon: <Icon size={18} />,
              href: "/hub?tab=" + key,
            })),
            ...(!admin
              ? [
                  {
                    key: "profile",
                    name: t("My profile", "Profilim"),
                    icon: <Settings2 size={18} />,
                    href: "/workspace",
                  },
                ]
              : []),
            ...(brand
              ? [
                  {
                    key: "find",
                    name: t("Find Creators", "Yayıncı bul"),
                    icon: <Users size={18} />,
                    href: "/marketplace",
                  },
                ]
              : []),
          ]}
          unread={notices.filter((n) => !n.seen).length}
        />
        {tab === "trial" && trial && (
          <Trial
            role={role}
            tr={tr}
            initial={await rows<Answer>(
              sql`select task,result,reason from pilot_responses where uid=${id}`,
            )}
          />
        )}
        {tab === "calendar" && (
          <Schedule tr={tr} today={today} items={events} />
        )}
        {tab === "overview" && (brand || creator) && p && (
          <Focus
            tr={tr}
            id={id}
            brand={brand}
            sampled={!!metric?.samples}
            verified={!!status?.reviewed}
            pending={!!status?.id && !status.decision}
            limited={!!limit}
            details={p.details}
            paused={!!pref?.paused}
            rating={rating}
            cs={cs}
            ds={ds}
            top={recommended[0]?.c}
          />
        )}{" "}
        {tab === "overview" && brand && (
          <BrandBoard
            id={id}
            cs={cs.filter((c) => c.brand === id)}
            ds={ds}
            tr={tr}
          />
        )}
        {tab === "overview" && events.length > 0 && (
          <Schedule tr={tr} today={today} compact items={events} />
        )}
        {tab === "settings" && <Zone tr={tr} value={zone} />}
        {creator &&
          p &&
          tab === "analytics" &&
          kickVerified &&
          !restriction && (
            <KickStart
              verified
              allowed
              channel={p.details.channel}
              count={
                cs.filter(
                  (c) =>
                    c.open &&
                    !blocked.has(c.brand) &&
                    !ds.some((d) => d.campaign === c.id) &&
                    fit(c).eligible,
                ).length
              }
            />
          )}
        {q.kick &&
          !(kickVerified && q.kick === "connected" && !restriction) &&
          [
            "expired",
            "cancelled",
            "token",
            "provider",
            "profile",
            "connected",
          ].includes(q.kick) && (
            <div
              role="status"
              className={
                q.kick === "connected" && kickVerified ? "success" : "error"
              }
            >
              {
                {
                  expired: t(
                    "Authorization expired. Start again.",
                    "İzin bağlantısının süresi doldu. Yeniden başlat.",
                  ),
                  cancelled: t(
                    "Permission cancelled.",
                    "Kick izni iptal edildi.",
                  ),
                  token: t(
                    "Kick could not confirm the authorization. Retry and check the callback address.",
                    "Kick izni doğrulanamadı. Yeniden dene ve dönüş adresini kontrol et.",
                  ),
                  provider: t(
                    "Channel verification failed. Retry or contact support.",
                    "Kanal doğrulanamadı. Tekrar dene veya destek talebi aç.",
                  ),
                  profile: t(
                    "Save your Kick URL first.",
                    "Önce Kick bağlantını profiline kaydet.",
                  ),
                  connected: kickVerified
                    ? t("Kick channel verified.", "Kick kanalın doğrulandı.")
                    : t(
                        "Check connection below.",
                        "Bağlantı durumunu aşağıda kontrol et.",
                      ),
                }[q.kick]
              }
            </div>
          )}
        {(q.kick === "mismatch" || q.twitch === "mismatch") && (
          <p className="error">
            {t(
              "Connected account does not match your profile.",
              "Bağlanan hesap profilindeki kanalla eşleşmiyor.",
            )}
          </p>
        )}
        {q.result && (
          <div
            role="status"
            className={q.result === "ok" ? "success" : "error"}
          >
            {q.result === "ok"
              ? t("Saved.", "Kaydedildi.")
              : t(
                  "Unable to save. Check eligibility, duplicates, dates, limits and budget.",
                  "Kaydedilemedi. Uygunluk, tekrar, tarihler, limitler ve bütçeyi kontrol et.",
                )}
          </div>
        )}
        {limit && (
          <p className="reviewNote">
            {t("New deals restricted", "Yeni iş birlikleri kısıtlandı")} ·{" "}
            {limit.reason}
          </p>
        )}
        {tab === "system" && rights.superuser && <Operations tr={tr} />}
        {tab === "investor" && rights.superuser && <Investor tr={tr} />}
        <Control
          tr={tr}
          admin={admin}
          id={id}
          tab={tab}
          rights={rights}
          q={q}
        />
        {tab === "overview" && !admin && (
          <>
            {brand && status && (
              <Verify e={company} status={status} tr={tr} compact />
            )}
            {brand && p && !limit && <Ideas tr={tr} details={p.details} />}{" "}
            {creator && rating?.active && (
              <KickPanel id={id} tr={tr} days={Number(q.days)} compact />
            )}
            {!brand && (
              <div className="tiles">
                {tile(t("Campaigns", "Kampanyalar"), cs.length)}
                {tile(
                  t("Awaiting you", "Senden yanıt bekleyen"),
                  ds.filter(
                    (d) =>
                      d.turn === id &&
                      ["applied", "offered", "changes"].includes(d.state),
                  ).length,
                )}
                {tile(
                  t("Completed deals", "Tamamlanan işler"),
                  ds.filter((d) => d.state === "completed").length,
                )}
                {tile(t("Test payments", "Test ödemeleri"), money(sum(true)))}
              </div>
            )}
            {creator && (
              <>
                <div className="sheet row split">
                  {p?.listed && !pref?.paused && !limit && (
                    <a className="link" href={"/creator/" + p.handle}>
                      {t("My media kit", "Medya kitim")} ↗
                    </a>
                  )}
                  <a href="/onboarding" className="link">
                    {t("Edit profile", "Profili düzenle")} ↗
                  </a>
                </div>
                {rating && (
                  <>
                    <Activity r={rating} paused={!!pref?.paused} tr={tr} />
                    <Score r={rating} tr={tr} />
                  </>
                )}
                {kickVerified && <Weekly tr={tr} id={id} />}
                {canRecommend && <ForCreator items={recommended} tr={tr} />}
                {p?.details.age === "minor" && (
                  <p>
                    {t(
                      "Private mode. Sponsorships require eligibility review.",
                      "Gizli mod. Sponsorluklar uygunluk incelemesi gerektirir.",
                    )}
                  </p>
                )}
              </>
            )}
            <div className="row">
              {brand &&
                link("create", t("Create campaign", "Kampanya oluştur"))}
              {creator &&
                link(
                  "campaigns",
                  t("Browse sponsorships", "Sponsorlukları keşfet"),
                )}
              <a className="btn" href="/marketplace">
                {t("Find creators", "Yayıncı bul")}
              </a>
            </div>
            <h3>{t("Recent activity", "Son hareketler")}</h3>
            {threads.slice(0, 4)}
            {!threads.length && (
              <div className="sheet">
                <p>
                  {brand
                    ? t(
                        "Applications and replies will appear here after publication.",
                        "Kampanya yayımlandığında başvuruları ve yanıtları burada görebilirsin.",
                      )
                    : creator
                      ? t(
                          "Applications, offers and new replies will appear here.",
                          "Başvuruların, tekliflerin ve yeni yanıtların burada görünecek.",
                        )
                      : t(
                          "Manage your team in Portfolio.",
                          "Ekibini Portföy bölümünden yönet.",
                        )}
                </p>
              </div>
            )}
          </>
        )}
        {tab === "analytics" && rating && (
          <>
            <Activity r={rating} paused={!!pref?.paused} tr={tr} />
            <Score r={rating} tr={tr} />
          </>
        )}
        {tab === "verification" && brand && status?.reviewed && p && (
          <a className="link" href={"/brand/" + p.handle}>
            {t("Preview company profile", "Marka profilini önizle")} ↗
          </a>
        )}
        {tab === "verification" && status && (
          <Verify tr={tr} e={company} status={status} />
        )}
        {tab === "create" &&
          brand &&
          (q.edit && !draft && !returned ? (
            <a className="link" href="/hub?tab=campaigns">
              {t(
                "Draft unavailable. View campaigns",
                "Taslak yok. Kampanyalara dön",
              )}
            </a>
          ) : (
            <Wizard
              key={q.edit || q.idea || "new"}
              tr={tr}
              verified={!!status?.reviewed}
              brand={company.display}
              data={editor}
              draftId={draft?.id || returned?.id || randomUUID()}
              revision={draft?.revision || 0}
              campaign={returned?.id || ""}
              version={returned?.revision || 0}
              feedback={returned?.feedback}
            />
          ))}
        {tab === "campaigns" && creator && p && (
          <Exchange
            start={q.start === "eligible" && !restriction}
            key={q.start || "all"}
            tr={tr}
            restriction={restriction}
            items={cs
              .filter(
                (c) =>
                  !blocked.has(c.brand) &&
                  (c.open || ds.some((d) => d.campaign === c.id)),
              )
              .map((c) => {
                const m = fit(c),
                  b = c.brief,
                  d = ds.find((d) => d.campaign === c.id);
                const eligible = !restriction && m.eligible && c.open && !d;
                return {
                  id: c.id,
                  title: c.title,
                  brand: c.name,
                  logo: c.logo || null,
                  checked: !!c.checked,
                  fee: Number(c.fee),
                  deadline: c.deadline,
                  platform: b.platform,
                  format: b.format,
                  category: b.category,
                  language: b.language,
                  country: b.country,
                  goal: b.goal,
                  minimum: b.minimum,
                  slots: c.slots,
                  score: m.score,
                  status: d
                    ? spText(state(d.state, tr), state(d.state, tr))
                    : "",
                  needsAudience: m.missing.includes("Audience size"),
                  eligible,
                  preferred: m.preferred,
                  applied: !!d,
                  detail: (
                    <section className="stack">
                      {c.checked && p.details.age === "adult" && (
                        <a className="link" href={"/brand/" + c.brandHandle}>
                          {t("Brand profile", "Marka profili")} ↗
                        </a>
                      )}
                      {c.checked && (
                        <div className="row link">
                          <BadgeCheck size={18} />
                          {t("Verified brand", "Doğrulanmış marka")}
                          {c.brandStars && " · ★ " + c.brandStars + "/5"}
                        </div>
                      )}
                      <Fit m={m} tr={tr} />
                      <dl className="recap">
                        {[
                          [
                            t("Campaign dates", "Kampanya tarihleri"),
                            c.starts + " → " + c.ends,
                          ],
                          [t("Total budget", "Toplam bütçe"), money(c.total)],
                          [t("Audience", "Hedef kitle"), b.audience],
                          [t("Deliverables", "Teslimatlar"), b.deliverables],
                          [t("Conditions", "Koşullar"), b.conditions],
                          [t("Reporting", "Raporlama"), b.reporting],
                        ].map(
                          ([key, v]) =>
                            v && (
                              <div key={key}>
                                <dt>{key}</dt>
                                <dd>{v}</dd>
                              </div>
                            ),
                        )}
                      </dl>
                      {b.assets && (
                        <a
                          href={b.assets}
                          rel="noreferrer"
                          target="_blank"
                          className="link"
                        >
                          {t("Materials", "Materyaller")} ↗
                        </a>
                      )}
                      {d ? (
                        <a className="btn" href={"/hub?tab=deals&deal=" + d.id}>
                          {spText(state(d.state, tr), state(d.state, tr))} ·{" "}
                          {t("View thread", "Görüşmeyi aç")} →
                        </a>
                      ) : eligible ? (
                        <Form
                          op="apply"
                          label={t("Apply", "Başvur")}
                          fields={{ campaign: c.id }}
                          back="/hub?tab=campaigns&applied=yes"
                        >
                          <Note label={t("Application note", "Başvuru notu")} />
                        </Form>
                      ) : (
                        <small>
                          {creator && !kickVerified && (
                            <a className="link" href="/hub?tab=analytics">
                              Kick ↗{" "}
                            </a>
                          )}
                          {restriction ||
                            t(
                              "Check platform, availability and minimum audience requirements.",
                              "Platform, müsaitlik ve minimum izleyici şartlarını kontrol et.",
                            )}
                        </small>
                      )}
                    </section>
                  ),
                };
              })}
            applied={q.applied === "yes" && q.result === "ok"}
          />
        )}
        {comparing && (
          <Compare
            title={comparing.title}
            tr={tr}
            people={ds
              .filter((d) => d.campaign === comparing.id)
              .map((d) => {
                const person = profileMap.get(d.handle),
                  info = person?.details,
                  avg = person?.average == null ? null : Number(person.average);
                const m =
                  person && info && (avg !== null || !comparing.brief.minimum)
                    ? match(comparing.brief, info, person.country, avg, {
                        fee: comparing.fee,
                        industry: comparing.industry,
                      })
                    : null;
                return {
                  id: d.id,
                  handle: d.handle,
                  profile: !!person,
                  status: spText(state(d.state, tr), state(d.state, tr)),
                  date: date(d.created),
                  note: d.note,
                  fee: d.amount ? money(d.amount) : "—",
                  platform: info?.platform || "",
                  category: info?.categories || "",
                  languages: info?.languages || "",
                  country: person?.country || "",
                  avg,
                  available:
                    info?.available === "yes"
                      ? t("Available", "Müsait")
                      : info?.available === "no"
                        ? t("Unavailable", "Müsait değil")
                        : "",
                  score: m?.score ?? null,
                  reasons: m ? <Fit tr={tr} m={m} /> : null,
                };
              })}
          />
        )}
        {tab === "campaigns" && !creator && !comparing && (
          <>
            {brand && link("create", t("New campaign", "Yeni kampanya"))}
            {selectedCampaign && (
              <Suggested campaign={selectedCampaign} tr={tr} />
            )}
            {brand && q.saved === "draft" && (
              <p role="status">{t("Draft saved", "Taslak kaydedildi")}</p>
            )}
            {brand && q.saved === "review" && (
              <p role="status">
                {t("Sent for review", "İncelemeye gönderildi")}
              </p>
            )}
            {drafts.map((d) => (
              <div className="sheet draftItem" key={d.id}>
                <div>
                  <b>{d.data.title}</b>
                  <small>
                    {t("Draft", "Taslak")} · {date(d.modified)}
                  </small>
                </div>
                <div className="row">
                  <a className="link" href={"/hub?tab=create&edit=" + d.id}>
                    {t("Continue editing", "Düzenlemeye devam et")} →
                  </a>
                  <details>
                    <summary>{t("Delete", "Sil")}</summary>
                    <Form
                      op="discardDraft"
                      fields={{ draftId: d.id, revision: String(d.revision) }}
                      back={back}
                      label={t("Confirm deletion", "Silmeyi onayla")}
                    />
                  </details>
                </div>
              </div>
            ))}
            {!cs.length && !drafts.length && empty}
            {rights.moderate && (
              <div className="row">
                {[
                  ["all", t("All", "Tümü")],
                  ["review", t("Pending", "Onay bekliyor")],
                  ["live", t("Live", "Yayında")],
                  ["held", t("Paused", "Durduruldu")],
                ].map(([k, n]) => (
                  <a
                    className={
                      "btn " + ((q.filter || "all") === k ? "primary" : "")
                    }
                    key={k}
                    href={"/hub?tab=campaigns&filter=" + k}
                  >
                    {n}
                  </a>
                ))}
              </div>
            )}
            {cs
              .filter(
                (c) =>
                  !rights.moderate ||
                  (q.filter === "held"
                    ? c.held
                    : q.filter === "review"
                      ? c.state === "review"
                      : q.filter === "live"
                        ? c.open
                        : true),
              )
              .map((c) => {
                const b = c.brief,
                  apps = ds.filter((d) => d.campaign === c.id);
                const act = (op: string, label: string) =>
                  button(op, label, { campaign: c.id });
                return (
                  <article
                    id={"campaign-" + c.id}
                    key={c.id}
                    className="panel stack document"
                  >
                    <span className="eyebrow row">
                      {c.logo && (
                        <img
                          width="32"
                          height="32"
                          style={{ borderRadius: 6 }}
                          src={c.logo}
                          alt=""
                        />
                      )}
                      {c.name} {c.checked ? "✓" : ""} ·{" "}
                      {spText(state(c.state, tr), state(c.state, tr))}
                    </span>
                    <h3>{c.title}</h3>
                    {c.held && (
                      <p>
                        {t(
                          "New applications paused",
                          "Yeni başvurular durduruldu",
                        )}
                      </p>
                    )}
                    {rights.moderate &&
                      ["active", "recruiting", "published"].includes(
                        c.state,
                      ) && (
                        <Reason
                          op={c.held ? "release" : "hold"}
                          fields={{ campaign: c.id }}
                          back={back}
                          title={
                            c.held
                              ? t("Resume applications", "Başvuruları aç")
                              : t("Pause applications", "Başvuruları durdur")
                          }
                          tr={tr}
                        />
                      )}
                    <div className="tiles">
                      {tile(t("Per creator", "Yayıncı başına"), money(c.fee))}
                      {tile(t("Budget", "Bütçe"), money(c.total))}
                      {tile(t("Slots", "Kontenjan"), c.slots)}
                    </div>
                    <p>
                      {b.platform} · {b.format} · {b.category} · {b.language} ·{" "}
                      {b.country} · {b.minimum}+ {t("viewers", "izleyici")}
                    </p>
                    <p>
                      {b.goal} · {b.audience}
                    </p>
                    <p>{b.deliverables}</p>
                    {b.reporting && (
                      <p>
                        <b>{t("Reporting", "Raporlama")}</b> · {b.reporting}
                      </p>
                    )}
                    <p>{b.conditions}</p>
                    {b.landing && (
                      <a
                        className="link"
                        href={b.landing}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("Campaign destination", "Kampanya hedefi")} ·{" "}
                        {b.landing}
                      </a>
                    )}
                    {c.feedback && (brand || admin) && (
                      <div className="reviewNote">{c.feedback}</div>
                    )}
                    {b.assets && (
                      <a
                        className="link"
                        href={b.assets}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("Materials", "Materyaller")}
                      </a>
                    )}
                    <small>
                      {t("Apply by", "Son başvuru")} {c.deadline} · {c.starts} →{" "}
                      {c.ends}
                    </small>
                    {brand && !!apps.length && (
                      <a
                        className="btn primary"
                        href={"/hub?tab=campaigns&compare=" + c.id}
                      >
                        {t("Compare applicants", "Başvuruları karşılaştır")} ·{" "}
                        {apps.length} →
                      </a>
                    )}
                    {brand && c.open && c.brand === id && (
                      <a
                        className="btn"
                        href={
                          "/hub?tab=campaigns&suggest=" + c.id + "#suggestions"
                        }
                      >
                        {t("Find matches", "Eşleşmeleri gör")} →
                      </a>
                    )}
                    <div className="row">
                      {rights.moderate && c.state === "review" && (
                        <>
                          {c.checked ? (
                            <Form
                              op="publish"
                              fields={{ campaign: c.id }}
                              back={back}
                              label={t("Publish", "Yayınla")}
                            >
                              <label className="check">
                                <input
                                  required
                                  type="checkbox"
                                  name="suitable"
                                />
                                {t(
                                  "I checked the audience, materials and product eligibility.",
                                  "Hedef kitleyi, materyalleri ve ürün uygunluğunu kontrol ettim.",
                                )}
                              </label>
                            </Form>
                          ) : (
                            <p>
                              {t(
                                "Awaiting brand verification",
                                "Marka doğrulaması bekleniyor",
                              )}
                            </p>
                          )}
                          <Form
                            op="reject"
                            fields={{ campaign: c.id }}
                            back={back}
                            label={t("Return for changes", "Düzeltmeye gönder")}
                          >
                            <Note
                              label={t(
                                "Required changes",
                                "Gerekli düzeltmeler",
                              )}
                            />
                          </Form>
                        </>
                      )}
                      {rights.moderate &&
                        c.state === "disputed" &&
                        act("resume", t("Resume", "Devam ettir"))}
                      {brand && c.state === "draft" && (
                        <a
                          className="btn"
                          href={"/hub?tab=create&edit=" + c.id}
                        >
                          {t("Edit and resubmit", "Düzenle ve yeniden gönder")}
                        </a>
                      )}
                      {brand &&
                        ["draft", "review", "recruiting"].includes(c.state) &&
                        act("cancel", t("Cancel", "İptal et"))}
                      {brand &&
                        c.state === "active" &&
                        act("finish", t("Complete", "Tamamla"))}
                    </div>
                    {apps.map((d) => (
                      <a
                        key={d.id}
                        className="link"
                        href={"/hub?tab=deals&deal=" + d.id}
                      >
                        @{d.handle} ·{" "}
                        {spText(state(d.state, tr), state(d.state, tr))} →
                      </a>
                    ))}
                    {brand && (
                      <>
                        <p>
                          {t("Delivered", "Tamamlanan")}{" "}
                          {apps.filter((d) => d.state === "completed").length}/
                          {c.slots} · {t("Committed", "Ayrılan")}{" "}
                          {money(
                            apps.reduce((n, d) => n + BigInt(d.cents || 0), 0n),
                          )}
                        </p>
                        <div className="row">
                          <a
                            className="btn"
                            href={"/hub?tab=analytics&campaign=" + c.id}
                          >
                            {t("Performance", "Performans")}
                          </a>
                          <a
                            className="btn"
                            href={"/api/report?format=xlsx&id=" + c.id}
                          >
                            Excel
                          </a>
                          <a className="btn" href={"/api/report?id=" + c.id}>
                            CSV
                          </a>
                          <Print tr={tr} />
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
          </>
        )}
        {tab === "deals" && (
          <>
            {selected ? (
              <>
                <a className="link" href="/hub?tab=deals">
                  ← {t("All", "Tümü")}
                </a>
                <Thread
                  zone={zone}
                  before={Number(q.before)}
                  d={selected}
                  id={id}
                  t={t}
                  tr={tr}
                />
              </>
            ) : (
              <>
                {link(
                  q.archive ? "deals" : "deals&archive=1",
                  q.archive
                    ? t("Inbox", "Gelen kutusu")
                    : t("Include archived", "Arşivi göster"),
                )}
                {threads.length ? threads : empty}
              </>
            )}
          </>
        )}
        {tab === "cases" && (
          <Cases
            tr={tr}
            id={id}
            staff={rights.kinds.includes("dispute")}
            finance={rights.finance}
            closed={q.filter === "closed"}
          />
        )}
        {(tab === "budget" || tab === "contracts") &&
          (selected?.snapshot ? (
            <Agreement d={selected} tr={tr} brand={brand} />
          ) : (
            <Contracts
              tr={tr}
              ds={ds}
              brand={brand}
              total={total}
              filter={q.filter}
              budget={tab === "budget"}
            />
          ))}{" "}
        {tab === "analytics" && (
          <Analytics
            campaign={q.campaign}
            tr={tr}
            id={id}
            creator={creator}
            days={Number(q.days)}
            ds={ds}
          />
        )}
        {tab === "notifications" && (
          <Center
            tr={tr}
            enabled={pref?.alerts !== false}
            items={notices.map((n) => {
              const kind = String(n.kind || ""),
                event = String(n.event);
              return {
                id: Number(n.id),
                kind,
                title:
                  kind && event.endsWith(" · " + kind)
                    ? event.slice(0, -kind.length - 3)
                    : event,
                time: date(n.created),
                deal: String(n.deal || ""),
                read: !!n.seen,
              };
            })}
          />
        )}{" "}
        {brand && ["budget", "analytics"].includes(tab) && <Planner tr={tr} />}
        {tab === "contacts" && (
          <>
            {brand && (
              <a className="btn" href="/marketplace?saved=on">
                {t("Compare favorites", "Favorileri karşılaştır")} ↗
              </a>
            )}
            {brand && (
              <Collections
                t={t}
                contacts={contacts}
                group={String(q.group || "")}
              />
            )}
            {!contacts.length && empty}
            {contacts
              .filter(
                (r) =>
                  !brand ||
                  !q.group ||
                  r.kind !== "favorite" ||
                  (r.groups as string[]).includes(q.group),
              )
              .map((r) => (
                <div className="sheet stack" key={String(r.kind) + r.handle}>
                  <b>
                    {r.display} · @{r.handle} ·{" "}
                    {tr
                      ? (
                          {
                            favorite: "Favori",
                            block: "Engel",
                            invite: "Davet",
                            authorized: "Yetkili",
                          } as Record<string, string>
                        )[String(r.kind)] || r.kind
                      : t(String(r.kind), String(r.kind))}
                  </b>
                  {r.kind === "block" ? (
                    button("unblock", t("Unblock", "Engeli kaldır"), {
                      handle: String(r.handle),
                    })
                  ) : creator ? (
                    <div className="row">
                      {r.kind === "invite" &&
                        button(
                          "authorize",
                          t(
                            "Allow statistics access",
                            "İstatistik erişimi ver",
                          ),
                          { handle: String(r.handle) },
                        )}
                      {button(
                        "revoke",
                        t("Revoke / decline", "İptal / reddet"),
                        {
                          handle: String(r.handle),
                        },
                      )}
                    </div>
                  ) : (
                    <>
                      <a className="link" href={"/creator/" + r.handle}>
                        {r.country} · {r.platform} · {r.languages} ·{" "}
                        {r.categories}
                      </a>
                      <small>
                        {t("Avg. viewers", "Ort. izleyici")} {r.avgview ?? "—"}{" "}
                        · {t("Streams", "Yayınlar")} {r.sessions ?? "—"}
                      </small>
                      {brand && r.kind === "favorite" && (
                        <Labels
                          t={t}
                          groups={r.groups as string[]}
                          handle={String(r.handle)}
                        />
                      )}
                      {brand &&
                        button("remove", t("Remove", "Kaldır"), {
                          handle: String(r.handle),
                        })}
                    </>
                  )}
                </div>
              ))}
          </>
        )}
        {tab === "reviews" && (
          <>
            {brand && (
              <a href="/hub?tab=verification" className="link">
                {t("Brand verification", "Marka doğrulama")} →
              </a>
            )}
            {!admin && !brand && (
              <Form
                op="review"
                label={t("Submit for review", "İncelemeye gönder")}
                back={back}
              >
                <Note
                  label={t(
                    "Verification request or appeal. Do not include identity documents.",
                    "Doğrulama talebi veya itiraz. Kimlik belgesi ekleme.",
                  )}
                />
              </Form>
            )}
            <div className="row">
              <a
                href="/hub?tab=reviews"
                className={"btn " + (!signals && !companies ? "primary" : "")}
              >
                {t("All reviews", "Tüm incelemeler")}
              </a>
              {rights.kinds.includes("verification") && (
                <a
                  className={"btn " + (companies ? "primary" : "")}
                  href="/hub?tab=reviews&filter=companies"
                >
                  {t("Brand requests", "Marka başvuruları")}
                </a>
              )}
              <a
                href="/hub?tab=reviews&filter=signals"
                className={"btn " + (signals ? "primary" : "")}
              >
                {t("Viewer changes", "İzleyici hareketleri")}
              </a>
            </div>
            {rights.kinds.includes("report") && (
              <a className="link" href="/hub?tab=reviews&filter=report">
                {t("Reports", "Şikâyetler")} →
              </a>
            )}
            {reviews.length > 0 && (
              <div className="row split">
                <small>
                  {t("Pending", "Bekleyen")} ·{" "}
                  {reviews.filter((r) => !r.decision).length}
                </small>
                <small>
                  {t("Resolved", "Yanıtlanan")} ·{" "}
                  {reviews.filter((r) => r.decision).length}
                </small>
              </div>
            )}
            {!reviews.length && empty}
            {reviews.map((v) => (
              <article className="sheet stack" key={String(v.id)}>
                <div className="row split">
                  <b>
                    #{v.id} · @{v.handle} ·{" "}
                    {v.kind === "signal"
                      ? t("Audience", "İzleyici")
                      : v.kind === "verification"
                        ? t("Verification", "Doğrulama")
                        : v.kind}
                  </b>
                  <small>
                    {date(v.created)} ·{" "}
                    {v.decision ? t("Closed", "Kapandı") : t("Open", "Açık")}
                  </small>
                </div>
                {v.kind === "signal" ? (
                  <SignalView
                    owner={creator && v.owner === id}
                    review={String(v.id)}
                    closed={!!v.decision}
                    body={String(v.body)}
                    tr={tr}
                  />
                ) : (
                  <p>{v.body}</p>
                )}
                {v.evidence &&
                  admin &&
                  rights.kinds.includes("verification") &&
                  !v.decision && (
                    <CheckCompany
                      tr={tr}
                      owner={String(v.owner)}
                      e={v.evidence as unknown as Evidence}
                    />
                  )}
                {v.evidence && (
                  <Company tr={tr} e={v.evidence as unknown as Evidence} />
                )}
                {v.deal && <small>{v.deal}</small>}
                {!v.decision && (
                  <small>
                    {v.kind === "signal" && String(v.body).includes('"appeal"')
                      ? t("Appeal pending", "İtiraz inceleniyor")
                      : t("Awaiting review", "İnceleme bekleniyor")}{" "}
                    · {date(v.created)}
                  </small>
                )}
                {v.decision ? (
                  <div className="reviewNote">
                    {v.outcome && (
                      <b>
                        {v.outcome === "approved"
                          ? t("Approved", "Onaylandı")
                          : v.outcome === "changes"
                            ? t("Changes requested", "Düzeltme istendi")
                            : t("Expired", "Geçersiz")}{" "}
                        ·{" "}
                      </b>
                    )}
                    {v.decision}
                    {v.decided_at && <small> · {date(v.decided_at)}</small>}
                  </div>
                ) : admin ? (
                  <Form
                    op="resolve"
                    fields={{ review: String(v.id) }}
                    back={
                      companies ? "/hub?tab=reviews&filter=companies" : back
                    }
                    label={
                      v.kind === "signal"
                        ? t("Close review", "İncelemeyi kapat")
                        : t("Respond", "Yanıtla")
                    }
                  >
                    {v.kind === "verification" &&
                      v.role === "brand" &&
                      !!v.evidence && (
                        <>
                          <label className="check">
                            <input type="checkbox" name="identity" />
                            {t(
                              "Company identity and reference checked",
                              "Şirket kimliği ve kaynak kontrol edildi",
                            )}
                          </label>
                          <label className="check">
                            <input type="checkbox" name="authority" />
                            {t(
                              "Authority to represent the company checked",
                              "Temsil yetkisi doğrulandı",
                            )}
                          </label>
                          <small>
                            {t(
                              "Leave approval unchecked to request changes.",
                              "Düzeltme istemek için onayı boş bırak.",
                            )}
                          </small>
                          <label className="check">
                            <input type="checkbox" name="approve" />
                            {t(
                              "Company evidence checked · approve",
                              "Kurum kanıtı incelendi · onayla",
                            )}
                          </label>
                        </>
                      )}
                    <Note
                      label={t(
                        "Decision shared with account owner",
                        "Hesap sahibiyle paylaşılacak karar",
                      )}
                    />
                  </Form>
                ) : (
                  <small>{t("Pending", "Bekliyor")}</small>
                )}
              </article>
            ))}
          </>
        )}
        {tab === "settings" && (
          <>
            <section className="sheet stack">
              <div className="row split">
                <b>{t("Account protection", "Hesap koruması")}</b>
                <span className="kickSeal" data-ok={!!a.user.twoFactorEnabled}>
                  {a.user.twoFactorEnabled
                    ? t("2FA enabled", "İki adımlı doğrulama açık")
                    : t("2FA off", "İki adımlı doğrulama kapalı")}
                </span>
              </div>
              {creator && (
                <small>
                  {!p?.listed ||
                  pref?.paused ||
                  p?.details.age !== "adult" ||
                  limit
                    ? t("Hidden from discovery", "Keşfette gizli")
                    : t(
                        "Profile listing enabled",
                        "Profil listeleme açık",
                      )}{" "}
                  ·{" "}
                  {pref?.metrics
                    ? t("Measurement sharing enabled", "Ölçüm paylaşımı açık")
                    : t("Measurement sharing off", "Ölçüm paylaşımı kapalı")}
                </small>
              )}
              <a href="/security" className="link">
                {t("Review signed-in devices", "Açık oturumları incele")} →
              </a>
            </section>
            <Form
              op="preferences"
              back={back}
              label={t("Save preferences", "Tercihleri kaydet")}
            >
              {Object.entries({
                alerts: t("In-app notifications", "Uygulama bildirimleri"),
                ...(creator || brand
                  ? {
                      mute_messages: t(
                        "Mute new message alerts",
                        "Yeni mesaj bildirimlerini sessize al",
                      ),
                      mute_offers: t(
                        "Mute applications and offer alerts",
                        "Başvuru ve teklif bildirimlerini sessize al",
                      ),
                      mute_campaigns: t(
                        "Mute campaign status alerts",
                        "Kampanya durum bildirimlerini sessize al",
                      ),
                    }
                  : {}),
                ...(process.env.SMTP_URL && process.env.MAIL_FROM
                  ? { mail: t("Email alerts", "E-posta bildirimleri") }
                  : {}),
                ...(creator
                  ? {
                      exact_match: t(
                        "Only recommend campaigns matching all my audience and content preferences",
                        "Yalnızca tüm kitle ve içerik tercihlerime uyan kampanyaları öner",
                      ),
                      portfolio: t(
                        "Show approved test work by format and month in my public media kit",
                        "Açık medya kitimde onaylı test işlerimi biçim ve ay bazında göster",
                      ),
                      metrics: t(
                        "Share channel statistics, level and preliminary score",
                        "Kanal verilerini, seviyemi ve ön puanımı paylaş",
                      ),
                      rankings: t("Join rankings", "Sıralamaya katıl"),
                      paused: t(
                        "Take a break and hide profile",
                        "Ara ver ve profilimi gizle",
                      ),
                    }
                  : {}),
              }).map(([k, v]) => (
                <label className="check" key={k}>
                  <input
                    type="checkbox"
                    name={k}
                    defaultChecked={Boolean(pref?.[k] ?? k === "alerts")}
                  />
                  {v}
                </label>
              ))}
            </Form>
            <Install tr={tr} />
            {rights.finance && (
              <Form op="commission" back={back} label={t("Save", "Kaydet")}>
                <label>
                  {t(
                    "Commission in basis points (100 = 1%)",
                    "Komisyon baz puan (100 = %1)",
                  )}
                  <input
                    name="rate"
                    type="number"
                    min={0}
                    max={10000}
                    defaultValue={String(
                      (await rows(sql`select * from settings`))[0].commission,
                    )}
                    required
                  />
                </label>
              </Form>
            )}
            <a className="btn" href="/security">
              {t("Account security", "Hesap güvenliği")}
            </a>
          </>
        )}
      </section>
      {(brand || creator) && !selected && (
        <nav className="spDock" aria-label={t("Shortcuts", "Kısayollar")}>
          {nav
            .filter(
              (n) =>
                n[3] &&
                ["overview", "campaigns", "deals", "analytics"].includes(n[0]),
            )
            .map(([key, title, Icon]) => (
              <a
                key={key}
                aria-label={t("Open ", "Aç · ") + title}
                aria-current={tab === key ? "page" : undefined}
                href={"/hub?tab=" + key}
              >
                <Icon />
                {key === "overview"
                  ? t("Home", "Panel")
                  : key === "campaigns"
                    ? t("Campaigns", "Kampanya")
                    : key === "deals"
                      ? t("Inbox", "Mesajlar")
                      : t("Analytics", "Analiz")}
              </a>
            ))}
          <MoreMenu
            tr={tr}
            selected={
              !["overview", "campaigns", "deals", "analytics"].includes(tab)
            }
          />
        </nav>
      )}
    </div>
  );
}
