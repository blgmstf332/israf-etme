// Dolap ekleme ve düzenleme formu (ad + tür).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useProfil } from '@/context/profil-context';
import { Buton, Cip, CipSirasi, GirdiAlani } from '@/tasarim/bilesenler';
import { bosluk } from '@/tasarim/tema';
import {
  DOLAP_ADI_SINIRI,
  DOLAP_TURLERI,
  dolapIkonAdi,
  type DolapTuru,
} from '@/utils/profil-modeli';

type Props = {
  baslangic?: { id: string; ad: string; tur: DolapTuru };
  onTamam: (dolapId: string) => void;
  onVazgec?: () => void;
};

export function DolapFormu({ baslangic, onTamam, onVazgec }: Props) {
  const { dolaplar, dolapEkle, dolapGuncelle } = useProfil();
  const [ad, setAd] = useState(baslangic?.ad ?? '');
  const [tur, setTur] = useState<DolapTuru>(baslangic?.tur ?? 'buzdolabi');
  const [hata, setHata] = useState<string | undefined>();

  const kaydet = () => {
    const temiz = ad.trim();
    if (!temiz) {
      setHata('Dolaba bir ad ver. Örn: Yatak odası dolabı');
      return;
    }
    const ayniAd = dolaplar.some(
      (d) => d.id !== baslangic?.id && d.ad.toLocaleLowerCase('tr-TR') === temiz.toLocaleLowerCase('tr-TR')
    );
    if (ayniAd) {
      setHata('Bu adla bir dolabın zaten var.');
      return;
    }
    if (baslangic) {
      dolapGuncelle(baslangic.id, temiz, tur);
      onTamam(baslangic.id);
    } else {
      onTamam(dolapEkle(temiz, tur).id);
    }
  };

  return (
    <View style={styles.form}>
      <GirdiAlani
        etiket="Dolap adı"
        ikon="buzdolabi"
        placeholder="Örn: Yatak odası dolabı"
        value={ad}
        onChangeText={(t) => {
          setAd(t);
          setHata(undefined);
        }}
        maxLength={DOLAP_ADI_SINIRI}
        hata={hata}
        returnKeyType="done"
        onSubmitEditing={kaydet}
        autoFocus={!baslangic}
      />
      <CipSirasi>
        {DOLAP_TURLERI.map((t) => (
          <Cip
            key={t.value}
            etiket={t.label}
            ikon={dolapIkonAdi(t.value)}
            secili={tur === t.value}
            onPress={() => setTur(t.value)}
          />
        ))}
      </CipSirasi>
      <View style={styles.butonlar}>
        {onVazgec && <Buton baslik="Vazgeç" tur="hayalet" kucuk onPress={onVazgec} style={styles.esnek} />}
        <Buton
          baslik={baslangic ? 'Kaydet' : 'Dolabı ekle'}
          ikon={baslangic ? 'onay' : 'ekle'}
          kucuk
          onPress={kaydet}
          style={styles.esnek}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: bosluk.sm },
  butonlar: { flexDirection: 'row', gap: bosluk.xs },
  esnek: { flex: 1 },
});
