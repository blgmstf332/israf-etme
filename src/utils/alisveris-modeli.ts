// Alışveriş listesinin kayıt biçimi ve doğrulaması.
// Ekran ve yedekten geri yükleme aynı kuralları kullanır.
import { BIRIMLER, KATEGORILER, miktariGoster, type Birim, type Kategori } from '@/utils/urun-veri-modeli';

export type AlisverisUrunu = {
  id: string;
  ad: string;
  miktar: number;
  birim: Birim;
  kategori: Kategori;
};

// Kayıtları güvenli şekilde okur; geçersiz kayıtta hata verir.
export function listeyiDuzenle(veri: unknown): AlisverisUrunu[] {
  if (!Array.isArray(veri)) {
    throw new Error('Alışveriş listesi geçersiz.');
  }

  return veri.map((ham: unknown) => {
    if (typeof ham !== 'object' || ham === null) {
      throw new Error('Alışveriş kaydı geçersiz.');
    }

    const kayit = ham as Record<string, unknown>;

    if (
      typeof kayit.id !== 'string' ||
      typeof kayit.ad !== 'string' ||
      typeof kayit.miktar !== 'number' ||
      !Number.isFinite(kayit.miktar) ||
      kayit.miktar <= 0 ||
      !KATEGORILER.some((k) => k === kayit.kategori) ||
      !BIRIMLER.some((b) => b === kayit.birim)
    ) {
      throw new Error('Eksik veya geçersiz alışveriş kaydı.');
    }

    return {
      id: kayit.id,
      ad: kayit.ad,
      miktar: kayit.miktar,
      kategori: kayit.kategori as Kategori,
      birim: kayit.birim as Birim,
    };
  });
}

const iki = (n: number) => String(n).padStart(2, '0');

// Listeyi kategoriye göre gruplanmış, işaretlenebilir düz metne çevirir.
export function listeMetni(liste: AlisverisUrunu[], tarih: Date = new Date()): string {
  const satirlar = [`Alışveriş listem (${iki(tarih.getDate())}.${iki(tarih.getMonth() + 1)}.${tarih.getFullYear()})`, ''];
  for (const kategori of KATEGORILER) {
    const urunler = liste.filter((u) => u.kategori === kategori);
    if (urunler.length === 0) continue;
    satirlar.push(kategori, ...urunler.map((u) => `[ ] ${u.ad} - ${miktariGoster(u.miktar)} ${u.birim}`), '');
  }
  return satirlar.join('\n');
}

// Saat de yazılır; aynı gün ikinci kez kaydedilen liste ayırt edilir.
export function listeDosyaAdi(tarih: Date = new Date()): string {
  const gun = `${tarih.getFullYear()}-${iki(tarih.getMonth() + 1)}-${iki(tarih.getDate())}`;
  return `alisveris-listesi-${gun}-${iki(tarih.getHours())}${iki(tarih.getMinutes())}.txt`;
}
