import { prefs } from "@/lib/locale";
import { localMail, current } from "@/lib/auth";
import {
  Mail,
  Radio,
  BriefcaseBusiness,
  ShieldCheck,
  ScrollText,
  ArrowUpRight,
  LifeBuoy,
} from "lucide-react";
import "./help.css";
export default async function Help() {
  const { t } = await prefs();
  const logged = !!(await current());
  const topics = [
    {
      key: "start",
      Icon: LifeBuoy,
      title: t("Your first partnership", "İlk iş birliğin"),
      text: t(
        "Creators can review their weekly summary in Overview and refine recommendations in Settings. Brands can save creators to private collections in Favorites and check the budget before creating a campaign. Only approved test work appears in opted-in portfolios.",
        "Yayıncılar haftalık özeti Genel bakışta görebilir, önerileri Ayarlarda daraltabilir. Markalar Favorilerde özel koleksiyon oluşturabilir ve kampanya öncesinde Bütçeden maliyeti hesaplayabilir. Portföy yalnızca paylaşım izniyle onaylı test işlerini gösterir.",
      ),
      links: [
        ["/hub?tab=settings", t("Preferences", "Tercihler")],
        ["/hub?tab=support", t("Open a ticket", "Destek talebi oluştur")],
      ],
    },
    {
      key: "account",
      Icon: Mail,
      title: t("Account and email", "Hesap ve e-posta"),
      text: localMail()
        ? t(
            "This computer saves test emails locally. For verification, open the newest HTML file in .local/mail/links. For password resets, open the latest text file in .local/mail. Keep the site running and never share these files.",
            "Bu bilgisayar test iletilerini yerel olarak kaydeder. Doğrulama için .local/mail/links klasöründeki en yeni HTML dosyasını aç. Şifre sıfırlama bağlantısı .local/mail klasöründeki son metin dosyasındadır. Site açık kalsın ve dosyaları kimseyle paylaşma.",
          )
        : t(
            "Check your spam folder. Verification links expire in one hour. Request a fresh link with the email address used to sign up. During the closed beta, use your invited address.",
            "Spam klasörünü kontrol et. Doğrulama bağlantısı bir saat geçerli. Kaydolduğun adresle yeni bağlantı iste. Kapalı betada davet aldığın adresi kullan.",
          ),
      links: [
        ["/access?mode=resend", t("Resend verification", "Yeniden doğrula")],
        ["/access?mode=forgot", t("Reset password", "Şifre yenile")],
      ],
    },
    {
      key: "channels",
      Icon: Radio,
      title: t("Kick", "Kick"),
      text: t(
        "Save the channel you own in your profile. Connect the same account under Analytics. Only observed sessions are included. Time before connection and gaps while the server was offline may be missing. You cannot add broadcasts manually.",
        "Kendi kanal adresini profiline kaydet. Analiz bölümünden aynı hesabı bağla. Yalnızca gözlemlenen yayınlar sayılır. Bağlantı öncesinde veya sunucu kapalıyken yaptığın yayınlar görünmeyebilir. Elle yayın eklenemez.",
      ),
      links: [["/hub?tab=analytics", t("Analytics", "Analiz")]],
    },
    {
      key: "campaigns",
      Icon: BriefcaseBusiness,
      title: t("Campaigns and delivery", "Kampanyalar ve teslimat"),
      text: t(
        "Brands submit their business profile and campaign for review. Eligible creators can apply and negotiate in their workspace. Agree on deliverables before submitting evidence. Use the resolution center if the parties disagree. Payments and contracts are simulated.",
        "Markalar şirket profili ve kampanyayı incelemeye gönderir. Uygun yayıncılar panelden başvurup teklif görüşebilir. Kanıt göndermeden önce teslim şartlarını netleştir. Anlaşmazlıkta çözüm merkezini kullan. Ödemeler ve sözleşmeler test amaçlıdır.",
      ),
      links: [["/hub", t("Workspace", "Panelim")]],
    },
    {
      key: "privacy",
      Icon: ShieldCheck,
      title: t("Privacy and cookies", "Gizlilik ve çerezler"),
      text: t(
        "We store account, session, activity, profile, message, application and uploaded evidence data. The first visible workspace visit each UTC day is recorded for return metrics. Cookies remember sign-in, language and theme. Directory listing is optional and limited to adults. A listed profile can show your channel, images, country, schedule, packages, ratings and shared metrics. Campaign pages record daily views and clicks. Manage sessions, export your data or request deletion under Security.",
        "Hesap, oturum, işlem, profil, mesaj, başvuru ve yüklediğin kanıtlar saklanır. Geri dönüş ölçümü için her UTC gününde ilk görünür panel ziyareti kaydedilir. Çerezler giriş, dil ve tema tercihlerini hatırlar. Dizine yalnızca isteyen yetişkinler katılır. Açık profilde kanal, görsel, ülke, takvim, paket, değerlendirme ve paylaşılan ölçümler görünebilir. Kampanya sayfalarında günlük görüntüleme ve tıklama sayılır. Güvenlik bölümünde oturumlarını yönetebilir, verilerini indirebilir veya hesabının silinmesini isteyebilirsin.",
      ),
      links: [["/security", t("Account security", "Hesap güvenliği")]],
    },
    {
      key: "terms",
      Icon: ScrollText,
      title: t("Participation guidelines", "Katılım kuralları"),
      text: t(
        "Use your own channel and accurate business information. Keep private details out of public fields. Restricted products and false metrics are prohibited. Under-18 profiles stay private and cannot start deals. The beta does not accept commercial agreements or real payments.",
        "Kendi kanalını ve doğru şirket bilgilerini kullan. Özel bilgileri açık alanlara yazma. Kısıtlı ürün tanıtımı ve sahte ölçümler yasaktır. 18 yaş altındaki profiller gizli kalır ve anlaşma başlatamaz. Betada ticari anlaşma ve gerçek ödeme yapılamaz.",
      ),
      links: [],
    },
    {
      key: "contact-us",
      Icon: LifeBuoy,
      title: t("Contact support", "Destek ekibine ulaş"),
      text: logged
        ? t("Open a ticket", "Destek talebi oluştur")
        : t(
            "Sign in to open a private request in your workspace. Include the page and what went wrong. Keep passwords and verification codes private.",
            "Panelinden özel destek talebi oluşturmak için giriş yap. Hangi sayfada ne olduğunu yaz. Şifreni veya doğrulama kodunu paylaşma.",
          ),
      links: [
        logged
          ? ["/hub?tab=support", t("Support requests", "Destek talepleri")]
          : ["/access", t("Sign In", "Giriş Yap")],
        ...(process.env.CONTACT_EMAIL
          ? [["mailto:" + process.env.CONTACT_EMAIL, process.env.CONTACT_EMAIL]]
          : []),
      ],
    },
  ];
  return (
    <div className="wrap helpPage">
      <span className="eyebrow">StreamersPoint</span>
      <h1>{t("Help center", "Yardım merkezi")}</h1>
      <div className="helpGrid">
        <aside>
          <nav aria-label={t("Topics", "Konular")}>
            {topics.map(({ key, title, Icon }) => (
              <a key={key} href={"#" + key}>
                <Icon />
                {title}
              </a>
            ))}
          </nav>
        </aside>
        <div>
          {topics.map(({ key, title, text, links }) => (
            <section id={key} key={key}>
              <h2>{title}</h2>
              <p>{text}</p>
              <div className="row">
                {links.map(([href, label]) => (
                  <a key={href} href={href}>
                    {label}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
