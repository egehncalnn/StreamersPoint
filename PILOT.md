# StreamersPoint 2.0 · Kapalı pilot çalışma kılavuzu

Bu plan ilk kullanıcı görüşmeleri içindir. Yerel deneme hesapları, gerçek kullanıcı ve gelir hedeflerine dahil edilmez. Genel erişim ve para transferi kapalı tutulur.

## 1. Pilot öncesi kontrol

| Konu | Kanıt | Sorumlu |
|---|---|---|
| Yayın ortamı | HTTPS, PostgreSQL, posta teslimi ve geri yükleme doğrulanır. SUNUCU.md adımları uygulanır. | Teknik ekip |
| Erişim | Davetli erişimi ayrı tarayıcıda denenir. Davetsiz oturum profillere ve kampanyalara ulaşamaz. | Teknik ekip |
| Kanallar | Önceki Kick anahtarı değiştirilir. Kick bağlantıları gerçek hesap sahiplerince onaylanır. Kanal adı, ilk canlı ölçüm ve bağlantıyı kesme denenir. | Teknik ekip |
| Veri tercihleri | Görünürlük, ölçüm izni ve ara verme ayrı ayrı kontrol edilir. Yetki ve yaş kısıtları korunur. | Ürün ekibi |
| İnceleme | Gizlilik, saklama, silme, şartlar, katılım uygunluğu, sponsorluk açıklaması ve itiraz süreçleri hedef pazarlarda uzman incelemesinden geçer. | İşletme sorumlusu |
| Destek | Destek kuyruğunun sorumlusu ve yedeği belirlenir. Kritik olaylarda erişimi durdurma ve iletişim yöntemi denenir. | Operasyon |
| Ticari süreç | Hizmet bedelinin muhatabı, iade ve anlaşmazlık senaryoları değerlendirilir. Pilot yalnızca simülasyon kullanır. | İşletme sorumlusu |

## 2. İlk kullanım oturumu

Katılımcıya ekranı nasıl kullanacağını anlatmadan görevi ver. Her görev için bağımsız tamamladı, yardımla tamamladı veya tamamlayamadı kaydı tut. Takıldığı ilk adımı, süreyi ve izin verdiği kısa geri bildirimi kaydet. Kişisel bilgiler veya oturum bağlantıları yerine katılımcı kodu kullan.

| Rol | Görev | Başarı ölçütü |
|---|---|---|
| Yayıncı | Profil aç, kanal durumunu bul ve görünürlüğü kontrol et. | Hangi verinin paylaşılacağını doğru anlatır. |
| Yayıncı | Uygun bir kampanyayı incele ve sorunu destek ekranına taşı. | Koşulları, son tarihi ve başvuruyu nereden izleyeceğini bulur. |
| Marka | Sektör önerisinden taslak oluştur. | Hedefi değiştirir, tarih ve bütçeyi kendisi belirler, taslağı geri açar. |
| Marka | Kendi açık kampanyasını seç ve iki yayıncıyı karşılaştır. | Ücret farkını ve eksik ölçümü ayırt eder. Tercihini gerekçelendirir. |
| Her iki taraf | Bir teklif, revizyon ve örnek teslimat işlemini tamamla. | Son koşullar ve teslimat durumu iki ekranda tutarlıdır. |
| Operasyon | Bekleyen talebi ve işaretlenmiş ölçümleri incele. | Kanıtı ve açıklamayı değerlendirir. Bir sıçramayı tek başına ihlal kabul etmez. |

## 3. Otuz günlük başlangıç grubu

Önerilen örneklem 10 uygun yayıncı ve 3 markadır. Haftalık değerlendirmede her markanın ilk kampanyasını kaydet. Kampanya iptal edilirse ilk üç içindeki yerini koru. Paneldeki hareketli toplamlar iptalleri dışarıda bıraktığından bu tabloyu ayrıca takip et.

| Marka kodu | İlk kampanya | Başvuru var | Anlaşma var | Onaylı teslimat var | İkinci onaylı kampanya | Takılma nedeni |
|---|---|---|---|---|---|---|
| M01 | | | | | | |
| M02 | | | | | | |
| M03 | | | | | | |

İlk hedefler üç kampanyada başvuru, en az ikisinde onaylı teslimat ve bir markayla ikinci onaylı kampanyadır. Bunlar varsayımdır. Küçük bir grubun sonuçlarını pazar tahmini olarak sunma.

## 4. Gelir modeli ve karar

İlk hipotez, tamamlanan iş başına hizmet bedelidir. Yönetim panelinin gelir ekranında aynı işlem sayısı ve birim tutarla iki oranı karşılaştır. Sistem her işlem için tam kuruşa aşağı yuvarlar. Bu ekran ayar değiştirmez ve ödeme başlatmaz. Maliyetler, iadeler ve vergiler dahil edilmediği için sonuçlar kârlılığı göstermez.

Markalara ve yayıncılara ayrı ayrı hangi işin zaman kazandırdığını, hangi noktada platform dışına çıktıklarını ve hangi koşullarda tekrar kullanacaklarını sor. Yanıtları gözlenen tekrar kullanımından ayrı kaydet. Gerçek ödeme sağlayıcısı ve dış hizmetler doğrulanana kadar ticari lansman kararı verme.

## 5. Panelden görev değerlendirmesi

Güncel davet listesindeki doğrulanmış yayıncı ve marka hesapları /hub?tab=trial sayfasından görevleri ayrı sekmede açabilir. Değerlendirme isteğe bağlıdır. Yardımla veya Takıldım seçildiğinde bir engel seçilir. Kullanıcı görev başına kayıtlı tek yanıtını düzenleyebilir, silebilir ve kişisel dışa aktarımda görebilir. Yanıt hesabına bağlı tutulur. Davet listesinden çıkarıldığında önceki yanıtı yönetici toplamından düşer ancak veritabanından silinmez. Hesap silindiğinde ilişkili yanıt da silinir.

Tam yetkili yönetici iki adımlı doğrulamadan sonra Beta hazırlığı sayfasından toplu sonuçları görür. Önce en çok takılma bildirilen görevler gösterilir. Yanıtsız görev başarısız sayılmaz. Özellikle az katılımcılı gruplarda yanıtları anonim olarak tanıtmayın. Bu sonuçlar öz bildirimdir. Gerçek sözleşme ve teslimat istatistikleri ayrı bölümde yer alır.

Kayıtsız tanıtım için /demo?role=creator adresi yayıncıyı, /demo marka deneyimini gösterir. Bu iki demo pilot verisi oluşturmaz.
