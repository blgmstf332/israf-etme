import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutLeft, LinearTransition } from 'react-native-reanimated';

import { DolapGecisi } from '@/components/dolap-gecisi';
import { UrunKarti } from '@/components/urun-karti';
import { useProfil } from '@/context/profil-context';
import type { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { BosDurum, Buton, Cip, CipSirasi, GirdiAlani, IkonButon, SayfaBasligi } from '@/tasarim/bilesenler';
import { KATEGORI_IKONLARI } from '@/tasarim/ikon';
import { bosluk, renk } from '@/tasarim/tema';
import { KATEGORILER, kalanGun } from '@/utils/urun-veri-modeli';

type Controller = ReturnType<typeof useIsrafetmeController>;

export function StokIcerik({ c }: { c: Controller }) {
  const router = useRouter();
  const { aktifDolap } = useProfil();
  const {
    yuklendi,
    yuklemeHatasi,
    urunler,
    aramaMetni,
    setAramaMetni,
    kategoriFiltresi,
    setKategoriFiltresi,
    yalnizcaAcil,
    setYalnizcaAcil,
    gorunenUrunler,
    urunTamamla,
    urunSil,
    dolabiBosalt,
  } = c;

  const acilSayisi = urunler.filter((u) => {
    const gun = kalanGun(u.sonTarih);
    return gun !== null && gun <= 3;
  }).length;

  const filtreVar = aramaMetni.trim() !== '' || kategoriFiltresi !== 'Tümü' || yalnizcaAcil;

  return (
    <>
      <View style={styles.yatayBosluk}>
        <SayfaBasligi
          ustBaslik={yuklendi ? `${urunler.length} ürün takipte` : 'Yükleniyor'}
          baslik={aktifDolap?.ad ?? 'Tüm dolaplar'}
          aciklama="Son tüketim tarihi en yakın olan en üstte."
        />
        <View style={styles.dolapSatiri}>
          <DolapGecisi />
        </View>
      </View>

      <View style={styles.yatayBosluk}>
        <GirdiAlani
          ikon="ara"
          placeholder="Ürün ara"
          value={aramaMetni}
          onChangeText={setAramaMetni}
          returnKeyType="search"
          accessibilityLabel="Ürün ara"
          sag={
            aramaMetni !== '' ? (
              <IkonButon
                ikon="kapat"
                etiket="Aramayı temizle"
                onPress={() => setAramaMetni('')}
                boyut={30}
                zemin={renk.yuzeyIkincil}
                ikonRengi={renk.metinIkincil}
              />
            ) : null
          }
        />
      </View>

      <CipSirasi style={styles.cipler}>
        <Cip
          etiket={acilSayisi > 0 ? `Acil · ${acilSayisi}` : 'Acil'}
          ikon="kum"
          secili={yalnizcaAcil}
          vurguRengi={renk.amberKoyu}
          onPress={() => setYalnizcaAcil(!yalnizcaAcil)}
        />
        <View style={styles.dikeyCizgi} />
        <Cip etiket="Tümü" secili={kategoriFiltresi === 'Tümü'} onPress={() => setKategoriFiltresi('Tümü')} />
        {KATEGORILER.map((k) => (
          <Cip
            key={k}
            etiket={k}
            ikon={KATEGORI_IKONLARI[k]}
            secili={kategoriFiltresi === k}
            onPress={() => setKategoriFiltresi(k)}
          />
        ))}
      </CipSirasi>

      <View style={[styles.yatayBosluk, styles.liste]}>
        {filtreVar && yuklendi && urunler.length > 0 && (
          <Text style={styles.sayac}>
            {gorunenUrunler.length} / {urunler.length} ürün gösteriliyor
          </Text>
        )}

        {!yuklendi ? (
          <BosDurum
            ikon={yuklemeHatasi ? 'uyari' : 'kutu'}
            ton={yuklemeHatasi ? 'kirmizi' : 'nane'}
            baslik={yuklemeHatasi ? 'Veriler okunamadı' : 'Ürünler yükleniyor…'}
            aciklama={yuklemeHatasi ? 'Uygulamayı yeniden başlat.' : undefined}
          />
        ) : urunler.length === 0 ? (
          <BosDurum
            ikon="yaprak"
            baslik="Dolabın şimdilik boş"
            aciklama="İlk ürününü ekle; son tüketim tarihi yaklaştığında seni uyaralım."
            eylem={{ etiket: 'İlk ürünü ekle', ikon: 'ekle', onPress: () => router.push('/urun-ekle') }}
          />
        ) : gorunenUrunler.length === 0 ? (
          <BosDurum
            ikon="ara"
            baslik="Eşleşen ürün yok"
            aciklama="Aramayı veya filtreleri değiştirmeyi dene."
            eylem={{
              etiket: 'Filtreleri temizle',
              onPress: () => {
                setAramaMetni('');
                setKategoriFiltresi('Tümü');
                setYalnizcaAcil(false);
              },
            }}
          />
        ) : (
          gorunenUrunler.map((urun, i) => (
            <Animated.View
              key={urun.id}
              entering={FadeInDown.duration(380).delay(Math.min(i, 8) * 50)}
              exiting={FadeOutLeft.duration(260)}
              layout={LinearTransition.springify().damping(18)}>
              <UrunKarti
                urun={urun}
                onDetay={() => router.push({ pathname: '/urun/[id]', params: { id: urun.id } })}
                onTuketildi={() => urunTamamla(urun, 'tuketildi')}
                onIsraf={() => urunTamamla(urun, 'israf')}
                onDuzenle={() => router.push({ pathname: '/urun-ekle', params: { duzenle: urun.id } })}
                onSil={() => urunSil(urun.id)}
              />
            </Animated.View>
          ))
        )}
        {yuklendi && urunler.length > 0 && (
          <Buton
            tur="tehlike"
            ikon="sil"
            kucuk
            baslik={`Dolabı boşalt (${urunler.length} ürün)`}
            onPress={dolabiBosalt}
            accessibilityHint="Seçili dolaptaki bütün ürünleri siler, geçmişe dokunmaz"
            style={styles.bosalt}
          />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  yatayBosluk: { paddingHorizontal: bosluk.sayfa },
  dolapSatiri: { marginTop: bosluk.xs },
  bosalt: { marginTop: bosluk.lg },
  cipler: { paddingBottom: 2 },
  dikeyCizgi: { width: 1, backgroundColor: renk.cizgi, marginVertical: 8 },
  liste: { gap: bosluk.sm },
  sayac: { fontSize: 13, color: renk.metinIkincil, fontWeight: '600' },
});
