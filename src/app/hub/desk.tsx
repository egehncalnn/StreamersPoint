"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { useState, useRef, useEffect } from "react";
import {
  CalendarDays,
  LayoutGrid,
  Check,
  ArrowUpRight,
  Search,
  X,
  Download,
  Globe2,
  ChevronRight,
  Bell,
} from "lucide-react";
import { calendar, type EventRow } from "@/lib/agenda";
import "./desk.css";
import { Exit } from "../controls";
export function MoreMenu({ tr, selected }: { tr: boolean; selected: boolean }) {
  const t = useText(tr);
  return (
    <button
      className="moreMenu"
      aria-haspopup="dialog"
      aria-controls="desk-menu"
      aria-current={selected ? "true" : undefined}
      onClick={() => window.dispatchEvent(new Event("open-desk"))}
    >
      <LayoutGrid />
      {t("Menu", "Menü")}
    </button>
  );
}
type Entry = { key: string; name: string; icon: React.ReactNode; href: string };
export function Desk({
  links,
  tr,
  title,
  unread,
  current,
}: {
  links: Entry[];
  tr: boolean;
  title: string;
  unread: number;
  current: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [query, set] = useState(""),
    [cursor, select] = useState(0);
  const t = useText(tr);
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("ı", "i")
      .trim();
  const visible = links.filter((x) =>
    normalize(x.name).includes(normalize(query)),
  );
  function open(focus: boolean) {
    const d = dialog.current;
    if (!d || d.open) return;
    set("");
    select(0);
    d.showModal();
    if (focus) d.querySelector("input")?.focus();
    else d.querySelector("button")?.focus({ preventScroll: true });
    d.querySelector("nav")?.scrollTo(0, 0);
  }
  useEffect(() => {
    const hot = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open(true);
      }
    };
    const show = () => open(false);
    window.addEventListener("keydown", hot);
    window.addEventListener("open-desk", show);
    return () => {
      window.removeEventListener("keydown", hot);
      window.removeEventListener("open-desk", show);
    };
  }, []);
  const index = cursor < visible.length ? cursor : 0;
  return (
    <div className="deskTop">
      <h2>{title}</h2>
      <div className="row">
        <button
          type="button"
          className="deskSearch"
          onClick={() => open(true)}
          aria-label={t("Quick navigation", "Hızlı menü")}
          aria-haspopup="dialog"
          aria-controls="desk-menu"
        >
          <Search size={18} />
          <span>{t("Go to", "Hızlı menü")}</span>
          <kbd>Ctrl K</kbd>
        </button>
        <a
          className="deskBell"
          aria-label={
            t("Unread notifications", "Okunmamış bildirimler") + " " + unread
          }
          href="/hub?tab=notifications"
        >
          <Bell size={18} />
          {unread > 0 && <b>{Math.min(99, unread)}</b>}
        </a>
      </div>
      <dialog
        id="desk-menu"
        ref={dialog}
        className="deskDialog"
        aria-label={t("Quick navigation", "Hızlı menü")}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="row">
            <Search />
            <input
              type="search"
              value={query}
              aria-label={t("Search menu", "Menüde ara")}
              placeholder={t("Where to?", "Nereye gitmek istiyorsun?")}
              aria-controls="desk-options"
              aria-activedescendant={
                visible.length ? "jump-" + index : undefined
              }
              onChange={(e) => {
                set(e.target.value);
                select(0);
                dialog.current?.querySelector("nav")?.scrollTo(0, 0);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || !visible.length) return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  location.assign(visible[index].href);
                }
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const next =
                    (index +
                      (e.key === "ArrowDown" ? 1 : -1) +
                      visible.length) %
                    visible.length;
                  select(next);
                  document
                    .getElementById("jump-" + next)
                    ?.scrollIntoView({ block: "nearest" });
                }
              }}
            />
            <button
              autoFocus
              type="button"
              aria-label={t("Close", "Kapat")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <nav id="desk-options">
            {visible.map(({ key, name, href, icon }, i) => (
              <a
                id={"jump-" + i}
                key={key}
                href={href}
                data-pick={index === i}
                aria-current={current === key ? "page" : undefined}
              >
                {icon}
                <span>{name}</span>
                {key === current ? (
                  <Check size={16} />
                ) : (
                  <ChevronRight size={16} />
                )}
              </a>
            ))}
            {!visible.length && (
              <p role="status">{t("No results", "Sonuç bulunamadı")}</p>
            )}
            {!query && (
              <div className="deskLogout">
                <Exit tr={tr} />
              </div>
            )}
          </nav>
          <div className="jumpHints">
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            {t("Select", "Seç")}
            <kbd>↵</kbd>
            {t("Open", "Aç")}
            <kbd>Esc</kbd>
            {t("Close", "Kapat")}
          </div>
        </div>
      </dialog>
    </div>
  );
}
export function Schedule({
  tr,
  items,
  today,
  compact = false,
}: {
  tr: boolean;
  items: EventRow[];
  today: string;
  compact?: boolean;
}) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const labels = {
    start: t("Campaign starts", "Kampanya başlangıcı"),
    deadline: t("Applications close", "Son başvuru"),
    delivery: t("Campaign ends", "Kampanya bitişi"),
    review: t("Awaiting review", "İnceleme bekliyor"),
  };
  const [filter, select] = useState("all");
  const diff = (day: string) =>
    Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
  const selected = items.filter(
    (e) =>
      filter === "all" ||
      (filter === "week"
        ? diff(e.day) >= 0 && diff(e.day) < 7
        : filter === e.kind),
  );
  const [day, choose] = useState("");
  const rows = compact
    ? items.slice(0, 3)
    : selected.filter((item) => !day || day === item.day);
  const save = () => {
    const a = document.createElement("a");
    a.download = "StreamersPoint.ics";
    const url = URL.createObjectURL(
      new Blob([calendar(rows, labels)], {
        type: "text/calendar;charset=utf-8",
      }),
    );
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  if (compact && !items.length) return null;
  return (
    <article className="sheet stack deskSchedule">
      <div className="row split">
        <b className="row">
          <CalendarDays size={19} />
          {t("Your schedule", "İş takvimin")} · {items.length}
        </b>
        {compact ? (
          <a className="link" href="/hub?tab=calendar">
            {t("See all", "Tümü")} ↗
          </a>
        ) : (
          <button
            className="btn"
            type="button"
            disabled={!rows.length}
            onClick={save}
          >
            <Download size={16} />
            {t("Export", "Dışa aktar")} .ics
          </button>
        )}
      </div>
      {!compact && (
        <>
          <small>
            {t(
              "Dates follow the campaign calendar in UTC. Export includes a one-day reminder. Import again after changes.",
              "Tarihler UTC takvimini izler. Dosya bir gün öncesi için hatırlatma içerir. Değişikliklerden sonra tekrar içe aktar.",
            )}
          </small>
          <div className="deskFilters">
            {Object.entries({
              all: t("All", "Tümü"),
              week: t("Next 7 days", "Önümüzdeki 7 gün"),
              ...labels,
            }).map(([k, v]) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => {
                  select(k);
                  choose("");
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </>
      )}
      {!compact && (
        <Month
          tr={tr}
          today={today}
          items={selected}
          day={day}
          choose={choose}
        />
      )}
      {!rows.length && (
        <p>
          {t("No dates in this view.", "Bu görünümde planlanmış tarih yok.")}
        </p>
      )}
      {rows.map((e) => {
        const n = diff(e.day);
        return (
          <a className="deskLine" href={e.href} key={e.id}>
            <time dateTime={e.day}>
              {new Intl.DateTimeFormat(
                spText.lang === "en" ? "en-GB" : spText.lang,
                {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                },
              ).format(new Date(e.day))}
            </time>
            <div>
              <b>{e.title}</b>
              <small>
                {labels[e.kind]} · {e.partner}
              </small>
            </div>
            <strong data-soon={n <= 2}>
              {n < 0
                ? t("Date passed", "Tarih geçti")
                : !n
                  ? t("Today", "Bugün")
                  : n === 1
                    ? t("Tomorrow", "Yarın")
                    : n + t(" days", " gün")}
            </strong>
            <ArrowUpRight size={16} />
          </a>
        );
      })}
    </article>
  );
}
export function Zone({ value, tr }: { value: string; tr: boolean }) {
  const spText = useLocaleText(false);
  const [zones, set] = useState([value]);
  useEffect(() => {
    set([
      ...new Set([
        "UTC",
        value,
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...Intl.supportedValuesOf("timeZone"),
      ]),
    ]);
  }, [value]);
  return (
    <label className="sheet stack">
      <b className="row">
        <Globe2 size={18} />
        {spText("Workspace time zone", "Panel saat dilimi")}
      </b>
      <small>
        {spText(
          "Changes stream, message and notification times on this device. Campaign dates stay in UTC.",
          "Yayınlar, mesajlar ve bildirimlerin gösterim saatini bu cihazda değiştirir. Kampanya günleri UTC olarak kalır.",
        )}
      </small>
      <select
        value={value}
        onChange={(e) => {
          document.cookie =
            "spzone=" +
            encodeURIComponent(e.target.value) +
            ";path=/;max-age=31536000;SameSite=Lax";
          location.reload();
        }}
      >
        {zones.map((z) => (
          <option key={z}>{z}</option>
        ))}
      </select>
    </label>
  );
}

function Month({
  items,
  today,
  tr,
  day,
  choose,
}: {
  items: EventRow[];
  today: string;
  tr: boolean;
  day: string;
  choose: (value: string) => void;
}) {
  const spText = useLocaleText(false);
  const [month, move] = useState(today.slice(0, 7));
  const locale = spText.lang === "en" ? "en-GB" : spText.lang,
    first = new Date(month + "-01T00:00:00Z");
  const offset = (first.getUTCDay() + 6) % 7;
  const counts = new Map<string, number>();
  for (const row of items) counts.set(row.day, (counts.get(row.day) || 0) + 1);
  const next = (step: number) => {
    const target = new Date(first);
    target.setUTCMonth(target.getUTCMonth() + step);
    move(target.toISOString().slice(0, 7));
    choose("");
  };
  const list = Array.from({ length: 42 }, (_, i) =>
    new Date(first.getTime() + (i - offset) * 86400000)
      .toISOString()
      .slice(0, 10),
  );
  while (!list.at(-7)?.startsWith(month)) list.splice(-7);
  return (
    <div className="deskMonth">
      <div className="row split">
        <strong>
          {first.toLocaleDateString(locale, {
            timeZone: "UTC",
            month: "long",
            year: "numeric",
          })}
        </strong>
        <div className="row">
          <button
            aria-label={spText("Previous month", "Önceki ay")}
            onClick={() => next(-1)}
          >
            ‹
          </button>
          <button
            onClick={() => {
              move(today.slice(0, 7));
              choose(today);
            }}
          >
            {spText("Today", "Bugün")}
          </button>
          <button
            aria-label={spText("Next month", "Sonraki ay")}
            onClick={() => next(1)}
          >
            ›
          </button>
        </div>
      </div>
      <div className="deskDays">
        {list.slice(0, 7).map((key) => (
          <small key={key}>
            {new Date(key).toLocaleDateString(locale, {
              weekday: "short",
              timeZone: "UTC",
            })}
          </small>
        ))}
        {list.map((key) => {
          const count = counts.get(key) || 0;
          return (
            <button
              key={key}
              data-today={today === key}
              data-other={!key.startsWith(month)}
              data-event={count > 0}
              aria-pressed={day === key}
              aria-label={key + " · " + count}
              onClick={() => {
                move(key.slice(0, 7));
                choose(day === key ? "" : key);
              }}
            >
              {Number(key.slice(-2))}
              {count > 0 && <b>{count}</b>}
            </button>
          );
        })}
      </div>
      {day && (
        <button className="link" onClick={() => choose("")}>
          {day} · {spText("Clear date", "Gün filtresini kaldır")} ×
        </button>
      )}
    </div>
  );
}
