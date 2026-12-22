import { Coverage } from "../coverage";
import { prefs as requestLocale } from "@/lib/locale";
import { region } from "@/lib/region";
import { formatTime } from "@/lib/agenda";
import { Hours } from "./hours";
import { Growth } from "./growth";
import { twitchCallback } from "@/lib/twitch-callback";
import { Live } from "./live";
import "./periods30.css";
import { report, kickPeriods } from "@/lib/series";
import { ownChannel } from "@/lib/kick";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import { Graph } from "./graph";

import {
  Activity,
  ArrowUpRight,
  Radio,
  Users,
  BarChart3,
  Clock,
  Check,
  Settings2,
} from "lucide-react";
export async function KickPanel({
  id,
  tr,
  days,
  compact = false,
}: {
  id: string;
  tr: boolean;
  days: number;
  compact?: boolean;
}) {
  const spText = (await requestLocale()).t;
  const n = [7, 30, 90, 365].includes(days) ? days : 30;
  const t = spText;
  const zone = await region(),
    date = (v: unknown) => formatTime(v, tr, zone, spText.lang);
  const [p] = await rows(
    sql`select display,avatar,handle,details->>'channel' channel,details->>'age' age,listed,details->>'platform' platform from profiles where user_id=${id}`,
  );
  const twitch = ["twitch.tv", "www.twitch.tv"].includes(
    URL.parse(String(p.channel))?.hostname || "",
  );
  if (twitch)
    return (
      <a className="btn" href="/onboarding">
        {t(
          "Beta uses Kick. Update your channel.",
          "Beta Kick üzerinden çalışıyor. Kanalını güncelle.",
        )}
      </a>
    );
  const provider = twitch ? "Twitch" : "Kick";
  const endpoint = twitch ? "/api/twitch" : "/api/kick";
  const configured = twitch
    ? !!(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET)
    : !!(process.env.KICK_CLIENT_ID && process.env.KICK_CLIENT_SECRET);
  const {
    days: series,
    health,
    summary,
    sessions,
    last,
    connection,
  } = await report(id, n, provider);
  const channel = String(p.channel),
    slug = URL.parse(channel)?.pathname.split("/")[1] || "";
  const ready = slug && ownChannel(channel, slug, provider);
  const stale =
    !!connection &&
    (!connection.updated ||
      Date.now() - Date.parse(String(connection.updated)) > 86400000);
  const mismatch =
    !!connection &&
    (stale ||
      connection.last_error === "channel" ||
      !ownChannel(channel, String(connection.slug)));
  const current =
    !mismatch &&
    !!connection &&
    configured &&
    !connection.last_error &&
    last &&
    Date.now() - new Date(String(last.measured)).getTime() < 10 * 60000;
  const status = !connection
    ? t("Not connected", "Bağlı değil")
    : mismatch
      ? t("Check channel", "Kanalı kontrol et")
      : !current
        ? t("Awaiting sync", "Ölçüm bekleniyor")
        : last.live
          ? t("Live", "Yayında")
          : t("Offline", "Yayın kapalı");
  const periods =
    !compact && connection && !mismatch ? await kickPeriods(id) : [];
  const cards = [
    [Users, t("Avg. viewers", "Ort. izleyici"), summary.mean],
    [Activity, t("Peak viewers", "Zirve izleyici"), summary.peak],
    [
      Radio,
      t("Streams observed", "Gözlenen yayın"),
      Number(summary.streams) ? summary.streams : null,
    ],
    [BarChart3, t("Viewer samples", "İzleyici ölçümü"), summary.samples],
  ] as const;
  return (
    <div className="stack channelbox">
      {!compact && (
        <section className="sheet stack kickSteps">
          <b>{t("Channel ownership", "Kanal sahipliği")} · Kick</b>
          <div>
            {[
              [ready, t("Profile URL", "Profil bağlantısı")],
              [!!connection && !mismatch, t("Kick permission", "Kick izni")],
              [
                !!connection && !mismatch && Number(summary.samples) > 0,
                t("Live measurement", "Canlı ölçüm"),
              ],
            ].map(([ok, label], i) => (
              <span key={i} data-ok={!!ok}>
                {ok ? "✓" : i + 1}　{label}
              </span>
            ))}
          </div>
          <small>
            {t(
              "Your first live measurement appears after you connect and go live. Checks run every five minutes while the server is running. Earlier broadcasts are not imported.",
              "İlk canlı ölçüm kanalını bağlayıp yayın açtığında görünür. Sunucu çalışırken kanal yaklaşık beş dakikada bir kontrol edilir. Geçmiş yayınlar içe aktarılmaz.",
            )}
          </small>
          {(!connection || mismatch) && ready && configured && (
            <>
              <small>
                {t(
                  "A missing profile photo will be copied from Kick if available.",
                  "Profilinde fotoğraf yoksa Kick hesabındaki fotoğraf kullanılabilir.",
                )}
              </small>
              <a className="btn primary" href={endpoint}>
                {t("Verify channel", "Kanalı doğrula")} · @{slug}
              </a>
            </>
          )}
          {mismatch && (
            <a href="/onboarding" className="link">
              {t(
                "Check the profile URL. Verification pauses after 24 hours without a successful sync.",
                "Profil adresini kontrol et. 24 saat boyunca ölçüm güncellenmezse doğrulama duraklatılır.",
              )}
            </a>
          )}
        </section>
      )}
      {connection && configured && <Live interval={300000} />}
      <div className="channelrow row split">
        <div className="row">
          {p.avatar ? (
            <img className="portrait" src={String(p.avatar)} alt="" />
          ) : (
            <b className="portrait">
              {String(p.display).slice(0, 1).toUpperCase()}
            </b>
          )}
          <div>
            <h3>{p.display}</h3>
            <small>
              @{p.handle} · {p.platform}
            </small>
          </div>
        </div>
        <div className="seg">
          {(compact ? [7, 30, 90] : [7, 30, 90, 365]).map((x) => (
            <a
              key={x}
              href={
                "/hub?tab=" +
                (compact ? "overview" : "analytics") +
                "&days=" +
                x
              }
              aria-current={x === n ? "page" : undefined}
            >
              {x}
              {spText("D", "G")}
            </a>
          ))}
        </div>
      </div>
      <div className="measurecards">
        {cards.map(([Icon, title, value]) => (
          <div className="sheet" key={title}>
            <small className="row">
              <Icon />
              {title}
            </small>
            <strong>{value ?? "—"}</strong>
          </div>
        ))}
      </div>
      {!compact && (
        <section className="sheet stack">
          <div className="row split">
            <b>{t("Measurement coverage", "Ölçüm kapsamı")}</b>
            <small>{provider} · UTC</small>
          </div>
          <div className="row split">
            {[
              [t("Active days", "Yayın günü"), health.days || "—"],
              [t("Observed minutes", "Ölçülen dakika"), health.minutes ?? "—"],
              [
                t("Gaps over 12 min", "12 dk üzeri kesinti"),
                health.first ? health.gaps : "—",
              ],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <small>{k}</small>
                <h3>{v}</h3>
              </div>
            ))}
          </div>
          <small>
            {t(
              "Only consecutive live readings from the same stream up to 12 minutes apart count. Missing observations are excluded.",
              "Sadece aynı yayında en çok 12 dakika arayla alınan canlı ölçümler arasındaki süre sayılır. Eksik aralıklar hesap dışıdır.",
            )}
          </small>
          {connection && (
            <small>
              {t("Last successful sync", "Son başarılı kontrol")} ·{" "}
              {date(connection.updated)} ·{" "}
              {t("Next scheduled check", "Planlanan kontrol")} ·{" "}
              {connection.sync_after ? date(connection.sync_after) : "—"}
            </small>
          )}
        </section>
      )}
      {periods.length > 0 && (
        <section className="sheet stack periods30">
          <div className="row split">
            <b>{t("Period comparison", "Dönem karşılaştırması")}</b>
            <small>Kick · UTC</small>
          </div>
          <Coverage id={id} />
          <div className="grid30">
            {[
              t("Days", "Gün"),
              t("Avg. viewers", "Ort. izleyici"),
              t("Peak viewers", "Zirve izleyici"),
              t("Streams observed", "Gözlenen yayın"),
              t("Active days", "Yayın günü"),
              t("Viewer samples", "İzleyici ölçümü"),
            ].map((h) => (
              <small key={h}>{h}</small>
            ))}
          </div>
          {periods.map((r) => (
            <a
              className="grid30"
              key={r.days}
              href={"/hub?tab=analytics&days=" + r.days}
              aria-current={r.days === n ? "page" : undefined}
            >
              <strong>{r.days} ↗</strong>
              {[
                r.mean,
                r.peak,
                r.streams || null,
                r.checks ? r.active : null,
                r.samples,
              ].map((value, i) => (
                <span key={i}>
                  <small>
                    {
                      [
                        t("Avg. viewers", "Ort. izleyici"),
                        t("Peak viewers", "Zirve izleyici"),
                        t("Streams observed", "Gözlenen yayın"),
                        t("Active days", "Yayın günü"),
                        t("Viewer samples", "İzleyici ölçümü"),
                      ][i]
                    }
                  </small>
                  {value == null ? "—" : value.toLocaleString(spText.lang)}
                </span>
              ))}
            </a>
          ))}
          <small>
            {t(
              "Only Kick readings from live streams count toward the average. A dash means no measurement.",
              "Ortalamaya yalnızca Kick’ten alınan canlı izleyici ölçümleri girer. Çizgi, ölçüm olmadığı anlamına gelir.",
            )}
          </small>
        </section>
      )}
      {!compact && connection && (
        <>
          <Growth id={id} provider={provider} n={n} tr={tr} />
          {!twitch && <Hours id={id} n={n} tr={tr} />}
        </>
      )}
      <div className="signalgrid">
        <div className="sheet">
          {Number(summary.samples) > 0 ? (
            <Graph tr={tr} days={series} />
          ) : (
            <>
              <div className="row split">
                <b>{t("Audience by day", "Günlük izleyici")}</b>
                <small>
                  UTC · {n} {t("days", "gün")}
                </small>
              </div>
              <div className="nochart">
                <span>
                  <Activity />
                </span>
                <b>
                  {t("No live viewer data yet", "Henüz izleyici verisi yok")}
                </b>
                <small>
                  {t(
                    "The chart starts with your first measured live stream.",
                    "İlk canlı yayın ölçümünle grafik oluşacak.",
                  )}
                </small>
              </div>
            </>
          )}
          <small className="row">
            <Clock />
            {provider} API ·{" "}
            {last ? date(last.measured) : t("No samples", "Ölçüm yok")}
          </small>
        </div>
        <section className="sheet stack kickbox">
          <div className="row split">
            <b className="row">
              {twitch ? (
                <Radio style={{ color: "var(--violet)" }} />
              ) : (
                <svg viewBox="0 0 24 24" fill="#4cda24" aria-hidden="true">
                  <path d="M2 2H9V8H12V5H15V2H22V9H19V12H16V14H19V17H22V22H15V19H12V16H9V22H2Z" />
                </svg>
              )}
              {provider}
            </b>
            <small className="pill">{status}</small>
          </div>
          {connection ? (
            <>
              <b className="row">
                {!mismatch && <Check />}@{connection.slug}
              </b>
              {current && last.live && (
                <strong>
                  {last.viewers ?? "—"} · {last.category}
                </strong>
              )}
              <p>
                {!configured
                  ? t(
                      "Server credentials missing.",
                      "Sunucuda erişim bilgileri eksik.",
                    )
                  : connection.last_error
                    ? t(
                        "Last sync failed. Retrying automatically.",
                        "Son ölçüm başarısız. Otomatik olarak tekrar denenecek.",
                      )
                    : t(
                        "Checked every five minutes while the server is running.",
                        "Sunucu açıkken beş dakikada bir kontrol edilir.",
                      )}
              </p>
            </>
          ) : (
            <p>
              {!ready
                ? t(
                    "Set your channel as your main profile link to connect.",
                    "Bağlanmak için profilindeki ana bağlantıyı yayın kanalın olarak ayarla.",
                  )
                : !configured
                  ? t(
                      "Kick is not configured on this server. Your channel link is saved.",
                      "Kanal bağlantın kaydedildi. Sunucuda Kick API ayarları eksik.",
                    )
                  : t(
                      "Verify ownership to start measuring live streams every five minutes.",
                      "Beş dakikalık yayın ölçümlerini başlatmak için kanalını doğrula.",
                    )}
            </p>
          )}
          {ready && configured && !connection ? (
            <a className="btn primary" href={endpoint}>
              {t("Connect Kick", "Kick bağla")}
              <ArrowUpRight />
            </a>
          ) : !connection ? (
            <a className="btn" href="/onboarding">
              <Settings2 />
              {t("Edit channel", "Kanalı düzenle")}
            </a>
          ) : null}
          {compact ? (
            <a className="link row" href={"/hub?tab=analytics&days=" + n}>
              {t("Full analytics", "Ayrıntılı analiz")}
              <ArrowUpRight />
            </a>
          ) : connection ? (
            <details>
              <summary>{t("Manage connection", "Bağlantıyı yönet")}</summary>
              <p>
                {t(
                  "Disconnecting stops updates and removes the badge. Past measurements reappear after reconnecting the same account.",
                  "Bağlantıyı kesmek ölçümleri durdurur ve rozeti kaldırır. Geçmiş ölçümler aynı hesabı yeniden bağladığında görünür.",
                )}
              </p>
              <form method="post" action={endpoint}>
                <button className="btn danger">
                  {t("Disconnect", "Bağlantıyı kes")}
                </button>
              </form>
            </details>
          ) : !configured ? (
            <details>
              <summary>{t("Setup", "Kurulum")}</summary>
              <small>
                {provider.toUpperCase()}_CLIENT_ID · {provider.toUpperCase()}
                _CLIENT_SECRET
                <br />
                {t("Callback", "Dönüş adresi")}
                <br />
                {twitch
                  ? twitchCallback()
                  : process.env.BETTER_AUTH_URL + endpoint}
              </small>
            </details>
          ) : null}
        </section>
      </div>
      {!compact && (
        <div className="sheet stack">
          <h3>{t("Recent streams", "Son yayınlar")}</h3>
          <small>
            {t(
              "Only live samples count toward averages. Duration spans the stream start to the last live observation, not the exact end.",
              "Ortalamaya sadece canlı ölçümler girer. Süre, yayının başlangıcından son canlı ölçüme kadardır. Kesin bitiş saati bilinmiyor.",
            )}
          </small>
          {!sessions.length ? (
            <p>
              {t(
                "No session with a known start time.",
                "Başlangıç zamanı bilinen yayın yok.",
              )}
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    {[
                      t("Start", "Başlangıç"),
                      t("Category", "Kategori"),
                      t("Start to last sample", "İlk andan son ölçüme"),
                      t("Ended by", "Bitiş üst sınırı"),
                      t("Average", "Ortalama"),
                      t("Peak", "Zirve"),
                      t("Samples", "Ölçüm"),
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={String(s.started)}>
                      <td>{date(s.started)}</td>
                      <td>{s.category ?? "—"}</td>
                      <td>
                        {Math.max(
                          0,
                          Math.floor(
                            (Date.parse(String(s.latest)) -
                              Date.parse(String(s.started))) /
                              60000,
                          ),
                        )}{" "}
                        {spText("min", "dk")}
                      </td>
                      <td>{s.ended_by ? date(s.ended_by) : "—"}</td>
                      <td>{s.mean ?? "—"}</td>
                      <td>{s.peak ?? "—"}</td>
                      <td>{s.samples}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
import "./kick.css";
