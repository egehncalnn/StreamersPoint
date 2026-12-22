"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Paperclip,
  Send,
  CheckCheck,
  Check,
  MessagesSquare,
  Bell,
  ArrowUpRight,
  Handshake,
  Inbox,
} from "lucide-react";
import "./inbox.css";
export function Pulse({ tr }: { tr: boolean }) {
  const spText = useLocaleText(false);
  const router = useRouter();
  const [offline, set] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>,
      retry: ReturnType<typeof setInterval> | undefined;
    let dirty = false;
    const refresh = () => {
      dirty = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!document.hidden) {
          dirty = false;
          router.refresh();
        }
      }, 100);
    };
    const feed = new EventSource("/api/pulse");
    feed.onmessage = refresh;
    feed.onopen = () => {
      clearInterval(retry);
      retry = undefined;
      set(false);
      refresh();
    };
    feed.onerror = () => {
      set(true);
      retry ??= setInterval(refresh, 5000);
    };
    const resume = () => {
      if (!document.hidden && dirty) refresh();
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      clearInterval(retry);
      clearTimeout(timer);
      feed.close();
    };
  }, [router]);
  return offline ? (
    <small role="status">
      {spText("Reconnecting…", "Canlı bağlantı yenileniyor…")}
    </small>
  ) : null;
}
async function send(form: FormData) {
  try {
    const r = await fetch("/api/network", {
      method: "POST",
      body: form,
      headers: { Accept: "application/json" },
    });
    return r.ok && (await r.json()).ok;
  } catch {
    return false;
  }
}
type Msg = {
  id: number;
  mine: boolean;
  body: string;
  file: string;
  time: string;
  seen: string;
};
export function Chat({
  history,
  messages,
  deal,
  tr,
  limited,
}: {
  history: boolean;
  messages: Msg[];
  deal: string;
  tr: boolean;
  limited: boolean;
}) {
  const t = useText(tr);
  const router = useRouter(),
    box = useRef<HTMLDivElement>(null),
    bottom = useRef(true),
    pending = useRef(new Set<number>());
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [file, attach] = useState(""),
    [below, setBelow] = useState(false);
  const last = messages.at(-1);
  useEffect(() => {
    const el = box.current!;
    if (bottom.current || last?.mine) {
      el.scrollTop = el.scrollHeight;
      setBelow(false);
    } else setBelow(true);
  }, [last?.id, last?.mine]);
  useEffect(() => {
    const visible = new Set<number>();
    let timer: ReturnType<typeof setTimeout>;
    const flush = async () => {
      if (document.hidden) return;
      const ids = [...visible]
        .filter((id) => !pending.current.has(id))
        .slice(0, 100);
      if (!ids.length) return;
      ids.forEach((id) => pending.current.add(id));
      const data = new FormData();
      data.set("op", "seen");
      data.set("deal", deal);
      data.set("ids", ids.join(","));
      if (await send(data)) router.refresh();
      else ids.forEach((id) => pending.current.delete(id));
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(flush, 450);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = Number((e.target as HTMLElement).dataset.msg);
          if (e.isIntersecting && e.intersectionRatio > 0) visible.add(id);
          else visible.delete(id);
        }
        schedule();
      },
      { threshold: [0, 0.01] },
    );
    box.current
      ?.querySelectorAll("[data-msg]")
      .forEach((el) => observer.observe(el));
    document.addEventListener("visibilitychange", schedule);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [messages, deal, router]);
  return (
    <section className="conversation sheet">
      <div className="row split">
        <b className="row">
          <MessagesSquare />
          {t("Messages", "Mesajlar")}
        </b>
        <small>{t("Time zone in Settings", "Saat dilimi ayarlarda")}</small>
      </div>
      <div
        className="chat"
        ref={box}
        role="log"
        aria-label={t("Messages", "Mesajlar")}
        onScroll={(e) => {
          const el = e.currentTarget;
          bottom.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 35;
          if (bottom.current) setBelow(false);
        }}
      >
        {limited && (
          <a
            className="link"
            href={"/hub?tab=deals&deal=" + deal + "&before=" + messages[0].id}
          >
            {t("Earlier messages", "Önceki mesajlar")} ↑
          </a>
        )}
        {!messages.length && !history && (
          <p>
            {t(
              "Start the conversation about the campaign.",
              "Kampanya hakkında ilk mesajı gönder.",
            )}
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={m.mine ? "mine" : ""}
            data-msg={!m.mine && !m.seen ? m.id : undefined}
          >
            <p>{m.body}</p>
            {m.file && (
              <a
                className="link row"
                href={"/api/attachment/" + m.file}
                target="_blank"
                rel="noreferrer"
              >
                <Paperclip />
                {t("Open image", "Görseli aç")}
              </a>
            )}
            <small>
              {m.time.slice(0, 16)}{" "}
              {m.mine &&
                (m.seen ? (
                  <span title={m.seen}>
                    <CheckCheck />
                    {t("Read", "Okundu")}
                  </span>
                ) : (
                  <span>
                    <Check />
                    {t("Sent", "Gönderildi")}
                  </span>
                ))}
            </small>
          </div>
        ))}
      </div>
      {below && (
        <button
          className="btn"
          onClick={() => {
            box.current!.scrollTop = box.current!.scrollHeight;
          }}
        >
          {t("New messages", "Yeni mesajlar")} ↓
        </button>
      )}
      {history ? (
        <a className="btn" href={"/hub?tab=deals&deal=" + deal}>
          {t("Return to latest", "Son mesajlara dön")} ↓
        </a>
      ) : (
        <form
          className="composeBar"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const form = e.currentTarget,
              data = new FormData(form);
            if (!String(data.get("note")).trim()) return;
            data.set("op", "message");
            data.set("deal", deal);
            setBusy(true);
            fail("");
            if (await send(data)) {
              form.reset();
              attach("");
              bottom.current = true;
              router.refresh();
            } else
              fail(
                t(
                  "Could not send. Check the connection, image and conversation permissions.",
                  "Gönderilemedi. Bağlantıyı, görseli ve konuşma izinlerini kontrol et.",
                ),
              );
            setBusy(false);
          }}
        >
          <textarea
            disabled={busy}
            rows={2}
            required
            maxLength={2400}
            aria-label={t("Write a message", "Mesaj yaz")}
            name="note"
            placeholder={t("Write a message…", "Mesaj yaz…")}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <div className="row split">
            <label className="attachFile row">
              <Paperclip />
              {file || t("Image · 2 MB", "Görsel · 2 MB")}
              <input
                disabled={busy}
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f && f.size > 2000000) {
                    e.target.value = "";
                    attach("");
                    fail(
                      t("Image exceeds 2 MB", "Görsel 2 MB sınırını aşıyor"),
                    );
                  } else {
                    attach(f?.name || "");
                    fail("");
                  }
                }}
              />
            </label>
            <button disabled={busy} className="btn primary">
              <Send />
              {busy ? "…" : t("Send", "Gönder")}
            </button>
          </div>
          {error && <small role="alert">{error}</small>}
        </form>
      )}
    </section>
  );
}
const labels: Record<string, [string, string]> = {
  message: ["New message", "Yeni mesaj"],
  apply: ["New application", "Yeni başvuru"],
  direct: ["Direct offer", "Doğrudan teklif"],
  offer: ["New offer", "Yeni teklif"],
  counter: ["Counteroffer", "Karşı teklif"],
  changes: ["Changes requested", "Değişiklik istendi"],
  accept: ["Offer accepted", "Teklif kabul edildi"],
  decline: ["Offer declined", "Teklif reddedildi"],
  proof: ["Delivery submitted", "Teslimat gönderildi"],
  approve: ["Delivery approved", "Teslimat onaylandı"],
  fund: ["Test amount reserved", "Test tutarı ayrıldı"],
  redo: ["Delivery revision", "Teslimat düzeltmesi"],
  dispute: ["Dispute opened", "İtiraz açıldı"],
  statement: ["Case update", "Dosyaya açıklama eklendi"],
  decision_resume: ["Agreement resumed", "İtiraz sonuçlandı"],
  decision_redo: ["New delivery requested", "Yeni teslimat istendi"],
  decision_approve: ["Delivery accepted", "Teslimat kabul edildi"],
  decision_void: ["Agreement cancelled", "Sözleşme iptal edildi"],
  support: ["Support update", "Destek yanıtı"],
  restrict: ["New deals restricted", "Yeni iş birlikleri kısıtlandı"],
  restoreAccess: ["Restriction removed", "Kısıtlama kaldırıldı"],
  logoutAll: ["Sessions revoked", "Oturumlar sonlandırıldı"],
  hold: ["Campaign paused", "Yeni başvurular durduruldu"],
  release: ["Campaign resumed", "Yeni başvurular açıldı"],
  recheck: ["Verification required", "Yeniden doğrulama gerekli"],
  refund: ["Test refund", "Test iadesi"],
  sandbox: ["Test payment", "Test ödemesi"],
  invite: ["Agency invitation", "Ajans daveti"],
  resolve: ["Review result", "İnceleme sonucu"],
  recruiting: ["Campaign published", "Kampanya yayımlandı"],
  draft: ["Revision requested", "Düzeltme istendi"],
  completed: ["Campaign complete", "Kampanya tamamlandı"],
  cancelled: ["Campaign cancelled", "Kampanya iptal edildi"],
};
type Alert = {
  id: number;
  kind: string;
  title: string;
  time: string;
  deal: string;
  read: boolean;
};
export function Center({
  items,
  tr,
  enabled,
}: {
  items: Alert[];
  tr: boolean;
  enabled: boolean;
}) {
  const t = useText(tr);
  const [filter, set] = useState(0),
    [error, fail] = useState(false),
    [limit, more] = useState(30);
  const router = useRouter();
  const mark = async (id?: number) => {
    const form = new FormData();
    form.set("op", "read");
    if (id) form.set("notice", String(id));
    const ok = await send(form);
    fail(!ok);
    if (ok) router.refresh();
    return ok;
  };
  const group = (x: Alert) =>
    x.kind === "message"
      ? 2
      : [
            "offer",
            "counter",
            "changes",
            "accept",
            "decline",
            "direct",
            "apply",
          ].includes(x.kind)
        ? 3
        : 4;
  const selected = (i: number) =>
    items.filter((x) => i === 0 || (i === 1 ? !x.read : group(x) === i));
  const result = selected(filter);
  return (
    <div className="stack centerBox">
      <div className="row split">
        <a className="link" href="/hub?tab=settings">
          {t("Notification settings", "Bildirim ayarları")} ↗
        </a>
        {items.some((x) => !x.read) && (
          <button className="btn" onClick={() => mark()}>
            <CheckCheck />
            {t("Mark all as read", "Tümünü okundu işaretle")}
          </button>
        )}
      </div>
      <div className="row alertTabs">
        {[
          t("All", "Tümü"),
          t("Unread", "Okunmamış"),
          t("Messages", "Mesajlar"),
          t("Offers & applications", "Teklif ve başvurular"),
          t("Other", "Diğer"),
        ].map((name, i) => (
          <button
            key={i}
            className="btn"
            aria-pressed={i === filter}
            onClick={() => {
              set(i);
              more(30);
            }}
          >
            {name} · {selected(i).length}
          </button>
        ))}
      </div>
      {error && (
        <small role="alert">{t("Please try again", "Tekrar dene")}</small>
      )}
      <div className="sheet alerts">
        {!result.length && (
          <p className="row">
            <Inbox />
            {!enabled
              ? t(
                  "In-app notifications are off",
                  "Uygulama bildirimleri kapalı",
                )
              : t("No notifications here", "Bu bölümde bildirim yok")}
          </p>
        )}
        {result.slice(0, limit).map((x) => {
          const Icon =
            group(x) === 2 ? MessagesSquare : group(x) === 3 ? Handshake : Bell;
          const href = x.deal
            ? ([
                "refund",
                "fund",
                "proof",
                "redo",
                "approve",
                "sandbox",
                "dispute",
                "statement",
                "accept",
              ].includes(x.kind) || x.kind.startsWith("decision_")
                ? "/hub?tab=contracts&deal="
                : "/hub?tab=deals&deal=") + x.deal
            : x.kind === "support"
              ? "/hub?tab=support"
              : x.kind === "recheck"
                ? "/hub?tab=verification"
                : x.kind === "logoutAll"
                  ? "/security"
                  : x.kind === "invite"
                    ? "/hub?tab=contacts"
                    : x.kind === "resolve"
                      ? "/hub?tab=reviews"
                      : x.kind
                        ? "/hub?tab=campaigns"
                        : "";
          const label = labels[x.kind]
            ? t(...labels[x.kind])
            : t("Notification", "Bildirim");
          return (
            <div className={"alertLine " + (x.read ? "" : "fresh")} key={x.id}>
              <Icon />
              <div>
                <b>{label}</b>
                <p>{x.title}</p>
                <small>{x.time}</small>
              </div>
              <div className="row">
                {!x.read && (
                  <button className="btn" onClick={() => mark(x.id)}>
                    {t("Mark read", "Okundu işaretle")}
                  </button>
                )}
                {href && (
                  <a
                    className="link row"
                    href={href}
                    onClick={async (e) => {
                      if (!x.read && !e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        await mark(x.id);
                        location.assign(href);
                      }
                    }}
                  >
                    {t("Open", "Aç")}
                    <ArrowUpRight />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {result.length > limit && (
        <button className="btn" onClick={() => more(limit + 30)}>
          {t("Show more", "Devamını göster")}
        </button>
      )}
    </div>
  );
}
