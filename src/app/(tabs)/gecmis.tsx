import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

import { GecmisIcerik, SecimCubugu } from '@/components/ekranlar/gecmis-icerik';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { Ekran } from '@/tasarim/bilesenler';
import { gecerliSecim, secimiDegistir } from '@/utils/secim';

export default function GecmisSayfasi() {
  const c = useIsrafetmeController();

  // Çoklu seçim: bir kayda basılı tutunca başlar, seçim boşalınca biter.
  const [secilenler, setSecilenler] = useState<string[]>([]);
  const gorunenIdler = c.filtrelenmisGecmis.map((k) => k.kayitId);
  const seciliIdler = gecerliSecim(secilenler, gorunenIdler);
  const secimModu = seciliIdler.length > 0;
  const birak = useCallback(() => setSecilenler([]), []);

  // Sayfadan ayrılınca seçim kapanır.
  useFocusEffect(useCallback(() => birak, [birak]));

  // Android geri tuşu önce seçimi kapatır.
  useEffect(() => {
    if (!secimModu) return;
    const abonelik = BackHandler.addEventListener('hardwareBackPress', () => {
      birak();
      return true;
    });
    return () => abonelik.remove();
  }, [secimModu, birak]);

  const secim = {
    seciliIdler,
    degistir: (kayitId: string) => setSecilenler(secimiDegistir(seciliIdler, kayitId)),
    birak,
    tumunuSec: () => {
      // Silinecek bütün kayıtlar ekranda görünsün.
      c.setTumGecmisiGoster(true);
      setSecilenler(gorunenIdler);
    },
  };

  return (
    <Ekran ust={secimModu ? <SecimCubugu c={c} secim={secim} /> : undefined}>
      <GecmisIcerik c={c} secim={secim} />
    </Ekran>
  );
}
