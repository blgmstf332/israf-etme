/// <reference types="node" />
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { FOTOGRAF_KAYNAKLARI } from '@/katalog/fotograf-kaynaklari';
import { URUN_KATALOGU } from '@/katalog/urun-katalogu';

const kok = path.resolve(__dirname, '..');

test('her katalog ürününün fotoğrafı, bağlantısı ve lisans bilgisi var', () => {
  const baglantilar = fs.readFileSync(path.join(kok, 'src/katalog/urun-gorselleri.ts'), 'utf8');
  for (const { gorsel } of URUN_KATALOGU) {
    assert.ok(fs.existsSync(path.join(kok, 'assets/urunler', `${gorsel}.webp`)), `${gorsel}: dosya yok`);
    assert.ok(baglantilar.includes(`urunler/${gorsel}.webp`), `${gorsel}: bağlantı yok`);
    const kaynak = FOTOGRAF_KAYNAKLARI[gorsel];
    assert.ok(kaynak?.sahip && kaynak.lisans && kaynak.sayfa.startsWith('https://'), `${gorsel}: kaynak eksik`);
  }
});
