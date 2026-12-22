import { AudienceChoice } from "./audience";
import { Film } from "./film";
import { Finder } from "./finder";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { prefs } from "@/lib/locale";
import { current } from "@/lib/auth";
import { Platforms } from "./ui";
import { Guide } from "./guide";
export default async function Home() {
  const { t, tr } = await prefs(),
    signed = await current();
  return (
    <AudienceChoice>
      <div className="front">
        <Film tr={tr} signed={!!signed} />
        <section className="stage" id="explore" tabIndex={-1}>
          <div className="wrap mast">
            <div className="lead">
              <Platforms />
              <h2 className="exploreTitle">
                {t("Find your", "Markana uygun")}
                <br />
                <span>{t("next creator.", "yayıncıyı bul.")}</span>
              </h2>
              <p>
                {t(
                  "Find Kick streamers by language and content. Compare the audience data creators choose to share.",
                  "Kick yayıncılarını dile ve içeriğe göre ara. Yayıncıların paylaşmayı seçtiği izleyici ölçümlerini karşılaştır.",
                )}
              </p>
              <div className="row">
                <a
                  className="btn primary"
                  href={signed ? "/hub" : "/access?mode=register&role=brand"}
                >
                  {signed
                    ? t("Workspace", "Panelim")
                    : t("Join as a brand", "Marka olarak katıl")}
                  <ArrowRight />
                </a>
                <a className="plain" href="/marketplace">
                  {t("Find Creators", "Yayıncı bul")}
                  <ArrowUpRight />
                </a>
              </div>
            </div>
            <div className="instrument">
              <Finder tr={tr} signed={!!signed} />
            </div>
          </div>
        </section>
        <Guide tr={tr} signed={!!signed} />
        <section id="about" className="wrap endpaper">
          <h2>{t("About StreamersPoint", "StreamersPoint hakkında")}</h2>
          <p>
            {t(
              "Channel size is only one part of a partnership. StreamersPoint helps brands find creators by topic, language and availability, alongside measurements from connected channels.",
              "Markalar yayıncıları içerik, dil ve müsaitliğe göre keşfeder. Yayıncılar bağlı kanallarından alınan ölçümleri paylaşmayı seçebilir.",
            )}
          </p>
          <details>
            <summary>
              {t("What does a match score mean?", "Uyum puanı ne anlatıyor?")}
            </summary>
            <p>
              {t(
                "The score compares a brief with a creator’s profile. Platform, availability and any minimum viewer threshold determine eligibility. A high score cannot guarantee sales.",
                "Puan, kampanya koşullarıyla yayıncı profilini karşılaştırır. Platform, müsaitlik ve varsa izleyici eşiği uygunluğu belirler. Yüksek puan satış garantisi vermez.",
              )}
            </p>
            <a className="btn" href="/demo">
              {t("Test the criteria", "Kriterleri dene")} <ArrowRight />
            </a>
          </details>
        </section>
        <section className="wrap answers">
          <h2>{t("Questions", "Sık sorulanlar")}</h2>
          <div>
            {[
              [
                t("How do I verify my channel?", "Kanalımı nasıl doğrularım?"),
                t(
                  "Save the address of your main channel in your profile. Open Analytics and authorize the same account on Kick. If the connection is unavailable, setup is still pending on the server.",
                  "Ana kanal adresini profiline kaydet. Analiz bölümünden aynı Kick hesabına izin ver. Bağlantı seçeneği görünmüyorsa sunucuda kurulum gerekebilir.",
                ),
              ],
              [
                t("Is there a minimum audience?", "Kaç izleyicim olmalı?"),
                t(
                  "Each brand chooses whether to set a minimum. Look at the average viewer requirement on the campaign before applying.",
                  "Asgari izleyici sayısını marka belirler. Başvurmadan önce kampanyadaki ortalama izleyici şartını inceleyebilirsin.",
                ),
              ],
              [
                t(
                  "Who can see my statistics?",
                  "İstatistiklerimi kimler görebilir?",
                ),
                t(
                  "You control profile visibility and metric sharing separately. Taking a break hides your profile from the directory.",
                  "Profil görünürlüğünü ve ölçüm paylaşımını ayrı ayrı yönetebilirsin. Ayarlardan ara verdiğinde profilin keşfet listesinden gizlenir.",
                ),
              ],
              [
                t("How are payments handled?", "Ödemeler nasıl yapılıyor?"),
                t(
                  "The current version records test payments only. No funds are transferred.",
                  "Bu sürümde yalnızca test ödemeleri kaydedilir. Para transferi yapılmaz.",
                ),
              ],
            ].map(([title, body]) => (
              <details key={title}>
                <summary>{title}</summary>
                <p>{body}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </AudienceChoice>
  );
}
