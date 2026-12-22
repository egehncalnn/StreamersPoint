import { prefs as requestLocale } from "@/lib/locale";
import {
  ArrowUpRight,
  CircleCheck,
  Circle,
  AudioLines,
  ScanLine,
} from "lucide-react";
import type { Campaign, Deal } from "./queries";
import type { Rating } from "@/lib/ratings";
export async function Focus({
  tr,
  id,
  sampled,
  brand,
  verified,
  pending,
  details,
  paused,
  rating,
  cs,
  ds,
  limited,
  top,
}: {
  tr: boolean;
  sampled: boolean;
  id: string;
  brand: boolean;
  verified: boolean;
  pending: boolean;
  details: Record<string, string>;
  paused: boolean;
  rating?: Rating;
  cs: Campaign[];
  ds: Deal[];
  limited: boolean;
  top?: Campaign;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const date = (value: string) =>
    new Date(value + "T00:00:00Z")
      .toLocaleDateString(spText.lang === "en" ? "en-US" : spText.lang, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
      .replaceAll(" ", "\u00a0");
  const active = cs
    .filter((c) => c.open && c.brand === id)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
  const waiting = ds.find(
    (d) => d.turn === id && ["applied", "offered", "changes"].includes(d.state),
  );
  const privacy = !brand && (paused || details.age !== "adult");
  const steps: [string, boolean, string][] = brand
    ? [
        [
          t("Verify company", "Markayı doğrula"),
          verified,
          "/hub?tab=verification",
        ],
        [
          t("Publish brief", "Kampanya yayımla"),
          cs.some(
            (c) =>
              c.brand === id &&
              ["published", "recruiting", "active", "completed"].includes(
                c.state,
              ),
          ),
          "/hub?tab=campaigns",
        ],
        [t("First contact", "İlk görüşme"), !!ds.length, "/hub?tab=campaigns"],
        [
          t("First agreement", "İlk anlaşma"),
          ds.some((d) => !!d.accepted),
          "/hub?tab=contracts",
        ],
      ]
    : [
        [
          t("Connect channel", "Kanal bağla"),
          !!rating?.active,
          "/hub?tab=analytics",
        ],
        [t("Live sample", "Canlı ölçüm"), sampled, "/hub?tab=analytics"],
        [t("First contact", "İlk görüşme"), !!ds.length, "/hub?tab=campaigns"],
        [
          t("First agreement", "İlk anlaşma"),
          ds.some((d) => !!d.accepted),
          "/hub?tab=contracts",
        ],
      ];
  const action = (): [string, string, string, string] => {
    if (limited)
      return [
        t("Account under review", "Hesap incelemede"),
        t(
          "Existing agreements and support remain available.",
          "Mevcut sözleşmelerine ve desteğe erişebilirsin.",
        ),
        t("Contact support", "Destek al"),
        "/hub?tab=support",
      ];
    if (privacy)
      return [
        paused
          ? t("Discovery paused", "Keşfe ara verdin")
          : t("Private workspace", "Gizli profil"),
        paused
          ? t(
              "Your listing is hidden. Manage visibility in settings.",
              "Profilin keşfette görünmüyor. Tercihlerini ayarlardan yönetebilirsin.",
            )
          : t(
              "Your profile stays private. Sponsorships require eligibility review.",
              "Profilin gizli kalır. Sponsorluklar için uygunluk incelemesi gerekir.",
            ),
        t("Privacy details", "Gizlilik bilgileri"),
        paused ? "/hub?tab=settings" : "/help#privacy",
      ];
    if (waiting)
      return [
        t("Your reply is next", "Yanıt sırası sende"),
        waiting.title,
        t("Review conversation", "Görüşmeyi aç"),
        "/hub?tab=deals&deal=" + waiting.id,
      ];
    if (brand) {
      if (!verified)
        return [
          pending
            ? t("Review in progress", "Başvurun inceleniyor")
            : t("Verify your brand", "Markanı doğrula"),
          pending
            ? t(
                "Prepare a draft while waiting. Publishing requires approval.",
                "Onayı beklerken kampanyanı taslak olarak hazırlayabilirsin.",
              )
            : t(
                "Confirm your business details before publishing a campaign.",
                "Kampanyanı yayımlamadan önce kurumsal bilgilerini doğrula.",
              ),
          pending
            ? t("Prepare a draft", "Taslak hazırla")
            : t("Review details", "Bilgileri incele"),
          pending ? "/hub?tab=create" : "/hub?tab=verification",
        ];
      if (active)
        return [
          active.title,
          t(
            "Compare creators against your brief before the deadline on ",
            "Yayıncıları karşılaştır. Son başvuru · ",
          ) + date(active.deadline),
          t("Compare creators", "Yayıncıları karşılaştır"),
          "/marketplace?brief=" + active.id,
        ];
      if (cs.some((c) => ["review", "draft"].includes(c.state)))
        return [
          t("Review your brief", "Kampanyanın durumunu incele"),
          t(
            "Check revisions and publication status.",
            "Düzeltme isteklerini ve yayın durumunu kontrol et.",
          ),
          t("View campaigns", "Kampanyalara git"),
          "/hub?tab=campaigns",
        ];
      return [
        t("Plan your next live promotion", "Yeni bir yayın planla"),
        t(
          "Start with a campaign idea based on your company profile. You choose the dates, fees and terms.",
          "Şirket profiline uygun bir öneriyle başla. Tarihleri, ücreti ve koşulları sen belirle.",
        ),
        t("See suggestions", "Önerileri gör"),
        "#ideas",
      ];
    }
    if (!rating?.active)
      return [
        t("Connect your channel", "Kanalını bağla"),
        t(
          "Verify the main channel in your profile. Live measurements start after you connect.",
          "Profilindeki ana kanalı doğrula. Canlı ölçümler bağlantıdan sonra başlar.",
        ),
        t("View connections", "Bağlantıları aç"),
        "/hub?tab=analytics",
      ];
    if (details.available !== "yes")
      return [
        t("Your availability is off", "Şu an müsait görünmüyorsun"),
        t(
          "You decide when to accept new work.",
          "Yeni iş birliklerine ne zaman açılacağını sen belirle.",
        ),
        t("Review profile", "Profili incele"),
        "/onboarding",
      ];
    if (top)
      return [
        top.title,
        top.name + " · " + t("Apply by ", "Son başvuru ") + date(top.deadline),
        t("Review match", "Eşleşmeyi incele"),
        "/hub?tab=campaigns#campaign-" + top.id,
      ];
    const tips = [
      !details.schedule &&
        t(
          "Add your usual streaming hours and time zone.",
          "Yayın saatlerini ve saat dilimini ekle.",
        ),
      !details.formats &&
        t(
          "List the sponsorship formats you offer.",
          "Sunduğun sponsorluk türlerini belirt.",
        ),
      !details.audienceTags &&
        t(
          "Describe your audience with a few relevant tags.",
          "Kitleni birkaç ilgi alanıyla tanımla.",
        ),
    ].filter(Boolean);
    return tips.length
      ? [
          t("Improve your media kit", "Medya kitini geliştir"),
          tips.join(" "),
          t("Edit profile", "Profili düzenle"),
          "/onboarding",
        ]
      : [
          t("Review your reach", "Yayınlarını incele"),
          t(
            "Compare viewer averages and check for gaps in recent streams.",
            "Yayın ortalamalarını karşılaştır ve eksik ölçümleri incele.",
          ),
          t("Open analytics", "Analizi aç"),
          "/hub?tab=analytics",
        ];
  };
  const [title, copy, label, url] = action();
  return (
    <section className="focus16">
      <div className="focusText">
        <small>
          {brand ? <ScanLine /> : <AudioLines />}
          {t("Next step", "Sıradaki adım")}
        </small>
        <h2>{title}</h2>
        <p>{copy}</p>
        <a href={url} className="btn primary">
          {label}
          <ArrowUpRight />
        </a>
      </div>
      {!privacy && !limited && (
        <div className="steps16">
          <b>
            {t("Milestones", "İlerleme")}{" "}
            <span>
              {steps.filter((x) => x[1]).length} / {steps.length}
            </span>
          </b>
          {steps.map(([step, done, href]) => (
            <a key={step} href={href} data-done={done}>
              {done ? <CircleCheck /> : <Circle />}
              <span>{step}</span>
              <ArrowUpRight />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
