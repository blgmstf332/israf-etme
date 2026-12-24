// Profilin baş harfini renkli bir daire içinde gösterir.
import { StyleSheet, Text, View } from 'react-native';

import type { Profil } from '@/utils/profil-modeli';

type Props = {
  profil: Pick<Profil, 'ad' | 'renk'>;
  boyut?: number;
};

export function ProfilRozeti({ profil, boyut = 36 }: Props) {
  const harf = profil.ad.trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';

  return (
    <View
      style={[
        stiller.daire,
        {
          width: boyut,
          height: boyut,
          borderRadius: boyut / 2,
          backgroundColor: profil.renk,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[stiller.harf, { fontSize: boyut * 0.45 }]}>{harf}</Text>
    </View>
  );
}

const stiller = StyleSheet.create({
  daire: { alignItems: 'center', justifyContent: 'center' },
  harf: { color: '#FFFFFF', fontWeight: '800' },
});
