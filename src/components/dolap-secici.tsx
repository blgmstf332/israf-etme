// Dolap seçimi için yatay çip listesi.
// Tek dolap varsa gösterilmez; kullanıcıya gereksiz seçim sunulmaz.
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { dolapIkonu, type Dolap } from '@/utils/profil-modeli';

type Props = {
  dolaplar: Dolap[];
  secili: string;
  onSec: (deger: string) => void;
  // Filtrelerde "Tüm dolaplar" seçeneği.
  tumuSecenegi?: boolean;
};

export function DolapSecici({ dolaplar, secili, onSec, tumuSecenegi }: Props) {
  if (dolaplar.length <= 1) return null;

  const secenekler = [
    ...(tumuSecenegi ? [{ id: 'tumu', etiket: 'Tüm dolaplar' }] : []),
    ...dolaplar.map((d) => ({ id: d.id, etiket: `${dolapIkonu(d.tur)} ${d.ad}` })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={stiller.satir}
    >
      {secenekler.map((s) => {
        const aktif = s.id === secili;
        return (
          <TouchableOpacity
            key={s.id}
            style={[stiller.cip, aktif && stiller.cipAktif]}
            onPress={() => onSec(s.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: aktif }}
          >
            <Text style={[stiller.yazi, aktif && stiller.yaziAktif]}>{s.etiket}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const stiller = StyleSheet.create({
  satir: { gap: 8, paddingVertical: 6 },
  cip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#E5F0E6',
  },
  cipAktif: { backgroundColor: '#173F32' },
  yazi: { fontSize: 14, fontWeight: '600', color: '#173F32' },
  yaziAktif: { color: '#FFFFFF' },
});
