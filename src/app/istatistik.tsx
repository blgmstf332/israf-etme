import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useUygulama } from '@/context/uygulama-context';
import { BolumBasligi, BosDurum, Ekran, Giris, IkonButon, IlerlemeCubugu, ParcaliCubuk, SayfaBasligi, Sayac } from '@/tasarim/bilesenler';
import { Ikon, KATEGORI_IKONLARI, type IkonAdi } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import type { GecmisKaydi, Kategori } from '@/utils/urun-veri-modeli';

type OlcuTuru = 'kutle' | 'hacim' | 'adet';

type OlcuOzeti = {
  tuketilen: number;
  israf: number;
};

const OLCULER: {
  id: OlcuTuru;
  baslik: string;
  ikon: IkonAdi;
  aciklama: string;
}[] = [
  { id: 'kutle', baslik: 'Ağırlık', ikon: 'terazi', aciklama: 'kg ve g birlikte' },
  { id: 'hacim', baslik: 'Hacim', ikon: 'damla', aciklama: 'L ve mL birlikte' },
  { id: 'adet', baslik: 'Adet', ikon: 'kutu', aciklama: 'Adet bazında' },
];

function miktarHesapla(kayit: GecmisKaydi): {
  tur: OlcuTuru;
  miktar: number;
} | null {
  if (!Number.isFinite(kayit.miktar) || kayit.miktar <= 0) return null;

  switch (kayit.birim) {
    case 'kg':
      return { tur: 'kutle', miktar: kayit.miktar * 1000 };
    case 'g':
      return { tur: 'kutle', miktar: kayit.miktar };
    case 'L':
      return { tur: 'hacim', miktar: kayit.miktar * 1000 };
    case 'mL':
      return { tur: 'hacim', miktar: kayit.miktar };
    case 'Adet':
      return { tur: 'adet', miktar: kayit.miktar };
    default:
      return null;
  }
}

function miktarYaz(tur: OlcuTuru, deger: number): string {
  const sayiYaz = (sayi: number) =>
    sayi.toLocaleString('tr-TR', { maximumFractionDigits: 2 });

  if (tur === 'adet') return `${sayiYaz(deger)} adet`;
  if (tur === 'kutle') {
    return deger >= 1000 ? `${sayiYaz(deger / 1000)} kg` : `${sayiYaz(deger)} g`;
  }
  return deger >= 1000 ? `${sayiYaz(deger / 1000)} L` : `${sayiYaz(deger)} mL`;
}

function yuzdeYaz(oran: number): string {
  return `%${oran.toFixed(1).replace('.', ',')}`;
}

