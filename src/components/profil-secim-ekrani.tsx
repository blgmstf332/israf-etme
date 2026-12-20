// Birden fazla profil varsa açılışta "Kim kullanıyor?" seçimi.
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';

export function ProfilSecimEkrani() {
  const { profiller, aktifProfil, profilSec } = useProfil();
  // Uygulama her açıldığında bir kez sorulur.
  const [secildi, setSecildi] = useState(false);

  const gorunur = !secildi && profiller.length > 1;

  const sec = async (profilId: string) => {
    setSecildi(true);
    await profilSec(profilId);
  };

  return (
    <Modal
      visible={gorunur}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={() => setSecildi(true)}
    >
      <View style={stiller.arka}>
        <View style={stiller.kutu} accessibilityViewIsModal>
          <Text style={stiller.baslik} accessibilityRole="header">
            Kim kullanıyor?
          </Text>
          <Text style={stiller.aciklama}>
            Her profilin kendi dolapları ve kayıtları vardır.
          </Text>
          <ScrollView style={stiller.liste}>
            {profiller.map((profil) => (
              <Pressable
                key={profil.id}
                onPress={() => { void sec(profil.id); }}
                style={({ pressed }) => [
                  stiller.satir,
                  profil.id === aktifProfil.id && stiller.satirAktif,
                  pressed && stiller.basili,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${profil.ad} profiliyle devam et`}
              >
                <ProfilRozeti profil={profil} boyut={44} />
                <Text style={stiller.ad}>{profil.ad}</Text>
                {profil.id === aktifProfil.id && (
                  <Text style={stiller.sonKullanilan}>Son kullanılan</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const stiller = StyleSheet.create({
  arka: {
    flex: 1,
    backgroundColor: 'rgba(23, 63, 50, 0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  kutu: {
    backgroundColor: '#F7F6F0',
    borderRadius: 24,
    padding: 22,
    maxHeight: '80%',
  },
  baslik: { fontSize: 22, fontWeight: '800', color: '#173F32' },
  aciklama: { fontSize: 14, color: '#5E6B63', marginTop: 4, marginBottom: 14 },
  liste: { flexGrow: 0 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  satirAktif: { borderWidth: 1.5, borderColor: '#77A96B' },
  basili: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  ad: { flex: 1, fontSize: 17, fontWeight: '700', color: '#202A24' },
  sonKullanilan: { fontSize: 12, color: '#5E6B63' },
});
