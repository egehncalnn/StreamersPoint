# StreamersPoint · Kapalı beta kurulumu

Bu paket ilk kurulumu boş PostgreSQL veritabanıyla yapar. Yerel hesaplar, yüklenen içerikler, API anahtarları ve doğrulama iletileri ZIP'e eklenmez. Yerel siteyi Windows üzerinde Baslat.cmd ile kullanabilirsin. Yerelde yeni bir doğrulama postası oluşturduğunda Dogrulama.cmd son bir saat içindeki en yeni doğrulama sayfasını açar. Ortak bilgisayarda kullanma.

## Sunucu için ayrı ayarlar

Docker Compose ve Node.js 26 bulunan ayrı bir Linux sunucusu hedeflenir. Windows klasöründeki Sunucu-Kontrol.cmd ayar dosyası yoksa .env.server oluşturur. Yeni sunucuda ilk kurulum için aynı işlemi aşağıdaki komut yapar.

```sh
node scripts/server.mjs init
```

Dosyayı yalnızca sunucu sorumlusunun okuyabileceği şekilde sakla. İçeriğini sohbette, Git'te veya ekran görüntüsünde paylaşma. SP_DB_OWNER, SP_DB_PASSWORD ve BETTER_AUTH_SECRET yeni kurulumda ayrı ayrı üretilir. Aynı veritabanını kullanırken bu değerleri yeniden üretme. Mevcut bir sunucunun kurtarılması için güvenli konumda saklanan özgün ayarlar gerekir.

| Değişken | İçerik |
|---|---|
| SP_HOST | Sunucuya yönlenen tam alan adı. Protokol, port ve yol ekleme. |
| SP_PRIVATE_BETA | Kapalı beta için 1 olarak kalır. |
| SP_PILOT_EMAILS | Ayrı bir yönetici hesabı dahil davetli adresler, virgülle ayrılmış. Liste otomatik e-posta göndermez. |
| CONTACT_EMAIL | Sitede gösterilecek destek adresi. |
| MAIL_FROM | Posta hizmetinde doğrulanmış sade gönderen adresi. |
| SMTP_URL | smtps://kullanici:parola@posta-sunucusu:465 biçimi. Kullanıcı adı ve paroladaki özel karakterleri URL biçiminde kodla. |
| KICK_CLIENT_ID ve KICK_CLIENT_SECRET | Sunucu için yetkili Kick uygulama bilgileri. |

Kick geliştirici panelinde HTTPS site adresinin sonuna /api/kick ekle. Yerel test adresi http://127.0.0.1:3000/api/kick olur.

## Otomatik dağıtım

Komutları sunucuda proje kökünden ve aynı kullanıcıyla çalıştır. Node.js 26 ve Docker Compose gerekir. .env.server dosyasının erişim izni yalnızca sahibi için olmalı. DNS kaydı bu sunucuyu göstermeli. Kurulum boş bir PostgreSQL veritabanıyla başlar. Güncellemede mevcut birimler ve sunucu anahtarları korunmalı.

| Komut | Görev |
|---|---|
| `node scripts/release.mjs check` | Alanları, dosya izinlerini, ortam çakışmalarını, DNS çözümlemesini ve Compose biçimini kontrol eder. DNS çözümlemesi hedef sunucunun kimliğini doğrulamaz. |
| `node scripts/release.mjs deploy` | İmajı derler, Caddy yapılandırmasını, SMTP bağlantısını ve Kick uygulama erişimini kontrol eder. Veritabanını başlatıp geçiş öncesi arşiv alır. Uygulama, yedekleme ve HTTPS hizmetlerini başlatır. |
| `node scripts/release.mjs verify` | Çalışan adresi HTTPS üzerinden denetler. Veritabanı yanıtını, beş dilin sayfa dilini, dizine ekleme kısıtını ve oturumsuz Kick isteğinin reddedilmesini kontrol eder. |

İlk dağıtımda alan adı ve sertifika hazır olana kadar doğrulama tekrarlanır. Son kontrol başarısızsa servisler çalışmaya devam edebilir. Otomatik geri alma yoktur. Gerekirse aşağıda verilen proxy durdurma komutuyla dış erişimi kapat. Aynı anda iki dağıtım başlatma. Canlı güncellemeden önce kullanıcı işlemlerini durdur ve sunucu dışı yedeği kontrol et. Geçiş öncesi arşivler predeploy önekiyle yaklaşık 14 gün tutulur. Ön kontrol posta göndermez, davetli hesabı oluşturmaz ve gerçek bir Kick kullanıcısından izin almaz.

## Elle kurulum


