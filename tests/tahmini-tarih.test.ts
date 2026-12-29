/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { gecmisTarihSorusu, gunSonrasi, hizliTuketUyarisi, tahminiTarih } from '@/utils/form-yardimcilari';
import { bildirimMetni, planlariOlustur } from '@/utils/hatirlatma-plani';
import { israfKocuHesapla } from '@/utils/israf-kocu';
import { sonTarihMetni, tarihiDuzenle, verileriDuzenle } from '@/utils/urun-veri-modeli';

const iso = (gun: number) => tarihiDuzenle(gunSonrasi(gun)) as string;

test('yalnızca tarihi geçmiş ürün için soru sorulur', () => {
  assert.equal(
    gecmisTarihSorusu(iso(-3)),
    'Bu ürünün tarihi 3 gün önce geçmiş. Tarihi kontrol ettin mi?'
  );
  assert.equal(gecmisTarihSorusu(iso(0)), null);
  assert.equal(gecmisTarihSorusu(iso(5)), null);
  assert.equal(gecmisTarihSorusu('gecersiz'), null);
});

test('hızlı tüket uyarısı yalnızca bugün ile 3 gün arasında verilir', () => {
  assert.equal(hizliTuketUyarisi(iso(0)), 'Bu ürünün son tüketim tarihi bugün. Lütfen hızlı tüket.');
  assert.equal(hizliTuketUyarisi(iso(1)), 'Bu ürünün son tüketim tarihi yarın. Lütfen hızlı tüket.');
  assert.equal(hizliTuketUyarisi(iso(3)), 'Bu ürünün son tüketim tarihine 3 gün kaldı. Lütfen hızlı tüket.');
  assert.match(hizliTuketUyarisi(iso(2), true) ?? '', /tahmini tarihine 2 gün kaldı.*Ambalajını/);
  for (const tarih of [iso(-1), iso(4), 'gecersiz']) assert.equal(hizliTuketUyarisi(tarih), null);
});

test('bilinmeyen tarih kategoriye göre, verilen günden başlayarak tahmin edilir', () => {
  assert.equal(tahminiTarih('Süt Ürünleri'), gunSonrasi(7));
  assert.equal(tahminiTarih('Et & Balık', new Date(2026, 11, 30, 23).toISOString()), '01.01.2027');
  assert.equal(tahminiTarih('Et & Balık', 'bozuk'), gunSonrasi(2));
});

test('tahmini işareti kayıtta ve yedekte korunur, eski kayıtlara eklenmez', () => {
  const urun = { id: 'a', ad: 'Süt', sonTarih: '2027-01-01', kategori: 'Süt Ürünleri', miktar: 1, birim: 'L' };
  const alis = { ...urun, id: 's', urunId: 'a', satinAlmaTarihi: '2026-12-24' };
  const islem = { kayitId: 'k', islem: 'tuketildi', islemTarihi: '2026-12-24T10:00:00.000Z' };
  const oku = (ek: object) =>
    JSON.parse(
      JSON.stringify(
        verileriDuzenle({
          urunler: [{ ...urun, ...ek }],
          gecmis: [{ ...urun, ...islem, ...ek }],
          satinAlmalar: [{ ...alis, ...ek }],
        })
      )
    );

  const yeni = oku({ tarihTahmini: true });
  for (const k of [yeni.urunler[0], yeni.gecmis[0], yeni.satinAlmalar[0]]) assert.equal(k.tarihTahmini, true);

  for (const ek of [{}, { tarihTahmini: false }, { tarihTahmini: 'evet' }]) {
    const eski = oku(ek);
    for (const k of [eski.urunler[0], eski.gecmis[0], eski.satinAlmalar[0]]) assert.ok(!('tarihTahmini' in k));
  }
});

test('tahmini tarih ekranda tahmini diye yazılır', () => {
  assert.equal(sonTarihMetni({ sonTarih: '2027-01-05' }), '05.01.2027');
  assert.equal(sonTarihMetni({ sonTarih: '2027-01-05', tarihTahmini: true }), 'Tahmini 05.01.2027');
});

test('bildirim tahmini tarihi kesin tarih gibi söylemez; gerçek tarih girilince yenilenir', () => {
  const simdi = new Date(2027, 0, 10, 12).getTime();
  const urun = { id: 'a', ad: 'Süt', sonTarih: '2027-01-11' };
  const [kesin] = planlariOlustur([urun], simdi).values();
  const [tahmin] = planlariOlustur([{ ...urun, tarihTahmini: true }], simdi).values();

  assert.equal(bildirimMetni(kesin).mesaj, 'Süt ürününün son tüketim tarihi bugün.');
  assert.match(bildirimMetni(tahmin).baslik, /[Tt]ahmini/);
  assert.match(bildirimMetni(tahmin).mesaj, /tahmini tarihi bugün.*kontrol et/);
  assert.notEqual(kesin.anahtar, tahmin.anahtar);
  // Eski bildirimlerin anahtarı değişmemeli; yoksa hepsi yeniden kurulur.
  assert.equal(kesin.anahtar, `a|Süt|2027-01-11|0|${new Date(2027, 0, 11, 9).getTime()}`);
});

test('koç, tahmini tarihi geçen israfı "tarihi geçmiş" örüntüsüne saymaz', () => {
  const gecmis = (tarihTahmini?: true) =>
    Array.from({ length: 6 }, (_, i) => ({
      id: `u${i}`,
      ad: `Ürün ${i}`,
      sonTarih: '2026-12-01',
      kategori: 'Diğer' as const,
      miktar: 1,
      birim: 'Adet' as const,
      kayitId: `k${i}`,
      islem: 'israf' as const,
      islemTarihi: '2026-12-10T10:00:00.000Z',
      tarihTahmini,
    }));
  const hesapla = (t?: true) =>
    israfKocuHesapla({
      urunler: [],
      gecmis: gecmis(t),
      satinAlmalar: [],
      alisverisAdlari: [],
      simdi: new Date(2026, 11, 24),
    }).gecKalma;
  assert.equal(hesapla()?.sktSonrasi, 6);
  assert.equal(hesapla(true), null);
});
