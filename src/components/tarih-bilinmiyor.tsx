// Ürün eklerken bilinmeyen ve geçmiş tarihler için ortak parçalar.
import { Alert, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Basilabilir } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { kose, renk } from '@/tasarim/tema';
import { gecmisTarihSorusu, hizliTuketUyarisi } from '@/utils/form-yardimcilari';
import type { Kategori } from '@/utils/urun-veri-modeli';

// Tarih geçmişse önce sorar, geçmemişse doğrudan ekler.
export function gecmisTarihiOnayla(iso: string, ekle: () => void, duzelt: () => void) {
  const soru = gecmisTarihSorusu(iso);
  if (soru === null) {
    ekle();
    return;
  }
  Alert.alert('Tarihi geçmiş ürün', soru, [
    { text: 'Yine de ekle', onPress: ekle },
    // Pencere kapanmadan odaklanılırsa Android klavyeyi açmaz.
    { text: 'Tarihi düzelt', isPreferred: true, onPress: () => setTimeout(duzelt, 250) },
  ]);
}

// Ürün eklendikten sonra, tarihi çok yakınsa hızlı tüketilmesini hatırlatır.
export function hizliTuketimiHatirlat(iso: string, tahmini: boolean) {
  const uyari = hizliTuketUyarisi(iso, tahmini);
  if (uyari !== null) Alert.alert('Hızlı tüket', uyari, [{ text: 'Tamam' }]);
}

type Props = { secili: boolean; kategori: Kategori; onDegis: (secili: boolean) => void };

export function TarihBilinmiyor({ secili, kategori, onDegis }: Props) {
  return (
    <View style={styles.alan}>
      <Basilabilir
        onPress={() => onDegis(!secili)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: secili }}
        accessibilityLabel="Tarihi bilmiyorum, kategoriye göre tahmin et"
        style={[styles.secenek, secili && styles.secenekSecili]}>
        <View style={[styles.kutu, secili && styles.kutuSecili]}>
          {secili && <Ikon ad="onay" boyut={16} renk={renk.metinTers} />}
        </View>
        <Text style={styles.secenekYazi}>Tarihi bilmiyorum</Text>
      </Basilabilir>
      {secili && (
        <Animated.View entering={FadeIn.duration(250)} style={styles.not} accessibilityLiveRegion="polite">
          <Ikon ad="uyari" boyut={16} renk={renk.amberKoyu} />
          <Text style={styles.notYazi}>
            Tarih, {kategori} kategorisine göre tahmin edildi. Ürünün güvenle yenebileceği anlamına gelmez. Gerçek
            tarihi öğrenince yukarıya yaz.
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  alan: { gap: 8 },
  secenek: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: kose.md,
    borderWidth: 1,
    borderColor: renk.cizgi,
    backgroundColor: renk.beyaz,
  },
  secenekSecili: { borderColor: renk.orman },
  secenekYazi: { flex: 1, fontSize: 14, fontWeight: '600', color: renk.metin },
  kutu: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: renk.metinSoluk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kutuSecili: { backgroundColor: renk.orman, borderColor: renk.orman },
  not: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: kose.md,
    backgroundColor: renk.amberZemin,
  },
  notYazi: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.amberKoyu },
});
