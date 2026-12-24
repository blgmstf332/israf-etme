/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hataEkle, kalanHak, kalanKilit, kilitleriOku, type PinKilidi } from '@/utils/pin-kilidi';

const T = 1_000_000;

function hataYap(sayi: number): PinKilidi {
  let kilit: PinKilidi | undefined;
  for (let i = 0; i < sayi; i++) kilit = hataEkle(kilit, T);
  return kilit!;
}

test('5. hatada 30 saniye kilitlenir, öncesinde kilit yoktur', () => {
  assert.equal(kalanKilit(hataYap(4), T), 0);
  assert.equal(kalanHak(hataYap(4)), 1);
  assert.equal(kalanKilit(hataYap(5), T), 30_000);
  assert.equal(kalanKilit(hataYap(5), T + 30_000), 0);
});

test('kilit süresi katlanır ve 15 dakikada durur', () => {
  assert.equal(kalanKilit(hataYap(10), T), 60_000);
  assert.equal(kalanKilit(hataYap(15), T), 120_000);
  assert.equal(kalanKilit(hataYap(500), T), 15 * 60_000);
});

test('telefon saati geri alınırsa kilit uzamaz', () => {
  assert.equal(kalanKilit(hataYap(5), T - 999_999), 30_000);
});

test('sayaç kaydedilip okununca korunur; bozuk kayıt uygulamayı durdurmaz', () => {
  const kilitler = { h1: hataYap(5) };
  assert.deepEqual(kilitleriOku(JSON.stringify(kilitler)), kilitler);
  for (const bozuk of [null, '', '{', '[]', 'null', '{"h1":null}', '{"h1":{"hata":"x","bitis":1}}']) {
    assert.deepEqual(kilitleriOku(bozuk), {});
  }
});
