
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { gecmisTarihiOnayla, TarihBilinmiyor } from '@/components/tarih-bilinmiyor';
import { IstekOnerileri } from '@/components/istek-onerileri';
import { UrunGorseli } from '@/components/urun-gorseli';
import { UrunOnerileri } from '@/components/urun-onerileri';
import type { KatalogUrunu } from '@/katalog/urun-katalogu';
import { listeyiPaylas, listeyiTelefonaKaydet } from '@/services/liste-disa-aktar';
import {
    Basilabilir,
    BolumBasligi,
    BosDurum,
    Buton,
    Cip,
    CipSirasi,
    GirdiAlani,
    IkonButon,
    Sayac,
    type GirdiReferansi,
} from '@/tasarim/bilesenler';
import { Ikon, KATEGORI_IKONLARI } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import { listeyiDuzenle, type AlisverisUrunu } from '@/utils/alisveris-modeli';
import { gunSonrasi, HIZLI_TARIHLER, tahminiTarih, tarihMaskesi } from '@/utils/form-yardimcilari';
import {
    BIRIMLER,
    KATEGORILER,
    miktariDuzenle,
    miktariGoster,
    tarihiDuzenle,
    yeniId,
    type Birim,
    type GecmisKaydi,
    type Kategori,
} from '@/utils/urun-veri-modeli';

// Alışveriş listesinin SQLite kayıt anahtarı
// Varsayılan anahtar; profiller kendi anahtarlarını prop ile verir.
const STORAGE_KEY = 'israfetme_alisveris_v1';

// Stoğa gönderilecek ürün
type StogaAktarilacakUrun = Omit<AlisverisUrunu, 'id'> & {
  sonTarih: string;
  tarihTahmini?: true;
};

// Ana ekrandan alınan bilgiler
type Props = {
  visible: boolean;
  onClose: () => void;
  stokUrunleri: { ad: string }[];
  // Öneri sırası ve israf uyarısı için.
  gecmis: GecmisKaydi[];
  onStogaAktar: (urun: StogaAktarilacakUrun) => void;
  // Aktif profilin alışveriş listesi anahtarı.
  depoAnahtari?: string;
};

// Türkçe büyük/küçük harf duyarlı olmayan karşılaştırma
function isimAnahtari(ad: string): string {
  return ad.trim().toLocaleLowerCase('tr-TR');
}

