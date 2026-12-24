/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { URUN_KATALOGU } from '@/katalog/urun-katalogu';
import { ISTEKLER, istegeGoreOner, type Istek } from '@/utils/alisveris-onerisi';
import { listeDosyaAdi, listeMetni } from '@/utils/alisveris-modeli';
import type { GecmisKaydi } from '@/utils/urun-veri-modeli';

const simdi = new Date(2026, 11, 24, 12);
const adlar = (istek: Istek, ek: { evdekiler?: string[]; gecmis?: GecmisKaydi[]; gun?: Date } = {}) =>
  istegeGoreOner({ istek, evdekiler: ek.evdekiler ?? [], gecmis: ek.gecmis ?? [], simdi: ek.gun ?? simdi });

const kayit = (ad: string, islem: 'tuketildi' | 'israf', i: number): GecmisKaydi => ({
  id: `${ad}${i}`,
  kayitId: `${ad}${i}`,
  ad,
  sonTarih: '2026-12-20',
  kategori: 'Diğer',
  miktar: 1,
  birim: 'Adet',
  islem,
  islemTarihi: new Date(2026, 11, 10 + i).toISOString(),
  israfNedeni: islem === 'israf' ? 'bozulma' : undefined,
});

test('istek listelerindeki her ürün katalogda vardır ve tekrarsızdır', () => {
  const katalog = new Set(URUN_KATALOGU.map((u) => u.gorsel));
  for (const { value, urunler } of ISTEKLER) {
    assert.ok(urunler.length >= 12, value);
    assert.equal(new Set(urunler).size, urunler.length, value);
    for (const g of urunler) assert.ok(katalog.has(g), `${value}: ${g}`);
  }
});

test('sağlıklı ile abur cubur ayrı ürünler önerir', () => {
  const saglikli = new Set(adlar('saglikli').map((o) => o.urun.ad));
  const abur = adlar('abur_cubur').map((o) => o.urun.ad);
  assert.ok(saglikli.has('Elma') && abur.includes('Cips'));
  assert.ok(abur.every((ad) => !saglikli.has(ad)));
});

test('dolapta veya listede olan ürün, markalı yazılsa da önerilmez', () => {
  const o = adlar('abur_cubur', { evdekiler: ['Ülker Çikolata 80 g', 'cipsler'] }).map((x) => x.urun.ad);
  assert.ok(!o.includes('Çikolata') && !o.includes('Cips'));
  assert.ok(o.includes('Gofret'));
});

test('daha önce tüketilen öne gelir, sık israf edilen sona kalır ve belirtilir', () => {
  const gecmis = [
    ...[0, 1].map((i) => kayit('Kivi', 'tuketildi', i)),
    ...[0, 1, 2].map((i) => kayit('Elma', 'israf', i)),
  ];
  const o = adlar('saglikli', { gecmis });
  assert.equal(o[0].urun.ad, 'Kivi');
  assert.equal(o[0].not, 'Daha önce 2 kez tükettin.');
  assert.equal(o.at(-1)?.urun.ad, 'Elma');
  assert.equal(o.at(-1)?.uyari, true);
  assert.match(o.at(-1)?.not ?? '', /Son 3 Elma kaydının 3 tanesi israf/);
});

test('kayıt yokken aynı gün aynı sıra, başka gün başka sıra gelir', () => {
  const ad = (gun?: Date) => adlar('saglikli', { gun }).map((o) => o.urun.ad);
  assert.deepEqual(ad(), ad());
  assert.notEqual(ad()[0], ad(new Date(2026, 11, 25))[0]);
  assert.deepEqual([...ad()].sort(), [...ad(new Date(2026, 11, 25))].sort());
});

test('liste, kategoriye göre okunur bir metne çevrilir', () => {
  const u = (id: string, ad: string, miktar: number, birim: 'kg' | 'L', kategori: 'Süt Ürünleri' | 'Sebze & Meyve') => ({ id, ad, miktar, birim, kategori });
  const metin = listeMetni(
    [u('1', 'Elma', 1.5, 'kg', 'Sebze & Meyve'), u('2', 'Süt', 2, 'L', 'Süt Ürünleri'), u('3', 'Muz', 1, 'kg', 'Sebze & Meyve')],
    simdi
  );
  assert.equal(
    metin,
    ['Alışveriş listem (24.12.2026)', '', 'Süt Ürünleri', '[ ] Süt - 2 L', '', 'Sebze & Meyve', '[ ] Elma - 1,5 kg', '[ ] Muz - 1 kg', ''].join('\n')
  );
  assert.equal(listeDosyaAdi(simdi), 'alisveris-listesi-2026-12-24-1200.txt');
});
