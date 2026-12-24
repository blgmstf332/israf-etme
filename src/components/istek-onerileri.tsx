// Alışveriş ekranında "Ne istersin?" kartı: istek seçilir, öneri tek dokunuşla listeye eklenir.
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { UrunGorseli } from '@/components/urun-gorseli';
import type { KatalogUrunu } from '@/katalog/urun-katalogu';
import { Basilabilir, Buton, Cip, CipSirasi } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import { ISTEKLER, istegeGoreOner, type Istek } from '@/utils/alisveris-onerisi';
import type { GecmisKaydi } from '@/utils/urun-veri-modeli';

const SAYFA = 5;

type Props = {
  /** Dolapta ve listede olan ürün adları; bunlar önerilmez */
  evdekiler: string[];
  gecmis: GecmisKaydi[];
  onEkle: (urun: KatalogUrunu) => void;
};

export function IstekOnerileri({ evdekiler, gecmis, onEkle }: Props) {
  const [istek, setIstek] = useState<Istek | null>(null);
  const [bas, setBas] = useState(0);
  const oneriler = useMemo(
    () => (istek ? istegeGoreOner({ istek, evdekiler, gecmis }) : []),
    [istek, evdekiler, gecmis]
  );
  const ilk = bas < oneriler.length ? bas : 0;

  return (
    <View style={styles.kart}>
      <Text style={styles.baslik}>Ne istersin?</Text>
      <Text style={styles.aciklama}>Birini seç, dolabında ve listende olmayan ürünleri önereyim.</Text>
      <CipSirasi style={styles.cipler}>
        {ISTEKLER.map((i) => (
          <Cip
            key={i.value}
            etiket={i.etiket}
            secili={istek === i.value}
            onPress={() => {
              setIstek(istek === i.value ? null : i.value);
              setBas(0);
            }}
          />
        ))}
      </CipSirasi>

      {istek && oneriler.length === 0 && (
        <Text style={styles.aciklama}>Bu gruptaki ürünlerin hepsi dolabında veya listende var.</Text>
      )}
      {oneriler.slice(ilk, ilk + SAYFA).map(({ urun, not, uyari }) => (
        <Animated.View key={`${istek}-${urun.gorsel}`} entering={FadeIn.duration(200)}>
          <Basilabilir
            onPress={() => onEkle(urun)}
            style={styles.satir}
            accessibilityLabel={`${urun.ad}, listeye ekle${not ? `. ${not}` : ''}`}>
            <UrunGorseli ad={urun.ad} kategori={urun.kategori} boyut={44} />
            <View style={styles.bilgi}>
              <Text style={styles.ad} numberOfLines={2}>
                {urun.ad}
              </Text>
              <Text style={[styles.not, uyari && styles.uyari]}>{not ?? urun.kategori}</Text>
            </View>
            <View style={styles.ekle}>
              <Ikon ad="ekle" boyut={20} renk={renk.orman} />
            </View>
          </Basilabilir>
        </Animated.View>
      ))}
      {oneriler.length > SAYFA && (
        <Buton
          baslik="Başka öner"
          ikon="geriYukle"
          tur="ikincil"
          kucuk
          onPress={() => setBas(ilk + SAYFA < oneriler.length ? ilk + SAYFA : 0)}
        />
      )}
      {istek && (
        <Text style={styles.dipnot}>
          Öneriler hazır ürün listesinden gelir, senin kayıtlarına göre sıralanır.
          {istek === 'saglikli' ? ' “Sağlıklı” genel bir gruplamadır, beslenme tavsiyesi değildir.' : ''}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kart: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm, ...golge.yumusak },
  baslik: { ...yazi.baslik3, color: renk.metin },
  aciklama: { fontSize: 13, lineHeight: 18, color: renk.metinIkincil },
  cipler: { paddingHorizontal: 0 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, minHeight: 56 },
  bilgi: { flex: 1, gap: 2 },
  ad: { fontSize: 15, fontWeight: '700', color: renk.metin },
  not: { fontSize: 12, lineHeight: 17, color: renk.metinIkincil },
  uyari: { color: renk.amberKoyu, fontWeight: '600' },
  ekle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dipnot: { fontSize: 12, lineHeight: 17, color: renk.metinSoluk },
});