Önce alan adı, erişim izinleri, verilerin saklanması, yaş uygunluğu ve katılım metinleri incelenmeli. İzin verilen ağ erişiminde yalnızca web trafiği için 80 ve 443 kullanılır. PostgreSQL ve uygulama bağlantı noktaları dışarı açılmaz. Sunucuya özel değerlerin işletim sistemi ortamında farklı tanımları olmamalı.

```sh
node scripts/server.mjs check &&
docker compose --env-file .env.server -f compose.json config -q &&
docker compose --env-file .env.server -f compose.json up -d --build --wait
```

Ayar kontrolü biçimi sınar. Uygulama başlarken posta bağlantısı doğrulanır, ardından veritabanı şeması hazırlanır. İlk açılışta uygulama sağlık kontrolü geçmeden Caddy başlatılmaz. Adresin HTTPS ile çalıştığını ve /api/health yanıtının ready alanının true olduğunu kontrol et. E-posta teslimini ve kanal yetkilendirmesini gerçek hesaplarla ayrıca doğrula. Uygulama tek sunucu süreci olarak tasarlandı.

Yönetici için davet listesindeki ayrı hesabı doğrula. Profil oluşturma. /security sayfasında iki adımlı girişi aç. Ardından sunucuda EMAIL yerine bu adresi kullan.

```sh
docker compose --env-file .env.server -f compose.json exec app npm run admin -- EMAIL --confirm
```

## Yedek ve arıza yönetimi

PostgreSQL yedekleri başlangıçta ve ardından 24 saatte bir backups birimine alınır. Arşiv içindekiler okunabildiğinde yaklaşık 14 günden eski kopyalar temizlenir. Bu kontrol tam geri yükleme değildir. Aynı sunucunun kaybına karşı dışarıda şifrelenmiş kopya tut. Dosya içeriği ve anahtarlar hassastır.

```sh
docker compose --env-file .env.server -f compose.json ps
docker compose --env-file .env.server -f compose.json logs --tail 20 backup
docker compose --env-file .env.server -f compose.json exec backup ls -lt /backups
```

En son tamamlanmış .dump dosyasını ayrı, boş ve izole PostgreSQL örneğine pg_restore ile yükleyerek hesap, kampanya, mesaj, teslimat ve test ödeme kayıtlarını doğrula. Çalışan veritabanının üzerine yazma. Güncelleme öncesinde de yedek al. Sorun halinde dış erişimi durdurmak için aşağıdaki komut kullanılabilir.

```sh
docker compose --env-file .env.server -f compose.json stop proxy
```

## Durum

Bu yapılandırma bu bilgisayarda gerçek Docker sunucusunda denenmedi. CI iş akışı konteyner denetimleri ve ayrı PostgreSQL geri yükleme denemesi içerir. Canlı sistem için henüz doğrulanmış başarı kaydı yoktur. Gerçek tahsilat, ödeme, e-imza, resmî fatura ve ücretli abonelik etkin değildir.

## Beta 31 · Bağımsız izleme

Yayın kontrolü artık /api/health ve /api/health/kick uçlarını sınar. İkinci uç son üç dakikada sinyal yoksa, beş dakikadan uzun süredir geciken iş varsa veya sorgudaki sağlayıcı hata eşiği aşılmışsa 503 verir. Görev sinyali tek başına gerçek bir kanalın ölçüldüğünü kanıtlamaz. Pilot hesabıyla Kick bağlantısını ve iki ardışık ölçümü ayrıca doğrula.

Site dışındaki bir Linux makinesinde Node 26 ve npm ci --omit=dev ile /opt/streamerspoint dizinini hazırla. Bu makineye uygulama sırlarını taşıma. spwatch kullanıcısına .local dizinine yazma ve .env.watch dosyasını okuma izni ver. Bu dosyayı 600 izinleriyle sakla. WATCH_URL tam HTTPS adresi, SMTP_URL smtps protokolüyle 465 numaralı portu kullanan kimlik doğrulamalı adres, MAIL_FROM doğrulanmış gönderici, ALERT_TO operasyon alıcısıdır. Her değeri ayrı satırda ANAHTAR=değer biçiminde yaz.

    sudo install -m 644 deploy/sp-watch.service deploy/sp-watch.timer /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl enable --now sp-watch.timer
    sudo journalctl -u sp-watch.service -n 10

Birer dakika arayla aynı hata iki kez görülünce bir uyarı, iyileşince bir bildirim gider. Gönderilemeyen uyarı sonraki kontrolde tekrar denenir. İzleyici makinenin veya SMTP hizmetinin kendisi durursa bildirim gelmeyebilir.

## Beta 31 · Şifreli uzak yedek

