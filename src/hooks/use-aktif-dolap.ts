// Seçili dolaba göre süzülmüş stok, geçmiş ve satın alma kayıtları.
// "Tüm dolaplar" seçiliyse hesabın bütün kayıtları döner.
import { useMemo } from 'react';

import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import { urununDolapId } from '@/utils/profil-modeli';

export function useAktifDolap() {
  const { veriler } = useUygulama();
  const { dolaplar, varsayilanDolapId, dolapFiltresi, aktifDolap } = useProfil();

  return useMemo(() => {
    const dolapIdBul = (kayit: { dolapId?: string }) =>
      urununDolapId(kayit, dolaplar, varsayilanDolapId);
    const uyuyor = (kayit: { dolapId?: string }) =>
      dolapFiltresi === 'tumu' || dolapIdBul(kayit) === dolapFiltresi;

    return {
      aktifDolap,
      dolapFiltresi,
      dolapIdBul,
      urunler: veriler.urunler.filter(uyuyor),
      gecmis: veriler.gecmis.filter(uyuyor),
      satinAlmalar: veriler.satinAlmalar.filter(uyuyor),
    };
  }, [veriler, dolaplar, varsayilanDolapId, dolapFiltresi, aktifDolap]);
}
