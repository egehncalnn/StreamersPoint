# StreamersPoint

StreamersPoint connects Kick creators and brands. Explore sample campaigns, compare creators and try the offer workflow.

![StreamersPoint](docs/preview.jpg)

### [Open the interactive demo · Demoyu aç](https://egehncalnn.github.io/StreamersPoint/)

[Download the demo HTML](https://raw.githubusercontent.com/egehncalnn/StreamersPoint/main/docs/index.html) and open the saved HTML file in a browser. You can also download the repository ZIP and open **docs/index.html**. Switch between English and Turkish. The preview uses fictional data and does not register accounts or transfer funds.

### Run the full app locally

Use Node.js 26 and npm. From the project folder run

```sh
npm ci
npm run setup
npm run build
npm start
```

Open [localhost](http://127.0.0.1:3000). Local mode uses PGlite and generates a private configuration at first setup. Kick OAuth and external email require separate credentials. Payments are simulated. Keep all environment files and backups private. Run `npm test` for unit tests and `node scripts/preview.mjs` to rebuild the standalone demo.

### Türkçe

Kurulumsuz demo için ZIP dosyasını çıkarıp **docs/index.html** dosyasını açın. Tam uygulamayı çalıştırmak için Node.js 26 ile yukarıdaki komutları sırayla çalıştırın. [Sunucu kurulumu](SUNUCU.md) ayrı yapılandırma gerektirir.


## Kick beta 33

Açılış filmi Beta 25 sürümündeki Canvas 2D animasyonuna döndü. Güncel başlıklar ve kayıt bağlantıları korundu.

## Kick beta 32

İstek hız sınırları ve hassas işlem kontrolleri eklendi. Sunucuda finansal simülasyon varsayılan olarak kilitli. Kurulum ve acil durdurma adımları SUNUCU.md içinde.

## Kick beta 31

Analiz ve izinli yayıncı profilleri son 720 saatin tamamlanmış 8.640 beş dakikalık diliminde ölçüm kapsamını gösterir. Aynı dilimde birden fazla kayıt yalnızca bir kez sayılır. Bu oran yayın süresi veya izleyici güven puanı değildir. Sistem ekranında Kick görev durumu ve son sinyal bulunur. Harici izleme ve şifreli uzak yedek kurulumu SUNUCU.md içinde.

## Kick beta 30

Kick kanalını bağlayan yayıncılar Panel → Analiz altında 7, 30 ve 90 günlük özetlerini karşılaştırabilir. Dönemler bugünü içeren UTC takvim günleridir. Ortalama, izleyici sayısı alınabilmiş canlı ölçümlerin aritmetik ortalamasıdır. Zirve, kaydedilen en yüksek eşzamanlı izleyici sayısıdır. Yayın sayısı için Kick tarafından bildirilen farklı başlangıç zamanları kullanılır. Eski yayınlar içe aktarılmaz. Eksik aralıklar doldurulmaz.

Sunucu çalışırken beş dakikada bir ölçüm hedeflenir. Görev sırası on saniye aralıklarla kontrol edilir. Bir turda en çok on adet 50 kanallık grup alınır. API kısıtlamaları ve kesintiler gecikmeye neden olabilir. Kullanıcıların manuel izleyici verisi girmesi desteklenmez.

İzleyici sayısındaki ani, tekrarlı veya bir süre sabit kaldıktan sonra geri dönen olağandışı artışlar incelemeye gider. Sinyal tek başına bot kullanımını göstermez ve otomatik yaptırım oluşturmaz. Canlı izleyici sayısı beş dakikadan kısa değişimleri kaçırabilir.

## Kick beta 29

Yerel bilgisayarda gerçek e-posta göndermek için Baslat.cmd ile kurulum tamamlandıktan sonra Eposta-Kur.cmd dosyasını aç. Posta sağlayıcının SSL/TLS 465 SMTP sunucusunu, yetkili gönderen adresini, SMTP kullanıcı adını ve SMTP parolasını gir. Sağlayıcı uygulama parolası veriyorsa onu kullan. Sırlarını sohbette paylaşma.

Onay verdiğinde araç gönderen adresine bir deneme iletisi gönderir. SMTP sunucusu kabul ederse SMTP_URL ve MAIL_FROM değerleri .env.local dosyasına kaydedilir ve yerel site yeniden başlatılır. Bu dosya parola içerir, paylaşma. Deneme iletisinin gelen kutusuna ulaştığını ayrıca kontrol et.

Yeni kayıtlar için doğrulama ve giriş ekranındaki Şifremi unuttum işlemi aynı göndericiyi kullanır. Bağlantılar bir saat geçerlidir. Yerel site bağlantıları siteyi çalıştıran bilgisayarda açılır. Başka cihazlardan kullanım için SUNUCU.md yönergeleriyle herkese erişilebilir HTTPS adresini ve sunucunun kendi SMTP ayarlarını yapılandır. Yerel ayarlar sunucuya otomatik taşınmaz.

## Kick beta 28

Kayıt ekranında şifre uzunluğunu kontrol edebilir, doğrulama bağlantısını yeniden isterken e-posta adresini düzenleyebilirsin. Yayıncı profilinde Kick kullanıcı adı veya kanal adresi geçerli. Profili kaydettikten sonra Kick ile devam et düğmesinden kanal için okuma izni ver. Doğrulamadan sonra uygun hesaplar Analiz sayfasında başvurabilecekleri kampanyaların sayısını görebilir. Fırsatları keşfet bağlantısı bu ilanları filtreler. Uygun ilan yoksa açık kampanyaları inceleyebilirsin. Beta kampanyaları test amaçlıdır.

Açılış filmi Beta 26 sürümüne döndü. Beta 27 alt bilgisi korundu. Alt bilgide Hakkımızda, platform, destek, gizlilik ve kullanım bağlantıları yer alır. İletişim için oturum açan kullanıcılar paneldeki destek taleplerine, ziyaretçiler /help#contact-us bölümüne gider. CONTACT_EMAIL tanımlandığında adres de gösterilir.

## Kick beta 26

Bu sürümde eklenen üç boyutlu açılış, Beta 33 ile kaldırıldı.

## Kick beta 25

Marka panelindeki Kampanya planı, açık kampanyaları son tarihe göre sıralar. Yanıt bekleyen tek bir görüşme veya inceleme bekleyen tek bir teslim varsa ilgili kayda doğrudan gidebilirsin. Bütçe alanı test verilerini gösterir. Gerçek ödeme yapılmaz.

Kampanya kartlarında uyum puanını, başvuru koşullarını, ücreti ve kontenjanı birlikte inceleyebilirsin. Marka hesabıyla yayıncının medya kitinden favorilere ekleme ve çıkarma yapabilirsin. Yayıncı ölçüm paylaşımını kapattığında medya kitinde izleyici ölçümleri gösterilmez.

## Kick beta 24

Ana sayfadaki yayıncı ve marka seçimi aynı sayfadaki rehbere yansır. Panelde Ctrl+K veya ⌘K ile hızlı menüyü aç. Ok tuşlarıyla hedefi seç, Enter ile aç, Esc ile kapat. Telefonda alt çubuktaki Menü ile tüm bölümlere ulaşabilirsin. Bir mesaj dizisi açıkken üstteki arama simgesini kullan.

Keşifte hızlı filtreler ve sıralama hemen uygulanır. Metin araması için Ara, ayrıntılı filtreler için Uygula düğmesini kullan. Filtreleri temizle işlemi seçilen kampanyayı ve karşılaştırma listesini korur. Karşılaştırmayı kaldırmak için Seçimi kaldır düğmesini kullan.

## Kick beta 23

Üst menüden ve sayfanın altından Türkçe, İngilizce, Almanca, İspanyolca ve Portekizce seçilebilir. Seçim bu tarayıcıda saklanır. Dil değişiminde sayfa yeniden yüklenir. Önce açık taslakları kaydet. Panel açıldığında bildirim e-postaları için son dil tercihi hesaba kaydedilir. Kayıt, parola ve silme e-postalarında istek dili kullanılır. Türkçe ve İngilizce için iki dilli e-posta metinleri korunur. Kullanıcı içeriği, marka adları ve örnek ekran görüntüleri özgün dilinde kalır.

Üç ek dilde çeviriler çevrimdışı oluşturuldu ve belirli terimler elle düzenlendi. Üretim sunucusunda çeviri modeli gerekmez. Yeni metinlerde iki dildeki kaynak ifadeyi t çağrısına ve diğer üç karşılığı src/lib/messages.json dosyasına ekle. npm test kapsamındaki dil kontrolü eksik sabit anahtarları raporlar. Bu kontrol anlam ve dilbilgisi incelemesinin yerini tutmaz.

Kapalı beta dağıtım komutları [SUNUCU.md](SUNUCU.md) içindedir. Son şema geçişi 0015_mail_locale olarak adlandırılır.

## Kick beta 22

- Kampanya bütçe planı en az 1 USD tutarında ücret ve 1–500 yayıncı sınırını uygular. Marka profili onaylı markanın açık kampanyalarını uygun yayıncılara gösterir.
- Son 24 saat içinde doğrulaması güncellenmeyen kanalın rozeti ve doğrulamaya bağlı işlemleri yeni kontrole kadar durur. Yayın geçmişi elle eklenemez.
- Yayıncı panelindeki haftalık özet son yedi günü önceki yedi günle karşılaştırır. Ayarlarda sıkı kampanya eşleşmesi, isteğe bağlı portföy ve bildirim kategorileri bulunur. Portföy yalnızca uygun test işlerini gösterir.
- Yönetici için Sistem durumu ekranı her dakika yenilenir. Son günün kayıtlı hatalarını ve geciken Kick kontrollerini gösterir. Kesintileri sunucu dışından izlemek ayrıca gerekir.
- Desteklenen tarayıcıda Ayarlar üzerinden uygulama kurulabilir. Çevrimdışı kullanımda bağlantı uyarısı gösterilir. Servis çalışanı yalnızca bu sayfayı ve iki simgeyi saklar.
- Yerel kullanıma başlamak için Baslat.cmd, e-posta bağlantılarını yerelde açmak için Dogrulama.cmd kullanılır. Canlı sunucu kurulumu SUNUCU.md içinde anlatılır. Gerçek para hareketi yoktur.

## Bu sürümde kullanım

- Giriş filminde masaüstünden Stüdyo, Odak ve Yayıncı ağı bölümlerine geçilebilir. Hareket azaltma tercihinde film sabit kalır. Dar ekranlarda panelin altındaki kısayollar açık mesaj dizisini örtmemek için gizlenir.
- Yayıncı profilinde medya kiti renklerini ve sponsorluk paketlerini düzenle. Creator Passport için profilin listelenmesi, Kick eşleşmesi, medya kiti ve ölçüm paylaşımının açık olması gerekir. Sekiz haftalık grafikte son 56 günün her yedi günlük bölümünde en az üç izleyici ölçümü olan yayınlar sayılır. Hesaplamalar UTC kullanır. Kişisel panelde yayın saatleri seçilen saat dilimiyle gösterilir.
- Yükselenler son 14 günü önceki 14 günle karşılaştırır. İki dönemde de en az 3 gün ve 12 ölçüm, sıfırdan büyük taban, en az yüzde 20 ve 5 izleyici artışı gerekir. Güncel ortalamanın 500 altında olması gerekir. Bu değerler pilot için seçilmiş eşiklerdir.
- Trust Score için en az üç farklı doğrulanmış markanın puan vermesi gerekir. Sonuç, iadesiz ve geçerli test ödemelerine ait yıldızların ortalamasının 20 katıdır. Bu bir test göstergesidir. SP Score ise kanal etkinliği ve tamamlama verisini kullanır.
- Marka panelinde Favoriler bölümünden her yayıncıya 20 adede kadar koleksiyon etiketi eklenebilir. Koleksiyon adı ve karşılaştırılan kullanıcı adları sayfa adresinde görünebilir. Etiketlere kişisel bilgi veya gizli müşteri bilgisi yazma. Favoriyi kaldırmak o yayıncıya ait etiketleri siler. Bütçe ve Analiz ekranlarındaki planlayıcı hesaplamaları kaydetmez.
- Yönetici panelinde benzer şirket kaydı uyarısı incelemeye yardımcı olur. Alan adının veya kayıt referansının paylaşılması tek başına bir usulsüzlük kanıtı sayılmaz.
- Yatırımcı paneli yalnızca tam yetkili yöneticiye açıktır. Kayıt sayıları güncel davet listesindeki yönetici dışı hesaplardan gelir. İkinci hafta ölçümü kayıttan 7 gün sonra başlayıp 14. gün dolana kadar yeni oturum açan veya paneli görünür durumda olan hesapları sayar. Günlük görünürlük kaydı bu sürümle başlar. Liste değişirse geçmiş oranlar da değişebilir. Test hesaplarını gerçek pilot listesine eklemeyin.
- Yatırımcı sunumu Türkçe ve İngilizcedir. Örnek ürün ekranları izole test hesaplarından alınmıştır. Çevrimdışı kopyayı üretmek için proje klasöründe `npx --no-install tsx scripts/pitch.mts` çalıştırılır. Çıktı üst klasörde StreamersPoint-Investor.html olarak kaydedilir. Sunumda canlı yönetici verisi ve oturum bilgisi bulunmaz.
- Kurumsal sayfanın beş dil sürümü /company adresindedir. Ürün arayüzünde beş dil seçeneği vardır. Sosyal paylaşım görselleri /social?lang=tr ve /social?lang=en adreslerinde üretilir.
- İlk başlatmada 0015_mail_locale geçişi çalışır. Veri yedeği için Yedekle.cmd ve geri yükleme kontrolü için Yedek-Kontrol.cmd kullanılabilir.

# Kick beta

### Kanal doğrulama ve ölçüm

1. Yayıncı hesabında profil bağlantısını kendi Kick kanalının tam HTTPS adresi olarak kaydet. Analiz ekranında **Kanalı doğrula** düğmesine bas. Kick izin ekranında doğru hesapla devam et. Dolu profil fotoğrafı korunur. Fotoğraf boşsa Kick üzerinden alınması denenir.
2. İzni iptal ettiğinde veya sayfa zaman aşımına uğradığında Analiz ekranından işlemi yeniden başlat. Hesap eşleşmiyorsa kanal adresini ve Kick oturumunu incele. Hesap değiştireceksen önce Bağlantıyı yönet alanından eski bağlantıyı kes.
3. Başvurular, marka davetleri, karşı teklifler ve kabul için profille eşleşen bir Kick bağlantısı gerekir. Bağlantı kesilirse mevcut görüşmede yazışma ve ret işlemleri kullanılabilir. İsteğe bağlı ret açıklaması karşı tarafa sohbette görünür.
4. Yayın öncesinde siteyi başlat ve açık tut. Önceden yapılmış yayınlar içe aktarılmaz. Son 40 gözlenen yayın seçili dönemde gösterilir. UTC saatleriyle dört saatlik aralıkların ortalamaları ölçüm bazlıdır. En yüksek ortalama için en az iki aralıkta ayrı ayrı üç farklı gün ve altı ölçüm gerekir.
5. Markaların karşılaştırma ekranındaki aralık son 30 günün kanal ortalamalarına dayanır. Tekil erişim, garanti veya gelir tahmini değildir. Tekrar çalışılan yayıncı raporu yalnızca oturumdaki markanın teslimatı onaylanan kampanyalarını sayar.

### Test kapsamı

`npm run test:network` ayrı test veritabanında Kick izin adımını yerel sağlayıcı yanıtlarıyla sınar. `SP_GRAPH_TEST=1` ile tarayıcı senaryoları da çalışır. `node tests/kick-live.mjs` açık yerel site ve gerçek uygulama erişimiyle herkese açık kanal sorgusunu kontrol eder. Bir kullanıcının kişisel Kick izni yalnızca hesap sahibi tarafından verilebilir.


Bu sürümde yeni bağlantılar ve kampanyalar yalnızca Kick içindir. Ana sayfadaki Kick bağlantısından /kick ekranına geç. Kanal adı veya bağlantısıyla yapılan sorgu herkese açık son durumu gösterir. Sonuç en fazla 30 saniye önbellekte tutulur. Bu işlem profil bağlamaz veya geçmiş yayın üretmez. Sahiplik onayı için kendi yayıncı hesabında Analiz bölümünden Kick bağla düğmesini kullan. API kontrolü için node scripts/check-kick.mjs çalıştırılabilir.

# StreamersPoint · Yerel çalışma sürümü

## Panel ve keşif

- Panelde Ctrl+K veya arama simgesiyle hızlı menüyü aç. Yetkili olduğun ekranlarda ara. Bildirim zili okunmamış sayısını gösterir.
- Yayıncı ve marka hesabında Takvim bölümünde gün seç, önümüzdeki yedi günü veya kayıt türünü filtrele. Dışa aktar düğmesi listede görünen tarihleri ICS dosyasına kaydeder. Takvim uygulamasına aktarılan kopya tek seferliktir. Bir gün öncesine ayarlanmış hatırlatıcının çalışması takvim uygulamasına ve bildirim izinlerine bağlıdır. Anlaşma bitişi ayrı bir teslim tarihi tanımlamaz.
- Ayarlar altındaki panel saat dilimi mesaj ve bildirim saatlerini bu cihazda değiştirir. Kampanya takvimi ve ölçüm günleri UTC kullanır. Türkçe ve İngilizce arayüz desteği sürer.
- Keşfet ekranında canlı, doğrulanmış, müsait ve marka için favori filtrelerini birleştir. Üç profil seçebilirsin. Seçimler URL içindeki compare parametresine eklenir. Paylaşılan bağlantı kullanıcı adlarını içerir. Erişim her sayfada yeniden denetlenir. Engellenen, gizlenen veya duraklatılan profiller gösterilmez.
- Canlı etiketi son 10 dakikada aynı hesaba ait, başarılı ve paylaşım izni verilmiş ölçüm gerektirir. Sayfa açıldığında hesaplanır. Önceki dönem kartı bugünü hariç tutarak önceki ve son 7, 30, 90 veya 365 günü karşılaştırır. Eksik veride yüzde üretilmez.
- Profilde sektör tercihi belirtilmişse önerilerde ağırlığı 10 puandır. Türkçe ve İngilizce başta olmak üzere yaygın kategori, ülke ve dil adları eşleştirilir. Uygunluk koşulları aynı kalır.
- İş tamamlanıp test ödemesi kaydedildikten sonra taraflar Sözleşmeler bölümünde karşı tarafı bir kez puanlayabilir. Doğrulanmış markanın ortalaması en az üç farklı yayıncı puanladığında kampanya ayrıntısında görünür. İade ve iptal kayıtları dışarıda kalır. Puan test ortamında gerçek bir referans değildir.

## Açılış

Yerel doğrulama için Dogrulama.cmd son doğrulama sayfasını açar. Önce Baslat.cmd ile siteyi çalıştır. Gerçek sunucu kurulumu ve işletim adımları [SUNUCU.md](SUNUCU.md) içindedir. Sunucu-Kontrol.cmd ayrı sunucu ayarlarını denetler ve yerel siteyi değiştirmez.

Windows’ta ZIP'i çıkartıp Baslat.cmd dosyasını çalıştır. Node.js 26 ve npm ile sınandı. İlk açılışta bağımlılıkları kurar, veritabanını hazırlar ve derler. Sunucu arka planda çalışırken [ana sayfa](http://127.0.0.1:3000) ve [panel](http://127.0.0.1:3000/hub) kullanılabilir. Aynı klasörde eşzamanlı iki sunucu çalıştırma.

- Dil için EN veya TR, tema için güneş veya ay simgesini kullan.
- E-posta doğrulanmışsa doğrudan giriş yap. SMTP olmadan yeni hesap açarsan .local/mail/links altındaki en yeni HTML dosyasını tarayıcıda açıp doğrula. Şifre sıfırlama ve silme bağlantıları .local/mail klasöründe metin dosyasıdır. Adresleri ve dosyaları paylaşma.
- Rol profil kaydıyla sabitlenir. Açık dizine katılım isteğe bağlıdır. 18 yaş altındaki profiller gizlidir. Yerel ortamda gerçek kişisel veya ticari belge kullanma.
- Yayıncı profilini düzenlemek için Panelim → Profilim, tercihler için Ayarlar bölümüne git. Kick için Analiz sayfasını kullan. Sıralama ve istatistik paylaşımı kapalı başlar.
- Bir marka kampanyasını taslak kaydedebilir veya incelemeye gönderebilir. Yalnızca yönetici yayımlayabilir. Yayıncı seçimi doğrudan profil üzerinden veya kampanya başvurusundan yapılır.
- İki taraf Teklif ve mesajlar ekranından koşulları görüşür. Kabul edilen teklif test taslağına dönüşür. Görsel veya HTTPS bağlantısıyla kanıt sunulur. Marka teslimatı onaylayabilir ve yerel test ödemesi kaydedebilir. Para hareketi, e-imza ve resmî fatura yoktur.
- Marka kampanya kartında CSV ve yazdırma bulunur. PDF için tarayıcıda PDF olarak kaydet seçeneğini kullan.
- Ajans bir açık profilden davet gönderebilir. Yayıncı Ajanslar sayfasından izin verebilir veya geri çekebilir.

## Kapalı beta

Tam yetkili yönetici Panelim → Beta hazırlığı ekranında katılım sayılarını ve sekiz yapılandırma kontrolünü görebilir. Davet sayısı listedeki tekil adres sayısıdır. E-posta gönderildiği anlamına gelmez. Yönetici hesapları da davet ve doğrulama sayısına girer. Katılımcı profilleri yalnızca yayıncı, marka ve ajansları kapsar.

- Varsayılan yerel kullanımda liste boş ve kapalı erişim devre dışıdır.
- Yalnızca kayıtları sınırlamak için .env.local içinde SP_PILOT_EMAILS değerine virgülle ayrılmış adresleri yaz. Mevcut hesaplar ve açık içerikler etkilenmez.
- Kapalı erişim için önce yönetici dahil tüm katılımcı adreslerini ekle. SP_PRIVATE_BETA=1 ayarını ekleyip Yeniden-Baslat.cmd ile yeniden başlat. Bu modda liste boşsa hiçbir hesap panele giremez. Bu durumda listeyi düzeltip yeniden başlat.
- Kapalı modda davet ve doğrulanmış hesap olmadan dizin, medya kitleri, kampanya bağlantıları, etkileşim kayıtları ve panel kullanılamaz. Ana sayfa, yardım, giriş ve hesap işlemleri açık kalır. Liste dışına alınan hesap kendi verilerini indirebilir, güvenlik ayarlarını yönetebilir ve çıkış yapabilir. Listeden çıkarma var olan profil veya kampanyaları silmez.
- Yayin-Kontrol.cmd ile yapılandırmayı gözden geçir. Liste ve gizli bilgiler kaynak pakete girmez. Bu ekran gerçek servis bağlantılarını sınamaz.
- npm run test:mail, site derlendikten sonra ayrı veritabanında misafiri, davetli hesabı ve liste dışındaki eski hesabı sınar. Gerçek e-posta göndermez.

## Pilot sürüm

- Durum.cmd sunucu, veritabanı, yedek ve bağlantı ayarlarını gösterir. Kod veya yerel ayar değişikliğinden sonra Yeniden-Baslat.cmd kullan. Gerektiğinde yeniden derleme yapılır. Günlük .local/server.log içindedir.
- Yönetilen sunucu açılışta, çalışırken saatlik olarak ve normal kapanışta .local/backups altına veritabanı kopyası almayı dener. En yeni 48 kopya korunur. Daha eski kopyalar yedi günü geçince temizlenir. Günde bir kez ayrı bir veritabanına geri yükleme denenir. Yedekle.cmd ve Yedek-Kontrol.cmd işlemleri elle başlatır. Kontrol ana veriyi değiştirmeden yedi temel tablonun varlığını ve public şemasındaki tüm tabloların okunabildiğini sınar. Yerel yedekler şifrelenmez ve başka cihaza taşınmaz. .env.local ayrıca korunmalıdır.
- Analiz ekranında tarih aralığını seç. Yayın süresinde yalnızca aynı yayına ait, aralarında en çok 12 dakika bulunan ardışık canlı gözlemler sayılır. Bitiş, yayının artık görülmediği ilk ölçümle sınırlanır. Sunucu kapalıyken kaçırılan geçmiş elle tamamlanamaz.
- Yayıncı profiline takvim ve paket bilgilerini ekle. Açık profilin medya kitini bağlantıyla paylaş veya Yazdır / PDF üzerinden kaydet. Özel bilgileri paylaşmadan önce ziyaretçi görünümünü incele.
- Marka panelinde Analiz altından kampanya seç. Yayıncı karşılaştırmasını Excel veya CSV ile indir. Yazdırma ekranından PDF kaydedebilirsin. Bağlantı sayfası görüntülemeleri ve tıklamalar tekrarlanabilir. Bunları tekil izleyici veya satış sayısı olarak yorumlama.
- Mali işlemler test kayıtlarıdır. Tam iade için yetkili hesap ve gerekçe gerekir. Ödeme ve komisyon etkisini finans ekranından kontrol et. Gerçek tahsilat ve fatura yoktur.

## İşletim

Yerel PGlite tek süreç kullanır. Baslat.cmd ile açılan sunucuyu Durdur.cmd ile kapat. Sunucu kapalıyken .local/postgres klasörünün yedeğini ve .env.local dosyasını ayrı güvenli konumlarda tut. Geri yüklemeyi ayrı bir kopyada doğrula. Anahtarı değiştirmek mevcut şifrelenmiş kayıtları etkileyebilir. ZIP veritabanı ve sır içermez.

1. npm ci ve npm run setup ile kur. BETTER_AUTH_SECRET yerel geliştirmede üretilir. Harici PostgreSQL için DATABASE_URL ver. Geçişler migrations altındadır. İkinci geçiş elle yazılmış SQL içerir. Yeni şema geçişlerini incelerken bu tabloları koru.
2. npm run dev geliştirme içindir. npm run build ve npm start derlenmiş sürümü çalıştırır. Kod değişikliğinde yeniden derle.
3. npm test, npm run check, npm run build, npm run test:mail, npm run test:network ve npm run e2e kontrollerini sırayla çalıştır. Posta testi 3151 üzerinde geçici yerel posta kutusu kullanır. Edge testi port 3147, ağ testi port 3148 ve ayrı test dizinleri kullanır.
4. Yönetici için yeni bir e-posta hesabı doğrula. Profil oluşturmadan /security üzerinden 2FA aç. Sunucuyu durdur. npm run admin -- EMAIL --confirm komutunda EMAIL yerine adresi yaz. Rolü olmayan hesap yönetici olur ve yeniden giriş gerekir. Mevcut yayıncı, marka veya ajans hesapları yöneticiye çevrilmez.

## Dış servisler

.env.example değişken adlarını gösterir. Üretim için HTTPS kök adresini BETTER_AUTH_URL, uzun rastgele anahtarı BETTER_AUTH_SECRET, sunucu veritabanını DATABASE_URL, posta ayarlarını SMTP_URL ve MAIL_FROM ile tanımla. Sosyal giriş için Google ve Discord istemci çiftleri ve /api/auth/callback/google ile /api/auth/callback/discord gerekir. Kick bağlantısı için KICK_CLIENT_ID, KICK_CLIENT_SECRET ve /api/kick dönüş yolu kullanılır. Kick için channel:read istenir. Yetkilendirme başarılıysa ilk ölçüm alınır. Sunucu çalışırken doğrulanmış kanallar için beş dakikada bir ölçüm hedeflenir. API sınırı, kesinti veya yoğunluk ölçümleri geciktirebilir. Sağlayıcı bağlantısı gerçek anahtarlarla henüz sınanmadı.

Dockerfile ve GitHub Actions kontrolü eklendi. Bu makinada Docker ve uzak CI çalıştırılmadı. Konteyneri harici PostgreSQL ve sunucu sırlarıyla çalıştırmadan önce aynı imajda npm run setup ile geçişleri uygula. Yerel test ortamını internete açma. Yayın öncesi eksikler PLAN.md içinde.
## Yönetim yetkileri

npm run admin -- EMAIL --confirm moderator biçiminde son parametre olarak super, moderator, support, finance veya verification seçilebilir. Varsayılan super bütün yetkilere sahiptir. Moderator kampanyaları ve raporları, support şikâyet ve uyuşmazlıkları, verification doğrulama başvurularını, finance test ödemeleri ve komisyon oranlarını yönetir. Yetki atamasından önce 2FA zorunludur.


## Kick bağlantısı ve ölçüm notları

1. Sunucunun .env.local dosyasına KICK_CLIENT_ID ve KICK_CLIENT_SECRET sağlanmalı. İstemci sırrı sohbetlere, ZIP dosyasına veya tarayıcıya yazılmaz. Yerel dönüş adresi http://127.0.0.1:3000/api/kick olarak ayarlanır. Ortam değişikliğinden sonra sunucuyu yeniden başlat.
2. Profildeki ana kanal bağlantısı Kick olmalı. Panelim → Analiz → Kick bağla ile hesap sahibi izin verir. Farklı kanal reddedilir. Sunucuda kullanıcı erişim belirteci kalıcı olarak tutulmaz. Sonraki okumalar için sunucu kendi uygulama anahtarını kullanır.
3. Ölçüm aralığı yaklaşık beş dakikadır. Yayın kapalıyken günlük ortalamaya sıfır eklenmez. Zirve, gözlenen en yüksek eşzamanlı izleyici sayısıdır. Kısa yayınlar ve ölçümler arasındaki zirveler kaçırılabilir. Günler UTC üzerinden gruplanır. Veri olmayan günler boş görünür.
4. Analiz → Bağlantıyı yönet üzerinden toplama durdurulabilir. Eski ölçümler kalır. Profildeki ana kanal adresini değiştirmek kanal eşleşmesini ve önceki ölçümleri temizler.
5. Test için PowerShell ile $env:SP_GRAPH_TEST='1' ayarlayıp npm run test:network çalıştırılabilir. Örnek ölçümler geçici test veritabanına yazılır. Gerçek hesapla yapılan sağlayıcı testi bekleniyor.

Kaynaklar [Kick OAuth](https://docs.kick.com/getting-started/generating-tokens-oauth2-flow) ve [Kick Channels](https://docs.kick.com/apis/channels).


## Kick yayın ölçümleri
4. Sunucu açıkken yaklaşık beş dakikada bir canlı yayın kontrol edilir. Geçmiş yayınlar geriye dönük alınmaz. Doğrulama platform hesabı sahipliğini gösterir. Bot bulunmadığını garanti etmez.

## SP Score ve öneriler

Genel bakışta ve Analiz sayfasında ön puan görünür. Son 30 günün bağlı kanal ölçümleri kullanılır. Bir yayının sayılması için en az 3 canlı izleyici ölçümü gerekir. Puan için 3 ayrı UTC gününde en az 3 yayın, 12 ölçüm ve pozitif ortalama gerekir. Gün, yayının pencere içindeki ilk ölçüm günüdür.

- Düzen 20 ağırlık taşır. Sekiz farklı gün tam puandır.
- İstikrar 20 ağırlık taşır. Yayın ortalamalarının standart sapması genel ortalamaya bölünür. Bu oran 1’den çıkarılıp 100 ile çarpılır, negatif sonuçlar sıfıra çekilir.
- Hesap bağlantısı 10 ağırlık taşır. Kampanya geçmişi varsa tüm zamanlardaki tamamlanan işlerin tamamlanan ve süresi geçip hiç teslim edilmeyen işlere oranı 15 ağırlık taşır.
- Sohbet etkileşimi ve organik büyüme doğrulanamadığı için hesaba girmez. Kullanılan ağırlıklar 100’e ölçeklenir. Ön puan kimlik, gerçek izleyici veya teslimat garantisi vermez. Açık profilde ve Keşfet ekranında istatistik paylaşımı gerekir.

Kampanya uyumu ayrı hesaplanır. Platform 25, kategori 25, dil 15, ülke 10, müsaitlik 15 ve izleyici eşiği 10 ağırlık taşır. Varsa tercih edilen format 10, kitle etiketi 15, ücret tercihi 10, ön puan 15 (yalnız tamamlama oranı varsa 10) eklenir ve toplam 100’e ölçeklenir. Kitle ve ücret bilgileri profil tercihidir. İzleyici sayısını elle değiştirmez. Özel ölçümler markalara gösterilmez, iki tarafın gördüğü uyum farklı olabilir.

Yayıncı için son 100 kampanya kaydı arasından uygun ilk 3 açık fırsat, marka için kampanya başına en fazla 5 uygun doğrulanmış yayıncı gösterilir. Mevcut başvurular, engeller, ücret tercihinin altında kalan, bütçesi veya kontenjanı dolan kampanyalar önerilere girmez.

## İzleyici hareketleri

İncelemeler ekranındaki İzleyici hareketleri filtresi, yayıncıya kendi kayıtlarını, moderatör ve süper yöneticilere inceleme kuyruğunu gösterir. Markalar yayıncının inceleme dosyasını göremez. Yayıncı açık kayda bir açıklama ekleyebilir. İlk karara bir kez itiraz edebilir. İtiraz aynı dosyayı yeniden açar ve önceki kararı saklar.

Kick için aynı bağlı hesap ve aynı başlangıç zamanı olan yayının en fazla 32 canlı ölçümü kullanılır. 12 dakikadan uzun boşluk karşılaştırmayı sıfırlar. En az sekiz örnek gerekir. Son iki ölçümden önceki örneklerin medyanına göre hem en az beş katına çıkan hem en az 50 kişi artan değer inceleme başlatır. Art arda iki yüksek ölçüm veya aynı kanalda son 30 gün içindeki bir önceki olay, yüksek risk işareti oluşturur. Düşüş de açık dosyaya kaydedilir. Bunlar kalibre edilmemiş başlangıç eşikleridir. Kanal yönlendirmeleri ve öne çıkarılma da aynı örüntüyü üretebilir. Sayımlar, bot varlığını doğrulamaz. Chat ve takipçi olayları incelenmez. Sistem puan kesmez ve hesap kapatmaz.



## Ana sayfa ve haftalık aktivite

Ana sayfada yayıncı araması, platform seçimi ve kanal taslağı bulunur. Hesap açmadan önce girilen kanal, aynı sekmenin oturum depolamasında 30 dakika geçerli bir taslak olarak saklanır. Profil kaydı sırasında temizlenir. Mevcut kayıtların üzerine yazılmaz. Başlıklar Geist, metinler Geist ve Inter, arayüz simgeleri Lucide kullanır. Tüm yazı tipleri yerel olarak sunulur.

Yayıncı paneli ve analiz sayfası son 56 UTC gününü sekiz eşit döneme ayırır. Aynı başlangıca sahip bir yayın, bu aralıkta en az üç geçerli canlı izleyici ölçümü varsa ilk ölçümünün dönemine bir defa yazılır. Bir dönem içinde en az bir yayın, o dönemi aktif sayar. Seviyeler sayfa açıldığında veya yenilendiğinde hesaplanır.

| Seviye | Aktif dönem | SP ön puanı | Tamamlanan iş | Tamamlama oranı |
| --- | --- | --- | --- | --- |
| Yeni | 1 | — | — | — |
| Yükselen | 3 | 50 | — | — |
| Deneyimli | 5 | 65 | 1 | %70 |
| Profesyonel | 7 | 75 | 3 | %85 |
| Elit | 8 | 85 | 5 | %95 |

Bu başlangıç eşikleri src/lib/activity.ts içindedir. Hesap doğrulaması gerekir. Sohbet etkileşimi güvenilir olarak ölçülmediği için kullanılmaz. Profilin açık olması ve istatistik paylaşım izni, başkalarının seviyeyi görmesi için gereklidir. Ara verme sırasında profil ve öneriler gizlenir. Süre işlemeye devam eder. Döndüğünde güncel son 56 gün geçerlidir.

## Marka doğrulaması

Marka hesabında Panelim → Marka doğrulama ekranı şirket, iletişim, e-posta ve sicil referansını gösterir. Profil bilgilerini kontrol edip herkese açık bir HTTPS kaynağı, görev açıklamasını ve yetki beyanını gönderin. Kimlik belgesi veya özel bağlantı eklemeyin. Başvuru beklerken ikinci istek kabul edilmez.

Yetkili yönetici İncelemeler → Marka başvuruları ekranında kaynakları ve yetkiyi inceler. Onay için şirket kimliği ve temsil yetkisi kontrolleri ile onay kutusu birlikte seçilir. Düzeltme gerektiğinde onay işaretlenmeden gerekçe yazılır. Marka yeniden başvurabilir. Sistem şirket sicilini otomatik sorgulamaz. E-posta alan adı eşleşmesi tek başına rozet kazandırmaz. Profilde şirket adı, kullanıcı adı, ülke, faaliyet ülkeleri, site, iletişim, sektör veya sicil referansı değişirse rozet kaldırılır ve eski bekleyen başvuru kapanır. Bütçe ve hedef güncellemeleri rozeti etkilemez.

## Kampanya editörü

Panelim → Kampanya oluştur ile başlayın. Beş adımda kampanya, hedef kitle, bütçe ve takvim, teslimatlar ve önizleme bulunur. Yalnızca başlık girerek Taslağı kaydet seçilebilir. Taslaklar sunucuda saklanır. Otomatik kayıt yoktur. Kampanyalar ekranından devam edilebilir veya taslak silinebilir. Eski bir sekme daha güncel bir kaydın üzerine yazamaz.

Toplam bütçe tüm kontenjanları karşılamalıdır. Tutarlar USD cinsinden, en az 1 dolar ve en çok iki ondalık basamakla girilir. Başvuru tarihi UTC gününden önce olamaz. Hedef kitle, teslimatlar, raporlama ve koşullar gereklidir. İsteğe bağlı materyaller için herkese açık HTTPS adresi kullanın. Filtre bilinen kısıtlı içerik ifadelerini denetler. Nihai uygunluk kararı yetkili moderatöre aittir.

Doğrulama beklerken taslak ve inceleme başvurusu oluşturulabilir. Yayına açmak için aktif marka doğrulaması, geçerli son başvuru tarihi ve moderatör onayı gerekir. Düzeltme istenirse marka aynı kayıt üzerinden notları görür ve yeniden gönderir. Rozet kaldırılırsa yeni başvurular ve doğrudan teklifler durur. Eski sözleşmeler korunur. Bütçe ekranı test amaçlıdır ve gerçek ödeme yapmaz.

## Kampanya pazarı ve karşılaştırma

Yayıncı hesabında Panelim → Kampanya pazarı ekranında açık ilanlar ve önceki başvuru veya teklifler ayrı listelenir. Başvurabileceklerim filtresi platform, müsaitlik, izleyici şartı ve hesap durumunu dikkate alır. Dil, kategori, ülke ve ücret tercihleri eşleşmeyi etkiler. Uyum puanı bir kabul garantisi değildir. Kişisel sıralama geçmiş performansı ve ücret tercihini de hesaba katabilir.

Marka hesabında Panelim → Kampanyalar → Başvuruları karşılaştır ile aynı kampanyadan üç kişiye kadar seçim yapılır. Karşılaştırma güncel görünür profil bilgilerini kullanır. Paylaşılmayan izleyici sayısı sıfır olarak değerlendirilmez. Asgari izleyici şartı bulunan ilanlarda ölçüm paylaşılmadığında marka tarafında uyum puanı gösterilmez. Son teklif, tarafların ilettiği en son tutardır. Karar ve teklif işlemleri görüşme sayfasında yapılır.

## Görüşmeler ve bildirimler

Panelim → Teklif ve mesajlar ekranında her kampanya başvurusu kendi görüşmesini açar. Mesaj gönderimi için Enter, yeni satır için Shift + Enter kullanılır. Mesajla birlikte 2 MB sınırı içinde bir görsel eklenebilir. Geçmiş 100 mesajlık sayfalar halinde açılır. Okundu işareti, alıcının görünür sekmesinde mesaj ekranda gösterildiğinde kaydedilir. Bildirimi işaretlemek mesajı okundu yapmaz.

Son teklif, eski sürümler, tutar farkı ve yanıt sırası görüşmede yer alır. Kararlar ekranda görülen teklif sürümüne bağlıdır. Bütçe ve yanıt sırası sunucuda yeniden kontrol edilir. Kabul edilen anlaşma ve ödeme adımları test ortamındadır.

Panelim → Bildirimler ekranında kategoriye göre filtreleme, tekil ve toplu okundu işlemleri bulunur. Yeni görüşme bildirimleri ilgili konuşmaya bağlanır. Önceki sürümde oluşturulmuş bağlantısız kayıtlar Diğer bölümünde kalır.

Canlı yenileme için /api/pulse oturuma bağlı SSE bağlantısıyla yalnızca değişiklik sinyali gönderir. İçerik tekrar yetki denetimiyle yüklenir. Tek Node süreci için tasarlanmıştır. Çoklu sunucu kurulumunda ortak bir olay dağıtımı gerekir. Ters vekil sunucu kullanılıyorsa bu rota için yanıt tamponlaması kapalı olmalıdır. Bağlantı kesilirse açık panel yeniden bağlanana kadar beş saniyede bir güncellemeyi dener. Uygulama dışı cihaz bildirimi yoktur.

## Sözleşmeler, teslimatlar ve test ödemeleri

Bu sürüm bir simülasyondur. Kart bilgisi alınmaz. Gerçek para tutulmaz, tahsilat, transfer ve iade yapılmaz. Canlı ödeme sağlayıcısı bağlı değildir. Sözleşme görünümü hukuki inceleme gerektiren bir test kaydıdır. Yazdır / PDF tarayıcının yazdırma penceresini kullanır.

1. Teklif ve mesajlar ekranındaki son teklifin brüt tutarını, komisyonunu, netini ve koşullarını inceleyin. Kabul edilen sürümden sözleşme kaydı oluşturulur. Kabul, kampanya bütçesinden taahhüt oluşturur.
2. Marka, Sözleşmeler ekranında ilgili sözleşmeyi açar ve simülasyonda tutarı ayırır. Yayıncı teslimat raporu ve HTTPS bağlantısı veya görselle kanıt sunar.
3. Marka onay verir veya gerekçeli düzeltme ister. Önceki teslimatlar işlem geçmişinden incelenebilir. Teslimat onayından sonra marka ayrı bir onayla test ödemesi kaydeder. Ödenmemiş ve iptal edilmemiş sözleşmeler kampanya kapanışını engeller.
4. Ödeme kaydedilmeden önce her iki taraf itiraz açabilir. İtiraz ilgili sözleşmeyi durdurur. Çözüm merkezinde dosya ve açıklamalar iki tarafla ve yetkili inceleyicilerle paylaşılır. Yetkili inceleyici, teslimat için yüklenen görsele yalnızca açık itiraz sırasında erişebilir. Sohbet görselleri bu yetkiye dahil değildir.
5. Destek, moderasyon ve tam yetkili yöneticiler devam veya teslimatı düzeltme kararı verebilir. Teslimatı onaylama ve sözleşmeyi iptal ederek bütçeyi serbest bırakma kararları hem finans hem itiraz yetkisi gerektirir. Mevcut rol dağılımında bu iki yetki birlikte yalnızca tam yetkili yöneticide bulunur.

Finans yetkilisi Ayarlar bölümünde komisyonu baz puanla belirler. 100 baz puan %1 eder. Oran her yeni teklif sürümünde sabitlenir. Eski sözleşmelerin oranları korunur. Önceki sürümden gelen kabul edilmemiş tekliflere geçiş anındaki ayar uygulanır. Hesaplar USD senti ile yapılır. Kesirli sent komisyon hesabında aşağı yuvarlanır. Yayıncının neti brüt tutardan komisyon çıkarılarak hesaplanır. İptal edilen tutarlar toplamdan çıkarılır. İtirazdaki tutar ayrıca gösterilir.

Tekrar gönderimlere karşı her değişiklikte kayıt sürümü ve işlem sırası sunucuda denetlenir. İşlemler veritabanı kilidi ve işlem bütünlüğü ile korunur. Üretim öncesinde ödeme sağlayıcısı, sağlayıcının doğrulanmış olayları, mutabakat, kimlik kontrolleri, kayıt saklama ve hukuki inceleme ayrıca ele alınmalıdır.

## Yönetim merkezi

İlk tam yetkili hesap için yerel Windows sürümünde ayrı bir e-posta ile kayıt ol, e-postayı doğrula, profil oluşturmadan http://127.0.0.1:3000/security sayfasından iki aşamalı doğrulamayı etkinleştir. Yerel sunucu durduktan sonra proje klasöründeki Yonetici-Kur.cmd dosyasını çalıştır. Adresi ve ONAYLA ifadesini gir. Araç yerel kurulumda çalışır, oturumları kapatır ve başarılı olursa siteyi başlatır. Tekrar giriş yapıp /hub sayfasına git. Komut satırı seçeneği scripts/admin.ts ile aynı hesap şartlarını kullanır.

Tam yetkili yönetici Ekip yetkileri üzerinden uygun hesaplara görev verir, yetki değiştirir ve geri alır. Kendi yetkisini bu ekrandan değiştiremez. Değişiklikte ilgili hesabın oturumları kapatılır. Kişisel profili veya üyelik rolü olan hesaplar yöneticiliğe dönüştürülmez. Kullanıcı yönetiminde yeni sponsorlukları kısıtlama ve kısıtlamayı kaldırma, tam yetkiyle tüm oturumları sonlandırma bulunur. Mevcut sözleşmeler ve destek erişimi korunur.

- Moderatör kullanıcıları, kampanyaları, izleyici ölçümlerini, şikâyetleri, itirazları ve desteği inceler. Kampanya durdurma sadece yeni iş birliklerini durdurur.
- Marka doğrulama görevlisi başvuruları inceler ve gerekçeli yeniden doğrulama isteyebilir.
- Destek görevlisi talepleri, şikâyetleri ve itirazları ele alır. Kullanıcılar yalnızca kendi taleplerini görür.
- Finans görevlisi komisyon oranını ve simülasyon gelirlerini yönetir. Gelir hesabı tamamlanan test ödemelerine dayanır.
- Tam yetki tüm bölümlere, yönetim kayıtlarına ve ekip yönetimine erişim sağlar.

Yayıncı denetiminde açık incelemeler ile son 30 gündeki hareketler görünür. Ölçüm sinyalleri otomatik ceza oluşturmaz. Kanal bağlantısı, açıklama ve ölçüm grafiği birlikte incelenir. Açık dosyalar ve geçmiş kararlar İncelemeler bölümündedir. Yerel test veritabanı ve gizli ortam dosyaları kaynak arşivine dahil edilmez.

Yeni kaynak paketi için PowerShell 7.4 veya üstü ile scripts/package.ps1 çalıştır. Betik mevcut ortam anahtarlarını denetler ve paket dosyalarını kaynakla karşılaştırır. Var olan paketin üzerine yazmaz.

## Ana sayfa filmi

Kaydırarak veya sol alttaki oynatma düğmesiyle açılış sahnesini izle. Girişi geç bağlantısı doğrudan arama bölümüne götürür. Hareket azaltma tercihi etkinse ilk kare gösterilir ve uzun geçiş kaldırılır. Portreler ve amblemler temsili çizimlerdir. Sahne çizimi src/app/scene.ts içinde, etkileşim ve yerleşim src/app/film.tsx ile film.css içindedir. Yerel site açıkken node tests/film-preview.mjs komutu Edge üzerinden farklı ekranları ve kontrolleri sınar.

