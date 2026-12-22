import { collector } from "@/lib/collector";
import { freemem, totalmem } from "node:os";
import { statfs } from "node:fs/promises";
import { prefs as requestLocale } from "@/lib/locale";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import { Live } from "./live";
import { Activity } from "lucide-react";
export async function Operations({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const [c] = await rows(
    sql`select count(*)::int total,count(*) filter(where last_error is not null)::int errors,count(*) filter(where updated<now()-interval '24 hours' or updated is null)::int stale,count(*) filter(where sync_after<now()-interval '5 minutes')::int late,max(updated) latest from connections where provider='Kick'`,
  );
  const events = await rows(
    sql`select area,max(occurred) latest,count(*) n from service_events where occurred>now()-interval '24 hours' group by area order by latest desc`,
  );
  const state = await collector(),
    disk = await statfs(".").catch(() => null);
  const env = process.env;
  const checks = [
    [
      t("HTTPS address", "HTTPS adresi"),
      env.BETTER_AUTH_URL?.startsWith("https:"),
    ],
    [t("PostgreSQL", "PostgreSQL"), !!env.DATABASE_URL],
    [
      t("Email settings", "E-posta ayarları"),
      !!env.SMTP_URL && !!env.MAIL_FROM,
    ],
    [
      t("Kick settings", "Kick ayarları"),
      !!env.KICK_CLIENT_ID && !!env.KICK_CLIENT_SECRET,
    ],
    [
      t("Invite only", "Davetli erişimi"),
      env.SP_PRIVATE_BETA === "1" && !!env.SP_PILOT_EMAILS,
    ],
  ] as const;
  return (
    <section className="sheet stack spOps">
      <Live interval={60000} />
      <h3 className="row">
        <Activity /> {t("System status", "Sistem durumu")}
      </h3>
      <small>
        {new Date().toISOString().slice(0, 16).replace("T", " ")} UTC ·{" "}
        {t("Refreshes every minute", "Her dakika yenilenir")}
      </small>
      <div className="spTiles">
        {[
          [t("Kick accounts", "Kick hesapları"), c.total],
          [t("Last check failed", "Son kontrol hatalı"), c.errors],
          [t("Stale for 24h", "24 saattir güncel değil"), c.stale],
          [t("Overdue by 5 min", "5 dk geciken"), c.late],
        ].map(([label, n]) => (
          <div key={String(label)}>
            <small>{label}</small>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="row split">
        <b>{t("Kick collector", "Kick veri toplama")}</b>
        <span className="kickSeal" data-ok={state.ready}>
          {state.ready
            ? t("Running", "Çalışıyor")
            : t("Check required", "Kontrol gerekli")}
        </span>
      </div>
      <small>
        {t("Last heartbeat", "Son görev sinyali")} ·{" "}
        {state.heartbeat
          ? new Date(state.heartbeat).toISOString().slice(0, 19) + " UTC"
          : "—"}{" "}
        · {t("Last successful sync", "Son başarılı kontrol")} ·{" "}
        {state.last_sample
          ? new Date(state.last_sample).toISOString().slice(0, 19) + " UTC"
          : "—"}
      </small>
      <small>
        RAM · {Math.round((1 - freemem() / totalmem()) * 100)}%　Disk ·{" "}
        {disk?.blocks
          ? Math.round((1 - Number(disk.bavail) / Number(disk.blocks)) * 100) +
            "%"
          : "—"}
      </small>
      <b>{t("Configuration", "Yapılandırma")}</b>
      {checks.map(([label, ok]) => (
        <div className="row split" key={label}>
          <span>{label}</span>
          <span className="kickSeal" data-ok={!!ok}>
            {ok ? t("Configured", "Ayarlı") : t("Missing", "Eksik")}
          </span>
        </div>
      ))}
      <b>{t("Error log · 24 hours", "Hata kaydı · 24 saat")}</b>
      {events.map((e) => (
        <span key={String(e.area)}>
          {e.area} · {e.n} ·{" "}
          {new Date(String(e.latest)).toISOString().slice(0, 16)} UTC
        </span>
      ))}
      {!events.length && (
        <small>{t("No recorded errors", "Kayıtlı hata yok")}</small>
      )}
      <small>
        {t(
          "Similar errors within a minute are grouped. This view cannot detect an outage while the server is offline. Configuration checks do not test delivery.",
          "Aynı dakikadaki benzer hatalar gruplanır. Sunucu kapalıyken bu ekran kesintiyi algılayamaz. Ayar kontrolleri teslimatı sınamaz.",
        )}
      </small>
    </section>
  );
}
