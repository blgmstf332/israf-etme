
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Basilabilir, Buton, Cip } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, kose, renk, yazi } from '@/tasarim/tema';

import {
  ISRAF_NEDENLERI,
  type IslemTuru,
  type IsrafNedeni,
} from '@/utils/urun-veri-modeli';

type UrunBilgisi = {
  id: string;
  ad: string;
  miktar: number;
  birim: string;
};

type Props = {
  urun: UrunBilgisi | null;
  islem: IslemTuru | null;
  onClose: () => void;
  onConfirm: (
    miktar: number,
    israfNedeni?: IsrafNedeni
  ) => void;
};

export function MiktarIslemiModal({
  urun,
  islem,
  onClose,
  onConfirm,
}: Props) {
  const [miktarMetni, setMiktarMetni] = useState('');
  const [secilenNeden, setSecilenNeden] =
    useState<IsrafNedeni | null>(null);
  const [hata, setHata] = useState('');

  // Pencere açıldığında alanları sıfırla (render sırasında, efekt olmadan).
  const pencereAnahtari = urun && islem ? `${urun.id}|${urun.miktar}|${islem}` : null;
  const [oncekiAnahtar, setOncekiAnahtar] = useState<string | null>(null);
  if (pencereAnahtari !== oncekiAnahtar) {
    setOncekiAnahtar(pencereAnahtari);
    if (urun && islem) {
      setMiktarMetni(String(urun.miktar).replace('.', ','));
      setSecilenNeden(null);
      setHata('');
    }
  }

  const israfMi = islem === 'israf';
  const insets = useSafeAreaInsets();
  const vurgu = israfMi ? renk.kirmiziKoyu : renk.orman;

  const onayla = () => {
    if (!urun || !islem) return;

    const metin = miktarMetni.trim();
    const sayi = Number(metin.replace(',', '.'));

    // Miktar doğrulama
    if (
      !/^\d+([.,]\d{1,6})?$/.test(metin) ||
      !Number.isFinite(sayi) ||
      sayi <= 0
    ) {
      setHata(
        'Geçerli bir miktar gir. Örnek: 1 veya 0,5'
      );
      return;
    }

    // Stok kontrolü
    if (sayi > urun.miktar) {
      setHata(
        `Stokta yalnızca ${urun.miktar} ${urun.birim} var.`
      );
      return;
    }

    // İsraf işleminde neden seçimi zorunlu.
    if (israfMi && secilenNeden === null) {
      setHata('Lütfen bir israf nedeni seçin.');
      return;
    }

    setHata('');

    onConfirm(
      sayi,
      israfMi ? secilenNeden! : undefined
    );
  };

  return (
    <Modal
      visible={urun !== null && islem !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Pencereyi kapat" />
        <Animated.View
          entering={SlideInDown.springify().damping(20).stiffness(180)}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, bosluk.md) + bosluk.xs }]}
        >
          <View style={styles.tutamac} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} nestedScrollEnabled>
            {urun !== null && (
              <>
                <View style={styles.baslikSatiri}>
                  <View style={[styles.baslikIkon, { backgroundColor: israfMi ? renk.kirmiziZemin : renk.nane }]}>
                    <Ikon ad={israfMi ? 'geriDonusum' : 'onay'} boyut={24} renk={vurgu} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title} accessibilityRole="header">
                      {israfMi ? 'İsraf edildi' : 'Tüketildi'}
                    </Text>
                    <Text style={styles.productName} numberOfLines={1}>
                      {urun.ad} · stokta {String(urun.miktar).replace('.', ',')} {urun.birim}
                    </Text>
                  </View>
                </View>

                <Text style={styles.label}>{israfMi ? 'İsraf edilen' : 'Tüketilen'} miktar</Text>
                <View style={[styles.inputRow, hata !== '' && !israfMi && styles.inputHata]}>
                  <TextInput
                    style={styles.input}
                    value={miktarMetni}
                    onChangeText={(deger) => {
                      setMiktarMetni(deger);
                      setHata('');
                    }}
                    keyboardType="decimal-pad"
                    placeholder="Örn: 0,5"
                    placeholderTextColor={renk.metinSoluk}
                    selectTextOnFocus
                    accessibilityLabel={`${israfMi ? 'İsraf edilen' : 'Tüketilen'} miktar, ${urun.birim}`}
                  />
                  <Text style={styles.unit}>{urun.birim}</Text>
                </View>
                <View style={styles.hizli}>
                  <Cip
                    etiket="Tamamı"
                    secili={miktarMetni === String(urun.miktar).replace('.', ',')}
                    onPress={() => {
                      setMiktarMetni(String(urun.miktar).replace('.', ','));
                      setHata('');
                    }}
                  />
                  {urun.miktar > 1 && (
                    <Cip
                      etiket="Yarısı"
                      secili={miktarMetni === String(urun.miktar / 2).replace('.', ',')}
                      onPress={() => {
                        setMiktarMetni(String(urun.miktar / 2).replace('.', ','));
                        setHata('');
                      }}
                    />
                  )}
                  {urun.miktar > 1 && (
                    <Cip
                      etiket={`1 ${urun.birim}`}
                      secili={miktarMetni === '1'}
                      onPress={() => {
                        setMiktarMetni('1');
                        setHata('');
                      }}
                    />
                  )}
                </View>

                {israfMi && (
                  <View style={styles.nedenAlani}>
                    <Text style={styles.label}>Neden israf oldu?</Text>
                    <View style={styles.nedenler} accessibilityRole="radiogroup">
                      {ISRAF_NEDENLERI.map((neden) => (
                        <Cip
                          key={neden.value}
                          etiket={neden.label}
                          secili={secilenNeden === neden.value}
                          vurguRengi={renk.kirmiziKoyu}
                          onPress={() => {
                            setSecilenNeden(neden.value);
                            setHata('');
                          }}
                        />
                      ))}
                    </View>
                  </View>
                )}

                {hata !== '' && (
                  <Animated.View entering={FadeIn} style={styles.hataKutu} accessibilityLiveRegion="polite">
                    <Ikon ad="uyari" boyut={16} renk={renk.kirmiziKoyu} />
                    <Text style={styles.error}>{hata}</Text>
                  </Animated.View>
                )}

                <View style={styles.buttons}>
                  <Basilabilir onPress={onClose} style={styles.cancelButton} accessibilityLabel="İptal">
                    <Text style={styles.cancelText}>İptal</Text>
                  </Basilabilir>
                  <Buton
                    baslik="Kaydet"
                    ikon="onay"
                    tur={israfMi ? 'tehlike' : 'birincil'}
                    onPress={onayla}
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            )}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: renk.ortu, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: renk.krem,
    borderTopLeftRadius: kose.xl,
    borderTopRightRadius: kose.xl,
    paddingHorizontal: bosluk.sayfa,
    paddingTop: bosluk.xs,
    maxHeight: '88%',
  },
  tutamac: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: renk.cizgi,
    marginBottom: bosluk.md,
  },
  baslikSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, marginBottom: bosluk.xs },
  baslikIkon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { ...yazi.baslik2, color: renk.metin },
  productName: { fontSize: 14, color: renk.metinIkincil, marginTop: 2 },
  label: { fontSize: 14, fontWeight: '700', color: renk.metin, marginTop: bosluk.md, marginBottom: bosluk.xs },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: renk.beyaz,
    borderRadius: kose.md,
    borderWidth: 1.5,
    borderColor: renk.cizgi,
    paddingHorizontal: bosluk.md,
  },
  inputHata: { borderColor: renk.kirmizi },
  input: { flex: 1, fontSize: 28, fontWeight: '800', color: renk.metin, paddingVertical: 12, fontVariant: ['tabular-nums'] },
  unit: { fontSize: 16, fontWeight: '700', color: renk.metinIkincil },
  hizli: { flexDirection: 'row', gap: bosluk.xs, marginTop: bosluk.sm, flexWrap: 'wrap' },
  nedenAlani: { marginTop: bosluk.xs },
  nedenler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.xs },
  hataKutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: renk.kirmiziZemin,
    borderRadius: kose.sm,
    padding: bosluk.sm,
    marginTop: bosluk.md,
  },
  error: { flex: 1, color: renk.kirmiziKoyu, fontSize: 13, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: bosluk.sm, marginTop: bosluk.lg },
  cancelButton: {
    minHeight: 52,
    paddingHorizontal: bosluk.lg,
    borderRadius: kose.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: renk.yuzeyIkincil,
  },
  cancelText: { color: renk.metin, fontWeight: '700', fontSize: 16 },
});
