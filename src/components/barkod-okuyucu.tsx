
import {
    CameraView,
    useCameraPermissions,
} from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import {
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Buton, GirdiAlani, IkonButon } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, kose, renk, yazi } from '@/tasarim/tema';

type Props = {
  visible: boolean;
  onClose: () => void;
  onScanned: (barkod: string) => void;
};

export function BarkodOkuyucu({
  visible,
  onClose,
  onScanned,
}: Props) {
  const [permission, requestPermission] =
    useCameraPermissions();

  const [elleBarkod, setElleBarkod] = useState('');
  const [hata, setHata] = useState('');

  // Aynı barkodun art arda okunmasını engeller.
  const kilit = useRef(false);

  // Pencere her açıldığında alanları sıfırla (render sırasında, efekt olmadan).
  const [oncekiGorunur, setOncekiGorunur] = useState(visible);
  if (visible !== oncekiGorunur) {
    setOncekiGorunur(visible);
    if (visible) {
      setElleBarkod('');
      setHata('');
    }
  }

  useEffect(() => {
    if (visible) kilit.current = false;
  }, [visible]);

  const barkoduGonder = (deger: string) => {
    const barkod = deger.replace(/\s/g, '');

    if (!/^\d{8,14}$/.test(barkod)) {
      setHata('8 ile 14 haneli sayısal barkod gir.');
      return;
    }

    if (kilit.current) return;

    kilit.current = true;
    onScanned(barkod);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Barkod okut
          </Text>
          <IkonButon
            ikon="kapat"
            etiket="Barkod okuyucuyu kapat"
            onPress={onClose}
            zemin={renk.ormanAcik}
            ikonRengi={renk.metinTers}
          />
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.description}>
              Barkodu çerçevenin içine getir; algılandığında otomatik okunur.
            </Text>

            {visible && permission?.granted ? (
              <View style={styles.cameraContainer}>
                <CameraView
                  style={styles.camera}
                  facing="back"
                  barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'itf14'],
                  }}
                  onBarcodeScanned={({ data }) => {
                    barkoduGonder(data);
                  }}
                />
                {/* Köşe işaretli tarama çerçevesi */}
                <View pointerEvents="none" style={styles.scanFrame}>
                  <View style={[styles.kose, styles.koseSolUst]} />
                  <View style={[styles.kose, styles.koseSagUst]} />
                  <View style={[styles.kose, styles.koseSolAlt]} />
                  <View style={[styles.kose, styles.koseSagAlt]} />
                </View>
              </View>
            ) : (
              <View style={styles.permissionBox}>
                <View style={styles.izinIkon}>
                  <Ikon ad="barkod" boyut={34} renk={renk.taze} />
                </View>
                <Text style={styles.permissionText}>
                  {permission === null
                    ? 'Kamera izni kontrol ediliyor…'
                    : 'Barkod okumak için kamera izni gerekiyor.'}
                </Text>
                {permission !== null && !permission.granted && (
                  <Buton
                    baslik="Kameraya izin ver"
                    tur="ters"
                    kucuk
                    onPress={() => {
                      void requestPermission();
                    }}
                  />
                )}
              </View>
            )}

            <View style={styles.manualBox}>
              <Text style={styles.manualTitle}>Barkodu elle gir</Text>
              <GirdiAlani
                placeholder="Örn: 3017620422003"
                value={elleBarkod}
                onChangeText={(deger) => {
                  setElleBarkod(deger);
                  setHata('');
                }}
                keyboardType="number-pad"
                maxLength={14}
                hata={hata || undefined}
                accessibilityLabel="Barkod numarası"
              />
              <Buton baslik="Barkodu sorgula" ikon="ara" onPress={() => barkoduGonder(elleBarkod)} />
            </View>

            <Text style={styles.footer}>
              Ürün bilgileri Open Food Facts üzerinden sorgulanır. Ürün bulunamazsa adı elle girebilirsin.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const KOSE = 34;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: renk.ormanKoyu },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: bosluk.sayfa,
    paddingVertical: bosluk.xs,
  },
  title: { ...yazi.baslik2, color: renk.metinTers },
  content: { padding: bosluk.sayfa, paddingTop: bosluk.xs, gap: bosluk.md },
  description: { ...yazi.govde, color: renk.metinTersIkincil },
  cameraContainer: {
    height: 320,
    borderRadius: kose.xl,
    overflow: 'hidden',
    backgroundColor: renk.orman,
    justifyContent: 'center',
  },
  camera: { ...StyleSheet.absoluteFill },
  scanFrame: { alignSelf: 'center', width: '80%', height: 150 },
  kose: { position: 'absolute', width: KOSE, height: KOSE, borderColor: renk.taze },
  koseSolUst: { left: 0, top: 0, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 14 },
  koseSagUst: { right: 0, top: 0, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 14 },
  koseSolAlt: { left: 0, bottom: 0, borderLeftWidth: 4, borderBottomWidth: 4, borderBottomLeftRadius: 14 },
  koseSagAlt: { right: 0, bottom: 0, borderRightWidth: 4, borderBottomWidth: 4, borderBottomRightRadius: 14 },
  permissionBox: {
    minHeight: 240,
    backgroundColor: renk.orman,
    borderRadius: kose.xl,
    alignItems: 'center',
    justifyContent: 'center',
    padding: bosluk.lg,
    gap: bosluk.md,
  },
  izinIkon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: renk.ormanAcik,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionText: { color: renk.metinTers, textAlign: 'center', ...yazi.govde },
  manualBox: { backgroundColor: renk.krem, padding: bosluk.md, borderRadius: kose.lg, gap: bosluk.sm },
  manualTitle: { ...yazi.baslik3, color: renk.metin },
  footer: { color: renk.metinTersIkincil, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