export function AlisverisEkrani({
  visible,
  onClose,
  stokUrunleri,
  gecmis,
  onStogaAktar,
  depoAnahtari = STORAGE_KEY,
}: Props) {
  const [liste, setListe] = useState<AlisverisUrunu[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const [yuklemeHatasi, setYuklemeHatasi] = useState(false);

  // Yeni ürün formu
  const [ad, setAd] = useState('');
  const [miktar, setMiktar] = useState('1');
  const [birim, setBirim] = useState<Birim>('Adet');
  const [kategori, setKategori] = useState<Kategori>('Diğer');

  // Satın alınan ürünün son tüketim tarihi formu
  const [aktarilacakId, setAktarilacakId] =
    useState<string | null>(null);
  const [sonTarih, tarihiAyarla] = useState('');
  const [tarihTahmini, setTarihTahmini] = useState(false);
  // Elle girilen veya temizlenen tarih tahmin sayılmaz.
  const setSonTarih = (yeni: string) => {
    tarihiAyarla(yeni);
    setTarihTahmini(false);
  };
  const tarihAlani = useRef<GirdiReferansi>(null);

  // Hızlı işlemlerde aynı ürünü iki kez aktarmayı önler.
  const aktarilanIdler = useRef<Set<string>>(new Set());

  // SQLite yazma işlemlerinin sıralı gerçekleşmesini sağlar.
  const kayitSirasi = useRef<Promise<void>>(Promise.resolve());

  // Alışveriş listesini cihazdan yükle.
  useEffect(() => {
    let aktif = true;

    async function listeyiYukle() {
      try {
        const kayit = await Storage.getItem(depoAnahtari);

        if (!aktif) return;

        if (kayit !== null) {
          const okunan: unknown = JSON.parse(kayit);
          setListe(listeyiDuzenle(okunan));
        }

        setYuklendi(true);
      } catch (hata) {
        if (!aktif) return;

        console.error('Alışveriş listesi okunamadı:', hata);
        setYuklemeHatasi(true);

        Alert.alert(
          'Veri hatası',
          'Alışveriş listesi okunamadı. Uygulamayı yeniden başlat.'
        );
      }
    }

    listeyiYukle();

    return () => {
      aktif = false;
    };
  }, [depoAnahtari]);

  // Alışveriş listesindeki değişiklikleri SQLite'a kaydet.
  useEffect(() => {
    if (!yuklendi) return;

    const kaydedilecek = JSON.stringify(liste);

    kayitSirasi.current = kayitSirasi.current
      .catch(() => {})
      .then(() => Storage.setItem(depoAnahtari, kaydedilecek));

    kayitSirasi.current.catch((hata) => {
      console.error('Alışveriş listesi kaydedilemedi:', hata);
      Alert.alert(
        'Kayıt hatası',
        'Alışveriş listesindeki değişiklik kaydedilemedi.'
      );
    });
  }, [depoAnahtari, liste, yuklendi]);

  // Alışveriş listesine yeni ürün ekle.
  const urunEkle = () => {
    if (!yuklendi) return;

    const temizAd = ad.trim();
    const duzenliMiktar = miktariDuzenle(miktar);

    if (!temizAd) {
      Alert.alert('Eksik bilgi', 'Lütfen ürün adı gir.');
      return;
    }

    if (duzenliMiktar === null) {
      Alert.alert(
        'Hatalı miktar',
        'Lütfen doğru formatta miktar giriniz. Örnek: 2 veya 2,5'
      );
      return;
    }

    // Aynı isimle ikinci bir alışveriş kaydı oluşturma.
    const ayniUrun = liste.some(
      (urun) => isimAnahtari(urun.ad) === isimAnahtari(temizAd)
    );

    if (ayniUrun) {
      Alert.alert(
        'Ürün zaten listede',
        'Bu isimle bir ürün zaten alışveriş listende bulunuyor.'
      );
      return;
    }

    const yeniUrun: AlisverisUrunu = {
      id: yeniId(),
      ad: temizAd,
      miktar: duzenliMiktar,
      birim,
      kategori,
    };

    setListe((onceki) => [...onceki, yeniUrun]);

    setAd('');
    setMiktar('1');
    setBirim('Adet');
    setKategori('Diğer');
  };

  const evdekiler = useMemo(
    () => [...stokUrunleri, ...liste].map((urun) => urun.ad),
    [stokUrunleri, liste]
  );

  // Öneriyi tek dokunuşla ekle; hızlı çift dokunuş ikinci kayıt oluşturmaz.
  const oneriEkle = (urun: KatalogUrunu) => {
    if (!yuklendi) return;
    setListe((onceki) =>
      onceki.some((item) => isimAnahtari(item.ad) === isimAnahtari(urun.ad))
        ? onceki
        : [...onceki, { id: yeniId(), ad: urun.ad, miktar: 1, birim: urun.birim, kategori: urun.kategori }]
    );
  };

  const [disaAktariliyor, setDisaAktariliyor] = useState(false);
  const telefonaKaydet = async () => {
    setDisaAktariliyor(true);
    try {
      const dosyaAdi = await listeyiTelefonaKaydet(liste);
      if (dosyaAdi) Alert.alert('Liste kaydedildi', `Seçtiğin klasörde: ${dosyaAdi}`);
    } catch (hata) {
      console.error('Alışveriş listesi telefona kaydedilemedi:', hata);
      Alert.alert('Kaydedilemedi', 'Liste bu klasöre yazılamadı. Başka bir klasör seçmeyi dene.');
    }
    setDisaAktariliyor(false);
  };
  const paylas = async () => {
    try {
      await listeyiPaylas(liste);
    } catch (hata) {
      console.error('Alışveriş listesi paylaşılamadı:', hata);
      Alert.alert('Paylaşılamadı', 'Liste paylaşılırken bir sorun oluştu.');
    }
  };

  // Yanlış eklenen ürünleri listeden kaldır.
  const urunSil = (urun: AlisverisUrunu) => {
    Alert.alert(
      'Listeden Kaldır',
      `${urun.ad} alışveriş listesinden kaldırılsın mı?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Kaldır',
          style: 'destructive',
          onPress: () => {
            setListe((onceki) =>
              onceki.filter((item) => item.id !== urun.id)
            );

            if (aktarilacakId === urun.id) {
              setAktarilacakId(null);
              setSonTarih('');
            }
          },
        },
      ]
    );
  };

  // Satın aldım butonunun tarih alanını aç.
  const satinAlmayiBaslat = (urunId: string) => {
    if (aktarilacakId === urunId) {
      setAktarilacakId(null);
    } else {
      setAktarilacakId(urunId);
    }

    setSonTarih('');
  };

  // Ürünü alışveriş listesinden ana stoğa aktar.
  const stogaAktarmayiDene = (urun: AlisverisUrunu) => {
    if (!yuklendi) return;

    const duzenliTarih = tarihiDuzenle(sonTarih);

    if (duzenliTarih === null) {
      Alert.alert(
        'Geçersiz tarih',
        'Lütfen son tüketim tarihini gir. Örnek: 25.10.2026'
      );
      return;
    }

    gecmisTarihiOnayla(
      duzenliTarih,
      () => stogaAktar(urun, duzenliTarih),
      () => tarihAlani.current?.focus()
    );
  };

  const stogaAktar = (urun: AlisverisUrunu, duzenliTarih: string) => {
    if (aktarilanIdler.current.has(urun.id)) return;

    aktarilanIdler.current.add(urun.id);

    try {
      // Yeni ürün ana ekranın stok listesine gönderilir.
      onStogaAktar({
        ad: urun.ad,
        miktar: urun.miktar,
        birim: urun.birim,
        kategori: urun.kategori,
        sonTarih: duzenliTarih,
        tarihTahmini: tarihTahmini || undefined,
      });

      // Stok listesine gönderilen ürünü alışverişten çıkar.
      setListe((onceki) =>
        onceki.filter((item) => item.id !== urun.id)
      );

      setAktarilacakId(null);
      setSonTarih('');

      Alert.alert(
        'Stoğa eklendi',
        `${urun.ad} stok listene aktarıldı.`
      );
    } catch (hata) {
      aktarilanIdler.current.delete(urun.id);

      console.error('Ürün stoğa aktarılamadı:', hata);
      Alert.alert('Hata', 'Ürün stoğa aktarılamadı.');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <IkonButon ikon="geri" etiket="Geri dön" onPress={onClose} />
          <Text style={styles.headerTitle} accessibilityRole="header">
            Alışveriş listem
          </Text>
          <View style={{ width: 48 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {/* Özet */}
          <Animated.View entering={FadeIn.duration(240)} style={styles.hero}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroEtiket}>ALINACAK</Text>
              <Sayac deger={liste.length} style={styles.heroSayi} />
              <Text style={styles.heroAlt}>
                Önce planla, sonra al. Satın aldıklarını tek dokunuşla dolabına aktar.
              </Text>
            </View>
            <View style={styles.heroIkon}>
              <Ikon ad="sepet" boyut={34} renk={renk.taze} />
            </View>
          </Animated.View>

          {/* Ekleme kartı */}
          <Animated.View entering={FadeIn.duration(240).delay(30)} style={styles.formKart}>
            <Text style={styles.formBaslik}>Listeye ekle</Text>
            <GirdiAlani
              placeholder="Ürün adı, örn: Süt"
              value={ad}
              onChangeText={setAd}
              maxLength={80}
              accessibilityLabel="Ürün adı"
            />
            <UrunOnerileri
              yazilan={ad}
              onSec={(urun) => {
                setAd(urun.ad);
                setKategori(urun.kategori);
                if (miktar === '1') setBirim(urun.birim);
              }}
            />
            <View style={styles.satir}>
              <GirdiAlani
                placeholder="Miktar"
                keyboardType="decimal-pad"
                value={miktar}
                onChangeText={setMiktar}
                accessibilityLabel="Miktar"
                style={{ width: 110 }}
              />
              <View style={styles.segment} accessibilityRole="radiogroup">
                {BIRIMLER.map((item) => (
                  <Basilabilir
                    key={item}
                    onPress={() => setBirim(item)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: birim === item }}
                    accessibilityLabel={`Birim ${item}`}
                    style={[styles.segmentParca, birim === item && styles.segmentSecili]}
                  >
                    <Text style={[styles.segmentYazi, birim === item && styles.segmentYaziSecili]}>{item}</Text>
                  </Basilabilir>
                ))}
              </View>
            </View>
            <CipSirasi style={styles.cipTam}>
              {KATEGORILER.map((item) => (
                <Cip
                  key={item}
                  etiket={item}
                  ikon={KATEGORI_IKONLARI[item]}
                  secili={kategori === item}
                  onPress={() => setKategori(item)}
                />
              ))}
            </CipSirasi>
            <Buton
              baslik="Listeye ekle"
              ikon="ekle"
              onPress={urunEkle}
              disabled={!yuklendi}
            />
          </Animated.View>

          {yuklendi && <IstekOnerileri evdekiler={evdekiler} gecmis={gecmis} onEkle={oneriEkle} />}

          <BolumBasligi baslik="Alınacaklar" sayi={liste.length} />

          {liste.length > 0 && (
            <View style={styles.actionRow}>
              <Buton
                baslik="Telefona kaydet"
                ikon="indir"
                tur="ikincil"
                kucuk
                onPress={telefonaKaydet}
                disabled={disaAktariliyor}
                style={{ flex: 1.4 }}
              />
              <Buton baslik="Paylaş" ikon="paylas" tur="ikincil" kucuk onPress={paylas} style={{ flex: 1 }} />
            </View>
          )}

          {!yuklendi ? (
            <BosDurum
              ikon={yuklemeHatasi ? 'uyari' : 'sepet'}
              ton={yuklemeHatasi ? 'kirmizi' : 'nane'}
              baslik={yuklemeHatasi ? 'Liste okunamadı' : 'Alışveriş listesi yükleniyor…'}
              aciklama={yuklemeHatasi ? 'Uygulamayı yeniden başlat.' : undefined}
            />
          ) : liste.length === 0 ? (
            <BosDurum
              ikon="sepet"
              baslik="Alışveriş listen boş"
              aciklama="İhtiyacın olan ürünleri yukarıdan ekleyebilirsin."
            />
          ) : (
            liste.map((urun, i) => {
              const stoktaSayisi = stokUrunleri.filter(
                (item) => isimAnahtari(item.ad) === isimAnahtari(urun.ad)
              ).length;
              const aktariliyor = aktarilacakId === urun.id;

              return (
                <Animated.View
                  key={urun.id}
                  entering={FadeIn.duration(220).delay(Math.min(i, 6) * 25)}
                  exiting={FadeOut.duration(250)}
                  layout={LinearTransition.duration(200)}
                  style={styles.productCard}
                >
                  <View style={styles.productHeader}>
                    <UrunGorseli ad={urun.ad} kategori={urun.kategori} boyut={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.productName} numberOfLines={2}>{urun.ad}</Text>
                      <Text style={styles.categoryText}>
                        {miktariGoster(urun.miktar)} {urun.birim} · {urun.kategori}
                      </Text>
                    </View>
                    <IkonButon
                      ikon="sil"
                      etiket={`${urun.ad} listeden sil`}
                      onPress={() => urunSil(urun)}
                      zemin={renk.yuzeyIkincil}
                      ikonRengi={renk.kirmiziKoyu}
                      boyut={44}
                    />
                  </View>

                  {stoktaSayisi > 0 && (
                    <View style={styles.stockWarning}>
                      <Ikon ad="bilgi" boyut={15} renk={renk.amberKoyu} />
                      <Text style={styles.stockWarningText}>
                        Dolabında aynı isimli {stoktaSayisi} ürün kaydı var.
                      </Text>
                    </View>
                  )}

                  {!aktariliyor ? (
                    <Buton
                      baslik="Satın aldım"
                      ikon="onay"
                      tur="ikincil"
                      kucuk
                      onPress={() => satinAlmayiBaslat(urun.id)}
                    />
                  ) : (
                    <Animated.View entering={FadeInDown.duration(240)} style={styles.transferBox}>
                      <Text style={styles.transferTitle}>Dolaba aktar</Text>
                      <GirdiAlani
                        ref={tarihAlani}
                        ikon="takvim"
                        etiket="Son tüketim tarihi"
                        placeholder="GG.AA.YYYY"
                        value={sonTarih}
                        onChangeText={(t) => setSonTarih(tarihMaskesi(t))}
                        keyboardType="number-pad"
                        maxLength={10}
                      />
                      <CipSirasi style={styles.cipTam}>
                        {HIZLI_TARIHLER.map((h) => {
                          const deger = gunSonrasi(h.gun);
                          return (
                            <Cip key={h.etiket} etiket={h.etiket} secili={!tarihTahmini && sonTarih === deger} onPress={() => setSonTarih(deger)} />
                          );
                        })}
                      </CipSirasi>
                      <TarihBilinmiyor
                        secili={tarihTahmini}
                        kategori={urun.kategori}
                        onDegis={(secili) => {
                          tarihiAyarla(secili ? tahminiTarih(urun.kategori) : '');
                          setTarihTahmini(secili);
                        }}
                      />
                      <View style={styles.actionRow}>
                        <Buton
                          baslik="İptal"
                          tur="hayalet"
                          kucuk
                          onPress={() => {
                            setAktarilacakId(null);
                            setSonTarih('');
                          }}
                          style={{ flex: 1 }}
                        />
                        <Buton
                          baslik="Dolaba ekle"
                          ikon="stok"
                          kucuk
                          onPress={() => stogaAktarmayiDene(urun)}
                          style={{ flex: 1.4 }}
                        />
                      </View>
                    </Animated.View>
                  )}
                </Animated.View>
              );
            })
          )}

          <View style={styles.footer}>
            <Ikon ad="yaprak" boyut={15} renk={renk.taze} />
            <Text style={styles.footerText}>Gereksiz alışveriş, israfın ilk adımıdır.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: renk.krem },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: bosluk.md,
    paddingVertical: bosluk.xs,
  },
  headerTitle: { ...yazi.baslik3, color: renk.metin },
  content: { paddingHorizontal: bosluk.sayfa, paddingBottom: 48, gap: bosluk.md },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: bosluk.md,
    backgroundColor: renk.orman,
    borderRadius: kose.xl,
    padding: bosluk.xl,
    ...golge.belirgin,
  },
  heroEtiket: { ...yazi.etiket, fontSize: 11, color: renk.taze },
  heroSayi: { fontSize: 56, lineHeight: 60, fontWeight: '800', letterSpacing: -2, color: renk.metinTers },
  heroAlt: { ...yazi.kucuk, color: renk.metinTersIkincil },
  heroIkon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: renk.ormanAcik,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formKart: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm, ...golge.yumusak },
  formBaslik: { ...yazi.baslik3, color: renk.metin },
  satir: { flexDirection: 'row', gap: bosluk.xs, alignItems: 'center' },
  segment: { flex: 1, flexDirection: 'row', backgroundColor: renk.yuzeyIkincil, borderRadius: kose.md, padding: 4, gap: 2 },
  segmentParca: { flex: 1, minHeight: 44, borderRadius: kose.sm, alignItems: 'center', justifyContent: 'center' },
  segmentSecili: { backgroundColor: renk.beyaz },
  segmentYazi: { fontSize: 13, fontWeight: '600', color: renk.metinIkincil },
  segmentYaziSecili: { color: renk.orman, fontWeight: '800' },
  cipTam: { paddingHorizontal: 0 },
  productCard: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm, ...golge.yumusak },
  productHeader: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  productName: { fontSize: 16, fontWeight: '700', color: renk.metin },
  categoryText: { fontSize: 13, color: renk.metinIkincil, marginTop: 2 },
  stockWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: renk.amberZemin,
    borderRadius: kose.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  stockWarningText: { flex: 1, fontSize: 13, color: renk.amberKoyu, fontWeight: '600' },
  transferBox: { backgroundColor: renk.krem, borderRadius: kose.md, padding: bosluk.sm, gap: bosluk.sm },
  transferTitle: { fontSize: 15, fontWeight: '800', color: renk.orman },
  actionRow: { flexDirection: 'row', gap: bosluk.xs },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: bosluk.md },
  footerText: { fontSize: 12, color: renk.tazeKoyu, fontWeight: '600' },
});
