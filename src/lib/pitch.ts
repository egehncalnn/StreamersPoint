export function pitch(tr: boolean) {
  const slides = tr
    ? [
        [
          "StreamersPoint",
          "Kick yayıncıları ve markalar için sponsorluk platformu",
        ],
        [
          "Kanal seçimi",
          "Tek bir ekran görüntüsü, yayının ne kadar düzenli olduğunu göstermez. Markanın yayın saatlerini, izleyici ortalamasını ve teklif koşullarını birlikte değerlendirmesi gerekir.",
        ],
        [
          "Yayıncı neyi paylaşır?",
          "Yayıncı Kick hesabını doğrular ve hangi ölçümleri paylaşacağını belirler. Marka, sekiz haftalık yayın düzenini medya kitinden inceleyebilir.",
        ],
        [
          "Kampanya süreci",
          "Marka aynı kampanya için üç yayıncıyı yan yana karşılaştırabilir. Taraflar ücret ve kapsamda anlaşınca yayıncı teslimat kanıtını ekler. Marka sonucu kampanya raporunda görür.",
        ],
        [
          "Gelir modeli",
          "Tamamlanan iş birliklerinden komisyon almayı planlıyoruz. İşlem başına maliyeti ve destek yükünü ölçerek hangi hacimde sabit giderleri karşılayabileceğimizi sınayacağız. Beta sürümünde para transferi yok.",
        ],
        [
          "Kapalı pilotta neyi ölçeceğiz?",
          "Önce yayıncıların kanallarını bağlayıp bağlamadığını ve markaların hangi kampanyalarda teslimat onayladığını izleyeceğiz. Birden fazla kampanyada teslimat onaylayan markaları ayrıca sayacağız.",
        ],
        [
          "İlk ortaklıklar",
          "Pilot için düzenli Kick yayıncıları ve küçük bir kampanya deneyebilecek marka ekipleriyle tanışmak istiyoruz. Görüşmelerde teklifin kabulünü veya reddini hangi bilgilerin etkilediğini araştıracağız.",
        ],
      ]
    : [
        ["StreamersPoint", "Sponsorships for Kick creators and brands"],
        [
          "Which stream fits a campaign?",
          "One screenshot cannot show a streaming schedule. Brands need to compare audience averages and availability alongside the proposed terms.",
        ],
        [
          "Creators choose what to share",
          "Creators verify their Kick channel and choose whether to publish measurements. A media kit can show eight weeks of streaming activity.",
        ],
        [
          "How a campaign works",
          "Brands can compare three creators for one campaign. Once both sides agree on scope and fees, the creator submits proof of delivery. The brand can review outcomes in the campaign report.",
        ],
        [
          "Revenue model",
          "We plan to charge a fee on completed partnerships. We will measure support and transaction costs to estimate how many deals would cover fixed expenses. The beta moves no money.",
        ],
        [
          "What the pilot will measure",
          "We will track channel connections and campaigns with approved deliveries. Repeat campaigns will help us assess whether brands keep using the product.",
        ],
        [
          "Pilot partners",
          "We welcome introductions to regular Kick creators and brand teams interested in a small campaign. Interviews will explore which information drives offer decisions.",
        ],
      ];
  return slides;
}
