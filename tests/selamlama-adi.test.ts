/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { selamlamaAdi } from '@/utils/profil-modeli';

const dolaplar = [{ ad: 'Buzdolabım' }, { ad: 'Yazlık' }];

test('selamlamada kişinin ilk adı kullanılır', () => {
  assert.equal(selamlamaAdi('Mustafa', dolaplar), 'Mustafa');
  assert.equal(selamlamaAdi('  Ayşe Yılmaz ', dolaplar), 'Ayşe');
  assert.equal(selamlamaAdi('Ali Kiler', dolaplar), 'Ali');
});

test('dolap adı ve varsayılan ad selamlamada kullanılmaz', () => {
  for (const ad of ['Derin Dondurucu', 'derin dondurucu', 'BUZDOLABI', 'Mutfak dolabı', 'Kiler', 'yazlık', 'Ben', '  ']) {
    assert.equal(selamlamaAdi(ad, dolaplar), null, ad);
  }
});
