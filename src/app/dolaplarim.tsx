// Girişten sonra açılan dolap seçimi. Kullanıcı hangi dolaba bakacağını seçer.
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DolapFormu } from '@/components/dolap-formu';
import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';
import { ozetMetni, useDolapOzetleri } from '@/hooks/use-dolap-ozetleri';
import { Basilabilir, IkonButon } from '@/tasarim/bilesenler';
import { Ikon, type IkonAdi } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import { dolapIkonAdi, selamlamaAdi } from '@/utils/profil-modeli';

type Oge =
  | { tip: 'dolap'; id: string; ad: string; ikon: IkonAdi; alt: string; acil: number }
  | { tip: 'tumu'; id: 'tumu'; ad: string; ikon: IkonAdi; alt: string; acil: number }
  | { tip: 'ekle'; id: 'ekle' };

export default function DolaplarimEkrani() {
  const { aktifProfil, dolaplar, dolapSec, cikisYap } = useProfil();
  const { ozetler, toplam } = useDolapOzetleri();
  const [formAcik, setFormAcik] = useState(dolaplar.length === 0);

  const ogeler: Oge[] = [
    ...dolaplar.map<Oge>((d) => ({
      tip: 'dolap',
      id: d.id,
      ad: d.ad,
      ikon: dolapIkonAdi(d.tur),
      alt: ozetMetni(ozetler.get(d.id)),
      acil: ozetler.get(d.id)?.acil ?? 0,
    })),
    ...(dolaplar.length > 1
      ? [{ tip: 'tumu', id: 'tumu', ad: 'Tüm dolaplar', ikon: 'izgara', alt: ozetMetni(toplam), acil: toplam.acil } as Oge]
      : []),
    { tip: 'ekle', id: 'ekle' },
  ];

  const ad = selamlamaAdi(aktifProfil.ad, dolaplar);

  return (
    <SafeAreaView style={styles.ekran} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={styles.esnek} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={ogeler}
          keyExtractor={(o) => o.id}
          numColumns={2}
          columnWrapperStyle={styles.sutun}
          contentContainerStyle={styles.icerik}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Animated.View entering={FadeIn.duration(240)} style={styles.ust}>
              <ProfilRozeti profil={aktifProfil} boyut={48} />
              <View style={styles.esnek}>
                <Text style={styles.selam}>{ad ? `Merhaba, ${ad}` : 'Merhaba'}</Text>
                <Text style={styles.baslik} accessibilityRole="header">
                  Hangi dolaba bakalım?
                </Text>
              </View>
              <IkonButon ikon="cikis" etiket="Hesap değiştir" onPress={() => { void cikisYap(); }} />
            </Animated.View>
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeIn.duration(240).delay(Math.min(index, 6) * 30)} style={styles.hucre}>
              {item.tip === 'ekle' ? (
                <Basilabilir
                  onPress={() => setFormAcik(true)}
                  style={[styles.kart, styles.ekleKart]}
                  accessibilityLabel="Yeni dolap ekle">
                  <View style={[styles.ikonDaire, { backgroundColor: renk.beyaz }]}>
                    <Ikon ad="ekle" boyut={26} renk={renk.orman} />
                  </View>
                  <Text style={styles.kartAd}>Yeni dolap</Text>
                  <Text style={styles.kartAlt}>Örn: Yatak odası dolabı</Text>
                </Basilabilir>
              ) : (
                <Basilabilir
                  onPress={() => dolapSec(item.id)}
                  style={[styles.kart, item.tip === 'tumu' && styles.tumuKart]}
                  accessibilityLabel={`${item.ad}, ${item.alt}`}
                  accessibilityHint="Bu dolabı aç">
                  <View style={[styles.ikonDaire, item.tip === 'tumu' && { backgroundColor: renk.ormanAcik }]}>
                    <Ikon ad={item.ikon} boyut={26} renk={item.tip === 'tumu' ? renk.metinTers : renk.orman} />
                  </View>
                  <Text style={[styles.kartAd, item.tip === 'tumu' && styles.tersYazi]} numberOfLines={3}>
                    {item.ad}
                  </Text>
                  <View style={styles.altSatir}>
                    {item.acil > 0 && <View style={styles.acilNokta} />}
                    <Text style={[styles.kartAlt, item.tip === 'tumu' && styles.tersAlt]}>{item.alt}</Text>
                  </View>
                </Basilabilir>
              )}
            </Animated.View>
          )}
          ListFooterComponent={
            formAcik ? (
              <Animated.View entering={FadeInDown.duration(300)} style={styles.form}>
                <Text style={styles.formBaslik}>Yeni dolap</Text>
                <DolapFormu
                  onTamam={() => setFormAcik(false)}
                  onVazgec={dolaplar.length > 0 ? () => setFormAcik(false) : undefined}
                />
              </Animated.View>
            ) : undefined
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.krem },
  esnek: { flex: 1 },
  icerik: { padding: bosluk.sayfa, gap: bosluk.sm, paddingBottom: 48 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, marginBottom: bosluk.lg },
  selam: { ...yazi.kucuk, color: renk.metinIkincil },
  baslik: { ...yazi.baslik2, fontSize: 20, color: renk.metin },
  sutun: { gap: bosluk.sm },
  hucre: { flex: 1 },
  kart: {
    minHeight: 150,
    padding: bosluk.md,
    borderRadius: kose.lg,
    backgroundColor: renk.beyaz,
    gap: bosluk.xs,
    ...golge.yumusak,
  },
  tumuKart: { backgroundColor: renk.orman },
  ekleKart: { backgroundColor: renk.nane, borderWidth: 1.5, borderColor: renk.naneKoyu, borderStyle: 'dashed', elevation: 0 },
  ikonDaire: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: bosluk.xs,
  },
  kartAd: { ...yazi.baslik3, color: renk.metin },
  tersYazi: { color: renk.metinTers },
  kartAlt: { ...yazi.kucuk, color: renk.metinIkincil },
  tersAlt: { color: renk.metinTersIkincil },
  altSatir: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  acilNokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: renk.amber },
  form: {
    marginTop: bosluk.md,
    padding: bosluk.md,
    borderRadius: kose.lg,
    backgroundColor: renk.beyaz,
    gap: bosluk.sm,
    ...golge.yumusak,
  },
  formBaslik: { ...yazi.baslik3, color: renk.metin },
});
