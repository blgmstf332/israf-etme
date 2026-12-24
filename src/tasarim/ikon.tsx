// Tek ikon dili: iOS'ta SF Symbols, Android ve web'de Material Symbols (Rounded hissi için regular ağırlık).
// expo-symbols Expo Go içinde hazır gelir; yeni bağımlılık gerektirmez.
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

import type { Kategori } from '@/utils/urun-veri-modeli';

import { renk } from './tema';

const IKONLAR = {
  ev: { ios: 'house.fill', android: 'home' },
  stok: { ios: 'shippingbox.fill', android: 'inventory_2' },
  gecmis: { ios: 'clock.arrow.circlepath', android: 'history' },
  istatistik: { ios: 'chart.bar.fill', android: 'bar_chart' },
  ayarlar: { ios: 'gearshape.fill', android: 'settings' },
  ekle: { ios: 'plus', android: 'add' },
  eksi: { ios: 'minus', android: 'remove' },
  barkod: { ios: 'barcode.viewfinder', android: 'barcode_scanner' },
  sepet: { ios: 'cart.fill', android: 'shopping_cart' },
  yaprak: { ios: 'leaf.fill', android: 'eco' },
  koc: { ios: 'lightbulb.fill', android: 'lightbulb' },
  ara: { ios: 'magnifyingglass', android: 'search' },
  kapat: { ios: 'xmark', android: 'close' },
  onay: { ios: 'checkmark', android: 'check' },
  onayDaire: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  sil: { ios: 'trash.fill', android: 'delete' },
  duzenle: { ios: 'pencil', android: 'edit' },
  ileri: { ios: 'chevron.right', android: 'chevron_right' },
  geri: { ios: 'chevron.left', android: 'arrow_back' },
  zil: { ios: 'bell.fill', android: 'notifications' },
  zilAktif: { ios: 'bell.badge.fill', android: 'notifications_active' },
  zilKapali: { ios: 'bell.slash.fill', android: 'notifications_off' },
  saat: { ios: 'clock.fill', android: 'schedule' },
  uyari: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
  takvim: { ios: 'calendar', android: 'calendar_today' },
  kum: { ios: 'hourglass', android: 'hourglass_bottom' },
  paylas: { ios: 'square.and.arrow.up', android: 'ios_share' },
  indir: { ios: 'square.and.arrow.down', android: 'download' },
  geriYukle: { ios: 'arrow.clockwise', android: 'restore' },
  bilgi: { ios: 'info.circle.fill', android: 'info' },
  kilit: { ios: 'lock.fill', android: 'lock' },
  fis: { ios: 'list.bullet.rectangle', android: 'receipt_long' },
  ozel: { ios: 'sparkles', android: 'auto_awesome' },
  geriDonusum: { ios: 'arrow.3.trianglepath', android: 'recycling' },
  dosya: { ios: 'doc.text.fill', android: 'description' },
  terazi: { ios: 'scalemass.fill', android: 'scale' },
  damla: { ios: 'drop.fill', android: 'water_drop' },
  kutu: { ios: 'shippingbox', android: 'package_2' },
  kutlama: { ios: 'party.popper.fill', android: 'celebration' },
  trendYukari: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' },
  filtre: { ios: 'line.3.horizontal.decrease', android: 'filter_list' },
  // Hesap ve dolaplar
  kisi: { ios: 'person.crop.circle.fill', android: 'account_circle' },
  kisiEkle: { ios: 'person.badge.plus', android: 'person_add' },
  cikis: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  degistir: { ios: 'arrow.left.arrow.right', android: 'swap_horiz' },
  asagi: { ios: 'chevron.down', android: 'expand_more' },
  buzdolabi: { ios: 'refrigerator.fill', android: 'kitchen' },
  dondurucu: { ios: 'snowflake', android: 'ac_unit' },
  kiler: { ios: 'cabinet.fill', android: 'shelves' },
  izgara: { ios: 'square.grid.2x2.fill', android: 'grid_view' },
  goz: { ios: 'eye.fill', android: 'visibility' },
  gozKapali: { ios: 'eye.slash.fill', android: 'visibility_off' },
  // Kategoriler
  sut: { ios: 'drop.fill', android: 'local_drink' },
  sebze: { ios: 'carrot.fill', android: 'nutrition' },
  et: { ios: 'fish.fill', android: 'set_meal' },
  tahil: { ios: 'circle.hexagongrid.fill', android: 'grain' },
  icecek: { ios: 'cup.and.saucer.fill', android: 'local_cafe' },
  diger: { ios: 'basket.fill', android: 'kitchen' },
} as const satisfies Record<string, Exclude<SymbolViewProps['name'], string>>;

export type IkonAdi = keyof typeof IKONLAR;

export const KATEGORI_IKONLARI: Record<Kategori, IkonAdi> = {
  'Süt Ürünleri': 'sut',
  'Sebze & Meyve': 'sebze',
  'Et & Balık': 'et',
  'Bakliyat & Tahıl': 'tahil',
  İçecek: 'icecek',
  Diğer: 'diger',
};

type Props = {
  ad: IkonAdi;
  boyut?: number;
  renk?: string;
  style?: StyleProp<ViewStyle>;
};

export function Ikon({ ad, boyut = 22, renk: ikonRengi = renk.metin, style }: Props) {
  const tanim = IKONLAR[ad];
  return (
    <SymbolView
      name={{ ios: tanim.ios, android: tanim.android, web: tanim.android }}
      size={boyut}
      tintColor={ikonRengi}
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
