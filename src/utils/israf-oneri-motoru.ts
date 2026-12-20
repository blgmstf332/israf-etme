
import {
    ISRAF_NEDENLERI,
    type GecmisKaydi,
    type IsrafNedeni,
    type Kategori,
} from './urun-veri-modeli';

// Öneri sonucunun veri yapısı
export type IsrafOnerisi = {
  urun: string;
  neden: IsrafNedeni;
  nedenEtiketi: string;
  kategori: Kategori;
  kayitSayisi: number;
  oneri: string;
};

// İsraf nedenlerine göre genel öneriler
const GENEL_ONERILER: Record<IsrafNedeni, string> = {
  bozulma:
    'Ürünlerinizin saklama koşullarını kontrol edin ve tüketebileceğiniz miktarda alışveriş yapın.',

  yanlis_saklama:
    'Ürünlerinizi etiketlerinde belirtilen uygun koşullarda saklayın.',

  fazla_satin_alma:
    'Alışveriş öncesinde ihtiyaç listesi hazırlayın ve gereğinden fazla ürün almayın.',

  fazla_hazirlama:
    'Yemek hazırlarken kişi sayısına uygun porsiyonlar planlayın.',

  tett_gecti:
    'Tavsiye edilen tüketim tarihlerini takip edin. TETT geçmesi, ürünün mutlaka güvensiz olduğu anlamına gelmez.',

  stt_gecti:
    'Son tüketim tarihlerini düzenli kontrol edin. STT geçmiş ürünleri tüketmeyin.',

  kalite_kaybi:
    'Ürünleri uygun koşullarda saklayın ve tazeliklerini koruyacak şekilde tüketim planı oluşturun.',

  cocuk_artigi:
    'Çocuklara başlangıçta küçük porsiyonlar hazırlayıp gerektiğinde ek porsiyon sunun.',

  artan_yemek:
    'Artan yemekleri uygun koşullarda saklayın ve güvenli süre içinde değerlendirin.',

  ambalaj_buyuk:
    'Tüketim miktarınıza uygun, daha küçük ambalajları tercih edin.',

  hazirlama_hatasi:
    'Yemek hazırlarken tariflerdeki miktarları ve pişirme adımlarını kontrol edin.',

  diger:
    'İsraf nedenlerinizi gözden geçirerek tekrarını önleyebileceğiniz alışkanlıkları belirleyin.',
};

// Ürün kategorilerine göre daha özel öneriler
function oneriMetni(
  urun: string,
  kategori: Kategori,
  neden: IsrafNedeni
): string {
  if (kategori === 'Sebze & Meyve' && neden === 'bozulma') {
    return `${urun} için bozulma kayıtlarınız bulunuyor. Daha küçük miktarlarda alışveriş yapmayı ve ürünün türüne uygun saklama koşullarını uygulamayı deneyin.`;
  }

  if (kategori === 'Süt Ürünleri' && neden === 'bozulma') {
    return `${urun} ürününüzde bozulma kaydı var. Ambalajdaki saklama ve açıldıktan sonra tüketim talimatlarına dikkat edin.`;
  }

  if (neden === 'fazla_satin_alma') {
    return `${urun} ürününü gereğinden fazla satın aldığınız kayıtlar bulunuyor. Sonraki alışverişinizde ihtiyacınız olan miktarı önceden belirleyin.`;
  }

  if (neden === 'fazla_hazirlama') {
    return `${urun} ürününü ihtiyacınızdan fazla hazırlamışsınız. Porsiyon miktarınızı önceden planlamayı deneyin.`;
  }

  return GENEL_ONERILER[neden];
}

// Kullanıcının geçmişinden en fazla 3 öneri üret
export function israfOnerileriOlustur(
  gecmis: GecmisKaydi[]
): IsrafOnerisi[] {
  const gruplar = new Map<string, IsrafOnerisi>();

  for (const kayit of gecmis) {
    // Sadece nedeni bilinen israf kayıtlarını değerlendir
    if (kayit.islem !== 'israf' || !kayit.israfNedeni) {
      continue;
    }

    const neden = ISRAF_NEDENLERI.find(
      (item) => item.value === kayit.israfNedeni
    );

    if (!neden) continue;

    const urunAdi = kayit.ad.trim();
    if (!urunAdi) continue;

    // Aynı ürünün farklı büyük/küçük harf yazımlarını birleştir
    const normalAd = urunAdi
      .toLocaleLowerCase('tr-TR')
      .replace(/\s+/g, ' ');

    const anahtar = JSON.stringify([
      normalAd,
      kayit.israfNedeni,
    ]);

    const mevcut = gruplar.get(anahtar);

    if (mevcut) {
      mevcut.kayitSayisi += 1;
    } else {
      gruplar.set(anahtar, {
        urun: urunAdi,
        kategori: kayit.kategori,
        neden: kayit.israfNedeni,
        nedenEtiketi: neden.label,
        kayitSayisi: 1,
        oneri: oneriMetni(
          urunAdi,
          kayit.kategori,
          kayit.israfNedeni
        ),
      });
    }
  }

  return [...gruplar.values()]
    .sort(
      (a, b) =>
        b.kayitSayisi - a.kayitSayisi ||
        a.urun.localeCompare(b.urun, 'tr')
    )
    .slice(0, 3);
}
