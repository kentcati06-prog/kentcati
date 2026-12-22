// İlk kurulumda veritabanına yazılan içerik. Sonrasında her şey yönetim panelinden değişir.
export const SETTINGS = {
  brand: 'Kentcati.online',
  slogan: 'Çatı, Oluk ve Sac Sistemleri',
  logo: '',
  hero_kicker: 'Çatı • Oluk • Kaplama • Sac Sistemleri',
  hero_text: 'Çatı ve Oluk Sistemlerinde\nGüvenilir, Dayanıklı ve Estetik Çözümler',
  hero_image: '/img/hero.webp',
  feature_1: 'Uzun Ömürlü Çözümler',
  feature_2: 'Profesyonel Uygulama',
  feature_3: 'Kaliteli Malzeme',
  feature_4: 'Zamanında Teslimat',
  about_title: 'Hakkımızda',
  about_text: 'Kentcati.online olarak Ankara Mamak bölgesinde çatı, oluk ve sac uygulamalarında uzman ekibimizle kaliteli, güvenilir ve uzun ömürlü çözümler sunmaktayız.',
  about_image: '/img/about.webp',
  about_badge_1: 'Deneyimli Ekip',
  about_badge_2: 'Güvenilir Hizmet',
  about_badge_3: 'Müşteri Memnuniyeti',
  contact_person: 'Sait Doğan',
  phone: '0545 431 37 92',
  whatsapp: '0545 431 37 92',
  whatsapp_message: 'Merhaba, web sitenizden yazıyorum. Çatı / oluk işi için fiyat teklifi almak istiyorum.',
  address_1: '470 Cad. No:21/1',
  address_2: 'Kutlu Mah. Mamak / Ankara',
  map_url: '',
  hours_1: 'Pzt - Cmt: 08:00 - 18:00',
  hours_2: 'Pazar: Kapalı',
  instagram: '',
  seo_title: 'Ankara Çatı Aktarma, Oluk ve Sac Sistemleri | Kentcati.online',
  seo_description: "Ankara Mamak'ta çatı aktarma, çatı kaplama, eksiz mono oluk, baca kenarı ve duvar dibi sacı. Fiyat teklifi için hemen arayın: 0545 431 37 92",
  google_verification: '',
  site_url: 'https://kentcati.online',
};

