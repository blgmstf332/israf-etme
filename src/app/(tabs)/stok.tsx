import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { StokIcerik } from '@/components/ekranlar/stok-icerik';
import { MiktarIslemiModal } from '@/components/miktar-islemi-modal';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { Basilabilir, BasariBalonu, Ekran, useBasariBalonu } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { golge, kose, renk } from '@/tasarim/tema';

export default function StokSayfasi() {
  const c = useIsrafetmeController();
  const router = useRouter();
  const balon = useBasariBalonu();
  const seciliUrun = c.seciliIslem ? c.urunler.find((urun) => urun.id === c.seciliIslem!.urunId) ?? null : null;

  return (
    <Ekran
      icerikStili={styles.icerik}
      katman={
        <>
      <MiktarIslemiModal
        urun={seciliUrun}
        islem={c.seciliIslem?.islem ?? null}
        onClose={() => c.setSeciliIslem(null)}
        onConfirm={(miktar, neden) => {
          const islem = c.seciliIslem?.islem;
          c.miktarIsleminiKaydet(miktar, neden);
          if (islem === 'tuketildi') balon.goster('Afiyet olsun! Tüketim kaydedildi');
          else if (islem === 'israf' && neden) balon.goster('İsraf kaydedildi');
        }}
      />
      {/* Ekran içeriğinin üstünde yüzen ekleme butonu */}
      <Animated.View entering={ZoomIn.delay(250).springify().damping(14)} style={styles.fabKap} pointerEvents="box-none">
        <Basilabilir
          onPress={() => router.push('/urun-ekle')}
          style={styles.fab}
          olcek={0.94}
          accessibilityLabel="Yeni ürün ekle">
          <Ikon ad="ekle" boyut={22} renk={renk.metinTers} />
          <Text style={styles.fabYazi}>Ürün ekle</Text>
        </Basilabilir>
      </Animated.View>
      <BasariBalonu mesaj={balon.mesaj} />
        </>
      }>
      <StokIcerik c={c} />
    </Ekran>
  );
}

const styles = StyleSheet.create({
  icerik: { paddingHorizontal: 0, paddingBottom: 120 },
  fabKap: { position: 'absolute', right: 20, bottom: 20 },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: renk.orman,
    paddingHorizontal: 20,
    height: 56,
    borderRadius: kose.tam,
    ...golge.belirgin,
  },
  fabYazi: { color: renk.metinTers, fontWeight: '800', fontSize: 16 },
});
