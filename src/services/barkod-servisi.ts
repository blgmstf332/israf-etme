
import type { Birim, Kategori } from '@/utils/urun-veri-modeli';

export type UrunBilgisi = {
  ad: string;
  barkod: string;
  /** Ambalaj miktarı (bulunamazsa yok) */
  miktar?: number;
  birim?: Birim;
  /** Open Food Facts kategorilerinden tahmin (bulunamazsa yok) */
  kategori?: Kategori;
};

type ApiUrunu = {
  product_name?: unknown;
  product_name_tr?: unknown;
  brands?: unknown;
  quantity?: unknown;
  product_quantity?: unknown;
  product_quantity_unit?: unknown;
  categories_tags?: unknown;
};

// g/ml cinsinden değeri uygulamanın birimlerine çevirir (1000 ve üstü kg/L olur).
function birimeCevir(deger: number, tur: 'g' | 'ml'): { miktar: number; birim: Birim } {
  const yuvarla = (n: number) => Math.round(n * 1000) / 1000;
  if (tur === 'g') return deger >= 1000 ? { miktar: yuvarla(deger / 1000), birim: 'kg' } : { miktar: yuvarla(deger), birim: 'g' };
  return deger >= 1000 ? { miktar: yuvarla(deger / 1000), birim: 'L' } : { miktar: yuvarla(deger), birim: 'mL' };
}

// "1 L", "500 g", "6 x 200 ml", "1,5 lt" gibi ambalaj miktarlarını çözer.
export function miktarCoz(
  quantity: unknown,
  productQuantity: unknown,
  productQuantityUnit: unknown
): { miktar: number; birim: Birim } | null {
  const metin = typeof quantity === 'string' ? quantity.trim().toLocaleLowerCase('tr-TR') : '';

  // Çoklu paket: "6 x 200 ml" → 6 Adet
  const coklu = /^(\d+)\s*[x×*]\s*\d/.exec(metin);
  if (coklu) {
    const adet = Number(coklu[1]);
    if (adet > 0) return { miktar: adet, birim: 'Adet' };
  }

  // Yapılandırılmış alan (Open Food Facts g veya ml olarak tutar)
  const sayi = typeof productQuantity === 'number' ? productQuantity : Number(productQuantity);
  const birim = typeof productQuantityUnit === 'string' ? productQuantityUnit.toLowerCase() : '';
  if (Number.isFinite(sayi) && sayi > 0 && (birim === 'g' || birim === 'ml')) {
    return birimeCevir(sayi, birim);
  }

  // Metinden çözümleme
  const eslesme = /([\d]+(?:[.,]\d+)?)\s*(kg|gr|g|lt|l|cl|ml)\b/.exec(metin);
  if (eslesme) {
    const deger = Number(eslesme[1].replace(',', '.'));
    if (!Number.isFinite(deger) || deger <= 0) return null;
    switch (eslesme[2]) {
      case 'kg':
        return birimeCevir(deger * 1000, 'g');
      case 'g':
      case 'gr':
        return birimeCevir(deger, 'g');
      case 'l':
      case 'lt':
        return birimeCevir(deger * 1000, 'ml');
      case 'cl':
        return birimeCevir(deger * 10, 'ml');
      case 'ml':
        return birimeCevir(deger, 'ml');
    }
  }
  return null;
}

const KATEGORI_ESLESMELERI: { kategori: Kategori; etiketler: string[] }[] = [
  { kategori: 'Süt Ürünleri', etiketler: ['dairies', 'milks', 'cheeses', 'yogurts', 'butters', 'creams', 'fermented-milk-products'] },
  { kategori: 'Et & Balık', etiketler: ['meats', 'poultries', 'fishes', 'seafood', 'sausages', 'hams', 'meat-based-products'] },
  { kategori: 'Sebze & Meyve', etiketler: ['fruits', 'vegetables', 'fresh-fruits', 'fresh-vegetables', 'fruits-and-vegetables-based-foods', 'salads'] },
  { kategori: 'Bakliyat & Tahıl', etiketler: ['legumes', 'pulses', 'cereals-and-potatoes', 'cereals-and-their-products', 'pastas', 'rices', 'breads', 'flours', 'breakfast-cereals'] },
  { kategori: 'İçecek', etiketler: ['beverages', 'waters', 'juices', 'sodas', 'teas', 'coffees'] },
];

// Open Food Facts kategori etiketlerinden uygulama kategorisini tahmin eder.
// Süt ürünleri önce bakılır (süt hem "dairies" hem "beverages" altında olabilir).
export function kategoriTahmin(etiketler: unknown): Kategori | undefined {
  if (!Array.isArray(etiketler)) return undefined;
  const temiz = etiketler
    .filter((e): e is string => typeof e === 'string')
    .map((e) => e.replace(/^[a-z]{2}:/, '').toLowerCase());
  for (const { kategori, etiketler: aday } of KATEGORI_ESLESMELERI) {
    if (temiz.some((e) => aday.includes(e))) return kategori;
  }
  return undefined;
}

type ApiYaniti = {
  product?: ApiUrunu | null;
};

export async function barkoddanUrunBul(
  barkod: string
): Promise<UrunBilgisi | null> {
  if (!/^\d{8,14}$/.test(barkod)) {
    throw new Error('Geçersiz barkod numarası.');
  }

  const url =
    'https://world.openfoodfacts.org/api/v3/product/' +
    encodeURIComponent(barkod) +
    '?fields=product_name,product_name_tr,brands,quantity,product_quantity,product_quantity_unit,categories_tags&lc=tr';

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'IsrafEtme/1.0 (https://github.com/blgmstf332/israf-etme)',
      },
      signal: controller.signal,
    });

    // Veri tabanında bulunmayan ürün.
    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(
        `Ürün sorgulanamadı. HTTP ${response.status}`
      );
    }

    const veri: ApiYaniti = await response.json();
    const urun = veri.product;

    if (!urun) return null;

    // Türkçe ürün adı varsa öncelikli kullan.
    const turkceAd =
      typeof urun.product_name_tr === 'string'
        ? urun.product_name_tr.trim()
        : '';

    const genelAd =
      typeof urun.product_name === 'string'
        ? urun.product_name.trim()
        : '';

    const ad = turkceAd || genelAd;

    if (ad === '') return null;

    const marka =
      typeof urun.brands === 'string'
        ? urun.brands.split(',')[0].trim()
        : '';

    // Marka adı ürün adında yoksa başına ekle.
    const tamAd =
      marka &&
      !ad.toLocaleLowerCase('tr-TR').includes(
        marka.toLocaleLowerCase('tr-TR')
      )
        ? `${marka} ${ad}`
        : ad;

    const miktar = miktarCoz(urun.quantity, urun.product_quantity, urun.product_quantity_unit);
    const kategori = kategoriTahmin(urun.categories_tags);

    return {
      // Formdaki ürün adı sınırıyla aynı.
      ad: tamAd.slice(0, 80).trim(),
      barkod,
      ...(miktar ?? {}),
      ...(kategori ? { kategori } : {}),
    };
  } finally {
    clearTimeout(timeout);
  }
}
