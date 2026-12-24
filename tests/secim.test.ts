/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { gecerliSecim, secimiDegistir } from '@/utils/secim';

test('basılan kayıt seçilir, yeniden basılınca seçimden çıkar', () => {
  let secili: string[] = [];
  for (const id of ['a', 'b', 'c']) secili = secimiDegistir(secili, id);
  assert.deepEqual(secili, ['a', 'b', 'c']);
  assert.deepEqual(secimiDegistir(secili, 'b'), ['a', 'c']);
});

test('filtrelenince görünmeyen ya da silinmiş kayıt seçimde kalmaz', () => {
  assert.deepEqual(gecerliSecim(['a', 'b', 'c'], ['c', 'a', 'z']), ['a', 'c']);
  assert.deepEqual(gecerliSecim(['a'], []), []);
});
