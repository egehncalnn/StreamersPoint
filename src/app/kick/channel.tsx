"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { useState } from "react";
import { Search, ArrowUpRight, Radio } from "lucide-react";
import { PlatformMark } from "../marks";
type Info = {
  slug: string;
  live: boolean;
  viewers: number | null;
  checked: number;
};
export function Channel({
  tr,
  role,
  linkedName,
}: {
  tr: boolean;
  role: string;
  linkedName: string;
}) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const [name, set] = useState(linkedName),
    [info, show] = useState<Info | null>(null),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  async function check(input: string) {
    const slug = input
      .trim()
      .replace(/^(?:https?:\/\/)?(?:www\.)?kick\.com\//i, "")
      .replace(/^@/, "")
      .replace(/\/$/, "")
      .toLowerCase();
    show(null);
    warn("");
    if (!/^[a-z0-9_-]{1,60}$/.test(slug))
      return warn(
        t(
          "Enter a Kick username or channel link.",
          "Kick kullanıcı adını veya kanal bağlantısını gir.",
        ),
      );
    lock(true);
    try {
      const r = await fetch("/api/kick/channel", {
        method: "POST",
        body: slug,
      });
      if (!r.ok)
        return warn(
          r.status === 404
            ? t("No channel found.", "Kanal bulunamadı.")
            : r.status === 429
              ? t("Try again in a minute.", "Bir dakika sonra tekrar dene.")
              : r.status === 403
                ? t(
                    "Sign in with an invited account.",
                    "Davetli hesabınla giriş yap.",
                  )
                : t(
                    "Kick is unavailable. Try again.",
                    "Kick bağlantısı kurulamadı. Tekrar dene.",
                  ),
        );
      show(await r.json());
    } catch {
      warn(t("Check your connection.", "Bağlantını kontrol et."));
    } finally {
      lock(false);
    }
  }
  const own =
    role === "creator" && linkedName.toLowerCase() === info?.slug.toLowerCase();
  return (
    <section className="wrap kickLookup">
      <div className="row">
        <PlatformMark name="Kick" /> KICK　/　BETA
      </div>
      <h1>{t("Check a Kick channel", "Kick kanalı sorgula")}</h1>
      <p>
        {t(
          "See the latest public broadcast status from Kick before connecting your account.",
          "Hesabını bağlamadan önce kanalın güncel yayın durumunu Kick üzerinden kontrol et.",
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(name);
        }}
      >
        <input
          required
          value={name}
          disabled={busy}
          onChange={(e) => {
            set(e.target.value);
            show(null);
            warn("");
          }}
          aria-label={t("Kick channel", "Kick kanalı")}
          placeholder="kick.com/..."
          maxLength={100}
        />
        <button className="btn primary" disabled={busy}>
          <Search />
          {busy ? t("Checking…", "Sorgulanıyor…") : t("Check", "Sorgula")}
        </button>
      </form>
      <button
        className="link exampleKick"
        disabled={busy}
        onClick={() => {
          set("kick");
          check("kick");
        }}
      >
        {t(
          "Try the public @kick channel",
          "Örnek olarak @kick kanalını sorgula",
        )}{" "}
        ↗
      </button>
      <div aria-live="polite">
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {info && (
          <article className="sheet stack">
            <div className="row split">
              <h2>@{info.slug}</h2>
              <b className="row" data-live={info.live}>
                <Radio />
                {info.live ? t("Live", "Canlı") : t("Offline", "Çevrimdışı")}
              </b>
            </div>
            {info.live && (
              <strong>
                {info.viewers ?? "—"}{" "}
                {t("concurrent viewers", "eşzamanlı izleyici")}
              </strong>
            )}
            <small>
              {t("Kick API · Last checked", "Kick API · Son kontrol")}{" "}
              {new Date(info.checked).toLocaleString(
                spText.lang === "en" ? "en-US" : spText.lang,
              )}
            </small>
            <p>
              {t(
                "This lookup does not verify ownership. Connect the same Kick account under Analytics to start measuring live broadcasts.",
                "Sorgulama kanal sahipliğini doğrulamaz. Canlı ölçümlerin başlaması için Analiz bölümünde kendi Kick hesabına izin ver.",
              )}
            </p>
            {(!role || role === "creator") && (
              <a
                className="btn primary"
                href={
                  !role
                    ? "/access?mode=register&role=creator"
                    : own
                      ? "/hub?tab=analytics"
                      : "/onboarding"
                }
                onClick={() => {
                  if (!role)
                    try {
                      sessionStorage.setItem(
                        "spChannelDraft",
                        JSON.stringify({
                          platform: "Kick",
                          channel: "https://kick.com/" + info.slug,
                          expires: Date.now() + 1800000,
                        }),
                      );
                    } catch {}
                }}
              >
                {own
                  ? t("Open Analytics", "Analizi aç")
                  : t("Set up my profile", "Profilimi hazırla")}
                <ArrowUpRight />
              </a>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
