"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { ProfileGuide } from "./profile-guide";
import { useEffect, useState } from "react";
import { roles, names, sectors, type Role } from "@/lib/profile";
import { ArrowRight } from "lucide-react";
export default function Editor({
  tr,
  email,
  role,
  data,
}: {
  tr: boolean;
  email: string;
  role?: Role;
  data: Record<string, string>;
}) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const [kind, set] = useState<Role>(role || "creator"),
    [busy, working] = useState(false),
    [error, notice] = useState(""),
    [minor, age] = useState(data.age === "minor");
  const [draft, updateDraft] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem("spChannelDraft") || "null");
      if (
        d &&
        d.expires > Date.now() &&
        !role &&
        !data.channel &&
        d.platform === "Kick" &&
        typeof d.channel === "string" &&
        /^https:\/\/kick[.]com\//i.test(d.channel)
      )
        updateDraft({ platform: d.platform, channel: d.channel });
    } catch {}
  }, [role, data.channel]);
  useEffect(() => {
    try {
      const r = localStorage.getItem("spRole:" + email.toLowerCase()) as Role;
      if (!role && roles.includes(r)) set(r);
    } catch {}
  }, [role, email]);
  const creator = kind === "creator";
  function channelField(el: HTMLInputElement, normalize = false) {
    const slug = el.value
      .trim()
      .match(
        /^(?:(?:https?:\/\/)?(?:www\.)?kick\.com\/|@)?([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/i,
      )?.[1];
    el.setCustomValidity(
      !slug && el.value
        ? t(
            "Enter your Kick username or channel URL.",
            "Kick kullanıcı adını veya kanal adresini gir.",
          )
        : "",
    );
    if (slug && normalize) el.value = "https://kick.com/" + slug;
  }
  const input = (
    key: string,
    en: string,
    turkish: string,
    optional = false,
    placeholder = "",
    type = "text",
  ) => (
    <label>
      {t(en, turkish)}
      {optional ? " (" + t("optional", "isteğe bağlı") + ")" : ""}
      <input
        name={key}
        type={key === "channel" ? "text" : type}
        onInput={
          key === "channel" ? (e) => channelField(e.currentTarget) : undefined
        }
        onBlur={
          key === "channel"
            ? (e) => channelField(e.currentTarget, true)
            : undefined
        }
        key={key + (draft[key] || "")}
        defaultValue={
          key === "platform" ? "Kick" : data[key] || draft[key] || ""
        }
        maxLength={key === "handle" ? 30 : type === "url" ? 300 : 200}
        pattern={
          key === "handle"
            ? "[a-zA-Z0-9_]{3,30}"
            : key === "budget" || key === "minFee"
              ? "[0-9]{1,9}([.][0-9]{1,2})?"
              : undefined
        }
        required={!optional}
        placeholder={placeholder}
      />
    </label>
  );
  const choose = (
    key: string,
    en: string,
    turkish: string,
    values: readonly string[],
    labels: readonly string[] = values,
  ) => (
    <label>
      {t(en, turkish)}
      <select
        name={key}
        required
        key={key + (draft[key] || "")}
        defaultValue={
          key === "platform" ? "Kick" : data[key] || draft[key] || ""
        }
        onChange={(e) => {
          if (key === "age") age(e.target.value === "minor");
        }}
      >
        <option value="" disabled>
          {t("Select", "Seç")}
        </option>
        {values.map((v, i) => (
          <option key={v} value={v}>
            {labels[i]}
          </option>
        ))}
      </select>
    </label>
  );
  const image = (key: string, title: string) => (
    <label>
      {title} · JPG, PNG, WebP ≤ 2 MB
      <input name={key} type="file" accept="image/jpeg,image/webp,image/png" />
    </label>
  );
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    working(true);
    notice("");
    const f = e.currentTarget;
    const channel = f.elements.namedItem("channel");
    if (creator && channel instanceof HTMLInputElement) {
      channelField(channel, true);
      if (!channel.reportValidity()) {
        working(false);
        return;
      }
    }
    try {
      const result = await fetch("/api/profile", {
        method: "POST",
        body: new FormData(f),
      });
      if (result.ok) {
        try {
          sessionStorage.removeItem("spChannelDraft");
          localStorage.removeItem("spRole:" + email.toLowerCase());
        } catch {}
        location.assign("/workspace?saved=1");
        return;
      }
      const problem = (await result.json()).error;
      notice(
        result.status === 409
          ? t("Username taken.", "Kullanıcı adı dolu.")
          : problem === "size"
            ? t(
                "Check image size and format.",
                "Görsel boyutu veya biçimi hatalı.",
              )
            : t("Check this field: ", "Bu alanı kontrol et: ") + problem,
      );
      const el = f.elements.namedItem(problem);
      if (el instanceof HTMLElement) el.focus();
    } catch {
      notice(t("Save failed. Try again.", "Kaydedilemedi. Tekrar dene."));
    } finally {
      working(false);
    }
  }
  return (
    <section className="wrap block formwrap">
      <span className="eyebrow">{email}</span>
      <h2>
        {role
          ? t("Edit profile", "Profili düzenle")
          : t("Set up your workspace", "Panelini hazırla")}
      </h2>
      <form onSubmit={save} className="stack panel">
        {role ? (
          <h3>{spText(names[role][0], names[role][1])}</h3>
        ) : (
          <>
            <div className="row tabs">
              {roles.map((r) => (
                <button
                  className={"btn " + (kind === r ? "selected" : "")}
                  key={r}
                  type="button"
                  onClick={() => set(r)}
                >
                  {spText(names[r][0], names[r][1])}
                </button>
              ))}
            </div>
            <small>
              {t(
                "Your role becomes permanent when you save.",
                "Kaydettikten sonra hesap türü değiştirilemez.",
              )}
            </small>
          </>
        )}
        <ProfileGuide tr={tr} kind={kind} key={kind + JSON.stringify(draft)} />
        <input type="hidden" name="role" value={kind} />
        <div className="two" key={kind}>
          <h3 className="full part16">01　{t("Basics", "Temel bilgiler")}</h3>
          {input(
            "display",
            creator ? "Display name" : "Organization name",
            creator ? "Görünen ad" : "Kurum adı",
          )}
          {input(
            "handle",
            "Username",
            "Kullanıcı adı",
            false,
            "3–30 · a-z, 0-9, _",
          )}
          {input("country", "Country", "Ülke")}
          {image(
            "avatar",
            creator ? t("Photo", "Fotoğraf") : t("Logo", "Logo"),
          )}
          {creator ? (
            <>
              <h3 className="full part16">
                02　{t("Channel and content", "Kanal ve içerik")}
              </h3>
              {choose("platform", "Platform", "Platform", ["Kick"])}
              {input(
                "channel",
                "Main channel URL",
                "Ana kanal bağlantısı",
                false,
                "@name · kick.com/name",
                "url",
              )}
              <small className="full note28">
                {t(
                  "Save your profile, then confirm channel ownership on Kick.",
                  "Profili kaydettikten sonra kanal sahipliğini Kick üzerinden doğrula.",
                )}
              </small>
              {input(
                "languages",
                "Languages",
                "Diller",
                false,
                "Türkçe, English",
              )}
              {input(
                "categories",
                "Categories",
                "Kategoriler",
                false,
                "IRL, Music",
              )}
              <details
                className="extra28 full"
                open={!!role}
                onInvalidCapture={(e) => (e.currentTarget.open = true)}
              >
                <summary>
                  {t("Additional details", "Ek bilgiler")} ·{" "}
                  {t("optional", "isteğe bağlı")}
                </summary>
                <div className="two">
                  {input(
                    "social",
                    "Social profile",
                    "Sosyal profil",
                    true,
                    "https://",
                    "url",
                  )}
                  {image("cover", t("Cover", "Kapak"))}
                  {input(
                    "schedule",
                    "Schedule & time zone",
                    "Yayın programı ve saat dilimi",
                    true,
                  )}
                  {input(
                    "preferences",
                    "Sponsorship preferences",
                    "Sponsorluk tercihleri",
                    true,
                  )}
                  {input(
                    "industries",
                    "Preferred sectors",
                    "İlgilenilen sektörler",
                    true,
                  )}
                  {input(
                    "audienceTags",
                    "Audience tags (comma-separated)",
                    "Kitle etiketleri (virgülle ayır)",
                    true,
                  )}
                  {input(
                    "minFee",
                    "Preferred minimum per campaign (USD)",
                    "Kampanya başına tercih edilen alt ücret (USD)",
                    true,
                    "100.00",
                  )}
                </div>
              </details>
              <details
                className="stack full"
                onInvalidCapture={(e) => (e.currentTarget.open = true)}
              >
                <summary>
                  {t(
                    "Public media kit and sponsorship packages",
                    "Herkese açık medya kiti ve sponsorluk paketleri",
                  )}
                </summary>
                <label>
                  {t("Media kit palette", "Medya kiti rengi")}
                  <select
                    name="kitColor"
                    defaultValue={data.kitColor || "iris"}
                  >
                    <option value="iris">
                      {t("Iris · violet", "İris · mor")}
                    </option>
                    <option value="ocean">
                      {t("Ocean · teal", "Okyanus · turkuaz")}
                    </option>
                    <option value="ember">
                      {t("Ember · coral", "Gün batımı · mercan")}
                    </option>
                  </select>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    name="kit"
                    value="yes"
                    defaultChecked={data.kit === "yes"}
                  />
                  {t(
                    "Publish my schedule, packages and verified brand ratings with my listed profile",
                    "Yayın takvimimi, paketlerimi ve doğrulanmış marka puanlarımı açık profilimde göster",
                  )}
                </label>
                <small>
                  {t(
                    "Fill both fields or leave both blank. Prices in USD, minimum $1.",
                    "İki alanı birlikte doldur veya ikisini de boş bırak. Fiyatlar USD, en az 1 dolar.",
                  )}
                </small>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="kitPair">
                    {input(
                      "service" + i,
                      t("Package", "Paket") + " " + i,
                      "Paket " + i,
                      true,
                      t("Format and placement", "Format ve kapsam"),
                    )}
                    <label>
                      {t("Price", "Fiyat")} · USD
                      <input
                        type="number"
                        min="1"
                        max="9999999.99"
                        step="0.01"
                        name={"price" + i}
                        defaultValue={data["price" + i] || ""}
                      />
                    </label>
                  </div>
                ))}
              </details>
              <h3 className="full part16">
                03　{t("Preferences and visibility", "Tercihler ve görünürlük")}
              </h3>
              {input("formats", "Campaign formats", "Kampanya türleri", true)}
              {choose(
                "available",
                "Available for partnerships",
                "İş birliğine açık",
                ["yes", "no"],
                [t("Yes", "Evet"), t("No", "Hayır")],
              )}
              {choose(
                "age",
                "Age group",
                "Yaş grubu",
                data.age === "minor" ? ["minor"] : ["minor", "adult"],
                [t("Under 18", "18 yaş altı"), "18+"],
              )}
              <label className="full">
                {t("About", "Hakkında")}
                <textarea
                  name="bio"
                  maxLength={1500}
                  required
                  defaultValue={data.bio}
                />
              </label>
              {minor ? (
                <>
                  <input type="hidden" name="listed" value="no" />
                  <small className="full">
                    {t(
                      "Your profile stays private. Contact support for age corrections.",
                      "Profilin gizli kalır. Yaş düzeltmesi için destekle iletişime geç.",
                    )}
                  </small>
                </>
              ) : (
                <label className="full">
                  {t("Directory visibility", "Dizin görünürlüğü")}
                  <select name="listed" defaultValue={data.listed || "no"}>
                    <option value="no">{t("Private", "Gizli")}</option>
                    <option value="yes">
                      {t(
                        "Public · See privacy details before listing",
                        "Açık · Önce gizlilik açıklamasını oku",
                      )}
                    </option>
                  </select>
                </label>
              )}
            </>
          ) : (
            <>
              <h3 className="full part16">
                02　{t("Business details", "Şirket bilgileri")}
              </h3>
              {input(
                "website",
                "Website",
                "Web sitesi",
                false,
                "https://",
                "url",
              )}
              {choose(
                "industry",
                "Sector",
                "Sektör",
                sectors,
                tr
                  ? ["Teknoloji", "Eğitim", "Oyun", "Spor", "Sanat"]
                  : ["Technology", "Education", "Gaming", "Sports", "Arts"].map(
                      (x) => spText(x, x),
                    ),
              )}
              {input(
                "countries",
                "Countries of operation",
                "Faaliyet ülkeleri",
              )}
              {input("contact", "Business contact", "Kurumsal iletişim")}
              {input(
                "registration",
                "Company registry reference",
                "Şirket sicil referansı",
                true,
              )}
              {kind === "brand" ? (
                <>
                  {input("audience", "Target audience", "Hedef kitle")}
                  {input("goals", "Campaign goals", "Kampanya hedefleri")}
                  {input(
                    "budget",
                    "Budget (USD)",
                    "Bütçe (USD)",
                    false,
                    "1000.00",
                  )}
                </>
              ) : (
                input("services", "Services", "Hizmetler")
              )}
              <small className="full">
                {t(
                  "Use your company email. Business verification is pending. Do not upload identity documents.",
                  "Kurumsal e-postanı kullan. Şirket doğrulaması beklemede. Kimlik belgesi yükleme.",
                )}
              </small>
            </>
          )}
        </div>
        <a className="link" href="/help#privacy" target="_blank">
          {t("Privacy details", "Gizlilik bilgileri")}
        </a>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <button className="primary btn" disabled={busy}>
          {busy
            ? t("Saving…", "Kaydediliyor…")
            : creator && !role
              ? t(
                  "Save and continue to Kick",
                  "Kaydet ve Kick bağlantısına geç",
                )
              : t("Save profile", "Profili kaydet")}
          <ArrowRight />
        </button>
        <a href="/security">{t("Account security", "Hesap güvenliği")}</a>
      </form>
    </section>
  );
}