export default function IstatistikSayfasi() {
  const router = useRouter();
  const { veriler, yuklendi, yuklemeHatasi } = useUygulama();
  const { gecmis, urunler } = veriler;

  const ozet = useMemo(() => {
    const olculer: Record<OlcuTuru, OlcuOzeti> = {
      kutle: { tuketilen: 0, israf: 0 },
      hacim: { tuketilen: 0, israf: 0 },
      adet: { tuketilen: 0, israf: 0 },
    };

    let tuketimSayisi = 0;
    let israfSayisi = 0;
    const israfKategorileri: Record<string, number> = {};

    for (const kayit of gecmis) {
      if (kayit.islem === 'tuketildi') tuketimSayisi += 1;
      if (kayit.islem === 'israf') {
        israfSayisi += 1;
        israfKategorileri[kayit.kategori] = (israfKategorileri[kayit.kategori] ?? 0) + 1;
      }
      const sonuc = miktarHesapla(kayit);
      if (sonuc && (kayit.islem === 'tuketildi' || kayit.islem === 'israf')) {
        olculer[sonuc.tur][kayit.islem === 'tuketildi' ? 'tuketilen' : 'israf'] += sonuc.miktar;
      }
    }

    return {
      olculer,
      tuketimSayisi,
      israfSayisi,
      kategoriler: Object.entries(israfKategorileri).sort((a, b) => b[1] - a[1]),
    };
  }, [gecmis]);

  const toplamIslem = ozet.tuketimSayisi + ozet.israfSayisi;
  const israfOrani = toplamIslem > 0 ? (ozet.israfSayisi / toplamIslem) * 100 : 0;
  const enCokKategori = ozet.kategoriler[0]?.[1] ?? 0;
  // 20 yaprak: her biri işlemlerin %5'i. Kırmızı yapraklar israf payını gösterir.
  const israfYaprak = toplamIslem > 0 ? Math.round((ozet.israfSayisi / toplamIslem) * 20) : 0;

  return (
    <Ekran
      kenarlar={['top', 'left', 'right', 'bottom']}
      ust={
        <View style={styles.ust}>
          <IkonButon
            ikon="geri"
            etiket="Önceki sayfaya dön"
            onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
          />
        </View>
      }>
      <SayfaBasligi
        ustBaslik="Analiz"
        baslik="İstatistikler"
        aciklama="İşlem geçmişindeki gerçek kayıtlarından hesaplanır."
      />

      {!yuklendi && !yuklemeHatasi && <BosDurum ikon="istatistik" baslik="Kayıtlar yükleniyor…" />}
      {yuklemeHatasi && (
        <BosDurum ikon="uyari" ton="kirmizi" baslik="Kayıtlar okunamadı" aciklama="Uygulamayı yeniden başlat." />
      )}

      {yuklendi && !yuklemeHatasi && gecmis.length === 0 && (
        <BosDurum
          ikon="istatistik"
          baslik="Analiz için henüz veri yok"
          aciklama="İlk tüketim veya israf kaydını oluşturduğunda analizler burada görünecek."
        />
      )}

      {yuklendi && !yuklemeHatasi && gecmis.length > 0 && (
        <>
          {/* İsraf oranı kahramanı */}
          <Giris sira={1} style={styles.hero}>
            <Text style={styles.heroEtiket}>İŞLEM BAZLI İSRAF ORANI</Text>
            <View style={styles.heroSatir}>
              <Text style={styles.heroSayi} accessibilityLabel={`İsraf oranı ${yuzdeYaz(israfOrani)}`}>
                {yuzdeYaz(israfOrani)}
              </Text>
              <Text style={styles.heroYan}>
                {toplamIslem} işlemin{'\n'}
                {ozet.israfSayisi} tanesi israf
              </Text>
            </View>
            <View style={styles.yapraklar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {Array.from({ length: 20 }).map((_, i) => {
                const israf = i >= 20 - israfYaprak;
                return (
                  <Animated.View key={i} entering={FadeIn.delay(Math.min(i, 12) * 15).duration(220)}>
                    <Ikon ad="yaprak" boyut={22} renk={israf ? renk.kirmizi : renk.taze} />
                  </Animated.View>
                );
              })}
            </View>
            <Text style={styles.heroNot}>
              {"Her yaprak işlemlerinin %5'i. Oran işlem sayısına göredir; farklı birimler toplanmaz."}
            </Text>
          </Giris>

          <Giris sira={2} style={styles.ikili}>
            <View style={[styles.kucukKart, { backgroundColor: renk.beyaz }]}>
              <Text style={styles.kucukEtiket}>Stokta</Text>
              <Sayac deger={urunler.length} style={styles.kucukSayi} />
            </View>
            <View style={[styles.kucukKart, { backgroundColor: renk.nane }]}>
              <Text style={styles.kucukEtiket}>Tüketim</Text>
              <Sayac deger={ozet.tuketimSayisi} style={[styles.kucukSayi, { color: renk.orman }]} />
            </View>
            <View style={[styles.kucukKart, { backgroundColor: renk.kirmiziZemin }]}>
              <Text style={styles.kucukEtiket}>İsraf</Text>
              <Sayac deger={ozet.israfSayisi} style={[styles.kucukSayi, { color: renk.kirmiziKoyu }]} />
            </View>
          </Giris>

          <Giris sira={3}>
            <BolumBasligi baslik="Miktar bazlı tüketim ve israf" />
          </Giris>
          {OLCULER.map((olcu, i) => {
            const veri = ozet.olculer[olcu.id];
            const toplam = veri.tuketilen + veri.israf;
            const oran = toplam > 0 ? (veri.israf / toplam) * 100 : 0;
            return (
              <Giris sira={4 + i} key={olcu.id} style={styles.olcu}>
                <View style={styles.olcuUst}>
                  <View style={styles.olcuIkon}>
                    <Ikon ad={olcu.ikon} boyut={20} renk={renk.orman} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.olcuBaslik}>{olcu.baslik}</Text>
                    <Text style={styles.olcuAciklama}>{olcu.aciklama}</Text>
                  </View>
                  <Text style={[styles.olcuOran, oran > 0 && { color: renk.kirmiziKoyu }]}>{yuzdeYaz(oran)} israf</Text>
                </View>
                <ParcaliCubuk
                  yukseklik={10}
                  parcalar={[
                    { deger: veri.tuketilen, renk: renk.taze },
                    { deger: veri.israf, renk: renk.kirmizi },
                  ]}
                />
                <View style={styles.olcuAlt}>
                  <Text style={styles.olcuDeger}>
                    <Text style={{ color: renk.tazeKoyu }}>● </Text>
                    {miktarYaz(olcu.id, veri.tuketilen)} tüketildi
                  </Text>
                  <Text style={styles.olcuDeger}>
                    <Text style={{ color: renk.kirmizi }}>● </Text>
                    {miktarYaz(olcu.id, veri.israf)} israf
                  </Text>
                </View>
              </Giris>
            );
          })}

          <Giris sira={7}>
            <BolumBasligi baslik="İsrafın kategorileri" />
          </Giris>
          <Giris sira={8} style={styles.kategoriKart}>
            {ozet.kategoriler.length === 0 ? (
              <View style={styles.temiz}>
                <Ikon ad="kutlama" boyut={22} renk={renk.orman} />
                <Text style={styles.temizYazi}>Henüz israf işlemi yok. Böyle devam!</Text>
              </View>
            ) : (
              ozet.kategoriler.map(([kategori, sayi]) => (
                <View key={kategori} style={styles.kategoriSatir}>
                  <View style={styles.kategoriUst}>
                    <Ikon
                      ad={KATEGORI_IKONLARI[kategori as Kategori] ?? 'diger'}
                      boyut={18}
                      renk={renk.metinIkincil}
                    />
                    <Text style={styles.kategoriAd}>{kategori}</Text>
                    <Text style={styles.kategoriSayi}>{sayi} işlem</Text>
                  </View>
                  <IlerlemeCubugu oran={enCokKategori > 0 ? sayi / enCokKategori : 0} renk={renk.kirmizi} yukseklik={6} />
                </View>
              ))
            )}
            <Text style={styles.not}>Kategoriler miktara değil, israf işlem sayısına göre sıralanır.</Text>
          </Giris>
        </>
      )}
    </Ekran>
  );
}

