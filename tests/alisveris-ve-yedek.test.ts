/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { listeyiDuzenle } from '@/utils/alisveris-modeli';
import { yedekDolapKimlikleri } from '@/utils/profil-modeli';
import { miktariDuzenle, verileriDuzenle } from '@/utils/urun-veri-modeli';

const kayit = { id: '1', ad: 'Süt', miktar: 1, birim: 'L', kategori: 'Süt Ürünleri' };

test('alışveriş listesi: geçerli kayıt okunur, fazladan alanlar atılır', () => {
  assert.deepEqual(listeyiDuzenle([{ ...kayit, __proto__: { x: 1 }, fazla: 'x' }]), [kayit]);
});

test('alışveriş listesi: ekranı kilitleyecek bozuk yedek reddedilir', () => {
  for (const bozuk of [
    {},
    null,
    'x',
    [null],
    [{}],
    [{ ...kayit, miktar: -1 }],
    [{ ...kayit, miktar: '1' }],
    [{ ...kayit, birim: 'ton' }],
    [{ ...kayit, kategori: '<script>' }],
  ]) {
    assert.throws(() => listeyiDuzenle(bozuk));
  }
});

test('stok yedeği: bozuk yapı reddedilir, prototip kirletilemez', () => {
  for (const bozuk of [null, [], {}, { urunler: [null], gecmis: [] }, { urunler: [], gecmis: [{ id: 'a' }] }]) {
    assert.throws(() => verileriDuzenle(bozuk));
  }
  const kotu = '{"urunler":[{"id":"a","ad":"x","sonTarih":"y","__proto__":{"yonetici":true}}],"gecmis":[]}';
  const veri = verileriDuzenle(JSON.parse(kotu));
  assert.ok(!('yonetici' in veri.urunler[0]));
  assert.ok(!('yonetici' in {}));
});

test('miktar: 6 basamağa yuvarlanır, sıfıra inen ve aşırı büyük değer reddedilir', () => {
  assert.equal(miktariDuzenle('2,5'), 2.5);
  assert.equal(miktariDuzenle('0,3333333333'), 0.333333);
  for (const g of ['0', '0,0000001', '-1', '1e5', '9'.repeat(30), 'NaN', '']) {
    assert.equal(miktariDuzenle(g), null);
  }
});

test('başka hesabın yedeğinde çakışan dolap kimliği değişir, kendi yedeğinde değişmez', () => {
  const tum = [
    { id: 'd1', profilId: 'p1' },
    { id: 'd2', profilId: 'p2' },
  ];
  const sonuc = yedekDolapKimlikleri([{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }], tum, 'p2');
  assert.deepEqual([...sonuc], [['d1', 'd1__p2'], ['d2', 'd2'], ['d3', 'd3']]);
  // Yedek ikinci kez yüklenince aynı kimlik üretilir; dolap çoğalmaz.
  const sonra = [...tum, { id: 'd1__p2', profilId: 'p2' }];
  assert.equal(yedekDolapKimlikleri([{ id: 'd1' }], sonra, 'p2').get('d1'), 'd1__p2');
});
