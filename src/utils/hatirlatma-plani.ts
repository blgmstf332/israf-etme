// Son tüketim hatırlatmalarının hangi gün ve saatte gösterileceğini hesaplar.

// 3 gün önce, 1 gün önce ve son gün
const HATIRLATMA_GUNLERI = [3, 1, 0] as const;

// Android bir uygulamaya en fazla 500 zamanlayıcı verir. Tarihi en yakın olanlar
// planlanır; kalanlar stok değiştikçe ya da ana sayfa yeniden açıldıkça sıraya girer.
export const EN_FAZLA_PLAN = 400;

export type HatirlatmaUrunu = {
  id: string;
  ad: string;
  sonTarih: string;
  // Birden fazla profil varsa bildirimde profil adı gösterilir.
  etiket?: string;
};

export type Plan = {
  anahtar: string;
  urunAdi: string;
  etiket?: string;
  kacGunOnce: number;
  tarih: Date;
};

// YYYY-MM-DD tarihini doğrular ve yerel saatte 09.00'a ayarlar.
function sonGunTarihi(metin: string): Date | null {
  const eslesme = /^(\d{4})-(\d{2})-(\d{2})$/.exec(metin);

  if (!eslesme) return null;

  const yil = Number(eslesme[1]);
  const ay = Number(eslesme[2]);
  const gun = Number(eslesme[3]);

  const tarih = new Date(yil, ay - 1, gun, 9, 0, 0, 0);

  if (
    tarih.getFullYear() !== yil ||
    tarih.getMonth() !== ay - 1 ||
    tarih.getDate() !== gun
  ) {
    return null;
  }

  return tarih;
}

// Ürünlerden gelecekteki hatırlatma planlarını hazırlar.
export function planlariOlustur(
  urunler: HatirlatmaUrunu[],
  simdi: number = Date.now()
): Map<string, Plan> {
  const sonuc = new Map<string, Plan>();

  for (const urun of urunler) {
    const sonGun = sonGunTarihi(urun.sonTarih);

    if (sonGun === null) continue;

    for (const kacGunOnce of HATIRLATMA_GUNLERI) {
      const bildirimTarihi = new Date(sonGun);

      // Takvim günü çıkarılır; yaz/kış saati farkına duyarlıdır.
      bildirimTarihi.setDate(
        bildirimTarihi.getDate() - kacGunOnce
      );

      // Geçmiş saatlere bildirim oluşturmayız.
      if (bildirimTarihi.getTime() <= simdi) continue;

      // Ürün adı, tarih veya saat değişirse anahtar da değişir.
      const anahtar = [
        urun.id,
        urun.ad,
        urun.sonTarih,
        kacGunOnce,
        bildirimTarihi.getTime(),
        ...(urun.etiket ? [urun.etiket] : []),
      ].join('|');

      sonuc.set(anahtar, {
        anahtar,
        urunAdi: urun.ad,
        etiket: urun.etiket,
        kacGunOnce,
        tarih: bildirimTarihi,
      });
    }
  }

  if (sonuc.size <= EN_FAZLA_PLAN) return sonuc;
  return new Map(
    [...sonuc].sort(([, a], [, b]) => a.tarih.getTime() - b.tarih.getTime()).slice(0, EN_FAZLA_PLAN)
  );
}