export const SERVICES = [
  {
    slug: 'cati-aktarma-kaplama', title: 'Çatı Aktarma Kaplama', image: '/img/cati-aktarma.webp',
    summary: 'Eskiyen kiremitleri söküyor, alt yapıyı onarıyor, çatınızı yeniden su geçirmez hale getiriyoruz.',
    body: `Zamanla kiremitler kırılır, kayar ve altındaki yalıtım yıpranır. Tavanda lekeler, rutubet ya da damlama görüyorsanız çatınızın aktarılması gerekebilir.

Çatı aktarmada mevcut kiremitler sökülür, ahşap ve yalıtım katmanı kontrol edilir, zarar gören bölümler yenilenir ve kaplama yeniden döşenir. Kaplama tamamen eskidiyse yeni kiremit veya metal kaplama uygulanır.

- Kırık ve kaymış kiremitlerin değişimi
- Çıta, tahta ve su yalıtım örtüsünün yenilenmesi
- Mahya ve saçak detaylarının tamamlanması
- Baca, duvar dibi ve oluk bağlantılarının kontrolü`,
  },
  {
    slug: 'eksiz-mono-oluk', title: 'Eksiz Mono Oluk', image: '/img/eksiz-mono-oluk.webp',
    summary: 'Cephe boyunca tek parça çekilen oluk. Ek yeri olmadığı için ek yerinden su kaçırmaz.',
    body: `Klasik oluklarda su çoğunlukla ek yerlerinden kaçar. Eksiz mono olukta sac, cephenin ölçüsüne göre tek parça halinde şekillendirilir. Düz cephe boyunca ek yeri bulunmaz; birleşim yalnızca köşelerde ve iniş borularında olur.

Yağmur suyunu cepheden ve temelden uzaklaştırarak binanızın boyasını, sıvasını ve zeminini korur.

- Cephe ölçüsüne göre tek parça üretim
- Suyun akışına uygun eğim ayarı
- Gizli taşıyıcı kelepçelerle düzgün görünüm
- İniş borusu ve dirsek montajı`,
  },
  {
    slug: 'baca-kenari-saci', title: 'Baca Kenarı Sacı', image: '/img/baca-kenari-saci.webp',
    summary: 'Çatının en çok su alan noktası olan baca diplerini sac ile çevreliyor, sızıntıyı kesiyoruz.',
    body: `Çatı akıntılarının en sık görüldüğü yerlerden biri baca dibidir. Baca ile kiremit arasındaki boşluk harçla kapatıldığında kısa sürede çatlar ve su içeri girer.

Baca kenarı sacı, bacanın dört tarafını sararak suyu kiremitlerin üzerine yönlendirir.

- Baca ölçüsüne göre büküm
- Kiremit altına giren ve üstüne taşan doğru bindirme
- Üst kenarda sızdırmazlık uygulaması
- Tuğla, sıvalı ve beton bacalara uygun`,
  },
  {
    slug: 'duvar-dibi-saci', title: 'Duvar Dibi Sacı', image: '/img/duvar-dibi-saci.webp',
    summary: 'Çatının duvarla birleştiği çizgiyi kapatıyor, duvardan inen suyun içeri girmesini önlüyoruz.',
    body: `Çatı bir duvara yaslandığında yağmur suyu duvardan süzülüp birleşim çizgisinden içeri girebilir. İç duvarda kabarma ve küf çoğu zaman buradan başlar.

Duvar dibi sacı, duvara yaslanan ve kiremidin üzerine dönen L biçimli bir profildir. Suyu duvardan alır, çatıya ve oradan oluğa iletir.

- Duvar boyunca kesintisiz koruma
- Üst kenarda baskı profili ve sızdırmazlık
- Kiremit, metal ve panel çatılara uygun
- Cephe rengine uygun renk seçeneği`,
  },
  {
    slug: 'kalkan-kenari-saci', title: 'Kalkan Kenarı Sacı', image: '/img/kalkan-kenari-saci.webp',
    summary: 'Çatının yan kenarlarını rüzgâra ve yağmura karşı kapatan, temiz görünümlü sac profil.',
    body: `Kalkan kenarı, çatının yan tarafında açıkta kalan bölümdür. Rüzgâr buradan girerek kiremitleri kaldırabilir, yağmur ahşabı çürütebilir.

Kalkan kenarı sacı kiremit kenarını üstten ve yandan sararak hem korur hem de çatıya düzgün bir bitiş çizgisi verir.

- Rüzgârın kiremit altına girmesini zorlaştırır
- Ahşap kenarı yağmurdan korur
- Çatı rengine uygun veya kontrast renk
- Köşe ve oluk birleşimlerinde düzgün bitiş`,
  },
  {
    slug: 'kupeste-saci', title: 'Küpeşte Sacı', image: '/img/kupeste-saci.webp',
    summary: 'Teras ve balkon duvarlarının üstünü kapatarak suyun duvarın içine işlemesini engelliyoruz.',
    body: `Teras, balkon ve parapet duvarlarının üst yüzeyi doğrudan yağmur ve kar alır. Korumasız kaldığında su duvarın içine işler; boya kabarır, sıva dökülür.

Küpeşte sacı duvarın üstünü şapka gibi örter. İki yanındaki damlalık sayesinde su duvara değmeden aşağı düşer.

- Duvar kalınlığına göre özel büküm
- Her iki yanda damlalık
- Köşelerde düzgün gönye birleşim
- Teras, balkon ve bahçe duvarlarına uygun`,
  },
];

export const PROJECTS = [
  { title: 'Çatı aktarma ve kiremit yenileme', note: 'Örnek uygulama görseli', before_image: '/img/proje-once.webp', after_image: '/img/proje-sonra.webp' },
  { title: 'Saçak ve oluk yenileme', note: 'Örnek uygulama görseli', before_image: '/img/proje2-once.webp', after_image: '/img/proje2-sonra.webp' },
];
