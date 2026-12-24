/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MIGRASYON_YEDEK_KEY,
  PROFIL_STORAGE_KEY,
  profilKaydiniDuzenle,
  profilleriHazirla,
  urununDolapId,
  yeniProfil,
  type KvDepo,
} from '@/utils/profil-modeli';
import { pinOzetiOlustur } from '@/utils/sifreleme';

function depo(baslangic: Record<string, string> = {}) {
  const m = new Map(Object.entries(baslangic));
  let yazma = 0;
  let hataAnahtari: string | null = null;
  const d: KvDepo & { m: Map<string, string>; yazma: () => number; hataVer: (k: string) => void } = {
    m,
    yazma: () => yazma,
    hataVer: (k) => {
      hataAnahtari = k;
    },
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => {
      if (k === hataAnahtari) {
        hataAnahtari = null;
        throw new Error('kesinti');
      }
      yazma++;
      m.set(k, v);
    },
  };
  return d;
}

const V2 = JSON.stringify({
  urunler: [{ id: 'a', ad: 'Süt', sonTarih: '2026-12-25', kategori: 'Süt Ürünleri', miktar: 1, birim: 'L' }],
  gecmis: [],
  satinAlmalar: [],
});

test('boş cihazda ilk hesap mevcut anahtarlarla oluşur', async () => {
  const d = depo();
  const kayit = await profilleriHazirla(d);
  assert.equal(kayit.profiller.length, 1);
  assert.equal(kayit.profiller[0].veriAnahtari, 'israfetme_veriler_v2');
  assert.equal(kayit.dolaplar.length, 1);
  assert.equal(kayit.hatirlananProfilId, undefined);
});

test('migrasyon idempotenttir', async () => {
  const d = depo();
  const ilk = await profilleriHazirla(d);
  const yazma = d.yazma();
  const ikinci = await profilleriHazirla(d);
  assert.equal(d.yazma(), yazma);
  assert.equal(ikinci.aktifProfilId, ilk.aktifProfilId);
});

test('mevcut v2 verisi taşınmaz ve yedeklenir', async () => {
  const d = depo({ israfetme_veriler_v2: V2 });
  await profilleriHazirla(d);
  assert.equal(d.m.get('israfetme_veriler_v2'), V2);
  const yedek = JSON.parse(d.m.get(MIGRASYON_YEDEK_KEY) ?? '{}');
  assert.equal(yedek.kayitlar.israfetme_veriler_v2, V2);
});

test('yarıda kesilen migrasyon güvenle tekrarlanır', async () => {
  const d = depo({ israfetme_veriler_v2: V2 });
  d.hataVer(PROFIL_STORAGE_KEY);
  await assert.rejects(profilleriHazirla(d));
  const ilkYedek = d.m.get(MIGRASYON_YEDEK_KEY);
  assert.ok(ilkYedek);
  await profilleriHazirla(d);
  assert.ok(d.m.has(PROFIL_STORAGE_KEY));
  assert.equal(d.m.get(MIGRASYON_YEDEK_KEY), ilkYedek);
});

test('bozuk kayıt düzeltilir; PIN ve hatırlanan hesap korunur', () => {
  const pin = pinOzetiOlustur('1234');
  const kayit = profilKaydiniDuzenle({
    surum: 1,
    aktifProfilId: 'yok',
    hatirlananProfilId: 'p1',
    profiller: [{ id: 'p1', ad: 'A', veriAnahtari: 'x', alisverisAnahtari: 'y', pin }],
    dolaplar: [{ id: 'z', profilId: 'silinmis', ad: 'Q' }],
  });
  assert.equal(kayit.aktifProfilId, 'p1');
  assert.equal(kayit.hatirlananProfilId, 'p1');
  assert.deepEqual(kayit.profiller[0].pin, pin);
  assert.equal(kayit.dolaplar.length, 1);
  assert.equal(kayit.dolaplar[0].profilId, 'p1');
});

test('silinen dolaptaki ürün varsayılan dolapta görünür', () => {
  const dolaplar = [{ id: 'd1' }, { id: 'd2' }];
  assert.equal(urununDolapId({ dolapId: 'silindi' }, dolaplar, 'd1'), 'd1');
  assert.equal(urununDolapId({}, dolaplar, 'd1'), 'd1');
  assert.equal(urununDolapId({ dolapId: 'd2' }, dolaplar, 'd1'), 'd2');
});

test('yeni hesabın verisi ayrı anahtarda tutulur', () => {
  const p = yeniProfil('Ayşe', '#000');
  assert.ok(p.veriAnahtari.startsWith('israfetme_veriler_v2__'));
  assert.ok(p.alisverisAnahtari.startsWith('israfetme_alisveris_v1__'));
});
