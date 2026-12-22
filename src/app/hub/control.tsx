import { prefs as requestLocale } from "@/lib/locale";
import { Scenario } from "./scenario";
import { Pilot } from "./pilot";
import { sql } from "drizzle-orm";
import { rows, money, type Row } from "@/lib/network";
import type { permissions } from "@/lib/staff";
import { Form, Note } from "./forms";
import { date } from "./queries";
import {
  ArrowUpRight,
  ShieldCheck,
  Clock3,
  Users,
  MessagesSquare,
  TriangleAlert,
  Landmark,
  Radio,
  Building2,
  Layers,
  Activity,
} from "lucide-react";
import "./control.css";
type Rights = Awaited<ReturnType<typeof permissions>>;
type Props = {
  tr: boolean;
  id: string;
  rights: Rights;
  tab: string;
  q: Record<string, string>;
  admin: boolean;
};
const role = (v: unknown, tr: boolean) =>
  tr
    ? (
        {
          super: "Tam yetki",
          moderator: "Moderatör",
          support: "Destek",
          verification: "Marka doğrulama",
          finance: "Finans",
          creator: "Yayıncı",
          brand: "Marka",
          agency: "Ajans",
          admin: "Yönetici",
          none: "Yetkisiz",
        } as Record<string, string>
      )[String(v)] || String(v)
    : String(v);
