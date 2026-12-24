import { GecmisIcerik } from '@/components/ekranlar/gecmis-icerik';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { Ekran } from '@/tasarim/bilesenler';

export default function GecmisSayfasi() {
  const c = useIsrafetmeController();
  return (
    <Ekran>
      <GecmisIcerik c={c} />
    </Ekran>
  );
}
