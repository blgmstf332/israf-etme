// İsrafEtme ortak arayüz bileşenleri. Tüm ekranlar aynı yapı taşlarını kullanır.
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Ikon, type IkonAdi } from './ikon';
import { bosluk, golge, kose, MIN_DOKUNMA, renk, yazi } from './tema';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ---------------------------------------------------------------------------
// Basılabilir: basıldığında çok az küçülüp soluklaşan, yaylanmayan dokunma alanı.
// ---------------------------------------------------------------------------
type BasilabilirProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  olcek?: number;
};

export function Basilabilir({ style, olcek = 0.985, onPressIn, onPressOut, children, ...props }: BasilabilirProps) {
  const basili = useSharedValue(0);
  const animasyon = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - olcek) * basili.value }],
    opacity: 1 - 0.12 * basili.value,
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      onPressIn={(e) => {
        basili.value = withTiming(1, { duration: 90 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        basili.value = withTiming(0, { duration: 160 });
        onPressOut?.(e);
      }}
      style={[style, animasyon, props.disabled && styles.pasif]}>
      {children}
    </AnimatedPressable>
  );
}

// ---------------------------------------------------------------------------
// Tek satırlık yazı: kutuya sığmazsa kesilmek yerine biraz küçülür.
// ---------------------------------------------------------------------------
export function TekSatir({ style, ...props }: TextProps) {
  return <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} {...props} style={[styles.tekSatir, style]} />;
}

// ---------------------------------------------------------------------------
// Buton
// ---------------------------------------------------------------------------
type ButonTuru = 'birincil' | 'ikincil' | 'tehlike' | 'hayalet' | 'ters';

const BUTON_RENKLERI: Record<ButonTuru, { zemin: string; metin: string; kenar?: string }> = {
  birincil: { zemin: renk.orman, metin: renk.metinTers },
  ikincil: { zemin: renk.nane, metin: renk.orman },
  tehlike: { zemin: renk.kirmiziZemin, metin: renk.kirmiziKoyu },
  hayalet: { zemin: 'transparent', metin: renk.orman, kenar: renk.cizgi },
  ters: { zemin: renk.krem, metin: renk.orman },
};

type ButonProps = {
  baslik: string;
  onPress: () => void;
  tur?: ButonTuru;
  ikon?: IkonAdi;
  disabled?: boolean;
  yukleniyor?: boolean;
  kucuk?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function Buton({
  baslik,
  onPress,
  tur = 'birincil',
  ikon,
  disabled,
  yukleniyor,
  kucuk,
  style,
  accessibilityLabel,
  accessibilityHint,
}: ButonProps) {
  const r = BUTON_RENKLERI[tur];
  return (
    <Basilabilir
      onPress={onPress}
      disabled={disabled || yukleniyor}
      accessibilityLabel={accessibilityLabel ?? baslik}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || yukleniyor), busy: !!yukleniyor }}
      style={[
        styles.buton,
        kucuk && styles.butonKucuk,
        { backgroundColor: r.zemin },
        r.kenar ? { borderWidth: 1, borderColor: r.kenar } : null,
        style,
      ]}>
      {yukleniyor ? (
        <ActivityIndicator color={r.metin} />
      ) : (
        ikon && <Ikon ad={ikon} boyut={kucuk ? 18 : 20} renk={r.metin} />
      )}
      <TekSatir style={[styles.butonYazi, kucuk && styles.butonYaziKucuk, { color: r.metin }]}>{baslik}</TekSatir>
    </Basilabilir>
  );
}

// ---------------------------------------------------------------------------
// Yuvarlak ikon butonu
// ---------------------------------------------------------------------------
export function IkonButon({
  ikon,
  onPress,
  etiket,
  zemin = renk.beyaz,
  ikonRengi = renk.orman,
  boyut = MIN_DOKUNMA,
  style,
  disabled,
}: {
  ikon: IkonAdi;
  onPress: () => void;
  etiket: string;
  zemin?: string;
  ikonRengi?: string;
  boyut?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Basilabilir
      onPress={onPress}
      accessibilityLabel={etiket}
      disabled={disabled}
      hitSlop={boyut < MIN_DOKUNMA ? (MIN_DOKUNMA - boyut) / 2 : undefined}
      olcek={0.96}
      style={[
        { width: boyut, height: boyut, borderRadius: boyut / 2, backgroundColor: zemin },
        styles.ortala,
        style,
      ]}>
      <Ikon ad={ikon} boyut={Math.round(boyut * 0.46)} renk={ikonRengi} />
    </Basilabilir>
  );
}

