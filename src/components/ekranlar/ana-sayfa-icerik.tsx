// Ana sayfa (pano). Tüm sayılar kullanıcının gerçek stok ve geçmiş kayıtlarından hesaplanır.
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BildirimYoneticisi } from '@/components/bildirim-yoneticisi';
import { DolapGecisi } from '@/components/dolap-gecisi';
import { UrunGorseli } from '@/components/urun-gorseli';
import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import type { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import {
  Basilabilir,
  BolumBasligi,
  Buton,
  Giris,
  IkonButon,
  ParcaliCubuk,
  Sayac,
  TekSatir,
} from '@/tasarim/bilesenler';
import { Ikon, type IkonAdi } from '@/tasarim/ikon';
import {
  bosluk,
  golge,
  kalanGunMetni,
  kose,
  renk,
  tazelikRenkleri,
  tazelikTuru,
  yazi,
} from '@/tasarim/tema';
import { TARIHI_GECEN_NOTU } from '@/utils/form-yardimcilari';
import { israfKocuHesapla, kocKartMesajlari, KOC_ESIKLERI } from '@/utils/israf-kocu';
import { selamlamaAdi } from '@/utils/profil-modeli';
import { kalanGun, sonTarihMetni, type Urun } from '@/utils/urun-veri-modeli';

type Controller = ReturnType<typeof useIsrafetmeController>;

function selamlama(saat: number): string {
  if (saat < 6) return 'İyi geceler';
  if (saat < 12) return 'Günaydın';
  if (saat < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

// Yatay kayan ürün kartları (tarihi geçenler ve yaklaşanlar için ortak).
function UrunSeridi({ liste }: { liste: { urun: Urun; gun: number | null }[] }) {
  const router = useRouter();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tasma}
      contentContainerStyle={styles.acilListe}
      decelerationRate="fast"
      snapToInterval={164}>
      {liste.map(({ urun, gun }, i) => {
        const r = tazelikRenkleri[tazelikTuru(gun)];
        return (
          <Animated.View key={urun.id} entering={FadeIn.duration(240).delay(Math.min(i, 6) * 30)}>
            <Basilabilir
              onPress={() => router.push({ pathname: '/urun/[id]', params: { id: urun.id } })}
              style={styles.acilKart}
              accessibilityLabel={`${urun.ad}, ${kalanGunMetni(gun)}${urun.tarihTahmini ? ', tahmini tarih' : ''}. Detayları aç`}>
              <View style={[styles.acilUst, { backgroundColor: r.zemin }]}>
                <UrunGorseli ad={urun.ad} kategori={urun.kategori} boyut={44} />
                <Text style={[styles.acilGun, { color: r.metin }]}>
                  {gun === null ? '–' : Math.abs(gun)}
                  <Text style={styles.acilGunBirim}> gün</Text>
                </Text>
              </View>
              <View style={styles.acilAlt}>
                <Text style={styles.acilAd} numberOfLines={2}>
                  {urun.ad}
                </Text>
                <TekSatir style={[styles.acilDurum, { color: r.metin }]}>{kalanGunMetni(gun)}</TekSatir>
                <TekSatir style={styles.acilTarih}>{sonTarihMetni(urun)}</TekSatir>
              </View>
            </Basilabilir>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

export function AnaSayfaIcerik({ c }: { c: Controller }) {
  const router = useRouter();
  const { urunler, gecmis, satinAlmalar, yuklendi } = c;
  const { aktifProfil, profiller, dolaplar } = useProfil();
  const { veriler } = useUygulama();
  // Bildirimler seçili dolaptan bağımsız olarak hesabın bütün ürünlerini kapsar.
  const cokluHesap = profiller.length > 1;
  const digerKaynaklar = useMemo(
    () =>
      profiller
        .filter((p) => p.id !== aktifProfil.id)
        .map((p) => ({ etiket: p.ad, veriAnahtari: p.veriAnahtari })),
    [profiller, aktifProfil.id]
  );

  const ozet = useMemo(() => {
    const durumlar = urunler.map((urun) => ({ urun, gun: kalanGun(urun.sonTarih) }));
    const gecen = durumlar.filter((d) => d.gun !== null && d.gun < 0).length;
    const yaklasan = durumlar.filter((d) => d.gun !== null && d.gun >= 0 && d.gun <= 3).length;
    const guvenli = durumlar.filter((d) => d.gun !== null && d.gun > 3).length;
    const acilListe = durumlar
      .filter((d) => d.gun !== null && d.gun >= 0 && d.gun <= 3)
      .sort((a, b) => (a.gun ?? 0) - (b.gun ?? 0));
    // Tarihi geçen ürün tüketilmesi önerilmeden ayrı gösterilir.
    const gecenListe = durumlar
      .filter((d) => d.gun !== null && d.gun < 0)
      .sort((a, b) => (a.gun ?? 0) - (b.gun ?? 0));

    // Bu ayki işlemler (işlem tarihine göre, yerel saat)
    const simdi = new Date();
    const buAy = gecmis.filter((k) => {
      const t = new Date(k.islemTarihi);
      return t.getFullYear() === simdi.getFullYear() && t.getMonth() === simdi.getMonth();
    });
    return {
      gecen,
      yaklasan,
      guvenli,
      acilListe,
      gecenListe,
      oran: urunler.length > 0 ? Math.round((guvenli / urunler.length) * 100) : 0,
      ayTuketilen: buAy.filter((k) => k.islem === 'tuketildi').length,
      ayIsraf: buAy.filter((k) => k.islem === 'israf').length,
      toplamTuketilen: gecmis.filter((k) => k.islem === 'tuketildi').length,
      toplamIsraf: gecmis.filter((k) => k.islem === 'israf').length,
    };
  }, [urunler, gecmis]);

  const koc = useMemo(
    () => israfKocuHesapla({ urunler, gecmis, satinAlmalar, alisverisAdlari: [] }),
    [urunler, gecmis, satinAlmalar]
  );

  const simdi = new Date();
  const tarihMetni = simdi.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const ayAdi = simdi.toLocaleDateString('tr-TR', { month: 'long' });

  const kisiAdi = selamlamaAdi(aktifProfil.ad, dolaplar);

  // Koç kartı ana sayfaya her dönüşte sıradaki mesajı gösterir.
  const [kocSirasi, setKocSirasi] = useState(() => new Date().getDate());
  useFocusEffect(
    useCallback(() => {
      return () => setKocSirasi((s) => s + 1);
    }, [])
  );
  const kocMesajlari = useMemo(() => kocKartMesajlari(koc), [koc]);
  const kocMetni = kocMesajlari[kocSirasi % kocMesajlari.length];

  return (
    <>
      {/* Karşılama */}
      <Giris sira={0} style={styles.ust}>
        <View style={styles.esnek}>
          <Text style={styles.tarih}>{tarihMetni}</Text>
          <TekSatir style={styles.selam} accessibilityRole="header">
            {selamlama(simdi.getHours())}
            {kisiAdi ? `, ${kisiAdi}` : ''}
          </TekSatir>
          {!kisiAdi && (
            <Basilabilir
              onPress={() => router.push('/hesabim')}
              style={styles.adEkle}
              accessibilityLabel="Adını ekle. Hesabım ekranını açar">
              <Text style={styles.adEkleYazi}>Sana adınla seslenelim: adını yaz</Text>
              <Ikon ad="ileri" boyut={16} renk={renk.orman} />
            </Basilabilir>
          )}
          <View style={styles.dolapHap}>
            <DolapGecisi />
          </View>
        </View>
        <IkonButon ikon="koc" etiket="İsraf Koçu" onPress={() => router.push('/israf-kocu')} />
      </Giris>

      {/* Hero: dolap tazeliği */}
      <Giris sira={1}>
        <View style={styles.hero}>
          {/* Organik yaprak biçimleri (yalnızca süs) */}
          <View style={[styles.yaprak, styles.yaprak1]} />
          <View style={[styles.yaprak, styles.yaprak2]} />

          <View style={styles.heroUst}>
            <View style={styles.heroEtiket}>
              <Ikon ad="yaprak" boyut={14} renk={renk.taze} />
              <TekSatir style={styles.heroEtiketYazi}>DOLAP TAZELİĞİ</TekSatir>
            </View>
          </View>

          {!yuklendi ? (
            <Text style={styles.heroAlt}>Kayıtlar yükleniyor…</Text>
          ) : urunler.length === 0 ? (
            <>
              <Text style={styles.heroBaslik}>Dolabın henüz boş.</Text>
              <Text style={styles.heroAlt}>
                Ürünlerini ekle; son tüketim tarihleri yaklaşınca sana haber verelim.
              </Text>
              <Buton
                baslik="İlk ürünü ekle"
                ikon="ekle"
                tur="ters"
                onPress={() => router.push('/urun-ekle')}
                style={styles.heroButon}
              />
            </>
          ) : (
            <>
              <View style={styles.heroSayiSatiri}>
                <Sayac deger={ozet.oran} onEk="%" style={styles.heroSayi} />
                <Text style={styles.heroSayiYan}>
                  {ozet.guvenli} / {urunler.length} ürünün{'\n'}süresi var
                </Text>
              </View>
              <ParcaliCubuk
                yukseklik={10}
                bosRenk={renk.ormanAcik}
                parcalar={[
                  { deger: ozet.gecen, renk: renk.kirmizi },
                  { deger: ozet.yaklasan, renk: renk.amber },
                  { deger: ozet.guvenli, renk: renk.taze },
                ]}
              />
              <View style={styles.lejant}>
                <Lejant renk={renk.kirmizi} sayi={ozet.gecen} etiket="Süresi geçen" />
                <Lejant renk={renk.amber} sayi={ozet.yaklasan} etiket="3 gün içinde" />
                <Lejant renk={renk.taze} sayi={ozet.guvenli} etiket="Taze" />
              </View>
            </>
          )}
        </View>
      </Giris>

      {/* Hızlı eylemler */}
      <Giris sira={2} style={styles.eylemler}>
        <Basilabilir
          onPress={() => router.push('/urun-ekle')}
          style={styles.anaEylem}
          accessibilityLabel="Yeni ürün ekle">
          <View style={styles.anaEylemIkon}>
            <Ikon ad="ekle" boyut={26} renk={renk.taze} />
          </View>
          <TekSatir style={styles.anaEylemYazi}>Ürün ekle</TekSatir>
        </Basilabilir>
        <View style={styles.ikincilEylemler}>
          <KucukEylem
            ikon="barkod"
            etiket="Barkod okut"
            onPress={() => router.push({ pathname: '/urun-ekle', params: { barkod: '1' } })}
          />
          <KucukEylem ikon="stok" etiket="Dolabımı gör" onPress={() => router.push('/stok')} />
        </View>
      </Giris>

      <Giris sira={2}>
        <Basilabilir
          onPress={() => router.push('/alisveris')}
          style={styles.alisveris}
          accessibilityLabel="Alışveriş listem. Öneri al, listeni kaydet veya paylaş">
          <View style={styles.kucukEylemIkon}>
            <Ikon ad="sepet" boyut={20} renk={renk.orman} />
          </View>
          <View style={styles.esnek}>
            <TekSatir style={styles.alisverisBaslik}>Alışveriş listem</TekSatir>
            <Text style={styles.alisverisYazi}>Öneri al, listeni kaydet veya paylaş</Text>
          </View>
          <Ikon ad="ileri" boyut={18} renk={renk.metinSoluk} />
        </Basilabilir>
      </Giris>

      {/* Tarihi geçenler */}
      {ozet.gecenListe.length > 0 && (
        <>
          <Giris sira={3} style={styles.gecenler}>
            <BolumBasligi
              baslik="Tarihi geçenler"
              sayi={ozet.gecenListe.length}
              eylem={{ etiket: 'Tümü', onPress: () => router.push('/stok') }}
            />
            <View style={styles.gecenNot}>
              <Ikon ad="uyari" boyut={18} renk={renk.kirmiziKoyu} />
              <Text style={styles.gecenNotYazi}>{TARIHI_GECEN_NOTU}</Text>
            </View>
          </Giris>
          <UrunSeridi liste={ozet.gecenListe} />
        </>
      )}

      {/* Önce bunları tüket */}
      <Giris sira={3}>
        <BolumBasligi
          baslik="Önce bunları tüket"
          sayi={ozet.acilListe.length || undefined}
          eylem={ozet.acilListe.length > 0 ? { etiket: 'Tümü', onPress: () => router.push('/stok') } : undefined}
        />
      </Giris>
      {ozet.acilListe.length === 0 ? (
        <Giris sira={4} style={styles.sakin}>
          <View style={styles.sakinIkon}>
            <Ikon ad="onayDaire" boyut={22} renk={renk.orman} />
          </View>
          <Text style={styles.sakinYazi}>
            {urunler.length === 0
              ? 'Ürün ekledikçe son tüketim tarihi yaklaşanlar burada görünecek.'
              : `Önümüzdeki 3 günde süresi dolacak ürün yok.${ozet.gecenListe.length === 0 ? ' Harika gidiyorsun!' : ''}`}
          </Text>
        </Giris>
      ) : (
        <UrunSeridi liste={ozet.acilListe} />
      )}

      {/* İsraf Koçu */}
      <Giris sira={5}>
        <Basilabilir
          onPress={() => router.push('/israf-kocu')}
          style={styles.koc}
          olcek={0.98}
          accessibilityLabel="İsraf Koçu'nu aç">
          <View style={styles.kocIkon}>
            <Ikon ad="koc" boyut={24} renk={renk.amberKoyu} />
          </View>
          <View style={styles.esnek}>
            <Text style={styles.kocBaslik}>İsraf Koçu</Text>
            <Text style={styles.kocYazi} numberOfLines={3}>
              {kocMetni}
            </Text>
            {koc.acilmayaKalan > 0 && (
              <View style={styles.kocIlerleme}>
                {Array.from({ length: KOC_ESIKLERI.minToplamKayit }).map((_, i) => (
                  <View
                    key={i}
                    style={[styles.kocNokta, i < koc.toplamKayit && { backgroundColor: renk.amber }]}
                  />
                ))}
              </View>
            )}
          </View>
          <Ikon ad="ileri" boyut={20} renk={renk.metinSoluk} />
        </Basilabilir>
      </Giris>

      {/* Bu ay */}
      <Giris sira={6}>
        <BolumBasligi
          baslik={`${ayAdi.charAt(0).toLocaleUpperCase('tr-TR')}${ayAdi.slice(1)} özeti`}
                  />
      </Giris>
      <Giris sira={7} style={styles.ay}>
        <View style={styles.aySatir}>
          <AySayisi deger={ozet.ayTuketilen} etiket="Tüketilen" renk={renk.orman} ikon="onayDaire" />
          <View style={styles.ayAyirici} />
          <AySayisi deger={ozet.ayIsraf} etiket="İsraf edilen" renk={renk.kirmiziKoyu} ikon="geriDonusum" />
        </View>
        <ParcaliCubuk
          yukseklik={8}
          parcalar={[
            { deger: ozet.ayTuketilen, renk: renk.taze },
            { deger: ozet.ayIsraf, renk: renk.kirmizi },
          ]}
        />
        <Text style={styles.ayNot}>
          {ozet.ayTuketilen + ozet.ayIsraf === 0
            ? 'Bu ay henüz tüketim veya israf kaydı yok.'
            : `Bu ayki işlemlerin %${Math.round(
                (ozet.ayTuketilen / (ozet.ayTuketilen + ozet.ayIsraf)) * 100
              )} kadarı tüketimle sonuçlandı.`}{' '}
          Tüm zamanlar: {ozet.toplamTuketilen} tüketim, {ozet.toplamIsraf} israf.
        </Text>
        <Buton
          baslik="İstatistikleri gör"
          ikon="istatistik"
          tur="ikincil"
          kucuk
          onPress={() => router.push('/istatistik')}
        />
      </Giris>

      <Giris sira={8}>
        <BildirimYoneticisi
          urunler={veriler.urunler}
          yuklendi={yuklendi}
          profilEtiketi={cokluHesap ? aktifProfil.ad : undefined}
          digerKaynaklar={digerKaynaklar}
        />
      </Giris>
    </>
  );
}

function Lejant({ renk: r, sayi, etiket }: { renk: string; sayi: number; etiket: string }) {
  return (
    <View style={styles.lejantOge} accessible accessibilityLabel={`${etiket}: ${sayi}`}>
      <View style={[styles.lejantNokta, { backgroundColor: r }]} />
      <Text style={styles.lejantSayi}>{sayi}</Text>
      <TekSatir style={styles.lejantYazi}>{etiket}</TekSatir>
    </View>
  );
}

function KucukEylem({ ikon, etiket, onPress }: { ikon: IkonAdi; etiket: string; onPress: () => void }) {
  return (
    <Basilabilir onPress={onPress} style={styles.kucukEylem} accessibilityLabel={etiket}>
      <View style={styles.kucukEylemIkon}>
        <Ikon ad={ikon} boyut={20} renk={renk.orman} />
      </View>
      <TekSatir style={styles.kucukEylemYazi}>{etiket}</TekSatir>
      <Ikon ad="ileri" boyut={18} renk={renk.metinSoluk} />
    </Basilabilir>
  );
}

function AySayisi({
  deger,
  etiket,
  renk: r,
  ikon,
}: {
  deger: number;
  etiket: string;
  renk: string;
  ikon: IkonAdi;
}) {
  return (
    <View style={styles.aySayi}>
      <View style={styles.aySayiUst}>
        <Ikon ad={ikon} boyut={16} renk={r} />
        <TekSatir style={styles.aySayiEtiket}>{etiket}</TekSatir>
      </View>
      <Sayac deger={deger} style={[styles.aySayiDeger, { color: r }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  esnek: { flex: 1 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs, marginTop: bosluk.xs },
  dolapHap: { marginTop: bosluk.xs },
  tarih: { ...yazi.kucuk, color: renk.metinIkincil, textTransform: 'capitalize' },
  selam: { ...yazi.baslik1, fontSize: 22, lineHeight: 30, letterSpacing: -0.5, color: renk.metin },
  adEkle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' },
  adEkleYazi: { ...yazi.kucuk, fontWeight: '700', color: renk.orman, flexShrink: 1 },

  hero: {
    backgroundColor: renk.orman,
    borderRadius: kose.xl,
    padding: bosluk.xl,
    gap: bosluk.md,
    overflow: 'hidden',
    ...golge.belirgin,
  },
  yaprak: {
    position: 'absolute',
    borderTopLeftRadius: 200,
    borderBottomRightRadius: 200,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 24,
  },
  yaprak1: {
    width: 220,
    height: 220,
    right: -80,
    top: -90,
    backgroundColor: renk.ormanAcik,
    transform: [{ rotate: '-18deg' }],
  },
  yaprak2: {
    width: 120,
    height: 120,
    right: 40,
    top: 70,
    backgroundColor: 'rgba(119, 169, 107, 0.16)',
    transform: [{ rotate: '24deg' }],
  },
  heroUst: { flexDirection: 'row' },
  heroEtiket: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(247, 246, 240, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: kose.tam,
  },
  heroEtiketYazi: { ...yazi.etiket, fontSize: 11, color: renk.metinTers },
  heroBaslik: { ...yazi.baslik1, color: renk.metinTers },
  heroAlt: { ...yazi.govde, color: renk.metinTersIkincil },
  heroButon: { alignSelf: 'flex-start', marginTop: bosluk.xs },
  heroSayiSatiri: { flexDirection: 'row', alignItems: 'flex-end', gap: bosluk.md },
  heroSayi: { fontSize: 72, lineHeight: 76, fontWeight: '800', letterSpacing: -3, color: renk.metinTers, fontVariant: ['tabular-nums'] },
  heroSayiYan: { ...yazi.kucuk, color: renk.metinTersIkincil, marginBottom: 12 },
  lejant: { flexDirection: 'row', justifyContent: 'space-between', gap: bosluk.xs },
  lejantOge: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  lejantNokta: { width: 8, height: 8, borderRadius: 4 },
  lejantSayi: { color: renk.metinTers, fontWeight: '800', fontSize: 14, fontVariant: ['tabular-nums'] },
  lejantYazi: { color: renk.metinTersIkincil, fontSize: 12, flexShrink: 1 },

  eylemler: { flexDirection: 'row', gap: bosluk.sm },
  anaEylem: {
    width: '40%',
    backgroundColor: renk.nane,
    borderRadius: kose.lg,
    padding: bosluk.md,
    justifyContent: 'space-between',
    minHeight: 132,
  },
  anaEylemIkon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: renk.orman,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anaEylemYazi: { ...yazi.baslik2, fontSize: 19, color: renk.orman },
  ikincilEylemler: { flex: 1, gap: bosluk.sm },
  kucukEylem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.xs,
    backgroundColor: renk.beyaz,
    borderRadius: kose.lg,
    paddingHorizontal: bosluk.sm,
    minHeight: 60,
    ...golge.yumusak,
  },
  kucukEylemIkon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alisveris: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    backgroundColor: renk.beyaz,
    borderRadius: kose.lg,
    paddingHorizontal: bosluk.sm,
    paddingVertical: bosluk.sm,
    minHeight: 64,
    ...golge.yumusak,
  },
  alisverisBaslik: { fontSize: 15, fontWeight: '700', color: renk.metin },
  alisverisYazi: { fontSize: 12, lineHeight: 17, color: renk.metinIkincil },
  kucukEylemYazi: { flex: 1, fontSize: 14, fontWeight: '700', color: renk.metin },

  gecenler: { gap: bosluk.sm },
  gecenNot: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: bosluk.xs,
    backgroundColor: renk.kirmiziZemin,
    borderRadius: kose.md,
    padding: bosluk.sm,
  },
  gecenNotYazi: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.kirmiziKoyu },

  sakin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    borderWidth: 1,
    borderColor: renk.naneKoyu,
    borderStyle: 'dashed',
    borderRadius: kose.lg,
    padding: bosluk.md,
  },
  sakinIkon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sakinYazi: { flex: 1, ...yazi.kucuk, color: renk.metinIkincil },

  tasma: { marginHorizontal: -bosluk.sayfa, marginTop: -bosluk.xs },
  acilListe: { paddingHorizontal: bosluk.sayfa, gap: bosluk.sm, paddingVertical: 6 },
  acilKart: { width: 152, backgroundColor: renk.beyaz, borderRadius: kose.lg, overflow: 'hidden', ...golge.yumusak },
  acilUst: {
    padding: bosluk.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  acilGun: { fontSize: 26, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  acilGunBirim: { fontSize: 12, fontWeight: '700', letterSpacing: 0 },
  acilAlt: { padding: bosluk.sm, gap: 2 },
  acilAd: { fontSize: 15, fontWeight: '700', color: renk.metin },
  acilDurum: { fontSize: 12, fontWeight: '700' },
  acilTarih: { fontSize: 11, color: renk.metinSoluk, fontVariant: ['tabular-nums'] },

  koc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    backgroundColor: renk.amberZemin,
    borderRadius: kose.lg,
    padding: bosluk.md,
  },
  kocIkon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: renk.beyaz,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kocBaslik: { ...yazi.baslik3, color: renk.metin },
  kocYazi: { ...yazi.kucuk, color: renk.metinIkincil, marginTop: 2 },
  kocIlerleme: { flexDirection: 'row', gap: 4, marginTop: 8 },
  kocNokta: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(154, 95, 12, 0.15)' },

  ay: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm, ...golge.yumusak },
  aySatir: { flexDirection: 'row', alignItems: 'stretch' },
  ayAyirici: { width: 1, backgroundColor: renk.cizgiYumusak, marginHorizontal: bosluk.md },
  aySayi: { flex: 1, gap: 4 },
  aySayiUst: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aySayiEtiket: { fontSize: 13, color: renk.metinIkincil, fontWeight: '600' },
  aySayiDeger: { ...yazi.sayi, fontSize: 34, lineHeight: 38 },
  ayNot: { fontSize: 12, color: renk.metinIkincil, lineHeight: 17 },
});
