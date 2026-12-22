import { Language, SelectLanguage } from "./language";
import { Register } from "./install";
import "./readiness.css";
import "./evidence.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/inter";
import "./style.css";
import "./studio.css";
import "./network.css";
import "./polish.css";
import "./kick-plus.css";
import "./edition.css";
import { prefs } from "@/lib/locale";
import { current } from "@/lib/auth";
import { Controls, Mobile } from "./controls";
import "./footer.css";
import "./start28.css";
import { MessageCircle, Globe2, ArrowUpRight } from "lucide-react";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { tr, t } = await prefs();
  const title = t(
    "StreamersPoint — The Global Creator Network",
    "StreamersPoint — Kick yayıncıları ve markalar",
  );
  const description = t(
    "Find Kick creators, compare campaign terms and track partnerships.",
    "Kick yayıncılarını keşfet, kampanya koşullarını karşılaştır ve iş birliklerini takip et.",
  );
  const images = [
    {
      url: "/social?lang=" + t.lang,
      width: 1200,
      height: 630,
      alt: title,
    },
  ];
  return {
    metadataBase: new URL(
      process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000",
    ),
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "StreamersPoint",
      locale:
        (
          { tr: "tr_TR", de: "de_DE", es: "es_ES", pt: "pt_BR" } as Record<
            string,
            string
          >
        )[t.lang] || "en_US",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
    robots:
      process.env.SP_PRIVATE_BETA === "1"
        ? { index: false, follow: false }
        : undefined,
    icons: { icon: "/sp.jpg", apple: "/sp-192.png" },
  };
}

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { tr, theme, t, lang } = await prefs();
  const logged = !!(await current());
  const logo = (
    <a className="logo row" href="/">
      <img src="/sp.jpg" alt="" width="42" height="42" />
      StreamersPoint
    </a>
  );
  const links = (
    <>
      <a href="/#creators">{t("For Creators", "Yayıncılar")}</a>
      <a href="/#brands">{t("For Brands", "Markalar")}</a>
      <a href="/marketplace">{t("Marketplace", "Keşfet")}</a>
      <a href="/kick">Kick</a>
      <a href="/#how">{t("How It Works", "Nasıl Çalışır?")}</a>
      <a href="/demo">{t("Try demo", "Demoyu dene")}</a>
    </>
  );
  const sign = (
    <a className="sign" href="/access">
      {t("Sign In", "Giriş Yap")}
    </a>
  );
  return (
    <html lang={lang} data-theme={theme}>
      <body>
        <Language lang={lang}>
          <Register />
          <header>
            <div className="wrap row">
              {logo}
              <nav className="wide row">{links}</nav>
              <Controls lang={lang} tr={tr} light={theme === "light"} />
              {!logged && sign}
              <a
                className="primary btn"
                href={logged ? "/hub" : "/access?mode=register"}
              >
                {logged ? t("Workspace", "Panelim") : t("Get Started", "Başla")}
                <ArrowUpRight />
              </a>
              <Mobile>
                {links}
                {!logged && sign}
                <a href={logged ? "/hub" : "/access?mode=register"}>
                  {logged
                    ? t("Workspace", "Panelim")
                    : t("Get Started", "Başla")}
                </a>
              </Mobile>
            </div>
          </header>
          <main>{children}</main>
          <footer className="siteFoot">
            <div className="wrap">
              <div className="footColumns">
                <div className="footBrand">
                  {logo}
                  <p>
                    {t(
                      "A place for Kick streamers and brands to plan their next collaboration.",
                      "Kick yayıncıları ve markalar burada tanışır, kampanyalarını birlikte planlar.",
                    )}
                  </p>
                </div>
                <nav aria-labelledby="footPlatform">
                  <h2 id="footPlatform">{t("Platform", "Platform")}</h2>
                  <a href="/marketplace">{t("Find Creators", "Yayıncı bul")}</a>
                  <a href="/kick">{t("Kick channels", "Kick kanalları")}</a>
                  <a href="/#how">{t("How It Works", "Nasıl Çalışır?")}</a>
                  <a href="/demo">{t("Try demo", "Demoyu dene")}</a>
                </nav>
                <nav aria-labelledby="footCompany">
                  <h2 id="footCompany">StreamersPoint</h2>
                  <a href={"/company?lang=" + lang}>
                    {t("About", "Hakkımızda")}
                  </a>
                  <a href="/help#privacy">
                    {t("Privacy & cookies", "Gizlilik ve çerezler")}
                  </a>
                  <a href="/help#terms">
                    {t("Terms & guidelines", "Koşullar ve kurallar")}
                  </a>
                </nav>
                <nav aria-labelledby="footContact" id="contact">
                  <h2 id="footContact">{t("Contact", "İletişim")}</h2>
                  <a href="/help">{t("Help Center", "Yardım merkezi")}</a>
                  <a href="/help#account">
                    {t("Account and email", "Hesap ve e-posta")}
                  </a>
                  {process.env.CONTACT_EMAIL && (
                    <a href={"mailto:" + process.env.CONTACT_EMAIL}>
                      {process.env.CONTACT_EMAIL}
                    </a>
                  )}
                  <a
                    className="footTicket"
                    href={logged ? "/hub?tab=support" : "/help#contact-us"}
                  >
                    <MessageCircle size={16} />
                    {logged
                      ? t("Open a ticket", "Destek talebi oluştur")
                      : t("Contact support", "Destek ekibine ulaş")}
                  </a>
                </nav>
              </div>
              <div className="footBase">
                <span>© {new Date().getFullYear()} StreamersPoint</span>
                <div>
                  <Globe2 size={16} />
                  <SelectLanguage />
                </div>
              </div>
            </div>
          </footer>
        </Language>
      </body>
    </html>
  );
}
