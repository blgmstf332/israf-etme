// Ürün adı yazılırken alanın altında fotoğraflı isim önerileri gösterir.
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { UrunGorseli } from '@/components/urun-gorseli';
import { sadelestir, urunOner } from '@/katalog/urun-arama';
import type { KatalogUrunu } from '@/katalog/urun-katalogu';
import { Basilabilir } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, kose, renk } from '@/tasarim/tema';

type Props = {
  yazilan: string;
  onSec: (urun: KatalogUrunu) => void;
};

export function UrunOnerileri({ yazilan, onSec }: Props) {
  const oneriler = urunOner(yazilan);
  // Ad zaten katalogdaki gibi yazılmışsa ya da öneri yoksa listeyi gösterme.
  if (oneriler.length === 0 || oneriler[0].ad === yazilan.trim()) return null;
  const sorguUzunlugu = sadelestir(yazilan).length;

  return (
    <Animated.View entering={FadeIn.duration(160)} style={styles.liste} accessibilityLabel="Ürün adı önerileri">
      {oneriler.map((urun, i) => {
        const bastan = sadelestir(urun.ad).startsWith(sadelestir(yazilan));
        return (
          <Basilabilir
            key={urun.gorsel}
            onPress={() => onSec(urun)}
            olcek={0.985}
            style={[styles.satir, i > 0 && styles.ayirici]}
            accessibilityLabel={`${urun.ad}, ${urun.kategori}`}
            accessibilityHint="Ürün adını, kategoriyi ve birimi doldurur">
            <UrunGorseli ad={urun.ad} kategori={urun.kategori} boyut={44} />
            <View style={styles.bilgi}>
              <Text style={styles.ad} numberOfLines={1}>
                {bastan ? (
                  <>
                    {urun.ad.slice(0, sorguUzunlugu)}
                    <Text style={styles.tamamlanan}>{urun.ad.slice(sorguUzunlugu)}</Text>
                  </>
                ) : (
                  <Text style={styles.tamamlanan}>{urun.ad}</Text>
                )}
              </Text>
              <Text style={styles.kategori} numberOfLines={1}>
                {urun.kategori}
              </Text>
            </View>
            <Ikon ad="ekle" boyut={18} renk={renk.tazeKoyu} />
          </Basilabilir>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  liste: {
    backgroundColor: renk.beyaz,
    borderRadius: kose.md,
    borderWidth: 1,
    borderColor: renk.cizgi,
    overflow: 'hidden',
  },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    paddingHorizontal: bosluk.sm,
    paddingVertical: bosluk.xs,
    minHeight: 60,
  },
  ayirici: { borderTopWidth: 1, borderTopColor: renk.cizgiYumusak },
  bilgi: { flex: 1, gap: 2 },
  ad: { fontSize: 16, color: renk.metinIkincil },
  tamamlanan: { fontWeight: '700', color: renk.metin },
  kategori: { fontSize: 12, color: renk.metinIkincil },
});
