// Instagram'daki hesap değiştirme gibi hızlı dolap geçişi.
// Başlıktaki dolap adına dokununca alttan bir sayfa açılır.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DolapFormu } from '@/components/dolap-formu';
import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';
import { ozetMetni, useDolapOzetleri } from '@/hooks/use-dolap-ozetleri';
import { Ayirici, Basilabilir } from '@/tasarim/bilesenler';
import { Ikon, type IkonAdi } from '@/tasarim/ikon';
import { bosluk, kose, renk, yazi } from '@/tasarim/tema';
import { dolapIkonAdi } from '@/utils/profil-modeli';

type Props = {
  // 'koyu': koyu zemin üzerinde (ana sayfa), 'acik': krem zemin üzerinde
  ton?: 'acik' | 'koyu';
};

export function DolapGecisi({ ton = 'acik' }: Props) {
  const router = useRouter();
  const { aktifProfil, aktifDolap, dolaplar, dolapFiltresi, dolapSec, cikisYap } = useProfil();
  const { ozetler, toplam } = useDolapOzetleri();
  const insets = useSafeAreaInsets();
  const [acik, setAcik] = useState(false);
  const [formAcik, setFormAcik] = useState(false);

  const baslik = aktifDolap?.ad ?? 'Tüm dolaplar';
  const ikon: IkonAdi = aktifDolap ? dolapIkonAdi(aktifDolap.tur) : 'izgara';
  const koyu = ton === 'koyu';

  const kapat = () => {
    setAcik(false);
    setFormAcik(false);
  };

  const sec = (id: string) => {
    dolapSec(id);
    kapat();
  };

  const satir = (id: string, ad: string, satirIkon: IkonAdi, alt: string) => {
    const secili = dolapFiltresi === id;
    return (
      <Basilabilir
        key={id}
        onPress={() => sec(id)}
        olcek={0.985}
        style={[styles.satir, secili && styles.satirSecili]}
        accessibilityRole="radio"
        accessibilityState={{ selected: secili, checked: secili }}
        accessibilityLabel={`${ad}, ${alt}`}>
        <View style={styles.satirIkon}>
          <Ikon ad={satirIkon} boyut={22} renk={renk.orman} />
        </View>
        <View style={styles.esnek}>
          <Text style={styles.satirAd} numberOfLines={1}>{ad}</Text>
          <Text style={styles.satirAlt}>{alt}</Text>
        </View>
        <View style={[styles.radyo, secili && styles.radyoSecili]}>
          {secili && <Ikon ad="onay" boyut={14} renk={renk.metinTers} />}
        </View>
      </Basilabilir>
    );
  };

  return (
    <>
      <Basilabilir
        onPress={() => setAcik(true)}
        olcek={0.96}
        style={[styles.hap, koyu ? styles.hapKoyu : styles.hapAcik]}
        accessibilityLabel={`Aktif dolap: ${baslik}`}
        accessibilityHint="Dolap değiştirmek için dokun">
        <Ikon ad={ikon} boyut={18} renk={koyu ? renk.taze : renk.orman} />
        <Text style={[styles.hapYazi, koyu && styles.hapYaziKoyu]} numberOfLines={1}>
          {baslik}
        </Text>
        <Ikon ad="asagi" boyut={18} renk={koyu ? renk.metinTersIkincil : renk.metinIkincil} />
      </Basilabilir>

      <Modal visible={acik} transparent animationType="none" statusBarTranslucent onRequestClose={kapat}>
        <Animated.View entering={FadeIn.duration(180)} style={styles.ortu}>
          <Pressable style={StyleSheet.absoluteFill} onPress={kapat} accessibilityLabel="Kapat" />
        </Animated.View>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.alt}
          pointerEvents="box-none">
          <Animated.View
            entering={SlideInDown.springify().damping(18)}
            style={[styles.sayfa, { paddingBottom: insets.bottom + bosluk.md }]}
            accessibilityViewIsModal>
            <View style={styles.tutamac} />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sayfaIcerik}>
              {/* Hesap */}
              <View style={styles.hesap}>
                <ProfilRozeti profil={aktifProfil} boyut={40} />
                <View style={styles.esnek}>
                  <Text style={styles.hesapAd}>{aktifProfil.ad}</Text>
                  <Text style={styles.satirAlt}>{dolaplar.length} dolap</Text>
                </View>
                <Basilabilir
                  onPress={() => {
                    kapat();
                    void cikisYap();
                  }}
                  style={styles.hesapDegistir}
                  accessibilityLabel="Hesap değiştir">
                  <Ikon ad="degistir" boyut={16} renk={renk.orman} />
                  <Text style={styles.hesapDegistirYazi}>Hesap değiştir</Text>
                </Basilabilir>
              </View>
              <Ayirici />

              <Text style={styles.bolum}>DOLAPLARIM</Text>
              {dolaplar.map((d) => satir(d.id, d.ad, dolapIkonAdi(d.tur), ozetMetni(ozetler.get(d.id))))}
              {dolaplar.length > 1 && satir('tumu', 'Tüm dolaplar', 'izgara', ozetMetni(toplam))}

              {formAcik ? (
                <View style={styles.form}>
                  <DolapFormu onTamam={(id) => sec(id)} onVazgec={() => setFormAcik(false)} />
                </View>
              ) : (
                <Basilabilir onPress={() => setFormAcik(true)} style={styles.satir} accessibilityLabel="Yeni dolap ekle">
                  <View style={[styles.satirIkon, styles.ekleIkon]}>
                    <Ikon ad="ekle" boyut={22} renk={renk.orman} />
                  </View>
                  <Text style={styles.satirAd}>Yeni dolap ekle</Text>
                </Basilabilir>
              )}

              <Basilabilir
                onPress={() => {
                  kapat();
                  router.push('/hesabim');
                }}
                style={styles.yonet}
                accessibilityLabel="Hesabım ve dolapları yönet">
                <Ikon ad="ayarlar" boyut={18} renk={renk.metinIkincil} />
                <Text style={styles.yonetYazi}>Dolapları ve hesabı yönet</Text>
              </Basilabilir>
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  esnek: { flex: 1 },
  hap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: bosluk.sm,
    borderRadius: kose.tam,
    alignSelf: 'flex-start',
    maxWidth: 260,
  },
  hapAcik: { backgroundColor: renk.nane },
  hapKoyu: { backgroundColor: 'rgba(247, 246, 240, 0.12)' },
  hapYazi: { ...yazi.govdeKalin, color: renk.orman, flexShrink: 1 },
  hapYaziKoyu: { color: renk.metinTers },
  ortu: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: renk.ortu },
  alt: { flex: 1, justifyContent: 'flex-end' },
  sayfa: {
    backgroundColor: renk.krem,
    borderTopLeftRadius: kose.xl,
    borderTopRightRadius: kose.xl,
    maxHeight: '85%',
    paddingTop: bosluk.xs,
  },
  tutamac: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: renk.cizgi,
    marginBottom: bosluk.xs,
  },
  sayfaIcerik: { paddingHorizontal: bosluk.sayfa, gap: bosluk.xs, paddingBottom: bosluk.sm },
  hesap: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, paddingVertical: bosluk.xs },
  hesapAd: { ...yazi.baslik3, color: renk.metin },
  hesapDegistir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: bosluk.sm,
    borderRadius: kose.tam,
    backgroundColor: renk.nane,
  },
  hesapDegistirYazi: { ...yazi.kucuk, fontWeight: '700', color: renk.orman },
  bolum: { ...yazi.etiket, color: renk.metinSoluk, marginTop: bosluk.sm, marginBottom: 2 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    minHeight: 60,
    paddingHorizontal: bosluk.sm,
    borderRadius: kose.md,
  },
  satirSecili: { backgroundColor: renk.beyaz },
  satirIkon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ekleIkon: { backgroundColor: renk.beyaz, borderWidth: 1, borderColor: renk.naneKoyu, borderStyle: 'dashed' },
  satirAd: { ...yazi.govdeKalin, color: renk.metin },
  satirAlt: { ...yazi.kucuk, color: renk.metinIkincil },
  radyo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: renk.cizgi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radyoSecili: { backgroundColor: renk.orman, borderColor: renk.orman },
  form: { padding: bosluk.sm, borderRadius: kose.md, backgroundColor: renk.beyaz },
  yonet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    marginTop: bosluk.xs,
  },
  yonetYazi: { ...yazi.kucuk, fontWeight: '700', color: renk.metinIkincil },
});
