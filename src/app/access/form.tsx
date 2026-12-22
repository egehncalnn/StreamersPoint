"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { useState } from "react";
import { client } from "@/lib/client";
import { roles, names } from "@/lib/profile";
import {
  Eye,
  EyeOff,
  Check,
  ArrowRight,
  MailCheck,
  KeyRound,
} from "lucide-react";
export default function Form({
  tr,
  pilot,
  local,
  social,
  mode,
  initial,
  token,
  error,
}: {
  tr: boolean;
  pilot: boolean;
  local: boolean;
  social: string[];
  mode: string;
  initial?: string;
  token?: string;
  error: boolean;
}) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const [reveal, toggle] = useState(false),
    [length, count] = useState(0),
    [address, remember] = useState("");
  const [role, selectRole] = useState(initial || "creator");
  const [step, set] = useState(mode),
    [busy, working] = useState(false),
    [message, notice] = useState(
      error
        ? t("Link invalid or expired.", "Bağlantı geçersiz veya süresi doldu.")
        : "",
    ),
    [mail, sent] = useState(false);
  const reg = step === "register",
    reset = step === "reset" && !!token && !error,
    forgot = step === "forgot" || (step === "reset" && !reset),
    resend = step === "resend",
    otp = step === "otp" || step === "backup",
    backup = step === "backup",
    login = !reg && !reset && !forgot && !otp && !resend;
  const title = mail
    ? t("Check your email", "E-postanı kontrol et")
    : otp
      ? t("Two-step verification", "İki adımlı doğrulama")
      : reg
        ? t("Join StreamersPoint", "StreamersPoint’e katıl")
        : resend
          ? t("Verify email", "E-postanı doğrula")
          : forgot || reset
            ? t("Reset password", "Şifreni sıfırla")
            : t("Welcome back", "Tekrar hoş geldin");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    working(true);
    notice("");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "").trim(),
      password = String(f.get("password")),
      code = String(f.get("code")).trim(),
      callbackURL = "/access?mode=verified";
    try {
      if (reg)
        try {
          localStorage.setItem(
            "spRole:" + email.toLowerCase(),
            String(f.get("role")),
          );
        } catch {}
      const r = reg
        ? await client.signUp.email({
            email,
            password,
            name: String(f.get("name")).trim(),
            callbackURL,
          })
        : forgot
          ? await client.requestPasswordReset({
              email,
              redirectTo: "/access?mode=reset",
            })
          : reset
            ? await client.resetPassword({
                token: token || "",
                newPassword: password,
              })
            : resend
              ? await client.sendVerificationEmail({ email, callbackURL })
              : backup
                ? await client.twoFactor.verifyBackupCode({ code })
                : otp
                  ? await client.twoFactor.verifyTotp({ code })
                  : await client.signIn.email({ email, password });
      if (r.error) {
        if (reg && pilot) {
          notice(
            t(
              "Check the invited address or try again later.",
              "Davet edilen e-posta adresini kontrol et veya sonra tekrar dene.",
            ),
          );
          return;
        }
        if (reset && r.error.code === "INVALID_TOKEN") {
          set("forgot");
          notice(
            t(
              "Link invalid or expired.",
              "Bağlantı geçersiz veya süresi doldu.",
            ),
          );
          return;
        }
        notice(
          r.error.status === 429
            ? t(
                "Too many attempts. Try again later.",
                "Çok fazla deneme. Daha sonra tekrar dene.",
              )
            : r.error.code === "EMAIL_NOT_VERIFIED"
              ? t("Verify your email first.", "Önce e-postanı doğrula.")
              : otp
                ? t("Check the code.", "Kodu kontrol et.")
                : login
                  ? t(
                      "Check your email and password.",
                      "E-posta ve şifreni kontrol et.",
                    )
                  : t(
                      "Request failed. Check your details or try again later.",
                      "İşlem başarısız. Bilgilerini kontrol et veya sonra tekrar dene.",
                    ),
        );
        return;
      }
      if (reg || forgot || resend) {
        remember(email);
        sent(true);
        return;
      }
      if (reset) {
        location.assign("/access?mode=changed");
        return;
      }
      if (r.data && "twoFactorRedirect" in r.data && r.data.twoFactorRedirect) {
        set("otp");
        return;
      }
      location.assign("/workspace");
    } catch {
      notice(
        t(
          "Connection failed. Please retry.",
          "Bağlantı kurulamadı. Tekrar dene.",
        ),
      );
    } finally {
      working(false);
    }
  }
  return (
    <section className={reg && !mail ? "auth entry auth28" : "auth auth28"}>
      {reg && !mail && (
        <div className="introCopy">
          <strong className="label28">KICK　/　BETA</strong>
          <h1>
            {role === "brand"
              ? t(
                  "Choose a creator with confidence.",
                  "Yayıncını veriye bakarak seç.",
                )
              : role === "agency"
                ? t("Bring your team together.", "Ekibini bir araya getir.")
                : t(
                    "Show brands what you stream.",
                    "Markalar yayınını tanısın.",
                  )}
          </h1>
          <p>
            {role === "brand"
              ? t(
                  "Define your audience, compare applications and track delivery from the same brief.",
                  "Hedef kitleni belirle, başvuruları karşılaştır ve teslimatı aynı kampanya üzerinden takip et.",
                )
              : role === "agency"
                ? t(
                    "Set up an agency profile for your partnerships.",
                    "İş birliklerin için ajans profilini hazırla.",
                  )
                : t(
                    "Connect your channel and choose which measurements to share. Compare terms before you commit.",
                    "Kanalını bağla, paylaşacağın ölçümleri seç. Anlaşmadan önce teklif koşullarını karşılaştır.",
                  )}
          </p>
          {role === "creator" && (
            <ol className="steps28">
              {[
                t("Verify email", "E-postanı doğrula"),
                t("Set up my profile", "Profilimi hazırla"),
                t("Connect your Kick channel", "Kick kanalını bağla"),
                t("Explore opportunities", "Fırsatları keşfet"),
              ].map((label, i) => (
                <li key={label} aria-current={i === 0 ? "step" : undefined}>
                  <span>{i + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
          )}
          <a
            className="row"
            href={role === "creator" ? "/demo?role=creator" : "/demo"}
          >
            {t("Try it without an account", "Hesap açmadan dene")}{" "}
            <ArrowRight />
          </a>
        </div>
      )}
      <form className="panel stack" onSubmit={submit}>
        {mail ? (
          <MailCheck className="big" />
        ) : otp ? (
          <KeyRound className="big" />
        ) : reg ? null : (
          <img src="/sp.jpg" alt="" width="54" height="54" />
        )}
        <h2 aria-live="polite">{title}</h2>
        {pilot && (reg || mode === "login") && (
          <p>
            {t(
              "Use your invited email address for the pilot.",
              "Pilot için davet aldığın e-posta adresini kullan.",
            )}
          </p>
        )}
        {mail ? (
          <>
            <p>
              {t(
                "If the address is eligible, follow the link in the email.",
                "Adres uygunsa e-postadaki bağlantıyı aç.",
              )}
            </p>
            <strong className="address28">{address}</strong>
            {local && (
              <small>
                {t(
                  "Local mailbox · Open the newest file here",
                  "Yerel posta kutusu · Bu klasördeki en yeni dosyayı aç",
                )}{" "}
                <code>{forgot ? ".local/mail" : ".local/mail/links"}</code>
              </small>
            )}
            {forgot && (
              <button
                type="button"
                className="link"
                onClick={() => sent(false)}
              >
                {t("Reset password", "Şifreni sıfırla")} ↗
              </button>
            )}
            {!forgot && (
              <button
                className="link"
                type="button"
                onClick={() => {
                  sent(false);
                  set("resend");
                }}
              >
                {t("Resend verification", "Doğrulamayı yeniden gönder")}
              </button>
            )}
            <a className="btn" href="/access">
              {t("Sign In", "Giriş yap")}
            </a>
          </>
        ) : (
          <>
            {step === "verified" && !error && (
              <div className="success">
                {t(
                  "Email verified. Sign in to continue.",
                  "E-posta doğrulandı. Devam etmek için giriş yap.",
                )}
              </div>
            )}
            {step === "changed" && !error && (
              <div className="success">
                {t("Password updated.", "Şifren güncellendi.")}
              </div>
            )}
            {reg && (
              <>
                <label>
                  {t("Account type", "Hesap türü")}
                  <select
                    name="role"
                    value={role}
                    onChange={(e) => selectRole(e.target.value)}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {spText(names[r][0], names[r][1])}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Name", "İsim")}
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={70}
                    pattern=".*\S.*"
                  />
                </label>
              </>
            )}
            {otp ? (
              <label>
                {backup
                  ? t("Recovery code", "Kurtarma kodu")
                  : t("Authenticator code", "Doğrulama kodu")}
                <input name="code" autoComplete="one-time-code" required />
              </label>
            ) : (
              <>
                {!reset && (
                  <label>
                    {t("Email", "E-posta")}
                    <input
                      name="email"
                      defaultValue={address}
                      type="email"
                      required
                      autoComplete="email"
                    />
                  </label>
                )}
                {!forgot && !resend && (
                  <div className="passGroup28">
                    <label htmlFor="account-password">
                      {t("Password", "Şifre")}
                    </label>
                    <span className="pass28">
                      <input
                        id="account-password"
                        name="password"
                        type={reveal ? "text" : "password"}
                        onChange={(e) => count(e.target.value.length)}
                        required
                        autoComplete={
                          login ? "current-password" : "new-password"
                        }
                        minLength={12}
                        maxLength={128}
                        placeholder={t(
                          "At least 12 characters",
                          "En az 12 karakter",
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => toggle(!reveal)}
                        aria-label={
                          reveal
                            ? t("Hide password", "Şifreyi gizle")
                            : t("Show password", "Şifreyi göster")
                        }
                      >
                        {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </span>
                    {(reg || reset) && (
                      <small className="length28" data-met={length >= 12}>
                        {length >= 12 ? (
                          <Check size={15} />
                        ) : (
                          length + " / 12 · "
                        )}
                        {t("At least 12 characters", "En az 12 karakter")}
                      </small>
                    )}
                  </div>
                )}
              </>
            )}
            {reg && (
              <div className="legal28">
                <a href="/help#terms" target="_blank" rel="noopener">
                  {t("Terms & guidelines", "Koşullar ve kurallar")}
                </a>{" "}
                ·{" "}
                <a href="/help#privacy" target="_blank" rel="noopener">
                  {t("Privacy & cookies", "Gizlilik ve çerezler")}
                </a>
              </div>
            )}
            {message && (
              <div className="error" role="alert">
                {message}
              </div>
            )}
            <button disabled={busy} className="btn primary">
              {busy
                ? t("Please wait…", "Bekle…")
                : reg
                  ? t("Create account", "Hesap oluştur")
                  : forgot || resend
                    ? t("Send link", "Bağlantı gönder")
                    : reset
                      ? t("Save password", "Şifreyi kaydet")
                      : otp
                        ? t("Verify", "Doğrula")
                        : t("Sign In", "Giriş yap")}
              <ArrowRight />
            </button>
            {otp && (
              <button
                type="button"
                onClick={() => set(backup ? "otp" : "backup")}
              >
                {backup
                  ? t("Use authenticator", "Uygulama kullan")
                  : t("Use recovery code", "Kurtarma kodu kullan")}
              </button>
            )}
            {login && (
              <div className="row split">
                <a href="?mode=forgot">
                  {t("Forgot password?", "Şifremi unuttum")}
                </a>
                <a href="?mode=resend">
                  {t("Resend verification", "Yeniden doğrula")}
                </a>
              </div>
            )}
            {(login || reg) &&
              social.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  className="btn"
                  onClick={async () => {
                    const r = await client.signIn.social({
                      provider,
                      callbackURL: "/workspace",
                    });
                    if (r.error) notice(t("Sign-in failed", "Giriş başarısız"));
                  }}
                >
                  {provider === "discord" ? "Discord" : "Google"}
                </button>
              ))}
            <a className="link" href={login ? "?mode=register" : "/access"}>
              {login
                ? t("Create an account", "Yeni hesap aç")
                : t("Back to sign in", "Girişe dön")}
            </a>
          </>
        )}
      </form>
    </section>
  );
}
