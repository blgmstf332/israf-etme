// Ürünün katalogdaki fotoğrafı. Katalogda karşılığı yoksa kategori ikonuna düşer.
// Fotoğraflar uygulamanın içinde gelir; internet gerekmez ve kayıtlı veriye bir şey yazılmaz.
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { URUN_GORSELLERI } from '@/katalog/urun-gorselleri';
import { katalogdaBul } from '@/katalog/urun-arama';
import { Ikon, KATEGORI_IKONLARI } from '@/tasarim/ikon';
import { renk } from '@/tasarim/tema';
import type { Kategori } from '@/utils/urun-veri-modeli';

type Props = { ad: string; kategori: Kategori; boyut?: number };

export function UrunGorseli({ ad, kategori, boyut = 46 }: Props) {
  const urun = katalogdaBul(ad);
  const kaynak = urun ? URUN_GORSELLERI[urun.gorsel] : undefined;
  return (
    <View
      style={[styles.kutu, { width: boyut, height: boyut, borderRadius: boyut * 0.32 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {kaynak !== undefined ? (
        <Image source={kaynak} style={styles.resim} contentFit="cover" recyclingKey={urun?.gorsel} />
      ) : (
        <Ikon ad={KATEGORI_IKONLARI[kategori]} boyut={Math.round(boyut * 0.5)} renk={renk.orman} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: { backgroundColor: renk.nane, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  resim: { width: '100%', height: '100%' },
});
