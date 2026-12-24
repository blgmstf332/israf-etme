import { AlisverisEkrani } from '@/components/alisveris-ekrani';
import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import { yeniId } from '@/utils/urun-veri-modeli';

export default function AlisverisSayfasi() {
  const { veriler, setVeriler, alisverisRevizyonu } = useUygulama();
  const { aktifProfil, dolapFiltresi } = useProfil();

  return (
    <AlisverisEkrani
      // Yedek geri yüklenince ya da hesap değişince liste depodan yeniden okunur.
      key={`${aktifProfil.alisverisAnahtari}-${alisverisRevizyonu}`}
      depoAnahtari={aktifProfil.alisverisAnahtari}
      stokUrunleri={veriler.urunler}
      gecmis={veriler.gecmis}
      onStogaAktar={(urun) => {
        setVeriler((onceki) => ({
          ...onceki,
          urunler: [
            ...onceki.urunler,
            {
              id: yeniId(),
              ...urun,
              // Stok ekranında bir dolap seçiliyse oraya eklenir.
              dolapId: dolapFiltresi === 'tumu' ? undefined : dolapFiltresi,
              eklenmeTarihi: new Date().toISOString(),
            },
          ],
        }));
      }}
    />
  );
}
