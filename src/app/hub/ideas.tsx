import { prefs as requestLocale } from "@/lib/locale";
import { initial, allowed } from "@/lib/launch";
export function ideas(
  d: Record<string, string>,
  t: (a: string, b: string) => string,
) {
  const options = [
    [
      "Product",
      t("Live walkthrough", "Canlı ürün tanıtımı"),
      t(
        "Show one use case and answer questions on stream.",
        "Yayında bir kullanım örneği göster ve izleyici sorularını yanıtla.",
      ),
      t(
        "Submit a timestamped clip and a summary of questions.",
        "Zaman damgalı bir klip ve soruların özetini paylaş.",
      ),
    ],
    [
      "Chat",
      t("Community Q&A", "Topluluk buluşması"),
      t(
        "Host a live discussion around a topic agreed with the brand.",
        "Markayla belirlenen konuda canlı soru cevap oturumu düzenle.",
      ),
      t(
        "Share the session link, timestamps and recurring themes without personal details.",
        "Oturum bağlantısını, zaman aralığını ve öne çıkan konuları kişisel veri eklemeden paylaş.",
      ),
    ],
    [
      "Logo",
      t("Sponsored segment", "Sponsorlu yayın bölümü"),
      t(
        "Display the approved logo during one agreed segment.",
        "Kararlaştırılan yayın bölümünde onaylanan logoyu göster.",
      ),
      t(
        "Provide a clip with the start and end of the placement.",
        "Logonun göründüğü bölümün başlangıç ve bitişini gösteren klip paylaş.",
      ),
    ],
  ];
  const first =
    (
      { technology: 0, gaming: 0, sports: 2, arts: 2, education: 1 } as Record<
        string,
        number
      >
    )[d.industry] ?? 1;
  const safe = (v: string) => (v && allowed(v) ? v : "");
  return [options[first], options[(first + 1) % 3]].map(
    ([format, title, task, reporting]) => ({
      ...initial,
      title,
      format,
      platform: "Kick",
      goal: safe(d.goals),
      audience: safe(d.audience),
      deliverables:
        t("Clearly disclose the sponsorship. ", "Sponsorluğu açıkça belirt. ") +
        task,
      reporting,
    }),
  );
}
export async function Ideas({
  tr,
  details,
}: {
  tr: boolean;
  details: Record<string, string>;
}) {
  const spText = (await requestLocale()).t;
  return (
    <section className="ideas16" id="ideas">
      <h3>
        {spText("Ideas for your brand", "Markana uygun kampanya fikirleri")}
      </h3>
      <p>
        {spText(
          "Selected by sector. Your profile supplies the goal and audience. You set dates, terms and budget.",
          "Sektörüne göre seçildi. Hedef ve kitle profilinden gelir. Tarihler, koşullar ve bütçe sana ait.",
        )}
      </p>
      <div>
        {ideas(details, spText).map((v) => (
          <a key={v.format} href={"/hub?tab=create&idea=" + v.format}>
            <strong>{v.title} ↗</strong>
            <span>{v.deliverables}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
