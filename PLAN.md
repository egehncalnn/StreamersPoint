# StreamersPoint · Uygulama durumu

Bu paket yerel test ve geliştirme içindir. Genel kullanıma açılmadı. Önceki HTML uygulaması ayrı tutuldu. Örnek içerikler ana veritabanına taşınmadı.

## Pilot çalışmasının durumu

Sunucu paketi ve doğrulama adımları [SUNUCU.md](SUNUCU.md) içinde. Docker Compose, HTTPS, PostgreSQL ve yedekleme yapılandırması hazırlandı. Gerçek dış servislerle kurulum doğrulanmadı.

| Sıra | Yerelde sınanan | Dış ortamda kalan |
|---|---|---|
| 1 | Yönetilen başlatma, durdurma, yeniden açma, yedek alma ve geri yükleme kontrolü | Ayrı yönetici hesabı ve iki aşamalı doğrulamayla ilk yetkilendirme |
| 2 | Davet kısıtı, yerel SMTP, yeniden gönderme, doğrulama ve giriş | Gerçek posta teslimi ve HTTPS bağlantı testi |
| 3 | Yayın oturumları, gözlem aralıkları, eksik ölçüm göstergeleri, medya kiti ve kampanya raporları | Beta yalnızca Kick kullanır. Kanal sorgusu yerelde çalışıyor. Gerçek hesap izni ve canlı yayın döngüsü doğrulanmalı |
| 4 | Yayın kontrolü, hesap yetkileri, gizlilik ve yerel geri yükleme | Ayrı sunucu, alan adı, PostgreSQL geçişi ve kurtarma, bağımsız güvenlik ve mevzuat incelemesi |
| 5 | Test hesaplarıyla kampanyadan teslimata, rapora ve değerlendirmeye kadar akış | Davetli pilot, geri bildirim ve pilot sonuçlarının değerlendirilmesi |
| 6 | Ödeme simülasyonu, komisyon, uyuşmazlık, tam iade, çift işlem önleme ve mutabakat | Sağlayıcı ortamı, fatura ve sözleşme incelemesi. Ücretli abonelik ve ajans planları pilot sonrası |

## Yerel kapalı beta provası

