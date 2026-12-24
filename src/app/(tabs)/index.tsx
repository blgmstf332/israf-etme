import { AnaSayfaIcerik } from '@/components/ekranlar/ana-sayfa-icerik';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { Ekran } from '@/tasarim/bilesenler';

export default function AnaSayfa() {
  const c = useIsrafetmeController();

  return (
    <Ekran>
      <AnaSayfaIcerik c={c} />
    </Ekran>
  );
}
