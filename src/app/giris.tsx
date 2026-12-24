// Giriş ekranı: hesabını seç, PIN gir ya da yeni hesap oluştur.
// Hesaplar yalnızca bu telefonda tutulur; internet gerekmez.
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';
import { Basilabilir, Buton, GirdiAlani, IkonButon } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import { PROFIL_ADI_SINIRI } from '@/utils/profil-modeli';

const MAKS_DENEME = 5;
const KILIT_SURESI_SN = 30;

type Mod = 'giris' | 'kayit';

export default function GirisEkrani() {
  const { profiller, aktifProfil, girisYap, hesapOlustur } = useProfil();

  const [mod, setMod] = useState<Mod>('giris');
  const [seciliId, setSeciliId] = useState(aktifProfil.id);
  const [pin, setPin] = useState('');
  const [pinGoster, setPinGoster] = useState(false);
  const [hatirla, setHatirla] = useState(true);
  const [hata, setHata] = useState<string | undefined>();
  const [mesgul, setMesgul] = useState(false);

  // Kayıt formu
  const [ad, setAd] = useState('');
  const [yeniPin, setYeniPin] = useState('');
  const [yeniPinTekrar, setYeniPinTekrar] = useState('');

  // Art arda hatalı PIN denemelerinde kısa kilit
  const [hataliDeneme, setHataliDeneme] = useState(0);
  const [kilitBitis, setKilitBitis] = useState<number | null>(null);
  const [kalanSn, setKalanSn] = useState(0);
  const zamanlayici = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (kilitBitis === null) return;
    const guncelle = () => {
      const kalan = Math.ceil((kilitBitis - Date.now()) / 1000);
      if (kalan <= 0) {
        setKilitBitis(null);
        setHataliDeneme(0);
        setKalanSn(0);
        setHata(undefined);
      } else {
        setKalanSn(kalan);
      }
    };
    guncelle();
    zamanlayici.current = setInterval(guncelle, 1000);
    return () => {
      if (zamanlayici.current) clearInterval(zamanlayici.current);
    };
  }, [kilitBitis]);

  const secili = profiller.find((p) => p.id === seciliId) ?? profiller[0];
  const pinGerekli = !!secili?.pin;
  const kilitli = kilitBitis !== null;

  // Hatalı PIN'de form hafifçe sallanır.
  const sallanma = useSharedValue(0);
  const sallanmaStili = useAnimatedStyle(() => ({ transform: [{ translateX: sallanma.value }] }));
  const salla = () => {
    sallanma.set(withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(0, { duration: 50 })
    ));
  };

  const hesapSec = (id: string) => {
    setSeciliId(id);
    setPin('');
    setHata(undefined);
  };

  const girisYapBas = async () => {
    if (!secili || mesgul || kilitli) return;
    if (pinGerekli && pin.length < 4) {
      setHata('PIN en az 4 haneli.');
      salla();
      return;
    }
    setMesgul(true);
    try {
      const sonuc = await girisYap(secili.id, pin, hatirla);
      if (!sonuc.basarili) {
        const deneme = hataliDeneme + 1;
        setHataliDeneme(deneme);
        setPin('');
        salla();
        if (deneme >= MAKS_DENEME) {
          setKilitBitis(Date.now() + KILIT_SURESI_SN * 1000);
          setHata(`Çok fazla hatalı deneme. ${KILIT_SURESI_SN} saniye bekle.`);
        } else {
          setHata(`${sonuc.hata} (${MAKS_DENEME - deneme} hakkın kaldı)`);
        }
      }
    } finally {
      setMesgul(false);
    }
  };

  const hesapOlusturBas = async () => {
    if (mesgul) return;
    if (yeniPin !== yeniPinTekrar) {
      setHata('PIN\'ler aynı değil.');
      salla();
      return;
    }
    setMesgul(true);
    try {
      const sonuc = await hesapOlustur(ad, yeniPin, hatirla);
      if (!sonuc.basarili) {
        setHata(sonuc.hata);
        salla();
      }
    } finally {
      setMesgul(false);
    }
  };

  const modDegistir = (yeni: Mod) => {
    setMod(yeni);
    setHata(undefined);
    setPin('');
    setYeniPin('');
    setYeniPinTekrar('');
  };

  const gozButonu = (
    <IkonButon
      ikon={pinGoster ? 'gozKapali' : 'goz'}
      etiket={pinGoster ? 'PIN\'i gizle' : 'PIN\'i göster'}
      onPress={() => setPinGoster((g) => !g)}
      boyut={34}
      zemin={renk.yuzeyIkincil}
      ikonRengi={renk.metinIkincil}
    />
  );

  return (
    <View style={styles.kok}>
      {/* Marka alanı */}
      <SafeAreaView edges={['top']} style={styles.hero}>
        <View style={[styles.yaprak, styles.yaprak1]} />
        <View style={[styles.yaprak, styles.yaprak2]} />
        <Animated.View entering={FadeInDown.duration(500)} style={styles.marka}>
          <View style={styles.logo}>
            <Ikon ad="yaprak" boyut={30} renk={renk.taze} />
          </View>
          <Text style={styles.markaAd} accessibilityRole="header">
            İsrafEtme
          </Text>
          <Text style={styles.markaAlt}>Gıdanı koru, israfı azalt.</Text>
        </Animated.View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={styles.esnek}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.kart}
          contentContainerStyle={styles.kartIcerik}
          keyboardShouldPersistTaps="handled">
          <Animated.View style={sallanmaStili}>
            {mod === 'giris' ? (
              <Animated.View key="giris" entering={FadeIn.duration(250)} style={styles.form}>
                <Text style={styles.baslik}>Hoş geldin</Text>
                <Text style={styles.aciklama}>Devam etmek için hesabını seç.</Text>

                {/* Instagram'daki hesap seçici gibi yatay avatarlar */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hesaplar}
                  keyboardShouldPersistTaps="handled">
                  {profiller.map((p) => {
                    const aktif = p.id === secili?.id;
                    return (
                      <Basilabilir
                        key={p.id}
                        onPress={() => hesapSec(p.id)}
                        olcek={0.93}
                        style={styles.hesap}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: aktif, checked: aktif }}
                        accessibilityLabel={`${p.ad} hesabı`}>
                        <View style={[styles.halka, aktif && { borderColor: p.renk }]}>
                          <ProfilRozeti profil={p} boyut={60} />
                        </View>
                        <Text style={[styles.hesapAd, aktif && styles.hesapAdAktif]} numberOfLines={1}>
                          {p.ad}
                        </Text>
                        {p.pin && <Ikon ad="kilit" boyut={12} renk={renk.metinSoluk} />}
                      </Basilabilir>
                    );
                  })}
                  <Basilabilir
                    onPress={() => modDegistir('kayit')}
                    olcek={0.93}
                    style={styles.hesap}
                    accessibilityLabel="Yeni hesap oluştur">
                    <View style={[styles.halka, styles.yeniHalka]}>
                      <Ikon ad="ekle" boyut={26} renk={renk.orman} />
                    </View>
                    <Text style={styles.hesapAd}>Yeni hesap</Text>
                  </Basilabilir>
                </ScrollView>

                {pinGerekli ? (
                  <GirdiAlani
                    etiket={`${secili?.ad} için PIN`}
                    ikon="kilit"
                    placeholder="••••"
                    value={pin}
                    onChangeText={(t) => {
                      setPin(t.replace(/\D/g, ''));
                      setHata(undefined);
                    }}
                    keyboardType="number-pad"
                    secureTextEntry={!pinGoster}
                    maxLength={6}
                    editable={!kilitli}
                    returnKeyType="done"
                    onSubmitEditing={() => { void girisYapBas(); }}
                    hata={hata}
                    sag={gozButonu}
                  />
                ) : (
                  <View style={styles.bilgiKutusu}>
                    <Ikon ad="bilgi" boyut={18} renk={renk.amberKoyu} />
                    <Text style={styles.bilgiYazi}>
                      Bu hesapta PIN yok. Girişten sonra Ayarlar &gt; Hesabım bölümünden PIN belirleyebilirsin.
                    </Text>
                  </View>
                )}

                <HatirlaSatiri deger={hatirla} degistir={setHatirla} />

                <Buton
                  baslik={kilitli ? `Bekle (${kalanSn} sn)` : 'Giriş yap'}
                  ikon="ileri"
                  onPress={() => { void girisYapBas(); }}
                  yukleniyor={mesgul}
                  disabled={kilitli || (pinGerekli && pin.length < 4)}
                />
              </Animated.View>
            ) : (
              <Animated.View key="kayit" entering={FadeIn.duration(250)} style={styles.form}>
                <Text style={styles.baslik}>Yeni hesap</Text>
                <Text style={styles.aciklama}>
                  Evdeki herkes kendi hesabıyla kendi dolaplarını yönetebilir. Buraya kendi adını yaz; dolaplarını
                  sonra adlandırırsın.
                </Text>
                <GirdiAlani
                  etiket="Adın"
                  ikon="kisi"
                  placeholder="Örn: Mustafa"
                  value={ad}
                  onChangeText={(t) => {
                    setAd(t);
                    setHata(undefined);
                  }}
                  maxLength={PROFIL_ADI_SINIRI}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
                <GirdiAlani
                  etiket="PIN (4-6 rakam)"
                  ikon="kilit"
                  placeholder="••••"
                  value={yeniPin}
                  onChangeText={(t) => {
                    setYeniPin(t.replace(/\D/g, ''));
                    setHata(undefined);
                  }}
                  keyboardType="number-pad"
                  secureTextEntry={!pinGoster}
                  maxLength={6}
                  sag={gozButonu}
                />
                <GirdiAlani
                  etiket="PIN tekrar"
                  ikon="kilit"
                  placeholder="••••"
                  value={yeniPinTekrar}
                  onChangeText={(t) => {
                    setYeniPinTekrar(t.replace(/\D/g, ''));
                    setHata(undefined);
                  }}
                  keyboardType="number-pad"
                  secureTextEntry={!pinGoster}
                  maxLength={6}
                  returnKeyType="done"
                  onSubmitEditing={() => { void hesapOlusturBas(); }}
                  hata={hata}
                />
                <HatirlaSatiri deger={hatirla} degistir={setHatirla} />
                <Buton
                  baslik="Hesap oluştur"
                  ikon="kisiEkle"
                  onPress={() => { void hesapOlusturBas(); }}
                  yukleniyor={mesgul}
                  disabled={ad.trim() === '' || yeniPin.length < 4 || yeniPinTekrar.length < 4}
                />
                <Buton baslik="Hesabım var, giriş yap" tur="hayalet" onPress={() => modDegistir('giris')} />
              </Animated.View>
            )}
          </Animated.View>

          <Text style={styles.not}>
            Bilgilerin yalnızca bu telefonda saklanır. PIN, düz metin olarak değil özet (hash) olarak tutulur.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function HatirlaSatiri({ deger, degistir }: { deger: boolean; degistir: (d: boolean) => void }) {
  return (
    <View style={styles.hatirla}>
      <View style={styles.esnek}>
        <Text style={styles.hatirlaBaslik}>Beni hatırla</Text>
        <Text style={styles.hatirlaAlt}>Uygulama açılınca doğrudan son dolabın açılır.</Text>
      </View>
      <Switch
        value={deger}
        onValueChange={degistir}
        trackColor={{ true: renk.taze, false: renk.cizgi }}
        thumbColor={renk.beyaz}
        accessibilityLabel="Beni hatırla"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1, backgroundColor: renk.orman },
  esnek: { flex: 1 },
  hero: { paddingBottom: bosluk.xxl, overflow: 'hidden' },
  yaprak: { position: 'absolute', backgroundColor: renk.ormanAcik, borderTopLeftRadius: 120, borderBottomRightRadius: 120 },
  yaprak1: { width: 220, height: 220, top: -60, right: -70, opacity: 0.55 },
  yaprak2: { width: 140, height: 140, bottom: -40, left: -40, opacity: 0.35 },
  marka: { alignItems: 'center', paddingTop: bosluk.xl, gap: 6 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: renk.ormanKoyu,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  markaAd: { ...yazi.baslik1, color: renk.metinTers },
  markaAlt: { ...yazi.govde, color: renk.metinTersIkincil },
  kart: {
    flex: 1,
    backgroundColor: renk.krem,
    borderTopLeftRadius: kose.xl,
    borderTopRightRadius: kose.xl,
  },
  kartIcerik: { padding: bosluk.sayfa, paddingTop: bosluk.xl, paddingBottom: 48, gap: bosluk.lg },
  form: { gap: bosluk.md },
  baslik: { ...yazi.baslik2, color: renk.metin },
  aciklama: { ...yazi.govde, color: renk.metinIkincil, marginTop: -8 },
  hesaplar: { gap: bosluk.md, paddingVertical: bosluk.xs },
  hesap: { width: 76, alignItems: 'center', gap: 4 },
  halka: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  yeniHalka: { borderColor: renk.naneKoyu, borderStyle: 'dashed', backgroundColor: renk.nane },
  hesapAd: { ...yazi.kucuk, color: renk.metinIkincil, maxWidth: 76 },
  hesapAdAktif: { color: renk.metin, fontWeight: '800' },
  bilgiKutusu: {
    flexDirection: 'row',
    gap: bosluk.xs,
    padding: bosluk.sm,
    borderRadius: kose.md,
    backgroundColor: renk.amberZemin,
  },
  bilgiYazi: { ...yazi.kucuk, color: renk.amberKoyu, flex: 1 },
  hatirla: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    padding: bosluk.sm,
    borderRadius: kose.md,
    backgroundColor: renk.beyaz,
    ...golge.yumusak,
  },
  hatirlaBaslik: { ...yazi.govdeKalin, color: renk.metin },
  hatirlaAlt: { ...yazi.kucuk, color: renk.metinIkincil },
  not: { ...yazi.kucuk, color: renk.metinSoluk, textAlign: 'center' },
});
