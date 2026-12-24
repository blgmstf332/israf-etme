import { NativeTabs } from 'expo-router/native-tabs';

import { useAktifDolap } from '@/hooks/use-aktif-dolap';
import { renk } from '@/tasarim/tema';
import { kalanGun } from '@/utils/urun-veri-modeli';

export default function TabLayout() {
  const { urunler } = useAktifDolap();
  // Stok sekmesinde süresi geçmiş veya 3 gün içinde dolacak ürün sayısını rozet olarak göster.
  const acil = urunler.filter((u) => {
    const gun = kalanGun(u.sonTarih);
    return gun !== null && gun <= 3;
  }).length;

  return (
    <NativeTabs
      backgroundColor={renk.beyaz}
      indicatorColor={renk.nane}
      iconColor={{ default: renk.metinSoluk, selected: renk.orman }}
      labelStyle={{
        default: { color: renk.metinSoluk, fontSize: 12, fontWeight: '600' },
        selected: { color: renk.orman, fontSize: 12, fontWeight: '800' },
      }}
      tintColor={renk.orman}
      rippleColor={renk.nane}
      badgeBackgroundColor={renk.kirmizi}
      labelVisibilityMode="labeled">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        <NativeTabs.Trigger.Label>Ana Sayfa</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="stok">
        <NativeTabs.Trigger.Icon sf="shippingbox.fill" md="inventory_2" />
        <NativeTabs.Trigger.Label>Stok</NativeTabs.Trigger.Label>
        {/* İçerik verilirse `hidden` yok sayılıyor; 0 iken içerik verilmez. */}
        <NativeTabs.Trigger.Badge hidden={acil === 0}>{acil > 0 ? String(acil) : undefined}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="gecmis">
        <NativeTabs.Trigger.Icon sf="clock.arrow.circlepath" md="history" />
        <NativeTabs.Trigger.Label>Geçmiş</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="istatistik">
        <NativeTabs.Trigger.Icon sf="chart.bar.fill" md="bar_chart" />
        <NativeTabs.Trigger.Label>İstatistik</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="ayarlar">
        <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
        <NativeTabs.Trigger.Label>Ayarlar</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