Ayrı veritabanında 10 yayıncı ve 3 marka için örnek hesaplarla yapılan prova gerçek dış katılımcı testini kapsamaz. Ana veritabanına örnek profil veya yayın verisi eklenmez. Sunucu çalıştırılmadan önce npm run build tamamlanmış olmalıdır. Edge yüklü Windows ortamında proje klasöründe aşağıdaki testler kullanılabilir.

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run test:mail
npm.cmd run e2e
$env:SP_GRAPH_TEST='1'
npm.cmd run test:network
node_modules/.bin/tsx.cmd tests/pilot-run.ts
```

- Kayıt ve erişim provası davetli, liste dışı ve ziyaretçi deneyimlerini kapsar. Gerçek SMTP ve harici sağlayıcı testleri bekliyor.
- Keşif provası, gizlilik izni, bağlantısı değişen hesap, güncelliğini kaybeden ölçüm, bağlantı hatası, son ölçümü çevrimdışı olan yayıncı ve karşılıklı engel kurallarını sınar.
- Üç marka için takvim görünürlüğü, dışa aktarılan dosya, hatırlatma ve öneri sıralaması kontrol edilir. Uygulama testleri gerçek kullanıcı davranışından geri bildirim vermez.
- Önceki ZIP kopyalarında saptanan Kick anahtarı yenilenmeden gerçek bağlantı testi yapılmamalı. Sunucu ayarları yerel dosyadan bağımsızdır. Gerçek davetler gönderilmedi.

## Kapalı pilot uygulaması

1. Ayrı bir test ortamında HTTPS adresi, veritabanı, posta, iletişim ve sağlayıcı bilgilerini yapılandır. SP_PILOT_EMAILS alanına izin verilen adresleri virgülle ayırarak yaz. Yönetici adreslerini de ekle ve SP_PRIVATE_BETA=1 ayarını etkinleştir. Kapalı modda boş liste panel erişimini durdurur. Liste tek başına yalnızca yeni kayıtları sınırlar.
2. Yayin-Kontrol.cmd ile eksik ayarları denetle. Gerçek posta kutusunda kayıt, bağlantı, yeniden gönderme ve parola yenilemeyi doğrula. Yalıtılmış PostgreSQL ortamında yedekten geri dönüşü dene. Yaş, gizlilik, saklama, hesap silme ve sözleşme incelemesi tamamlanana kadar dış erişimi kapalı tut.
3. Önerilen ilk grup 10 uygun yayıncı ve 3 doğrulanmış markadır. Kick için yayın başlangıcını, kesintiyi, yeniden bağlanmayı ve kapanışı gerçek yayınla karşılaştır. İsteğe bağlı paylaşımı kapatıp ziyaretçinin gördüklerini denetle.
4. Markalar örnek kampanya oluştursun. Başvuru, karşı teklif, teslimat, düzeltme ve itirazı test kayıtlarıyla dene. Kabul edilen başvuru oranını, ilk yanıt süresini, ölçüm kesintilerini ve destek taleplerini kaydet. Erişim hatası veya kayıt tutarsızlığında pilotu durdur.
5. Kişisel verileri kaldır, geri bildirimleri sırala. Gerçek para işlemleri ayrı onay ve sağlayıcı doğrulamasına kadar kapalı kalır.

## Mimari

Tek Next.js sunucusu, React, strict TypeScript ve Zod. Better Auth oturumları, parola sıfırlamayı, TOTP ve kurtarma kodlarını yönetir. Drizzle ORM, parametreli SQL ve UTC zaman damgaları kullanılır. Yerelde PGlite, uzak ortam için PostgreSQL bağlantı seçeneği bulunur. Finansal kayıtlarda tutarlar tam sayı sent, komisyon baz puan olarak saklanır.

- src/app/access, onboarding, workspace ve security hesap ve profil işlemleridir.
- src/app/marketplace ve creator/[handle] izinli dizin ve profil sayfalarıdır.
- src/app/hub içinde role bağlı menüler, kampanyalar, teklif geçmişi, sözleşme taslakları, analizler, inceleme ve bütçe bölümleri bulunur.
- src/app/api/network işlemleri sunucuda denetler. Başvuru başına tek teklif zinciri, kabulde satır kilidi, kontenjan ve bakiye kontrolü, işlem kaydı ve bildirim üretilir.
- src/app/api/attachment sohbet görsellerini taraflarla sınırlar. İtiraz açıkken yetkili inceleyiciler ilgili teslimat görsellerine erişebilir. Görseller yeniden kodlanarak saklanır. Özel dosya deposu henüz kurulmadı.
- src/app/api/kick bağımsız bir yetkilendirme ve ölçüm isteğidir. PKCE ve tek kullanımlık state kullanır. Erişim anahtarı istemciye verilmez. API ölçümü başarıyla geldikten sonra slug, canlı izleyici, kategori ve yayın başlangıcı gibi dönen alanlar kaydedilir. src/instrumentation.ts ve src/lib/kick.ts sunucu çalışırken en çok 50 kanallık grupları denetler. Uygulama anahtarı bellekte tutulur. Ölçümler beş dakika aralıkla planlanır. 0003_sync.sql zamanlama ve hata alanlarını ekler.
- migrations/0000 kimlik ve profil tabloları, 0001 ağ işlemleri, 0002 personel ve bildirim izinleridir. SQL geçişleri elle yazılan tabloları da içerir. Drizzle şema dosyası tüm tabloları temsil etmez. Otomatik şema eşitleme kullanma.

## Denenebilen akışlar

1. Kayıt ve doğrulama, iki dil, tema, TOTP, parola sıfırlama, oturum yönetimi, profil oluşturma, ilan görünürlüğü, hesap dışa aktarma ve silme.
2. Profil, kanal bağlantısı, kategori, dil, ülke, müsaitlik, doğrulama ve paylaşılan ölçüm filtreleri. Sıralamalar katılıma açıktır. Paylaşılan değerler gözlemlenen örneklere dayanır.
3. Kampanya taslağı, inceleme, yayımlama, profil üzerinden doğrudan teklif veya başvuru, karşı teklif, değişiklik talebi, ret ve kabul. Eşleşme platform 25, kategori 25, dil 15, ülke 10, müsaitlik 15 ve izleyici şartı 10 puandır. İzleyici sayısı şartı bulunmadığında küçük kanallar tam puan alabilir.
4. Görüşme ekranı SSE ile değişiklik sinyali alır ve yetkili içeriği yeniden yükler. Geçmiş 100 mesajlık sayfalara ayrılır. Okundu işareti, görsel paylaşımı, arşiv, engelleme, bildirme ve uyuşmazlık kaydı bulunur. Teklif kabulünde koşullar dondurulur. Teslimat, onay, yerel test ödemesi, CSV ve yazdırma görünümü vardır.
5. Mevcut ön puan düzenlilik, izleyici istikrarı ve varsa kampanya tamamlamayı değerlendirir. Eşikler ve hesaplama README.md içinde açıklanmıştır. İzleyici artış kuralı en az sekiz canlı örnekten sonra yalnızca inceleme talebi oluşturur. Bu bir bot tespiti veya yaptırım değildir. Ajanslar yayıncı davet edebilir. Özel performans paylaşımı açık izin gerektirir.

## Sınırlar ve yayın öncesi işler

- Ülke ve yaş doğrulaması, yasal temsilci süreci ve uygunluk hizmetleri eksik. Yaş beyanına dayanılır. Küçüklerin dizine girmesi ve anlaşma başlatması kapalıdır. Kurum rozetinde operatör incelemesi kullanılır. Güvenilir kimlik sağlayıcısı ve SP Verified politikası yoktur.
- Google, Discord, Kick ve SMTP için gerçek sağlayıcı testleri yapılmadı. Twitch hesap doğrulaması ve canlı izleyici ölçümleri test yanıtlarıyla doğrulandı. Gerçek hesap testi için Twitch uygulama bilgileri gerekiyor. Diğer platformlar, kesin süre ve takipçi geçmişi, chat ve dönüşüm ölçümleri eksiktir. API'den sağlanmayan değerler tahmin edilmez.
- Yerel ödeme işareti lisanslı bir sağlayıcının sandbox ortamına bağlı değildir. Ödeme, faturalama, iade, elektronik imza, imzalı webhook ve uyuşmazlık çözüm hizmetleri eklenmeli. Uygulama içi itiraz ve çözüm ekranı mevcut. Taslakların hukuki incelemesi yapılmadı.
- Eşleştirmede chat etkileşimi henüz kullanılmıyor. Haftalık aktivite ve beş seviye kullanıma açıldı. Aylık ve yıllık ödüller, tam puan hesaplama hattı, topluluk oylaması ve gelişmiş dolandırıcılık analizi tamamlanmadı.
- Ajans portföyünden toplu kampanya yönetimi, ekip delegasyonu, abonelikler, kurumsal planlar, ücretli görünürlük, etkinlik ve fiziksel merkez rezervasyonları yok. Yönetim ekranında hesap ve ekip yönetimi, marka ve kampanya incelemesi, ölçüm sinyalleri, destek ve finans bölümleri var. Destek için sorumlu atama ve yanıt süresi takibi ileride değerlendirilebilir.
- Mesajlarda dosya türü görselle sınırlı. Çok sunuculu olay dağıtımı, tam e-posta bildirim kataloğu, arka plan iş kuyruğu, nesne depolama ve uzun dönem saklama kuralları eksiktir. Kampanya filtreleri tarayıcıda çalışır.
- Alan adı, posta kutuları, sosyal bağlantılar ve kurumsal belgeler sağlanmadı. Yardım sayfası hukuki belge değildir. Gerçek şartlar, gizlilik, çerez, taraf anlaşmaları ve veri hakları süreçleri incelenmelidir.
- Sunucuya çıkmadan önce TLS, güvenilir vekil başlıkları, dağıtık hız sınırı, yük testleri, izin matrisi denetimi, tam veri dışa aktarımı, saklama, yedekleme, silme ve denetim politikaları gerekir. Mevcut silme işlemi bağlı test kayıtlarını da kaldırır. Gerçek finansal kayıtlar için uygun değildir.
- PostgreSQL, Docker ve CI uzaktan denenmedi. Yerel koşum dosyası ve kaynak ZIP ayrı amaç taşır. Kaynak ZIP kullanıcı verileri, oturumlar, test hesapları ve anahtarlar içermez.

## Kontroller

npm test alan doğrulamaları, mahremiyet, para, puan ve risk kurallarını sınar. npm run e2e Edge üzerinde geçici dizinle çalışır. npm run test:network ayrı veritabanında dört rolle teklif revizyonu, bütçe, test ödemesi, dosya izinleri ve raporları sınar. Tekil durum testleri kapsamlı güvenlik incelemesi yerine geçmez.



## Ürün demosu ve pilot ölçümü

/demo kayıt gerektirmez. Dört kurgusal aday, ortak match fonksiyonu ve örnek ölçümler kullanır. Uygunluk ve bütçe koşullarını sağlayanlar önce, ardından puan ve izleyici ortalaması sırasıyla gösterilir. Örnek teklif ve rapor bellekte çalışır. Yerel sunucu açıkken node tests/demo.mjs komutu Edge ile iki dili, iki temayı ve dört ekran boyutunu sınar.

/hub?tab=pilot içinde güncel davet listesine göre kampanyalar tekil sayılır. Başvuru, sözleşme ve onaylı teslimat aşamalarının yüzdeleri kapsamdaki tüm kampanyalara göre hesaplanır. İki veya daha fazla kampanyada onaylı teslimatı bulunan markalar, en az bir teslimat onaylayan marka sayısına bölünür. Tüm zamanları kapsar. İptal, silme ve davet listesi değişiklikleri toplamları değiştirebilir. Sabit bir pilot dönemi karşılaştırması için başlangıç listesini ve kampanya kimliklerini ayrıca takip edin.
## Pilot öncesi kalite kontrolü

Medya kitinde son 30 günün geçerli canlı izleyici ölçümleri gösterilir. Çevrimdışı kontroller son canlı ölçüm tarihini değiştirmez. Puan hesabında aynı anda başlayan farklı sağlayıcı yayınları ayrı değerlendirilir. Bir kullanıcının birden fazla bağlantısı varsa tamamlanan iş birliği iki kez sayılmaz.

Marka raporunda anlaşma, oluşan sözleşme kaydıdır. İptal ve iadeler geçmişte imzalanmış bir sözleşmeyi silmez. Onay, teslimat kaydına göre sayılır. Ölçüm için kampanya başlangıcı, test fonlama zamanı ve seçilen gün aralığı arasından en geç olanı kullanılır. Ölçümler tanıtımın tam süresini veya tekil erişimi göstermez. Excel ve CSV dosyalarında imza, onay, gün sayısı ve son ölçüm alanları bulunur.

Kapalı pilot öncesinde SUNUCU.md içindeki kontroller tamamlanmalı. Önceki Kick uygulama sırrı yenilenmeli. Dış hizmetlerin doğrulanması ve gizlilik, veri saklama, sözleşme, iade ve uyuşmazlık süreçlerinin incelenmesi bekleniyor. Ödemeler test ortamında kalır. Gerçek katılımcılar ve şirketler henüz bu test sonuçlarına dahil değildir.

## StreamersPoint 2.0 · Yerel pilot sürümü

[Pilot kılavuzu](PILOT.md) ilk kullanım görevlerini, rol bazında başarı ölçütlerini ve ticari hazırlık adımlarını içerir. Profil rehberi zorunlu alanları denetler. Paneldeki adımlar hesap verilerinden hesaplanır. Marka önerileri sektör tabanlı ve düzenlenebilirdir. Keşfet ekranındaki kampanya uyumu yalnızca markanın kendi açık kampanyasında kontrol edilir. Koşul, tercih ve ölçüm farkları ayrı gösterilir. İzleyici sıçramaları inceleme gerektirir ve otomatik yaptırım oluşturmaz. Komisyon karşılaştırma aracı senaryoları kaydetmez.

## Beta 22 test kaydı

Derlenmiş yerel sitede 32 birim testi ve tip kontrolü geçti. Edge üzerinde 10 yayıncı ve üç markayla izole pilot, kampanya ve sözleşme akışları, örnek SMTP, mobil görünümler ve çevrimdışı uyarı sınandı. Yerel Kick sorgusu HTTP 200 döndürdü. Gerçek kişiye ait hesapla izin verilmedi. Geri yükleme kontrolünde ayrı kopyada 44 tablo okunabildi.

Yerel kapasite testinde 120 örnek profil ve 10.080 ölçüm kullanıldı. Sekiz rotaya dağıtılan 10, 50 ve 200 eşzamanlı okuma isteğinde hata görülmedi. Yüzde 95 yanıt süreleri sırasıyla 183, 694 ve 2301 ms oldu. Bu ölçüm gerçek kullanıcı sayısını, eşzamanlı mesajlaşmayı veya canlı sunucu hızını öngörmez.

Yerel site açıkken Edge ile ek kontroller için node tests/ready.mjs çalıştırılır. Diğer testler durduktan sonra node_modules/.bin/tsx.cmd tests/capacity.ts ayrı bir yerel veritabanında ölçüm yapar. Sonuç .local/capacity.json dosyasına yazılır.

## Beta 23 teslim kontrolü

- Derleme, tip kontrolü ve 35 otomatik test geçti. 1.294 sabit arayüz anahtarında üç ek dil için sözlük karşılığı kontrol edildi. Makine çevirilerinin bir bölümü elle düzenlendi. Bağımsız dil ve sözleşme incelemesi yapılmadı.
- Açık ekranlarda 320, 390, 1024 ve 1440 piksel genişlikler, ayrıca izole yayıncı ve marka hesaplarında mobil panel denendi. Yerel test SMTP sunucusunda kayıt, yeniden gönderim ve giriş çalıştı. Gerçek e-posta gönderilmedi.
- Yerel Kick uygulama yetkisi ve kanal sorgusu başarılı oldu. Kullanıcı oturum izni ayrı bir adımdır. Sunucuda yeni uygulama bilgileri ve HTTPS dönüş adresi gerekir.
- PostgreSQL 17.12 üzerinde sınırlı uygulama rolü ile şema geçişi iki kez çalıştı. 45 tablo görüldü. PGlite yedeği ayrı bir kopyada geri yüklendi ve 45 tablo okundu. Canlı PostgreSQL yedeği geri yükleme provası ayrıca yapılmalı.
- npm audit çalıştırıldığında açık bulgu yoktu. Dağıtım betiklerinin sözdizimi sınandı. Docker ve sunucu bağlantısı bu ortamda yok. Gerçek DNS, HTTPS, SMTP ve harici yedek henüz doğrulanmadı. Dışarıya açık site yok. [Kurulum ve kontrol adımları](SUNUCU.md).
