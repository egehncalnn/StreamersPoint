"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { client } from "@/lib/client";
import { useState, useEffect } from "react";
import { Exit } from "../controls";
import QRCode from "qrcode";
type Info = { userAgent?: string | null; createdAt: Date; id: string };
export default function Security({
  tr,
  enabled,
  email,
}: {
  tr: boolean;
  enabled: boolean;
  email: string;
}) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const [qr, show] = useState(""),
    [codes, backup] = useState<string[]>([]),
    [sessions, list] = useState<Info[]>([]),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  useEffect(() => {
    client.listSessions().then((r) => {
      if (r.data) list(r.data);
      else say(spText("Session list unavailable", "Oturumlara erişilemiyor"));
    });
  }, [tr]);
  async function run(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch {
      say(
        t(
          "Request failed. Check your credentials and retry.",
          "İşlem başarısız. Bilgilerini kontrol edip tekrar dene.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  async function setup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      password = String(f.get("password"));
    await run(async () => {
      if (qr) {
        const r = await client.twoFactor.verifyTotp({
          code: String(f.get("code")),
        });
        if (r.error) throw Error();
        location.reload();
      } else if (enabled) {
        const r = await client.twoFactor.disable({ password });
        if (r.error) throw Error();
        location.reload();
      } else {
        const r = await client.twoFactor.enable({ password });
        if (!r.data || r.data.method !== "totp") throw Error();
        show(await QRCode.toDataURL(r.data.totpURI));
        backup(r.data.backupCodes);
      }
    });
  }
  return (
    <div className="wrap narrow block stack">
      <a href="/workspace" className="link">
        ← {t("Workspace", "Panelim")}
      </a>
      <h2>{t("Security & data", "Güvenlik ve veriler")}</h2>
      <p>{email}</p>
      <form className="panel stack" onSubmit={setup}>
        <h3>{t("Two-factor authentication", "İki faktörlü doğrulama")}</h3>
        {qr ? (
          <>
            <p>
              {t(
                "Scan this code in your authenticator. Save the single-use recovery codes privately before continuing.",
                "Doğrulama uygulamanla kodu tara. Devam etmeden önce tek kullanımlık kurtarma kodlarını güvenli bir yerde sakla.",
              )}
            </p>
            <img width="210" alt="QR" src={qr} />
            <code>{codes.join(" · ")}</code>
            <label>
              {t("Code", "Kod")}
              <input name="code" required autoComplete="one-time-code" />
            </label>
          </>
        ) : (
          <label>
            {t("Current password", "Güncel şifre")}
            <input
              type="password"
              autoComplete="current-password"
              name="password"
              required
            />
          </label>
        )}
        <button disabled={busy} className="btn primary">
          {qr
            ? t("Verify", "Doğrula")
            : enabled
              ? t("Disable 2FA", "2FA kapat")
              : t("Enable 2FA", "2FA aç")}
        </button>
      </form>
      {msg && (
        <div
          role="status"
          className="notice"
          ref={(el) => el?.scrollIntoView({ block: "center" })}
        >
          {msg}
        </div>
      )}
      <div className="panel stack">
        <h3>{t("Sessions", "Oturumlar")}</h3>
        {sessions.map((s) => (
          <small key={s.id}>
            {new Date(s.createdAt).toLocaleDateString(t.lang)} ·{" "}
            {s.userAgent || "—"}
          </small>
        ))}
        <button
          className="btn"
          disabled={busy}
          onClick={() =>
            run(async () => {
              if ((await client.revokeOtherSessions()).error) throw Error();
              location.reload();
            })
          }
        >
          {t("Sign out other devices", "Diğer cihazlardan çık")}
        </button>
        <Exit tr={tr} />
      </div>
      <a className="btn" href="/api/export">
        {t("Export my data", "Verilerimi indir")}
      </a>
      <button
        disabled={busy}
        className="btn danger"
        onClick={() => {
          if (
            confirm(
              t(
                "Email a link to permanently delete this account?",
                "Kalıcı hesap silme bağlantısı e-postana gönderilsin mi?",
              ),
            )
          )
            run(async () => {
              if ((await client.deleteUser({ callbackURL: "/" })).error)
                throw Error();
              say(t("Check your email.", "E-postanı kontrol et."));
            });
        }}
      >
        {t("Delete account", "Hesabımı sil")}
      </button>
    </div>
  );
}
