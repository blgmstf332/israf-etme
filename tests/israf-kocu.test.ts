/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { israfKocuHesapla, kocKartMesajlari } from '@/utils/israf-kocu';
import { gunSonrasi } from '@/utils/form-yardimcilari';
import { tarihiDuzenle, type GecmisKaydi, type IsrafNedeni } from '@/utils/urun-veri-modeli';

const simdi = new Date('2026-12-24T12:00:00');

function kayitlar(ad: string, adet: number, gunOnce: number, israfNedeni?: IsrafNedeni): GecmisKaydi[] {
  const tarih = new Date(simdi.getTime() - gunOnce * 86_400_000).toISOString();
  return Array.from({ length: adet }, (_, i) => ({
    id: `${ad}-${i}`,
    kayitId: `${ad}-${i}`,
    ad,
    sonTarih: '2027-01-30',
    kategori: 'Diğer',
    miktar: 1,
    birim: 'Adet',
    islem: israfNedeni ? 'israf' : 'tuketildi',
    islemTarihi: tarih,
    israfNedeni,
  }));
}

function mesajlar(gecmis: GecmisKaydi[]) {
  return kocKartMesajlari(israfKocuHesapla({ urunler: [], gecmis, satinAlmalar: [], alisverisAdlari: [], simdi }), simdi);
}

test('koç kartı tek ürüne takılmaz; en yeni israf önce gelir', () => {
  const m = mesajlar([
    ...kayitlar('Çikolata', 4, 30, 'fazla_satin_alma'),
    ...kayitlar('Süt', 2, 1, 'bozulma'),
    ...kayitlar('Süt', 1, 2),
  ]);
  assert.ok(m.length >= 3);
  assert.ok(m[0].startsWith('Süt:'));
  assert.ok(m[1].startsWith('Çikolata:'));
  assert.equal(new Set(m).size, m.length);
});

test('eski israf örüntüsü ana sayfa kartında gösterilmez', () => {
  const m = mesajlar(kayitlar('Çikolata', 5, 90, 'fazla_satin_alma'));
  assert.ok(m.length > 0);
  assert.ok(m.every((x) => !x.startsWith('Çikolata')));
});

test('az kayıtta kalan kayıt sayısı, israfsız kayıtta olumlu mesaj gösterilir', () => {
  assert.match(mesajlar(kayitlar('Çikolata', 3, 1, 'bozulma'))[0], /2 tüketim veya israf kaydı daha/);
  assert.deepEqual(mesajlar(kayitlar('Süt', 6, 1)), ['Kayıtlarında tekrarlayan bir israf örüntüsü görünmüyor.']);
});

test('tarihi geçen ürün "önce bunu tüket" listesine girmez, ayrı listelenir', () => {
  const urun = (ad: string, gun: number) => ({
    id: ad,
    ad,
    sonTarih: tarihiDuzenle(gunSonrasi(gun)) as string,
    kategori: 'Diğer' as const,
    miktar: 1,
    birim: 'Adet' as const,
  });
  const koc = israfKocuHesapla({
    urunler: [urun('Süt', 0), urun('Salatalık', -9), urun('Yoğurt', 3), urun('Pirinç', 60)],
    gecmis: [],
    satinAlmalar: [],
    alisverisAdlari: [],
  });
  assert.deepEqual(koc.onceTuket.map((o) => o.urun.ad), ['Süt', 'Yoğurt']);
  assert.deepEqual(koc.tarihiGecenler.map((o) => o.urun.ad), ['Salatalık']);
});