const styles = StyleSheet.create({
  ust: { paddingHorizontal: bosluk.md, paddingVertical: bosluk.xs, alignItems: 'flex-start' },
  hero: { backgroundColor: renk.orman, borderRadius: kose.xl, padding: bosluk.xl, gap: bosluk.md, ...golge.belirgin },
  heroEtiket: { ...yazi.etiket, fontSize: 11, color: renk.taze },
  heroSatir: { flexDirection: 'row', alignItems: 'flex-end', gap: bosluk.md },
  heroSayi: { fontSize: 56, lineHeight: 60, fontWeight: '800', letterSpacing: -2, color: renk.metinTers, fontVariant: ['tabular-nums'] },
  heroYan: { ...yazi.kucuk, color: renk.metinTersIkincil, marginBottom: 10 },
  yapraklar: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  heroNot: { fontSize: 12, lineHeight: 17, color: renk.metinTersIkincil },
  ikili: { flexDirection: 'row', gap: bosluk.xs },
  kucukKart: { flex: 1, borderRadius: kose.lg, padding: bosluk.md, gap: 2 },
  kucukEtiket: { fontSize: 12, fontWeight: '600', color: renk.metinIkincil },
  kucukSayi: { ...yazi.sayi, color: renk.metin },
  olcu: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm, ...golge.yumusak },
  olcuUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  olcuIkon: { width: 40, height: 40, borderRadius: 13, backgroundColor: renk.nane, alignItems: 'center', justifyContent: 'center' },
  olcuBaslik: { fontSize: 15, fontWeight: '700', color: renk.metin },
  olcuAciklama: { fontSize: 12, color: renk.metinSoluk },
  olcuOran: { fontSize: 13, fontWeight: '800', color: renk.metinIkincil, fontVariant: ['tabular-nums'] },
  olcuAlt: { flexDirection: 'row', justifyContent: 'space-between', gap: bosluk.xs, flexWrap: 'wrap' },
  olcuDeger: { fontSize: 13, color: renk.metin, fontWeight: '600' },
  kategoriKart: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.md, ...golge.yumusak },
  kategoriSatir: { gap: 6 },
  kategoriUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  kategoriAd: { flex: 1, fontSize: 14, color: renk.metin, fontWeight: '600' },
  kategoriSayi: { fontSize: 13, color: renk.metinIkincil, fontWeight: '700' },
  temiz: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  temizYazi: { flex: 1, fontSize: 14, color: renk.metin },
  not: { fontSize: 12, lineHeight: 17, color: renk.metinSoluk },
});
