/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { katalogdaBul, urunOner } from '@/katalog/urun-arama';
import { URUN_KATALOGU } from '@/katalog/urun-katalogu';

const ilk = (yazilan: string) => urunOner(yazilan)[0]?.ad;

test('yarım yazılan ürün adını tamamlar', () => {
  assert.equal(ilk('yumur'), 'Yumurta');
  assert.equal(ilk('YUMUR'), 'Yumurta');
  assert.equal(ilk('ıspa'), 'Ispanak');
  assert.equal(ilk('İnc'), 'İncir');
});

test('Türkçe karakter kullanmadan ya da bir harf hatayla yazılanı bulur', () => {
  assert.equal(ilk('sut'), 'Süt');
  assert.equal(ilk('yumrta'), 'Yumurta');
  assert.equal(ilk('domtes'), 'Domates');
});

test('tek harfte ve ilgisiz metinde öneri vermez', () => {
  assert.deepEqual(urunOner('y'), []);
  assert.deepEqual(urunOner('xyzq'), []);
});

test('kayıtlı ürün adından doğru katalog ürününü bulur', () => {
  const beklenen: Record<string, string | undefined> = {
    'Pınar Süt 1 L': 'Süt',
    'domates salçası': 'Salça',
    Sütlaç: 'Sütlaç',
    'Erikli Su 5L': 'Su',
    Domatesler: 'Domates',
    'Muzlu süt': 'Süt',
    Telefon: undefined,
  };
  for (const [ad, urun] of Object.entries(beklenen)) assert.equal(katalogdaBul(ad)?.ad, urun, ad);
});

test('katalogdaki her ad kendi ürününe gider ve görsel anahtarları benzersizdir', () => {
  for (const urun of URUN_KATALOGU) {
    for (const ad of [urun.ad, ...(urun.es ?? [])]) assert.equal(katalogdaBul(ad)?.gorsel, urun.gorsel, ad);
  }
  assert.equal(new Set(URUN_KATALOGU.map((u) => u.gorsel)).size, URUN_KATALOGU.length);
});