const url = (tab: string) => "/hub?tab=" + tab;
export async function Reason({
  op,
  fields,
  title,
  tr,
  back,
}: {
  op: string;
  fields: Record<string, string>;
  title: string;
  tr: boolean;
  back: string;
}) {
  const spText = (await requestLocale()).t;
  return (
    <details className="opReason">
      <summary>{title}</summary>
      <Form op={op} fields={fields} back={back} label={title}>
        <label>
          {spText(
            "Reason shared with the user",
            "Kullanıcıya iletilecek gerekçe",
          )}
          <textarea required minLength={4} maxLength={800} name="note" />
        </label>
        <label className="check">
          <input type="checkbox" required name="confirm" />
          {spText("Confirm action", "İşlemi onaylıyorum")}
        </label>
      </Form>
    </details>
  );
}
async function Search({
  tab,
  q,
  tr,
  placeholder,
}: {
  tab: string;
  q: Props["q"];
  tr: boolean;
  placeholder: string;
}) {
  const spText = (await requestLocale()).t;
  return (
    <form className="controlSearch" action="/hub">
      <input type="hidden" name="tab" value={tab} />
      <input
        aria-label={placeholder}
        name="search"
        type="search"
        defaultValue={q.search}
        placeholder={placeholder}
        maxLength={100}
      />
      <button className="btn">{spText("Search", "Ara")}</button>
      <a className="link" href={url(tab)}>
        {spText("Reset", "Sıfırla")}
      </a>
    </form>
  );
}
export async function Control(props: Props) {
  const spText = (await requestLocale()).t;
  const { tr, rights: r, id, tab, q, admin } = props,
    t = spText,
    back = url(tab);
  if (tab === "support" && (!admin || r.kinds.includes("report")))
    return <Support {...props} />;
  if (!admin) return null;
  if (tab === "pilot" && r.superuser) return <Pilot tr={tr} />;
  if (tab === "overview") {
    const [s] = await rows(
      sql`select (select count(*) from memberships where role<>'admin') users,(select count(*) from campaigns where state='review') campaigns,(select count(*) from reviews where kind='verification' and decision is null) brands,(select count(*) from reviews where kind='signal' and decision is null) signals,(select count(*) from tickets where stage='open') tickets,(select count(*) from reviews where kind='dispute' and decision is null) cases,(select count(*) from reviews where kind='report' and decision is null) reports,(select count(*) from staff_permissions) staff`,
    );
    const links = [
      {
        on: r.kinds.includes("verification"),
        name: t("Verification requests", "Doğrulama talepleri"),
        icon: Building2,
        n: s.brands,
        path: "reviews&filter=companies",
      },
      {
        on: r.moderate,
        name: t("Campaigns awaiting review", "İnceleme bekleyen kampanyalar"),
        icon: Layers,
        n: s.campaigns,
        path: "campaigns&filter=review",
      },
      {
        on: r.moderate,
        name: t("Audience anomalies", "İzleyici anomalileri"),
        icon: Radio,
        n: s.signals,
        path: "reviews&filter=signals",
      },
      {
        on: r.kinds.includes("report"),
        name: t("Open reports", "Açık şikâyetler"),
        icon: TriangleAlert,
        n: s.reports,
        path: "reviews&filter=report",
      },
      {
        on: r.kinds.includes("dispute"),
        name: t("Disputes", "İtirazlar"),
        icon: ShieldCheck,
        n: s.cases,
        path: "cases",
      },
      {
        on: r.kinds.includes("report"),
        name: t("Support queue", "Yanıt bekleyen talepler"),
        icon: MessagesSquare,
        n: s.tickets,
        path: "support&filter=open",
      },
      {
        on: r.moderate,
        name: t("Member accounts", "Üye hesapları"),
        icon: Users,
        n: s.users,
        path: "members",
      },
      {
        on: r.superuser,
        name: t("Team members", "Ekip üyeleri"),
        icon: ShieldCheck,
        n: s.staff,
        path: "staff",
      },
    ].filter((v) => v.on);
    return (
      <section className="stack control">
        <div className="row split">
          <b className="row">
            <Activity />
            {t("Operations", "Operasyon özeti")}
          </b>
          <small>{spText(role(r.scope, tr), role(r.scope, tr))} · 2FA</small>
        </div>
        <div className="controlGrid">
          {links.map(({ name, icon: Icon, n, path }) => (
            <a
              className="sheet"
              data-queue={Number(n) > 0 && !["members", "staff"].includes(path)}
              href={url(path)}
              key={path}
            >
              <div className="row split">
                <Icon />
                <ArrowUpRight />
              </div>
              <strong>{n}</strong>
              <span>{name}</span>
            </a>
          ))}
        </div>
        {r.finance && <Revenue tr={tr} compact />}
        {r.moderate && (
          <div className="sheet stack">
            <b>{t("Campaign queue", "Kampanya sırası")}</b>
            {(
              await rows(
                sql`select c.title,c.id,c.created,p.display from campaigns c join profiles p on p.user_id=c.brand where c.state='review' order by c.created limit 6`,
              )
            ).map((v) => (
              <a
                key={String(v.id)}
                className="row split adminLine"
                href={url("campaigns#campaign-" + v.id)}
              >
                <b>{v.title}</b>
                <small>
                  {v.display} · {date(v.created)} ↗
                </small>
              </a>
            ))}
            {!Number(s.campaigns) && (
              <small>
                {t("No pending campaigns", "Bekleyen kampanya yok")}
              </small>
            )}
          </div>
        )}
        {r.superuser && <Records tr={tr} compact />}
      </section>
    );
  }
  if (tab === "income" && r.finance) return <Revenue tr={tr} />;
  if (tab === "records" && r.superuser) return <Records tr={tr} />;
  if (tab === "integrity" && r.moderate) return <Integrity tr={tr} />;
  const staff = tab === "staff" && r.superuser,
    brands = tab === "companies" && r.kinds.includes("verification");
  if (!(staff || brands || (tab === "members" && r.moderate))) return null;
  const query = q.search?.trim().slice(0, 100) || "",
    page = Math.max(0, Math.min(100000, parseInt(q.page) || 0));
  const list = await rows(
    sql`select u.id,${r.superuser ? sql`u.email` : sql`null`} email,u.email_verified,u.two_factor_enabled,u.created_at,p.display,p.handle,m.role,s.scope,b.reviewed,l.reason, (select count(*) from sessions where user_id=u.id and expires_at>now()) sessions from users u left join memberships m on m.user_id=u.id left join profiles p on p.user_id=u.id left join staff_permissions s on s.uid=u.id left join brand_checks b on b.uid=u.id left join market_limits l on l.uid=u.id where ${staff ? sql`(m.role='admin' or (m.role is null and p.user_id is null and u.email_verified and u.two_factor_enabled))` : brands ? sql`m.role='brand'` : sql`m.role in ('brand','creator','agency')`} and (position(lower(${query}) in lower(concat_ws(' ',p.display,p.handle,m.role,${r.superuser ? sql`u.email` : sql`u.id`})))>0) order by (s.uid is not null) desc,u.created_at desc,u.id limit 26 offset ${page * 25}`,
  );
  return (
    <section className="stack control">
      {staff && (
        <p>
          {t(
            "Only dedicated, email-verified accounts with 2FA are eligible. Changes revoke active sessions.",
            "Yeni yetki için e-postası doğrulanmış, iki aşamalı doğrulaması açık, profilsiz ayrı bir hesap gerekir. Değişiklikte oturumlar kapatılır.",
          )}
        </p>
      )}
      {brands && (
        <a className="btn" href={url("reviews&filter=companies")}>
          {t("Review requests", "Başvuruları incele")} →
        </a>
      )}
      {tab === "members" && (
        <small>
          {t(
            "Restrictions stop discovery and new sponsorships. Existing agreements and support remain available.",
            "Kısıtlama keşif ve yeni sponsorlukları durdurur. Mevcut sözleşmeler ve destek erişimi korunur.",
          )}
        </small>
      )}
      <Search
        tab={tab}
        q={q}
        tr={tr}
        placeholder={
          staff
            ? t("Search by email", "E-posta ara")
            : t("Name or handle", "İsim veya kullanıcı adı")
        }
      />
      {!list.length && <p>{t("No matching accounts", "Eşleşen hesap yok")}</p>}
      {list.slice(0, 25).map((v) => {
        const target = String(v.id),
          name = String(v.display || v.email || v.handle || "—");
        return (
          <article className="sheet stack" key={target}>
            <div className="row split">
              <b>
                {name}
                {v.handle ? " · @" + v.handle : ""}
              </b>
              <span className="eyebrow">
                {spText(
                  role(v.scope || v.role || "none", tr),
                  role(v.scope || v.role || "none", tr),
                )}
              </span>
            </div>
            <small>
              {date(v.created_at)} ·{" "}
              {v.email_verified
                ? t("Verified email", "E-posta doğrulandı")
                : t("Unverified email", "E-posta doğrulanmadı")}
              {r.superuser && (
                <>
                  {" "}
                  · 2FA {v.two_factor_enabled ? "✓" : "—"} · {v.sessions}{" "}
                  {t("sessions", "oturum")} · {v.email}
                </>
              )}
            </small>
            {staff && target !== id && (
              <details>
                <summary>{t("Manage access", "Yetkileri düzenle")}</summary>
                <Form
                  op="staffRole"
                  fields={{ target, previous: String(v.scope || "none") }}
                  back={back}
                  label={t("Save access", "Yetkiyi kaydet")}
                >
                  <label>
                    {t("Role", "Yetki")}
                    <select name="scope" required defaultValue="">
                      <option disabled value="">
                        {t("Select", "Seç")}
                      </option>
                      {[
                        "support",
                        "verification",
                        "moderator",
                        "finance",
                        "super",
                        ...(v.scope ? ["none"] : []),
                      ]
                        .filter((k) => k !== v.scope)
                        .map((k) => (
                          <option key={k} value={k}>
                            {k === "none"
                              ? t("Revoke access", "Yetkiyi kaldır")
                              : spText(role(k, tr), role(k, tr))}
                          </option>
                        ))}
                    </select>
                  </label>
                  <Note label={t("Reason", "Gerekçe")} />
                  <label className="check">
                    <input name="confirm" type="checkbox" required />
                    {t(
                      "Confirm role change",
                      "Yetki değişikliğini onaylıyorum",
                    )}
                  </label>
                </Form>
              </details>
            )}
            {brands &&
              (v.reviewed ? (
                <>
                  <small>
                    {t("Verified", "Doğrulandı")} · {date(v.reviewed)}
                  </small>
                  <Reason
                    op="recheck"
                    fields={{ target }}
                    title={t(
                      "Require re-verification",
                      "Yeniden doğrulama iste",
                    )}
                    tr={tr}
                    back={back}
                  />
                </>
              ) : (
                <small>{t("Not yet verified", "Doğrulanmadı")}</small>
              ))}
            {tab === "members" && (
              <>
                {v.reason && <div className="reviewNote">{v.reason}</div>}
                {v.role !== "agency" && (
                  <Reason
                    fields={{ target }}
                    op={v.reason ? "restoreAccess" : "restrict"}
                    tr={tr}
                    back={back}
                    title={
                      v.reason
                        ? t("Lift restriction", "Kısıtlamayı kaldır")
                        : t(
                            "Restrict new deals",
                            "Yeni iş birliklerini kısıtla",
                          )
                    }
                  />
                )}
                {r.superuser && (
                  <Reason
                    op="logoutAll"
                    tr={tr}
                    title={t("End sessions", "Oturumları sonlandır")}
                    fields={{ target }}
                    back={back}
                  />
                )}
              </>
            )}
          </article>
        );
      })}
      <div className="row">
        {[page - 1, page + 1]
          .filter((n) => n >= 0 && (n < page || list.length > 25))
          .map((n) => (
            <a
              className="btn"
              key={n}
              href={
                back + "&page=" + n + "&search=" + encodeURIComponent(query)
              }
            >
              {n < page ? "←" : "→"} {n + 1}
            </a>
          ))}
      </div>
    </section>
  );
}
async function Revenue({
  tr,
  compact = false,
}: {
  tr: boolean;
  compact?: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const [r] = await rows(
    sql`select coalesce(sum(cents) filter(where paid is not null),0) gross,coalesce(sum(cents*commission/10000) filter(where paid is not null),0) fee,coalesce(sum(cents*commission/10000) filter(where paid is null),0) pending,coalesce(sum(cents) filter(where exists(select 1 from reviews where kind='dispute' and decision is null and deal=p.deal)),0) held from payments p where voided is null and refunded is null`,
  );
  return (
    <section className="sheet stack control">
      <div className="row split">
        <b className="row">
          <Landmark />
          {t("Platform fees", "Platform komisyonları")}
        </b>
        <a className="link" href={url(compact ? "income" : "settings")}>
          {compact
            ? t("View ledger", "Kayıtları aç")
            : t("Commission settings", "Komisyon ayarları")}{" "}
          ↗
        </a>
      </div>
      <small>
        {t(
          "Simulation in USD · no actual revenue. Fees are counted on completed test payments only.",
          "USD simülasyonu · Gerçek gelir yok. Yalnızca tamamlanan test ödemelerinin komisyonları gelire eklenir.",
        )}
      </small>
      <div className="feeBoard">
        {[
          [t("Test volume", "Test hacmi"), r.gross],
          [t("Test revenue", "Test geliri"), r.fee],
          [t("Pending fees", "Bekleyen komisyon"), r.pending],
          [t("Disputed gross", "İtirazdaki brüt"), r.held],
        ].map(([k, v]) => (
          <div key={String(k)}>
            <small>{k}</small>
            <strong>{money(v)}</strong>
          </div>
        ))}
      </div>
      {!compact && (
        <>
          <Scenario
            tr={tr}
            rate={Number(
              (await rows(sql`select commission from settings limit 1`))[0]
                .commission,
            )}
          />
          <Reconcile tr={tr} />
          <b>{t("Monthly summary · UTC", "Aylık özet · UTC")}</b>
          {(
            await rows(
              sql`select to_char(paid at time zone 'UTC','YYYY-MM') as period,count(*) n,sum(cents) gross,sum(cents*commission/10000) fee from payments where paid is not null and voided is null and refunded is null group by 1 order by 1 desc`,
            )
          ).map((v) => (
            <div className="row split adminLine" key={String(v.period)}>
              <b>
                {v.period} · {v.n} {t("payments", "ödeme")}
              </b>
              <span>
                {money(v.gross)} → {money(v.fee)}
              </span>
            </div>
          ))}
          <b>{t("Last 100 agreements", "Son 100 sözleşme")}</b>
          {(
            await rows(
              sql`select p.*,c.title,exists(select 1 from reviews where deal=p.deal and kind='dispute' and decision is null) held from payments p join applications a on a.id=p.deal join campaigns c on c.id=a.campaign order by p.created desc limit 100`,
            )
          ).map((v) => (
            <div className="adminLine" key={String(v.deal)}>
              <div className="row split">
                <b>{v.title}</b>
                <span>
                  {v.refunded
                    ? t("Refunded", "İade edildi")
                    : v.voided
                      ? t("Cancelled", "İptal")
                      : v.held
                        ? t("Disputed", "İtirazda")
                        : v.paid
                          ? t("Test paid", "Test ödendi")
                          : t("Pending", "Bekliyor")}
                </span>
              </div>
              <small>
                {date(v.paid || v.created)} · {v.deal}
              </small>
              <p>
                {money(v.cents)} · {Number(v.commission) / 100}% ·{" "}
                {t("Commission", "Komisyon")}{" "}
                {money(
                  v.voided || v.refunded
                    ? 0
                    : (BigInt(String(v.cents)) * BigInt(String(v.commission))) /
                        10000n,
                )}
              </p>
              {v.paid && !v.refunded && !v.held && (
                <Reason
                  op="refund"
                  title={
                    t(
                      "Reverse full test payment",
                      "Test ödemesini tamamen iade et",
                    ) +
                    " · " +
                    money(v.cents)
                  }
                  tr={tr}
                  back="/hub?tab=income"
                  fields={{ deal: String(v.deal), version: String(v.version) }}
                />
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
}
async function Records({
  tr,
  compact = false,
}: {
  tr: boolean;
  compact?: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const logs = await rows(
    sql`select l.*,u.email from operations_log l left join users u on u.id=l.actor order by l.id desc limit ${compact ? 5 : 150}`,
  );
  return (
    <section className="sheet stack control">
      <div className="row split">
        <b>{t("Management actions", "Yönetim işlemleri")}</b>
        {compact && (
          <a className="link" href={url("records")}>
            {t("History", "Geçmiş")} ↗
          </a>
        )}
      </div>
      {!logs.length && (
        <small>{t("No actions logged yet", "Henüz işlem kaydı yok")}</small>
      )}
      {logs.map((v) => (
        <div className="adminLine" key={String(v.id)}>
          <div className="row split">
            <b>
              {tr
                ? (
                    {
                      commission: "Komisyon oranı",
                      restrict: "İş birliği kısıtlandı",
                      restoreAccess: "Kısıtlama kaldırıldı",
                      hold: "Başvurular durduruldu",
                      release: "Başvurular açıldı",
                      logoutAll: "Oturumlar kapatıldı",
                      recheck: "Yeniden doğrulama",
                      publish: "Kampanya yayımlandı",
                      reject: "Düzeltme istendi",
                      "support.answer": "Destek yanıtı",
                      "support.closeTicket": "Destek talebi kapatıldı",
                      "support.reopen": "Talep yeniden açıldı",
                    } as Record<string, string>
                  )[String(v.kind)] ||
                  (String(v.kind).startsWith("staff.")
                    ? "Yetki değişikliği · " +
                      spText(
                        role(String(v.kind).split(".")[1], tr),
                        role(String(v.kind).split(".")[1], tr),
                      ) +
                      " → " +
                      spText(
                        role(String(v.kind).split(".")[2], tr),
                        role(String(v.kind).split(".")[2], tr),
                      )
                    : v.kind)
                : t(String(v.kind), String(v.kind))}{" "}
              · {v.subject}
            </b>
            <small>{date(v.created)}</small>
          </div>
          <small>{v.email}</small>
          <p>{v.kind === "commission" ? Number(v.note) / 100 + "%" : v.note}</p>
        </div>
      ))}
      {!compact && (
        <details>
          <summary>
            {t("Last 100 account events", "Son 100 hesap olayı")}
          </summary>
          {(
            await rows(sql`select * from audit_log order by id desc limit 100`)
          ).map((v) => (
            <p key={String(v.id)}>
              {date(v.created_at)} · {v.event} · {v.user_id}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
async function Integrity({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const list = await rows(
    sql`select p.handle,p.user_id,count(r.id) n,count(*) filter(where r.decision is null) pending,max(r.created) recent,exists(select 1 from connections k where k.uid=p.user_id) linked,exists(select 1 from market_limits ml where ml.uid=p.user_id) limited from reviews r join profiles p on p.user_id=r.owner where r.kind='signal' and (r.decision is null or r.created>now()-interval '30 days') group by p.handle,p.user_id order by pending desc,n desc,recent desc`,
  );
  return (
    <section className="stack control">
      <p>
        {t(
          "Kick viewer spikes, sustained changes and rapid drops are review signals. Raids can also cause spikes. Check the chart and explanation before taking action.",
          "Kick ölçümlerindeki ani artışlar, art arda yüksek değerler ve hızlı düşüşler incelenir. Bir yayıncı yönlendirmesi de artışa yol açabilir. İşlem öncesinde grafiği ve açıklamayı kontrol et.",
        )}
      </p>
      <a href={url("reviews&filter=signals")} className="btn">
        {t("View sample charts", "Ölçüm grafiklerini incele")} →
      </a>
      {!list.length && (
        <p className="sheet">
          {t("No signals in this period", "Bu dönemde inceleme sinyali yok")}
        </p>
      )}
      {list.map((v) => (
        <div key={String(v.handle)} className="sheet stack">
          <div className="row split">
            <b>@{v.handle}</b>
            <span>
              {v.pending} {t("open", "açık")} · {v.n}{" "}
              {t("open or recent", "açık veya son 30 gün")}
            </span>
          </div>
          <small>
            {date(v.recent)} ·{" "}
            {v.linked
              ? t("Channel linked", "Kanal bağlı")
              : t("No active link", "Kanal bağlı değil")}
          </small>
          <div className="row split">
            <a
              className="link"
              href={url(
                "reviews&filter=signals&owner=" +
                  encodeURIComponent(String(v.handle)),
              )}
            >
              {t("Review evidence", "Kanıtları incele")} ↗
            </a>
            <a
              className="link"
              href={url(
                "members&search=" + encodeURIComponent(String(v.handle)),
              )}
            >
              {v.limited
                ? t("Restricted", "Kısıtlandı")
                : t("Account", "Hesap")}{" "}
              ↗
            </a>
          </div>
        </div>
      ))}
    </section>
  );
}
async function Support({ id, tr, admin, q }: Props) {
  const spText = (await requestLocale()).t;
  const t = spText,
    back = url("support");
  const stages: Record<string, string> = {
    open: t("Awaiting support", "Destek bekliyor"),
    answered: t("Answered", "Yanıtlandı"),
    closed: t("Closed", "Kapanan"),
  };
  const topics: Record<string, string> = {
    account: t("Account", "Hesap"),
    campaign: t("Campaign", "Kampanya"),
    payment: t("Payments", "Ödeme"),
    technical: t("Technical", "Teknik"),
    other: t("Other", "Diğer"),
  };
  const filter = q.filter || "",
    search = q.search?.trim().slice(0, 100) || "";
  const list = await rows(
    sql`select t.*,floor(extract(epoch from now()-t.updated)/3600)::int hours,p.handle from tickets t left join profiles p on p.user_id=t.owner where (${admin} or t.owner=${id}) and (${filter}='' or t.stage=${filter}) and position(lower(${search}) in lower(concat_ws(' ',t.id,t.title,p.handle)))>0 order by (t.stage='open') desc,case when t.stage='open' then t.updated end asc,t.updated desc`,
  );
  return (
    <section className="stack control">
      {admin && (
        <div className="guide16">
          <b>
            {t(
              "Open requests · oldest update first",
              "Açık talepler · en uzun bekleyen önce",
            )}
          </b>
          <span>
            {
              list.filter((v) => v.stage === "open" && Number(v.hours) >= 24)
                .length
            }{" "}
            {t(
              "in this view waiting at least 24 hours",
              "talep bu görünümde en az 24 saattir bekliyor",
            )}
          </span>
        </div>
      )}
      {!admin && (
        <details className="sheet">
          <summary>{t("New support ticket", "Yeni destek talebi")}</summary>
          <Form
            op="ticket"
            back={back}
            label={t("Send request", "Talebi gönder")}
          >
            <label>
              {t("Category", "Kategori")}
              <select name="topic">
                {Object.keys(topics).map((k) => (
                  <option value={k} key={k}>
                    {topics[k]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Subject", "Konu")}
              <input name="title" required minLength={3} maxLength={120} />
            </label>
            <Note
              label={t(
                "Describe the issue. Do not send passwords, card or identity details.",
                "Sorunu anlat. Şifre, kart veya kimlik bilgisi paylaşma.",
              )}
            />
          </Form>
        </details>
      )}
      <Search
        tab="support"
        tr={tr}
        q={q}
        placeholder={t("Ticket number or subject", "Talep numarası veya konu")}
      />
      <div className="row">
        {["", ...Object.keys(stages)].map((k) => (
          <a
            key={k}
            href={back + "&filter=" + k}
            className={"btn " + (k === filter ? "primary" : "")}
          >
            {stages[k] || t("All", "Tümü")}
          </a>
        ))}
      </div>
      {!list.length && (
        <small>{t("No tickets here", "Bu bölümde talep yok")}</small>
      )}
      {list.map((v) => (
        <details key={String(v.id)} className="sheet supportTicket">
          <summary>
            #{v.id} · {v.title} · {stages[String(v.stage)]}
            {v.stage === "open" && (
              <small className="wait16" data-late={Number(v.hours) >= 24}>
                {" "}
                ·{" "}
                {Number(v.hours) > 0
                  ? v.hours + t("h", " sa")
                  : t("under 1h", "1 saatten az")}
              </small>
            )}
          </summary>
          <small>
            {topics[String(v.topic)]} · @{v.handle} · {date(v.updated)}
          </small>
          <Posts v={v} tr={tr} />
        </details>
      ))}
    </section>
  );
}
async function Posts({ v, tr }: { v: Row; tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText,
    fields = { ticket: String(v.id), version: String(v.version) },
    back = url("support");
  const list = await rows(
    sql`select * from ticket_posts where ticket=${v.id} order by id`,
  );
  return (
    <div className="stack">
      {list.map((m) => (
        <div key={String(m.id)} className="adminLine">
          <b>{m.staff ? t("Support", "Destek") : t("Member", "Üye")}</b>
          <small> · {date(m.created)}</small>
          <p>{m.body}</p>
        </div>
      ))}
      {v.stage === "closed" ? (
        <Form
          op="reopen"
          back={back}
          fields={fields}
          label={t("Reopen", "Yeniden aç")}
        />
      ) : (
        <>
          <Form
            op="answer"
            back={back}
            fields={fields}
            label={t("Send reply", "Yanıt gönder")}
          >
            <Note label={t("Reply", "Yanıt")} />
          </Form>
          <Form
            op="closeTicket"
            back={back}
            fields={fields}
            label={t("Close ticket", "Talebi kapat")}
          />
        </>
      )}
    </div>
  );
}

async function Reconcile({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  const [r] = await rows(
    sql`select count(*) filter(where p.cents<>v.amount or v.rate<>p.commission or p.paid is not null and d.approved is null or p.refunded is not null and not exists(select 1 from agreement_log l where l.deal=p.deal and l.kind='refund')) errors,coalesce(sum(p.cents) filter(where p.refunded is not null),0) refunds from payments p join contracts k on k.deal=p.deal join revisions v on v.id=k.revision left join deliverables d on d.deal=p.deal`,
  );
  return (
    <div className="row split">
      <b>
        {spText("Mismatches", "Tutarsız kayıt")} · {r.errors}
      </b>
      <small>
        {spText("Test refunds", "Toplam test iadesi")} · {money(r.refunds)}
      </small>
    </div>
  );
}
