// İsrafEtme tasarım sistemi: renk, boşluk, köşe, tipografi ve gölge değerleri.
// Bütün ekranlar bu değerleri kullanır; ekranlarda doğrudan renk kodu yazılmaz.
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const renk = {
  // Marka
  orman: '#173F32', // Deep Forest Green
  ormanKoyu: '#0F2D23',
  ormanAcik: '#24533F',
  taze: '#77A96B', // Fresh Green
  tazeKoyu: '#4E8A47', // Beyaz zeminde okunabilir yeşil metin/ikon
  nane: '#E5F0E6', // Soft Mint
  naneKoyu: '#D3E6D5',
  krem: '#F7F6F0', // Warm Cream
  beyaz: '#FFFFFF',

  // Metin
  metin: '#202A24',
  metinIkincil: '#5F6E65', // Okunabilirlik için #829087'den biraz koyu
  metinSoluk: '#829087',
  metinTers: '#F7F6F0',
  metinTersIkincil: 'rgba(247, 246, 240, 0.72)',

  // Durum
  amber: '#E9A23B',
  amberKoyu: '#9A5F0C',
  amberZemin: '#FCF0DC',
  kirmizi: '#D96B62',
  kirmiziKoyu: '#B0433A',
  kirmiziZemin: '#FBE7E4',

  // Çizgi ve yüzey
  cizgi: '#E6E4DA',
  cizgiYumusak: '#EFEEE6',
  yuzeyIkincil: '#F0EFE7',
  golge: '#173F32',
  ortu: 'rgba(15, 45, 35, 0.5)',
} as const;

export const bosluk = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  sayfa: 20,
} as const;

export const kose = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  tam: 999,
} as const;

const rakam: TextStyle = { fontVariant: ['tabular-nums'] };

export const yazi = {
  dev: { fontSize: 52, lineHeight: 56, fontWeight: '800', letterSpacing: -2, ...rakam },
  baslik1: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 },
  baslik2: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  baslik3: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2 },
  govde: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  govdeKalin: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  kucuk: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  // Harf aralığı açılmaz: bazı Android 15 telefonlarda son harfin düşmesine yol açıyor.
  etiket: { fontSize: 12, lineHeight: 16, fontWeight: '700', textTransform: 'uppercase' },
  sayi: { fontSize: 28, lineHeight: 32, fontWeight: '800', letterSpacing: -1, ...rakam },
} satisfies Record<string, TextStyle>;

export const golge = {
  yumusak: Platform.select<ViewStyle>({
    android: { elevation: 2 },
    default: {
      shadowColor: renk.golge,
      shadowOpacity: 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
  }),
  belirgin: Platform.select<ViewStyle>({
    android: { elevation: 6 },
    default: {
      shadowColor: renk.golge,
      shadowOpacity: 0.16,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
  }),
};

// Dokunma alanı en az 48dp (Android erişilebilirlik önerisi).
export const MIN_DOKUNMA = 48;

// Kalan güne göre görsel durum. İş mantığındaki 3 gün eşiğiyle aynıdır.
export type TazelikTuru = 'gecmis' | 'acil' | 'taze' | 'bilinmiyor';

export function tazelikTuru(gun: number | null): TazelikTuru {
  if (gun === null) return 'bilinmiyor';
  if (gun < 0) return 'gecmis';
  if (gun <= 3) return 'acil';
  return 'taze';
}

export const tazelikRenkleri: Record<TazelikTuru, { ana: string; metin: string; zemin: string }> = {
  gecmis: { ana: renk.kirmizi, metin: renk.kirmiziKoyu, zemin: renk.kirmiziZemin },
  acil: { ana: renk.amber, metin: renk.amberKoyu, zemin: renk.amberZemin },
  taze: { ana: renk.taze, metin: renk.tazeKoyu, zemin: renk.nane },
  bilinmiyor: { ana: renk.metinSoluk, metin: renk.metinIkincil, zemin: renk.yuzeyIkincil },
};

// "3 gün kaldı" gibi kısa durum metni (mevcut rozet metinleriyle aynı).
export function kalanGunMetni(gun: number | null): string {
  if (gun === null) return 'Tarih bilinmiyor';
  if (gun < 0) return `${Math.abs(gun)} gün geçti`;
  if (gun === 0) return 'Bugün son gün';
  if (gun === 1) return 'Yarın son gün';
  return `${gun} gün kaldı`;
}
