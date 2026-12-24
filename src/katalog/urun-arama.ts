// Katalogda arama: yazarken isim önerme ve kayıtlı ürün adından görsel bulma.
// Saf fonksiyonlardır; kullanıcı verisini değiştirmez ve internet kullanmaz.
import { URUN_KATALOGU, type KatalogUrunu } from './urun-katalogu';

const HARFLER: Record<string, string> = { ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };

/** "Yoğurt " → "yogurt". Türkçe karakter kullanmadan yazanlar da eşleşsin diye harfleri sadeleştirir. */
export function sadelestir(metin: string): string {
  return metin
    .toLocaleLowerCase('tr-TR')
    .replace(/i̇/g, 'i')
    .replace(/[ığüşöçâîû]/g, (h) => HARFLER[h])
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

type AramaKaydi = { urun: KatalogUrunu; sira: number; adlar: { metin: string; kelimeler: string[] }[] };

const KAYITLAR: AramaKaydi[] = URUN_KATALOGU.map((urun, sira) => ({
  urun,
  sira,
  adlar: [urun.ad, ...(urun.es ?? [])].map((ad) => {
    const metin = sadelestir(ad);
    return { metin, kelimeler: metin.split(' ') };
  }),
}));

/** İki kelime arasında en fazla bir harflik fark (ekleme, silme, değiştirme, yer değiştirme) var mı? */
export function birHarfFarkli(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const kalanA = a.slice(i);
  const kalanB = b.slice(i);
  if (kalanA === kalanB) return true;
  return (
    kalanA.slice(1) === kalanB.slice(1) ||
    kalanA.slice(1) === kalanB ||
    kalanA === kalanB.slice(1) ||
    (kalanA.length > 1 &&
      kalanA[0] === kalanB[1] &&
      kalanA[1] === kalanB[0] &&
      kalanA.slice(2) === kalanB.slice(2))
  );
}

const HATALI_YAZIM = 6;

// Küçük puan daha iyi eşleşmedir; eşleşme yoksa null.
function puanla(kayit: AramaKaydi, sorgu: string): number | null {
  let enIyi: number | null = null;
  kayit.adlar.forEach(({ metin, kelimeler }, i) => {
    const anaAd = i === 0;
    let puan: number | null = null;
    if (metin === sorgu) puan = anaAd ? 0 : 1;
    else if (metin.startsWith(sorgu)) puan = anaAd ? 2 : 4;
    else if (kelimeler.some((k) => k.startsWith(sorgu)) || metin.includes(` ${sorgu}`)) puan = anaAd ? 3 : 5;
    else if (sorgu.length >= 4) {
      // Yazım hatası: "yumrta", "domtes". Yarım yazılmış kelimeyle de karşılaştırılır.
      const hatali = [sorgu.length - 1, sorgu.length, sorgu.length + 1].some((n) =>
        metin[0] === sorgu[0] && birHarfFarkli(metin.slice(0, n), sorgu)
      );
      if (hatali) puan = anaAd ? HATALI_YAZIM : HATALI_YAZIM + 1;
    }
    if (puan !== null && (enIyi === null || puan < enIyi)) enIyi = puan;
  });
  return enIyi;
}

/** Yazılan metne uyan katalog ürünleri, en iyi eşleşme önce. En az iki harf ister. */
export function urunOner(yazilan: string, enFazla = 5): KatalogUrunu[] {
  const sorgu = sadelestir(yazilan);
  if (sorgu.length < 2) return [];
  const uyanlar = KAYITLAR.map((kayit) => ({ kayit, puan: puanla(kayit, sorgu) })).filter(
    (s): s is { kayit: AramaKaydi; puan: number } => s.puan !== null
  );
  // Yazım hatası tahminlerini yalnızca doğrudan eşleşme yoksa göster.
  const dogrudan = uyanlar.filter((s) => s.puan < HATALI_YAZIM);
  return (dogrudan.length > 0 ? dogrudan : uyanlar)
    .sort((a, b) => a.puan - b.puan || a.kayit.sira - b.kayit.sira)
    .slice(0, enFazla)
    .map((s) => s.kayit.urun);
}

// "domatesler", "sütü", "peyniri" gibi ekli halleri kabul eder; "sütlaç"ı süt saymaz.
const EK = /^(i|u|si|su|lar|ler|lari|leri)$/;

function kelimeUyar(kelime: string, aranan: string): boolean {
  if (kelime === aranan) return true;
  return aranan.length >= 3 && kelime.startsWith(aranan) && EK.test(kelime.slice(aranan.length));
}

const bellek = new Map<string, KatalogUrunu | null>();

/**
 * Kayıtlı ürün adına karşılık gelen katalog ürünü. "Pınar Süt 1 L" → Süt.
 * Önce en çok kelimesi uyan ad, eşitlikte adın sonuna en yakın olan seçilir;
 * çünkü Türkçede asıl ürün sonda yazılır ("domates salçası" → Salça).
 */
export function katalogdaBul(ad: string): KatalogUrunu | null {
  const metin = sadelestir(ad);
  const onceki = bellek.get(metin);
  if (onceki !== undefined) return onceki;

  const kelimeler = metin.split(' ');
  let bulunan: KatalogUrunu | null = null;
  let enIyi = -1;
  for (const { urun, adlar } of KAYITLAR) {
    for (const { kelimeler: aranan } of adlar) {
      for (let bas = 0; bas + aranan.length <= kelimeler.length; bas++) {
        if (!aranan.every((k, i) => kelimeUyar(kelimeler[bas + i], k))) continue;
        const puan = aranan.length * 100 + bas + aranan.length;
        if (puan > enIyi) {
          enIyi = puan;
          bulunan = urun;
        }
      }
    }
  }
  bellek.set(metin, bulunan);
  return bulunan;
}