Uygulama makinesinde /opt/streamerspoint altında çalışır. Restic ve ayrı bir uzak depo gerekir. /etc/streamerspoint/offsite.env dosyasını yalnızca root okuyabilsin. RESTIC_REPOSITORY için s3:https:// ile başlayan uzak depo adresi, RESTIC_PASSWORD_FILE için ayrı parola dosyasının mutlak yolu ve sağlayıcının erişim değişkenleri gerekir. Parolanın kurtarma kopyasını sunucu dışında sakla. Yeni ve boş depoyu bu ayarlarla bir kez restic init ile başlat. Mevcut depoda restic snapshots ile erişimi doğrula.

    sudo install -m 644 deploy/sp-offsite.service deploy/sp-offsite.timer /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl start sp-offsite.service
    sudo journalctl -u sp-offsite.service -n 20
    sudo systemctl enable --now sp-offsite.timer

Her gün 04.30 UTC'de son 26 saatteki en yeni tamamlanmış döküm denetlenir ve şifreli depoya aktarılır. Geçici disk alanı en az bir döküm büyüklüğünde olmalı. Uzak kopyalar otomatik silinmez. Depo maliyetini, saklama süresini ve günlük servis sonucunu takip et. restic check tek başına geri yükleme testi değildir. Aynı depo ayarlarıyla ayrı bir kurtarma ortamında restic dump latest --tag streamerspoint /streamerspoint.dump > restore.dump çalıştır. Boş bir test veritabanına pg_restore --exit-on-error --no-owner --no-privileges -d sp_restore_test restore.dump ile yükle ve hesaplarla ölçümleri karşılaştır. Üretim veritabanına deneme yüklemesi yapma.

## Beta 32 · Güvenlik ve acil durdurma

Docker Compose kurulumunda SP_FINANCE_FREEZE varsayılan olarak 1. Teklif kabulü, test fonlaması, teslim onayı, test ödemesi, iade, uyuşmazlık kararı ve komisyon değişikliği kilitlenir. Uyuşmazlık açma ve kanıt iletme kullanılabilir. Gerçek ödeme sağlayıcısı yok. Bu anahtar harici banka veya ödeme sağlayıcısında işlem durdurmaz.

Şüpheli durumda .env.server içinde SP_FINANCE_FREEZE=1 ayarla. Aynı isimli ortam değişkeninin bu ayarı geçersiz kılmadığını doğrula. Kurulu sürümde uygulamayı güncel ayarla yeniden oluştur.

    docker compose --env-file .env.server -f compose.json up -d --force-recreate --no-deps app
    node scripts/release.mjs verify

Bu değişiklik önceki işlemleri geri almaz. Etkilenen hesapların oturumlarını sonlandır, denetim kayıtlarını koru ve kontrol et. Yalnızca izole bir deneme ortamında SP_FINANCE_FREEZE=0 ile simülasyon akışını doğrula. Sunucuda bu işlemler ve yönetici rol değişiklikleri iki aşamalı doğrulama etkin olan doğrulanmış hesapla son 15 dakika içinde açılmış oturum gerektirir. Her işlem için ayrı imzalı ödeme onayı sağlamaz. Yerel HTTP simülasyonunda aynı doğrulama zorunluluğu yoktur.

Uygulamayı doğrudan internete açma. Caddy X-Real-IP değerini bağlantı adresinden yeniden yazar. Önüne CDN eklenirse güvenilen vekil ağlarını ayrıca yapılandır, sunucuya doğrudan erişimi sınırla ve iki ayrı ağın ayrı sayaçlara düştüğünü doğrula. Aksi halde farklı ziyaretçiler ortak sınıra takılabilir.

Tek uygulama sürecinde IP veya IPv6 /64 başına genel kapasite 120, dakikalık yenileme 240. Kimlik doğrulama yazmalarında 25/30, diğer yazmalarda 60/90, dışa aktarımda 3/3 uygulanır. Hassas işlemler ayrıca hesap başına 10/12 ile sınırlıdır. 429 durumunda Retry-After süresi dolmadan otomatik tekrar yapma. Yerel bilgisayarda tek adres paylaşıldığı için genel kapasite 600, yazma 200 ve dışa aktarım 6. Bellek sayaçları süreç yenilenince sıfırlanır. Çoklu sunucuda ortak sayaç ve ağ seviyesinde koruma ayrıca gerekir. Veritabanındaki mevcut kimlik doğrulama ve hesap sınırları korunur.

Gerçek para açılışından önce ödeme sağlayıcısının deneme ortamında imzalı bildirimler, tekil işlem anahtarları, tutar ve alıcı eşleşmesi, bağımsız mutabakat, iade yetkileri ve işlem bazlı yeniden doğrulama test edilmelidir. Bu sürüm gerçek para saklamaz veya göndermez.
