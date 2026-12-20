import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AnaSayfaOzeti } from '@/components/ana-sayfa-ozeti';
import { BildirimYoneticisi } from '@/components/bildirim-yoneticisi';
import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';
import type { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { styles } from '@/styles/israfetme-styles';
import { modernStyles } from '@/styles/modern-ui';
import { kalanGun } from '@/utils/urun-veri-modeli';

type Controller = ReturnType<typeof useIsrafetmeController>;

export function AnaSayfaIcerik({ c }: { c: Controller }) {
  const router = useRouter();
  const { aktifProfil, profiller, dolaplar } = useProfil();
  // Tek profil varsa bildirim metinleri eskisi gibi kalır.
  const cokluProfil = profiller.length > 1;
  const digerKaynaklar = profiller
    .filter((p) => p.id !== aktifProfil.id)
    .map((p) => ({ etiket: p.ad, veriAnahtari: p.veriAnahtari }));
  const {
    urunler,
    gecmis,
    tuketilenSayisi,
    israfSayisi,
    yuklendi,
  } = c;

  return (
    <>
      <TouchableOpacity
        style={profilStil.satir}
        onPress={() => router.push('/profiller')}
        accessibilityRole="button"
        accessibilityLabel={`Profil: ${aktifProfil.ad}. Profilleri ve dolapları yönet`}
      >
        <ProfilRozeti profil={aktifProfil} boyut={36} />
        <View style={profilStil.metinler}>
          <Text style={profilStil.ad}>{aktifProfil.ad}</Text>
          <Text style={profilStil.alt}>
            {dolaplar.length} dolap{cokluProfil ? ' · Profil değiştir' : ' · Yönet'}
          </Text>
        </View>
        <Text style={profilStil.ok}>›</Text>
      </TouchableOpacity>

      <AnaSayfaOzeti
        urunler={urunler}
        gecmis={gecmis}
        kalanGun={kalanGun}
      />

      <Text style={[styles.sectionTitle, modernStyles.bolumBasligi]}>
        Genel Durum
      </Text>
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>{urunler.length}</Text>
          <Text style={styles.summaryLabel}>Stokta</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, styles.greenText]}>
            {tuketilenSayisi}
          </Text>
          <Text style={styles.summaryLabel}>Tüketilen</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryNumber, styles.redText]}>
            {israfSayisi}
          </Text>
          <Text style={styles.summaryLabel}>İsraf</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.button, modernStyles.anaButon]}
        onPress={() => router.push('/alisveris')}
      >
        <Text style={[styles.buttonText, modernStyles.anaButonYazisi]}>
          🛒 Alışveriş Listem
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, modernStyles.anaButon, { backgroundColor: '#174D3A' }]}
        onPress={() => router.push('/israf-kocu')}
      >
        <Text style={[styles.buttonText, modernStyles.anaButonYazisi]}>
          🌱 İsraf Koçu
        </Text>
      </TouchableOpacity>

      <BildirimYoneticisi
        urunler={urunler}
        yuklendi={yuklendi}
        profilEtiketi={cokluProfil ? aktifProfil.ad : undefined}
        digerKaynaklar={digerKaynaklar}
      />
    </>
  );
}

const profilStil = StyleSheet.create({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingVertical: 6,
    marginBottom: 8,
  },
  metinler: { flex: 1 },
  ad: { fontSize: 16, fontWeight: '700', color: '#202A24' },
  alt: { fontSize: 13, color: '#5E6B63' },
  ok: { fontSize: 24, color: '#5E6B63' },
});
