// Hatalı PIN denemelerini sınırlar. Sayaç kalıcı saklanır; uygulamayı kapatıp
// açmak denemeleri sıfırlamaz. Her hesabın sayacı ayrıdır.
export const PIN_KILIDI_KEY = 'israfetme_pin_kilidi_v1';
export const MAKS_DENEME = 5;
const ILK_KILIT_MS = 30 * 1000;
const EN_UZUN_KILIT_MS = 15 * 60 * 1000;

export type PinKilidi = { hata: number; bitis: number };
export type PinKilitleri = Record<string, PinKilidi>;

// Kayıt yoksa ya da bozuksa boş sayaçla başlar.
export function kilitleriOku(metin: string | null): PinKilitleri {
  if (metin === null) return {};
  let veri: unknown;
  try {
    veri = JSON.parse(metin);
  } catch {
    return {};
  }
  if (typeof veri !== 'object' || veri === null || Array.isArray(veri)) return {};
  const gecerli = Object.entries(veri as Record<string, Partial<PinKilidi> | null>).filter(
    ([, k]) => Number.isInteger(k?.hata) && (k?.hata ?? 0) > 0 && Number.isFinite(k?.bitis)
  );
  return Object.fromEntries(gecerli) as PinKilitleri;
}

function kilitSuresi(hata: number): number {
  return Math.min(ILK_KILIT_MS * 2 ** (Math.floor(hata / MAKS_DENEME) - 1), EN_UZUN_KILIT_MS);
}

// Kilidin bitmesine kalan süre (ms). Kilit yoksa 0.
// Telefon saati geri alınırsa bekleme, kilidin kendi süresini aşmaz.
export function kalanKilit(kilit: PinKilidi | undefined, simdi: number): number {
  if (!kilit || kilit.bitis <= simdi) return 0;
  return Math.min(kilit.bitis - simdi, kilitSuresi(kilit.hata));
}

// Her 5 hatada bir kilitler; süre 30 saniyeden başlar, ikiye katlanır, 15 dakikada durur.
export function hataEkle(kilit: PinKilidi | undefined, simdi: number): PinKilidi {
  const hata = (kilit?.hata ?? 0) + 1;
  return { hata, bitis: hata % MAKS_DENEME === 0 ? simdi + kilitSuresi(hata) : 0 };
}

export function kalanHak(kilit: PinKilidi): number {
  return MAKS_DENEME - (kilit.hata % MAKS_DENEME);
}
