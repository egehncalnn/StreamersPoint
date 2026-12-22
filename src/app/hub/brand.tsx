import {
  Plus,
  Radio,
  MessagesSquare,
  ClipboardCheck,
  ArrowUpRight,
  ChevronRight,
  Search,
  Heart,
} from "lucide-react";
import "./studio25.css";
import { prefs as requestLocale } from "@/lib/locale";
import { money } from "@/lib/network";
import { type Campaign, type Deal } from "./queries";
export async function BrandBoard({
  tr,
  cs,
  id,
  ds,
}: {
  tr: boolean;
  cs: Campaign[];
  id: string;
  ds: Deal[];
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const active = cs
    .filter((c) => c.open)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const deals = ds.filter((d) =>
    cs.some((c) => c.id === d.campaign && c.state !== "cancelled"),
  );
  const total = cs.reduce(
    (n, c) => (c.state === "cancelled" ? n : n + BigInt(c.total)),
    0n,
  );
  const used = deals.reduce((n, d) => n + BigInt(d.cents || 0), 0n);
  const paid = deals.reduce(
    (n, d) => n + (d.paid ? BigInt(d.cents || 0) : 0n),
    0n,
  );
  const width = (v: bigint) =>
    total ? Number((v * 10000n) / total) / 100 + "%" : "0%";
  const waiting = ds.filter(
      (d) =>
        d.turn === id && ["applied", "offered", "changes"].includes(d.state),
    ),
    submitted = ds.filter(
      (d) =>
        d.state === "submitted" &&
        d.snapshot &&
        !d.approved &&
        !d.voided &&
        !d.claim,
    );
  return (
    <section className="brand25 stack">
      <div className="row split">
        <h3>{t("Campaign planning", "Kampanya planı")}</h3>
        <a className="btn" href="/hub?tab=create">
          <Plus size={16} />
          {t("New campaign", "Yeni kampanya")}
        </a>
      </div>
      <div className="tasks25">
        {[
          {
            title: t("Open campaigns", "Başvuruya açık"),
            count: active.length,
            href: "/hub?tab=campaigns",
            Icon: Radio,
          },
          {
            title: t("Awaiting you", "Senden yanıt bekleyen"),
            count: waiting.length,
            href:
              waiting.length === 1
                ? "/hub?tab=deals&deal=" + waiting[0].id
                : "/hub?tab=deals",
            Icon: MessagesSquare,
          },
          {
            title: t("Review submissions", "Teslimleri incele"),
            count: submitted.length,
            href:
              submitted.length === 1
                ? "/hub?tab=contracts&deal=" + submitted[0].id
                : "/hub?tab=contracts",
            Icon: ClipboardCheck,
          },
        ].map(({ title, count, href, Icon }) => (
          <a key={title} href={href}>
            <Icon size={19} />
            <span>{title}</span>
            <strong>{count}</strong>
            <ArrowUpRight size={16} />
          </a>
        ))}
      </div>
      <div className="board25">
        <div className="sheet budget25">
          <a className="row split" href="/hub?tab=budget">
            <b>{t("Test budget", "Test bütçesi")}</b>
            <ArrowUpRight size={17} />
          </a>
          <strong>{money(total)}</strong>
          <div className="track25" aria-hidden="true">
            <i style={{ width: width(paid) }} />
            <i style={{ width: width(used - paid) }} />
          </div>
          <dl>
            {[
              [t("Paid", "Ödenen"), paid],
              [t("Pending", "Bekleyen"), used - paid],
              [t("Remaining", "Kalan"), total - used],
            ].map(([label, v]) => (
              <div key={String(label)}>
                <dt>{String(label)}</dt>
                <dd>{money(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="sheet pipeline25">
          <div className="row split">
            <b>{t("Open campaigns", "Başvuruya açık")}</b>
            <a className="link" href="/hub?tab=campaigns">
              {t("See all", "Tümü")} ↗
            </a>
          </div>
          {!active.length && (
            <p>
              {t(
                "No open campaigns yet.",
                "Şu anda başvuruya açık kampanyan yok.",
              )}
            </p>
          )}
          {active.slice(0, 4).map((c) => {
            const apps = deals.filter((d) => d.campaign === c.id);
            const count = apps.filter((d) => d.snapshot && !d.voided).length;
            return (
              <a
                className="op25"
                key={c.id}
                href={
                  apps.length
                    ? "/hub?tab=campaigns&compare=" + c.id
                    : "/hub?tab=campaigns&suggest=" + c.id + "#suggestions"
                }
              >
                <div>
                  <strong>{c.title}</strong>
                  <small>
                    {t("Deadline", "Son tarih")} · {c.deadline.slice(0, 10)} ·{" "}
                    {count}/{c.slots} {t("filled", "dolu")}
                  </small>
                </div>
                <span>
                  {apps.length
                    ? t("Compare applicants", "Başvuruları karşılaştır") +
                      " · " +
                      apps.length
                    : t("Find matches", "Eşleşmeleri gör")}{" "}
                  <ChevronRight size={14} />
                </span>
              </a>
            );
          })}
          <div className="row split">
            <a href="/marketplace">
              <Search size={15} />
              {t("Find creators", "Yayıncı bul")}
            </a>
            <a href="/hub?tab=contacts">
              <Heart size={15} />
              {t("Favorites", "Favoriler")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
