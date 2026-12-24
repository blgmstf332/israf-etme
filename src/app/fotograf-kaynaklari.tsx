// Ürün fotoğraflarının sahipleri ve lisansları (Creative Commons atıf koşulu).
import { useRouter } from 'expo-router';
import { FlatList, Linking, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UrunGorseli } from '@/components/urun-gorseli';
import { FOTOGRAF_KAYNAKLARI } from '@/katalog/fotograf-kaynaklari';
import { URUN_KATALOGU } from '@/katalog/urun-katalogu';
import { Basilabilir, IkonButon } from '@/tasarim/bilesenler';
import { bosluk, kose, renk, yazi } from '@/tasarim/tema';

const SATIRLAR = URUN_KATALOGU.filter((urun) => FOTOGRAF_KAYNAKLARI[urun.gorsel] !== undefined);

export default function FotografKaynaklariEkrani() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.sayfa}>
      <View style={styles.ust}>
        <IkonButon ikon="geri" etiket="Geri dön" onPress={() => router.back()} />
        <Text style={styles.baslik} accessibilityRole="header">
          Fotoğraf kaynakları
        </Text>
        <View style={{ width: 48 }} />
      </View>
      <FlatList
        data={SATIRLAR}
        keyExtractor={(urun) => urun.gorsel}
        contentContainerStyle={styles.icerik}
        ListHeaderComponent={
          <Text style={styles.aciklama}>
            Ürün fotoğrafları Wikimedia Commons kaynaklıdır; kırpılıp küçültülmüştür. Ayrıntı için satıra dokun.
          </Text>
        }
        renderItem={({ item }) => {
          const kaynak = FOTOGRAF_KAYNAKLARI[item.gorsel];
          return (
            <Basilabilir
              onPress={() => void Linking.openURL(kaynak.sayfa).catch(() => {})}
              olcek={0.985}
              style={styles.satir}
              accessibilityRole="link"
              accessibilityLabel={`${item.ad} fotoğrafı, ${kaynak.sahip}, ${kaynak.lisans}`}>
              <UrunGorseli ad={item.ad} kategori={item.kategori} boyut={44} />
              <View style={styles.metin}>
                <Text style={styles.ad}>{item.ad}</Text>
                <Text style={styles.kaynak} numberOfLines={2}>
                  {kaynak.sahip} · {kaynak.lisans}
                </Text>
              </View>
            </Basilabilir>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.krem },
  ust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: bosluk.md,
    paddingVertical: bosluk.xs,
  },
  baslik: { ...yazi.baslik3, color: renk.metin },
  icerik: { paddingHorizontal: bosluk.sayfa, paddingBottom: bosluk.xxl, gap: bosluk.xs },
  aciklama: { ...yazi.kucuk, color: renk.metinIkincil, marginBottom: bosluk.xs },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    padding: bosluk.sm,
    backgroundColor: renk.beyaz,
    borderRadius: kose.md,
  },
  metin: { flex: 1, gap: 2 },
  ad: { fontSize: 15, fontWeight: '700', color: renk.metin },
  kaynak: { fontSize: 12, color: renk.metinIkincil },
});
