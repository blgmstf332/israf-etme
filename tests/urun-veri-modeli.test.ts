/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { kalanGun, tarihiDuzenle, tarihiGoster, verileriDuzenle } from '@/utils/urun-veri-modeli';

test('GG.AA.YYYY tarihi doğrulanır ve ISO biçimine çevrilir', () => {
  assert.equal(tarihiDuzenle('25.10.2026'), '2026-10-25');
  assert.equal(tarihiDuzenle('5.1.2027'), '2027-01-05');
  assert.equal(tarihiDuzenle('31.02.2026'), null);
  assert.equal(tarihiDuzenle('abc'), null);
  assert.equal(tarihiGoster('2026-10-25'), '25.10.2026');
});

test('kalan gün bugüne göre hesaplanır', () => {
  const bugun = new Date();
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const yarin = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + 1);
  assert.equal(kalanGun(iso(bugun)), 0);
  assert.equal(kalanGun(iso(yarin)), 1);
  assert.equal(kalanGun('gecersiz'), null);
});

test('kayıtlı veri doğrulanır; dolap bilgisi korunur, eski kayıtlar bozulmaz', () => {
  const veri = verileriDuzenle({
    urunler: [
      { id: 'a', ad: 'Süt', sonTarih: '2026-01-01', dolapId: 'd1' },
      { id: 'b', ad: 'Ekmek', sonTarih: '2026-01-01' },
    ],
    gecmis: [],
  });
  assert.equal(veri.urunler[0].dolapId, 'd1');
  assert.equal(veri.urunler[0].kategori, 'Diğer');
  assert.ok(!('dolapId' in JSON.parse(JSON.stringify(veri.urunler[1]))));
  assert.deepEqual(veri.satinAlmalar, []);
  assert.throws(() => verileriDuzenle({ urunler: 'bozuk', gecmis: [] }));
});