// ---------------------------------------------------------------------------
// Seçim çipi
// ---------------------------------------------------------------------------
export function Cip({
  etiket,
  secili,
  onPress,
  ikon,
  vurguRengi = renk.orman,
}: {
  etiket: string;
  secili: boolean;
  onPress: () => void;
  ikon?: IkonAdi;
  vurguRengi?: string;
}) {
  return (
    <Basilabilir
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: secili, checked: secili }}
      accessibilityLabel={etiket}
      olcek={0.98}
      style={[
        styles.cip,
        secili ? { backgroundColor: vurguRengi, borderColor: vurguRengi } : null,
      ]}>
      {ikon && <Ikon ad={ikon} boyut={16} renk={secili ? renk.metinTers : renk.metinIkincil} />}
      <Text style={[styles.cipYazi, secili && styles.cipYaziSecili]} numberOfLines={1}>{etiket}</Text>
    </Basilabilir>
  );
}

export function CipSirasi({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.cipSirasi, style]}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Ekran iskeleti: krem zemin, güvenli alan, kaydırılabilir içerik.
// ---------------------------------------------------------------------------
export function Ekran({
  children,
  kenarlar = ['top', 'left', 'right'],
  kaydir = true,
  icerikStili,
  ust,
  katman,
}: {
  children: ReactNode;
  kenarlar?: Edge[];
  kaydir?: boolean;
  icerikStili?: StyleProp<ViewStyle>;
  ust?: ReactNode;
  /** Kaydırılan içeriğin üstünde sabit duran öğeler (yüzen buton, bildirim balonu, modal). */
  katman?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.ekran} edges={kenarlar}>
      {ust}
      {kaydir ? (
        <ScrollView
          style={styles.esnek}
          contentContainerStyle={[styles.ekranIcerik, icerikStili]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        children
      )}
      {katman}
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Başlıklar
// ---------------------------------------------------------------------------
export function SayfaBasligi({
  ustBaslik,
  baslik,
  aciklama,
  sag,
}: {
  ustBaslik?: string;
  baslik: string;
  aciklama?: string;
  sag?: ReactNode;
}) {
  return (
    <Giris sira={0} style={styles.sayfaBasligi}>
      <View style={styles.esnek}>
        {ustBaslik && <Text style={styles.ustBaslik}>{ustBaslik}</Text>}
        <Text style={styles.sayfaBaslikYazi} accessibilityRole="header">
          {baslik}
        </Text>
        {aciklama && <Text style={styles.sayfaAciklama}>{aciklama}</Text>}
      </View>
      {sag}
    </Giris>
  );
}

export function BolumBasligi({
  baslik,
  sayi,
  eylem,
  style,
}: {
  baslik: string;
  sayi?: number;
  eylem?: { etiket: string; onPress: () => void };
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.bolumBasligi, style]}>
      <Text style={styles.bolumBaslikYazi} accessibilityRole="header">
        {baslik}
        {sayi !== undefined && <Text style={styles.bolumSayi}>  {sayi}</Text>}
      </Text>
      {eylem && (
        <Basilabilir onPress={eylem.onPress} hitSlop={10} accessibilityLabel={eylem.etiket}>
          <Text style={styles.bolumEylem} numberOfLines={1}>{eylem.etiket}</Text>
        </Basilabilir>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Giriş animasyonu: içerik sırayla, hafif gecikmeyle yukarı doğru belirir.
// Sistemde "animasyonları azalt" açıksa Reanimated animasyonu atlar.
// `entering` bilerek kullanılmıyor: animasyon sürerken üstteki içerik büyürse (örneğin veriler
// yüklenince) Android'de görünüm eski konumunda takılı kalıyordu. Burada yalnızca opaklık değişir.
// ---------------------------------------------------------------------------
export function Giris({
  children,
  sira = 0,
  style,
}: {
  children: ReactNode;
  sira?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const gecikme = Math.min(sira, 6) * 30;
  const gorunurluk = useSharedValue(0);
  useEffect(() => {
    gorunurluk.value = withDelay(gecikme, withTiming(1, { duration: 260 }));
  }, [gecikme, gorunurluk]);
  const stil = useAnimatedStyle(() => ({ opacity: gorunurluk.value }));
  return <Animated.View style={[style, stil]}>{children}</Animated.View>;
}

// ---------------------------------------------------------------------------
// İlerleme çubuğu ve parçalı çubuk (animasyonlu)
// ---------------------------------------------------------------------------
export function IlerlemeCubugu({
  oran,
  renk: dolguRengi = renk.taze,
  zemin = renk.yuzeyIkincil,
  yukseklik = 8,
}: {
  oran: number; // 0-1
  renk?: string;
  zemin?: string;
  yukseklik?: number;
}) {
  const deger = useSharedValue(0);
  useEffect(() => {
    deger.value = withTiming(Math.max(0, Math.min(1, oran)), { duration: 700 });
  }, [oran, deger]);
  const stil = useAnimatedStyle(() => ({ width: `${deger.value * 100}%` }));
  return (
    <View
      style={[styles.cubuk, { height: yukseklik, backgroundColor: zemin, borderRadius: yukseklik }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(oran * 100) }}>
      <Animated.View style={[{ height: '100%', backgroundColor: dolguRengi, borderRadius: yukseklik }, stil]} />
    </View>
  );
}

function Parca({ deger, toplam, renk: parcaRengi }: { deger: number; toplam: number; renk: string }) {
  const genislik = useSharedValue(0);
  useEffect(() => {
    genislik.value = withTiming(toplam > 0 ? deger / toplam : 0, { duration: 800 });
  }, [deger, toplam, genislik]);
  const stil = useAnimatedStyle(() => ({ width: `${genislik.value * 100}%` }));
  return <Animated.View style={[{ height: '100%', backgroundColor: parcaRengi }, stil]} />;
}

export function ParcaliCubuk({
  parcalar,
  yukseklik = 12,
  bosRenk = renk.yuzeyIkincil,
}: {
  parcalar: { deger: number; renk: string }[];
  yukseklik?: number;
  bosRenk?: string;
}) {
  const toplam = parcalar.reduce((t, p) => t + p.deger, 0);
  return (
    <View
      style={[styles.parcali, { height: yukseklik, borderRadius: yukseklik, backgroundColor: bosRenk }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {parcalar.map((p, i) => (
        <Parca key={i} deger={p.deger} toplam={toplam} renk={p.renk} />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Sayaç: sayıyı 0'dan hedefe yumuşakça sayar (animasyon azaltma açıksa doğrudan gösterir).
// ---------------------------------------------------------------------------
export function Sayac({
  deger,
  style,
  onEk = '',
  sonEk = '',
}: {
  deger: number;
  style?: StyleProp<TextStyle>;
  onEk?: string;
  sonEk?: string;
}) {
  const azalt = useReducedMotion();
  const [gosterilen, setGosterilen] = useState(azalt ? deger : 0);
  const onceki = useRef(azalt ? deger : 0);

  useEffect(() => {
    // Animasyon azaltma açıksa değer doğrudan gösterilir (aşağıdaki render).
    if (azalt) {
      onceki.current = deger;
      return;
    }
    const baslangic = onceki.current;
    const sure = 650;
    const t0 = Date.now();
    let kare = 0;
    const adim = () => {
      const t = Math.min(1, (Date.now() - t0) / sure);
      const yumusak = 1 - Math.pow(1 - t, 3);
      setGosterilen(Math.round(baslangic + (deger - baslangic) * yumusak));
      if (t < 1) kare = requestAnimationFrame(adim);
      else onceki.current = deger;
    };
    kare = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(kare);
  }, [deger, azalt]);

  return (
    <Text style={style} accessibilityLabel={`${onEk}${deger}${sonEk}`}>
      {onEk}
      {azalt ? deger : gosterilen}
      {sonEk}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// Boş durum: katmanlı daireler içinde ikon, başlık, açıklama ve isteğe bağlı eylem.
// ---------------------------------------------------------------------------
export function BosDurum({
  ikon,
  baslik,
  aciklama,
  eylem,
  ton = 'nane',
}: {
  ikon: IkonAdi;
  baslik: string;
  aciklama?: string;
  eylem?: { etiket: string; onPress: () => void; ikon?: IkonAdi };
  ton?: 'nane' | 'amber' | 'kirmizi';
}) {
  const zemin = ton === 'amber' ? renk.amberZemin : ton === 'kirmizi' ? renk.kirmiziZemin : renk.nane;
  const vurgu = ton === 'amber' ? renk.amberKoyu : ton === 'kirmizi' ? renk.kirmiziKoyu : renk.orman;
  return (
    <Giris style={styles.bos}>
      <View style={[styles.bosHalkaDis, { borderColor: zemin }]}>
        <View style={[styles.bosHalka, { backgroundColor: zemin }]}>
          <Ikon ad={ikon} boyut={34} renk={vurgu} />
        </View>
      </View>
      <Text style={styles.bosBaslik}>{baslik}</Text>
      {aciklama && <Text style={styles.bosAciklama}>{aciklama}</Text>}
      {eylem && (
        <Buton baslik={eylem.etiket} ikon={eylem.ikon} onPress={eylem.onPress} kucuk style={styles.bosEylem} />
      )}
    </Giris>
  );
}

// ---------------------------------------------------------------------------
// Form alanı: etiket, ikon, hata metni ve odakta vurgulanan kenar.
// ---------------------------------------------------------------------------
export type GirdiReferansi = ComponentRef<typeof TextInput>;

export function GirdiAlani({
  etiket,
  ikon,
  hata,
  ipucu,
  sag,
  style,
  ...props
}: TextInputProps & {
  ref?: Ref<GirdiReferansi>;
  etiket?: string;
  ikon?: IkonAdi;
  hata?: string;
  ipucu?: string;
  sag?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const [odak, setOdak] = useState(false);
  return (
    <View style={[styles.girdiKap, style]}>
      {etiket && <Text style={styles.girdiEtiket}>{etiket}</Text>}
      <View
        style={[
          styles.girdi,
          odak && styles.girdiOdak,
          !!hata && styles.girdiHata,
        ]}>
        {ikon && <Ikon ad={ikon} boyut={20} renk={odak ? renk.orman : renk.metinSoluk} />}
        <TextInput
          placeholderTextColor={renk.metinSoluk}
          accessibilityLabel={etiket ?? props.placeholder}
          {...props}
          onFocus={(e) => {
            setOdak(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setOdak(false);
            props.onBlur?.(e);
          }}
          style={styles.girdiMetin}
        />
        {sag}
      </View>
      {hata ? (
        <Animated.Text entering={FadeInDown.duration(200)} style={styles.hataYazi} accessibilityLiveRegion="polite">
          {hata}
        </Animated.Text>
      ) : ipucu ? (
        <Text style={styles.ipucuYazi}>{ipucu}</Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Başarı bildirimi: ekranın altında kısa süre görünen onay balonu.
// ---------------------------------------------------------------------------
export function BasariBalonu({ mesaj }: { mesaj: string | null }) {
  if (!mesaj) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOutUp.duration(250)}
      style={styles.balon}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert">
      <View style={styles.balonIkon}>
        <Ikon ad="onay" boyut={16} renk={renk.orman} />
      </View>
      <Text style={styles.balonYazi}>{mesaj}</Text>
    </Animated.View>
  );
}

export function useBasariBalonu(sure = 1800) {
  const [mesaj, setMesaj] = useState<string | null>(null);
  const zamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
  }, []);
  const goster = (yeni: string) => {
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    setMesaj(yeni);
    zamanlayici.current = setTimeout(() => setMesaj(null), sure);
  };
  return { mesaj, goster };
}

// ---------------------------------------------------------------------------
// Bilgi satırı (etiket solda, değer sağda)
// ---------------------------------------------------------------------------
export function BilgiSatiri({ etiket, deger, ikon }: { etiket: string; deger: string; ikon?: IkonAdi }) {
  return (
    <View style={styles.bilgiSatiri}>
      {ikon && (
        <View style={styles.bilgiIkon}>
          <Ikon ad={ikon} boyut={18} renk={renk.orman} />
        </View>
      )}
      <Text style={styles.bilgiEtiket}>{etiket}</Text>
      <Text style={styles.bilgiDeger}>{deger}</Text>
    </View>
  );
}

export function Ayirici({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.ayirici, style]} />;
}

const styles = StyleSheet.create({
  esnek: { flex: 1 },
  tekSatir: { flexShrink: 1 },
  ortala: { alignItems: 'center', justifyContent: 'center' },
  pasif: { opacity: 0.45 },

  buton: {
    minHeight: 52,
    borderRadius: kose.md,
    paddingHorizontal: bosluk.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: bosluk.xs,
  },
  butonKucuk: { minHeight: MIN_DOKUNMA - 4, paddingHorizontal: bosluk.md, borderRadius: kose.sm + 2 },
  butonYazi: { fontSize: 16, fontWeight: '700', letterSpacing: -0.1 },
  butonYaziKucuk: { fontSize: 14 },

  cip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: kose.tam,
    borderWidth: 1,
    borderColor: renk.cizgi,
    backgroundColor: renk.beyaz,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cipYazi: { fontSize: 14, fontWeight: '600', color: renk.metinIkincil },
  cipYaziSecili: { color: renk.metinTers },
  cipSirasi: { gap: bosluk.xs, paddingVertical: 2, paddingHorizontal: bosluk.sayfa },

  ekran: { flex: 1, backgroundColor: renk.krem },
  ekranIcerik: { paddingHorizontal: bosluk.sayfa, paddingTop: bosluk.sm, paddingBottom: 48, gap: bosluk.md },

  sayfaBasligi: { flexDirection: 'row', alignItems: 'flex-end', gap: bosluk.sm, marginBottom: bosluk.xxs },
  ustBaslik: { ...yazi.etiket, color: renk.tazeKoyu, marginBottom: 6 },
  sayfaBaslikYazi: { ...yazi.baslik1, color: renk.metin },
  sayfaAciklama: { ...yazi.govde, color: renk.metinIkincil, marginTop: 6 },

  bolumBasligi: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: bosluk.xs,
  },
  bolumBaslikYazi: { ...yazi.baslik3, color: renk.metin, flexShrink: 1 },
  bolumSayi: { color: renk.metinSoluk, fontWeight: '600' },
  bolumEylem: { fontSize: 14, fontWeight: '700', color: renk.tazeKoyu, paddingVertical: 6 },


  cubuk: { width: '100%', overflow: 'hidden' },
  parcali: { flexDirection: 'row', overflow: 'hidden', width: '100%', gap: 0 },

  bos: { alignItems: 'center', paddingVertical: bosluk.xl, paddingHorizontal: bosluk.lg, gap: bosluk.xs },
  bosHalkaDis: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: bosluk.xs,
  },
  bosHalka: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  bosBaslik: { ...yazi.baslik3, color: renk.metin, textAlign: 'center' },
  bosAciklama: { ...yazi.kucuk, color: renk.metinIkincil, textAlign: 'center', maxWidth: 300 },
  bosEylem: { marginTop: bosluk.xs },

  girdiKap: { gap: 6 },
  girdiEtiket: { fontSize: 13, fontWeight: '700', color: renk.metin, marginLeft: 2 },
  girdi: {
    minHeight: 54,
    borderRadius: kose.md,
    backgroundColor: renk.beyaz,
    borderWidth: 1.5,
    borderColor: renk.cizgi,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  girdiOdak: { borderColor: renk.orman },
  girdiHata: { borderColor: renk.kirmizi, backgroundColor: '#FFFBFA' },
  girdiMetin: { flex: 1, minWidth: 0, fontSize: 16, color: renk.metin, paddingVertical: 12 },
  hataYazi: { fontSize: 13, color: renk.kirmiziKoyu, fontWeight: '600', marginLeft: 2 },
  ipucuYazi: { fontSize: 12, color: renk.metinSoluk, marginLeft: 2 },

  balon: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 28,
    maxWidth: '90%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: renk.orman,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 18,
    borderRadius: kose.tam,
    ...golge.belirgin,
  },
  balonIkon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: renk.taze,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balonYazi: { color: renk.metinTers, fontWeight: '700', fontSize: 14, flexShrink: 1 },

  bilgiSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, minHeight: 40 },
  bilgiIkon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bilgiEtiket: { flex: 1, fontSize: 14, color: renk.metinIkincil },
  bilgiDeger: { fontSize: 14, fontWeight: '700', color: renk.metin, flexShrink: 1, textAlign: 'right' },
  ayirici: { height: 1, backgroundColor: renk.cizgiYumusak },

});
