// Ürün formu için yalnızca giriş kolaylığı sağlayan yardımcılar.
// Doğrulama yine urun-veri-modeli içindeki tarihiDuzenle / miktariDuzenle ile yapılır.
import { kalanGun, miktariDuzenle, miktariGoster, type Birim, type Kategori } from './urun-veri-modeli';

// Yazılan rakamları GG.AA.YYYY biçimine getirir (noktaları otomatik ekler).
export function tarihMaskesi(giris: string): string {
  const rakamlar = giris.replace(/\D/g, '').slice(0, 8);
  if (rakamlar.length <= 2) return rakamlar;
  if (rakamlar.length <= 4) return `${rakamlar.slice(0, 2)}.${rakamlar.slice(2)}`;
  return `${rakamlar.slice(0, 2)}.${rakamlar.slice(2, 4)}.${rakamlar.slice(4)}`;
}

// Bugünden (ya da verilen günden) belirli gün sonrasını GG.AA.YYYY olarak verir.
export function gunSonrasi(gun: number, baslangic: Date = new Date()): string {
  const d = new Date(baslangic);
  d.setDate(d.getDate() + gun);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

export const HIZLI_TARIHLER = [
  { etiket: 'Bugün', gun: 0 },
  { etiket: 'Yarın', gun: 1 },
  { etiket: '3 gün', gun: 3 },
  { etiket: '1 hafta', gun: 7 },
  { etiket: '2 hafta', gun: 14 },
  { etiket: '1 ay', gun: 30 },
  { etiket: '3 ay', gun: 90 },
] as const;

const ADIMLAR: Record<Birim, number> = { Adet: 1, kg: 0.5, g: 50, L: 0.5, mL: 100 };

// Miktarı birimine uygun adımla artırır veya azaltır. Sıfırın altına inmez.
export function miktarAdimla(metin: string, birim: Birim, yon: 1 | -1): string {
  const adim = ADIMLAR[birim];
  const mevcut = miktariDuzenle(metin) ?? 0;
  let yeni = Math.round((mevcut + adim * yon) * 1000) / 1000;
  if (yeni <= 0) yeni = adim;
  return miktariGoster(yeni);
}

// "12 gün sonra · 1 Ocak 2027 Cuma" gibi okunabilir önizleme.
export function tarihOnizleme(iso: string, gun: number | null): string {
  const [y, a, g] = iso.split('-').map(Number);
  const metin = new Date(y, a - 1, g).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  });
  if (gun === null) return metin;
  if (gun < 0) return `${Math.abs(gun)} gün önce · ${metin}`;
  if (gun === 0) return `Bugün · ${metin}`;
  if (gun === 1) return `Yarın · ${metin}`;
  return `${gun} gün sonra · ${metin}`;
}

// Tarihi geçmiş ürün eklenirken sorulacak soru. Tarih geçmemişse null.
export function gecmisTarihSorusu(iso: string): string | null {
  const gun = kalanGun(iso);
  if (gun === null || gun >= 0) return null;
  return `Bu ürünün tarihi ${-gun} gün önce geçmiş. Tarihi kontrol ettin mi?`;
}

// Tarihi geçmiş ürünlerin üstünde gösterilir. Yalnızca tavsiye edilen tarihi (TETT)
// geçen ürün kontrol edilerek tüketilebilir; son tüketim tarihi geçen tüketilmez.
export const TARIHI_GECEN_NOTU =
  'Son tüketim tarihi geçtiyse tüketme, çöpe at. Ambalajda "tavsiye edilen tarih" yazıyorsa kontrol ederek tüket.';

// Yeni eklenen ürünün tarihi çok yakınsa (en fazla 3 gün) gösterilecek uyarı. Değilse null.
export function hizliTuketUyarisi(iso: string, tahmini = false): string | null {
  const gun = kalanGun(iso);
  if (gun === null || gun < 0 || gun > 3) return null;
  const tarih = tahmini ? 'tahmini tarihi' : 'son tüketim tarihi';
  const durum =
    gun === 0 ? `Bu ürünün ${tarih} bugün.` : gun === 1 ? `Bu ürünün ${tarih} yarın.` : `Bu ürünün ${tarih}ne ${gun} gün kaldı.`;
  return `${durum} Lütfen hızlı tüket.${tahmini ? ' Ambalajını da kontrol et.' : ''}`;
}

// Tarihi bilinmeyen ürünler için kategoriye göre varsayılan süre (gün).
// Kaba bir tahmindir, ürünün güvenle yenebileceğini göstermez; ambalajdaki tarih esastır.
export const ONERILEN_RAF_OMRU: Record<Kategori, number> = {
  'Süt Ürünleri': 7,
  'Sebze & Meyve': 5,
  'Et & Balık': 2,
  'Bakliyat & Tahıl': 180,
  İçecek: 90,
  Diğer: 30,
};

// Bilinmeyen tarih için GG.AA.YYYY tahmini. Eklenme tarihi verilirse ondan başlar.
export function tahminiTarih(kategori: Kategori, eklenmeTarihi?: string): string {
  const zaman = eklenmeTarihi ? Date.parse(eklenmeTarihi) : NaN;
  return gunSonrasi(ONERILEN_RAF_OMRU[kategori], Number.isNaN(zaman) ? new Date() : new Date(zaman));
}
