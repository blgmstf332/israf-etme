/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EN_FAZLA_PLAN, planlariOlustur } from '@/utils/hatirlatma-plani';

const simdi = new Date(2027, 0, 10, 12).getTime();

test('3 gün önce, 1 gün önce ve son gün 09.00 için hatırlatma kurulur', () => {
  const planlar = [...planlariOlustur([{ id: 'a', ad: 'Süt', sonTarih: '2027-01-20' }], simdi).values()];
  assert.deepEqual(
    planlar.map((p) => [p.kacGunOnce, p.tarih.getDate(), p.tarih.getHours()]),
    [[3, 17, 9], [1, 19, 9], [0, 20, 9]]
  );
});

test('geçmiş saat ve geçersiz tarih için hatırlatma kurulmaz', () => {
  const planlar = planlariOlustur(
    [
      { id: 'a', ad: 'Süt', sonTarih: '2027-01-11' },
      { id: 'b', ad: 'Ekmek', sonTarih: '2027-01-10' },
      { id: 'c', ad: 'Bozuk', sonTarih: '2027-02-31' },
    ],
    simdi
  );
  assert.deepEqual([...planlar.values()].map((p) => [p.urunAdi, p.kacGunOnce]), [['Süt', 0]]);
});

test('çok ürün varsa Android sınırı aşılmaz ve en yakın tarihler öne alınır', () => {
  const urunler = Array.from({ length: 300 }, (_, i) => ({
    id: String(i),
    ad: `Ürün ${i}`,
    sonTarih: i < 299 ? '2027-06-01' : '2027-01-20',
  }));
  const planlar = [...planlariOlustur(urunler, simdi).values()];
  assert.equal(planlar.length, EN_FAZLA_PLAN);
  assert.equal(planlar[0].urunAdi, 'Ürün 299');
});
