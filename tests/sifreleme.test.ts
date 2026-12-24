/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pinDogrula, pinGecerliMi, pinOzetiOlustur, sha256 } from '@/utils/sifreleme';

test('SHA-256 bilinen test vektörlerini üretir', () => {
  assert.equal(sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(
    sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );
  // Türkçe karakterler UTF-8 olarak işlenir.
  assert.equal(sha256('ş').length, 64);
});

test('PIN yalnızca 4-6 rakam olabilir', () => {
  assert.ok(pinGecerliMi('1234'));
  assert.ok(pinGecerliMi('123456'));
  assert.ok(!pinGecerliMi('123'));
  assert.ok(!pinGecerliMi('1234567'));
  assert.ok(!pinGecerliMi('12a4'));
});

test('PIN düz metin saklanmaz, doğru PIN doğrulanır', () => {
  const ozet = pinOzetiOlustur('2580');
  assert.ok(!JSON.stringify(ozet).includes('2580'));
  assert.ok(pinDogrula('2580', ozet));
  assert.ok(!pinDogrula('0000', ozet));
  // Aynı PIN farklı tuzla farklı özet üretir.
  assert.notEqual(pinOzetiOlustur('2580').ozet, ozet.ozet);
});
