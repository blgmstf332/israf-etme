/**
 * İsteğe göre alışveriş önerisi ("Sağlıklı", "Abur cubur" gibi).
 *
 * Kural tabanlıdır ve çevrimdışı çalışır; eğitilmiş model değildir, tahmin iddiası yoktur.
 * Ürünler elle hazırlanmış listelerden gelir, sıralama kullanıcının kendi kayıtlarına dayanır.
 * "Sağlıklı" genel bir gruplamadır, beslenme veya sağlık tavsiyesi değildir.
 */
import { katalogdaBul } from '@/katalog/urun-arama';
import { URUN_KATALOGU, type KatalogUrunu } from '@/katalog/urun-katalogu';
import { urunUyarilariniHesapla } from '@/utils/israf-kocu';
import type { GecmisKaydi } from '@/utils/urun-veri-modeli';

// Değerler katalogdaki `gorsel` anahtarlarıdır.
export const ISTEKLER = [
  {
    value: 'saglikli',
    etiket: 'Sağlıklı',
    urunler: [
      'elma', 'yogurt', 'brokoli', 'yulaf', 'muz', 'somon', 'havuc', 'ceviz', 'ispanak', 'kefir', 'portakal',
      'yesil-mercimek', 'domates', 'badem', 'avokado', 'yumurta', 'salatalik', 'nohut', 'kivi', 'tam-bugday-ekmegi',
      'marul', 'tavuk-gogsu', 'cilek', 'bulgur', 'lor', 'mandalina', 'kuru-fasulye', 'karnabahar', 'findik', 'nar',
      'kinoa', 'yaban-mersini', 'hamsi', 'roka',
    ],
  },
  {
    value: 'abur_cubur',
    etiket: 'Abur cubur',
    urunler: [
      'cips', 'cikolata', 'patlamis-misir', 'biskuvi', 'dondurma', 'gofret', 'kraker', 'kola', 'kurabiye', 'cekirdek',
      'sekerleme', 'kek', 'gazoz', 'puding', 'lokum', 'pizza', 'patates-kizartmasi', 'kruvasan',
    ],
  },
  {
    value: 'kahvaltilik',
    etiket: 'Kahvaltılık',
    urunler: [
      'yumurta', 'beyaz-peynir', 'zeytin', 'ekmek', 'domates', 'salatalik', 'bal', 'tereyagi', 'kasar', 'cay', 'recel',
      'simit', 'yesil-zeytin', 'sucuk', 'kaymak', 'tahin', 'pekmez', 'labne', 'biber', 'pogaca', 'borek', 'musli',
    ],
  },
  {
    value: 'yemeklik',
    etiket: 'Yemeklik',
    urunler: [
      'sogan', 'makarna', 'kiyma', 'pirinc', 'patates', 'tavuk-gogsu', 'kirmizi-mercimek', 'salca', 'bulgur', 'kabak',
      'nohut', 'mantar', 'kusbasi', 'patlican', 'taze-fasulye', 'balik', 'kuru-fasulye', 'pirasa', 'ispanak', 'sarimsak',
      'biber', 'zeytinyagi',
    ],
  },
  {
    value: 'icecek',
    etiket: 'İçecek',
    urunler: [
      'su', 'ayran', 'maden-suyu', 'cay', 'portakal-suyu', 'kahve', 'limonata', 'bitki-cayi', 'kefir', 'turk-kahvesi',
      'meyve-suyu', 'yesil-cay', 'salgam', 'soguk-cay', 'sut', 'sicak-cikolata',
    ],
  },
] as const;

export type Istek = (typeof ISTEKLER)[number]['value'];

export type AlisverisOnerisi = {
  urun: KatalogUrunu;
  /** Kullanıcının kendi kayıtlarından gelen gerekçe; kayıt yoksa null */
  not: string | null;
  /** Sık israf ediliyorsa true */
  uyari: boolean;
};

const KATALOG = new Map(URUN_KATALOGU.map((u) => [u.gorsel, u]));

// Kayıt yokken her gün aynı ürünler başta kalmasın; aynı gün sıra değişmez.
function gununSirasi(tarih: Date): number {
  return Math.floor(Date.UTC(tarih.getFullYear(), tarih.getMonth(), tarih.getDate()) / 86_400_000);
}

/** İsteğe uyan tüm öneriler: önce daha önce tüketilenler, en sonda sık israf edilenler. */
export function istegeGoreOner({
  istek,
  evdekiler,
  gecmis,
  simdi = new Date(),
}: {
  istek: Istek;
  /** Dolapta ve alışveriş listesinde olan ürün adları */
  evdekiler: string[];
  gecmis: GecmisKaydi[];
  simdi?: Date;
}): AlisverisOnerisi[] {
  const anahtar = (ad: string) => katalogdaBul(ad)?.gorsel;
  const olanlar = new Set(evdekiler.map(anahtar));

  const tuketim = new Map<string, number>();
  for (const k of gecmis) {
    const g = k.islem === 'tuketildi' ? anahtar(k.ad) : undefined;
    if (g) tuketim.set(g, (tuketim.get(g) ?? 0) + 1);
  }
  const uyarilar = new Map<string, string>();
  for (const u of urunUyarilariniHesapla(gecmis).values()) {
    const g = anahtar(u.ad);
    if (g) uyarilar.set(g, u.gerekce);
  }

  const urunler = ISTEKLER.find((i) => i.value === istek)?.urunler ?? [];
  const kaydir = gununSirasi(simdi) % Math.max(urunler.length, 1);
  const puan = (o: AlisverisOnerisi) => (o.uyari ? -1 : tuketim.get(o.urun.gorsel) ?? 0);

  return [...urunler.slice(kaydir), ...urunler.slice(0, kaydir)]
    .flatMap((gorsel): AlisverisOnerisi[] => {
      const urun = KATALOG.get(gorsel);
      if (!urun || olanlar.has(gorsel)) return [];
      const uyari = uyarilar.get(gorsel);
      const kez = tuketim.get(gorsel);
      return [{ urun, uyari: uyari !== undefined, not: uyari ?? (kez ? `Daha önce ${kez} kez tükettin.` : null) }];
    })
    .sort((a, b) => puan(b) - puan(a));
}
