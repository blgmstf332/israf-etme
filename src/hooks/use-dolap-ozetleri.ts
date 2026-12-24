// Her dolap için ürün ve acil ürün sayıları (dolap seçimi ve geçiş listesi için).
import { useMemo } from 'react';

import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import { urununDolapId } from '@/utils/profil-modeli';
import { kalanGun } from '@/utils/urun-veri-modeli';

export type DolapOzeti = { urun: number; acil: number };

export function useDolapOzetleri() {
  const { veriler } = useUygulama();
  const { dolaplar, varsayilanDolapId } = useProfil();

  return useMemo(() => {
    const ozetler = new Map<string, DolapOzeti>();
    const toplam: DolapOzeti = { urun: 0, acil: 0 };
    for (const d of dolaplar) ozetler.set(d.id, { urun: 0, acil: 0 });
    for (const urun of veriler.urunler) {
      const id = urununDolapId(urun, dolaplar, varsayilanDolapId);
      const ozet = id ? ozetler.get(id) : undefined;
      const gun = kalanGun(urun.sonTarih);
      const acil = gun !== null && gun <= 3;
      toplam.urun += 1;
      if (acil) toplam.acil += 1;
      if (ozet) {
        ozet.urun += 1;
        if (acil) ozet.acil += 1;
      }
    }
    return { ozetler, toplam };
  }, [veriler.urunler, dolaplar, varsayilanDolapId]);
}

export function ozetMetni(ozet: DolapOzeti | undefined): string {
  if (!ozet || ozet.urun === 0) return 'Boş';
  return ozet.acil > 0 ? `${ozet.urun} ürün · ${ozet.acil} acil` : `${ozet.urun} ürün`;
}
