import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { useProfil } from '@/context/profil-context';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { Ayirici, Basilabilir, Ekran, Giris, SayfaBasligi } from '@/tasarim/bilesenler';
import { Ikon, type IkonAdi } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';

function AyarSatiri({
  ikon,
  baslik,
  aciklama,
  onPress,
  disabled,
  ton = 'nane',
}: {
  ikon: IkonAdi;
  baslik: string;
  aciklama?: string;
  onPress?: () => void;
  disabled?: boolean;
  ton?: 'nane' | 'amber';
}) {
  const icerik = (
    <>
      <View style={[styles.satirIkon, ton === 'amber' && { backgroundColor: renk.amberZemin }]}>
        <Ikon ad={ikon} boyut={20} renk={ton === 'amber' ? renk.amberKoyu : renk.orman} />
      </View>
      <View style={styles.satirMetin}>
        <Text style={styles.satirBaslik}>{baslik}</Text>
        {aciklama && <Text style={styles.satirAciklama}>{aciklama}</Text>}
      </View>
      {onPress && <Ikon ad="ileri" boyut={18} renk={renk.metinSoluk} />}
    </>
  );
  if (!onPress) return <View style={styles.satir}>{icerik}</View>;
  return (
    <Basilabilir onPress={onPress} disabled={disabled} olcek={0.985} style={styles.satir} accessibilityLabel={baslik} accessibilityHint={aciklama}>
      {icerik}
    </Basilabilir>
  );
}

function BilgiSatir({ etiket, deger }: { etiket: string; deger: string }) {
  return (
    <View style={styles.bilgi}>
      <Text style={styles.bilgiEtiket}>{etiket}</Text>
      <Text style={styles.bilgiDeger}>{deger}</Text>
    </View>
  );
}

export default function AyarlarSayfasi() {
  const router = useRouter();
  const c = useIsrafetmeController();
  const router = useRouter();
  const { aktifProfil, cikisYap } = useProfil();
  const surum = Constants.expoConfig?.version ?? 'Bilinmiyor';
  const islemKilitli = !c.yuklendi || c.yuklemeHatasi || c.yedeklemeMesgul;

  const bildirimAyarlariAc = async () => {
    try {
      await Linking.openSettings();
    } catch (hata) {
      console.error('Sistem ayarları açılamadı:', hata);
      Alert.alert('Hata', 'Telefonun uygulama ayarları açılamadı.');
    }
  };

  return (
    <Ekran>
      <SayfaBasligi ustBaslik="Uygulama" baslik="Ayarlar" />

      <Giris sira={1} style={styles.marka}>
        <View style={styles.markaLogo}>
          <Ikon ad="yaprak" boyut={28} renk={renk.taze} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.markaAd}>İsrafEtme</Text>
          <Text style={styles.markaSlogan}>Gıdanı koru, israfı azalt.</Text>
        </View>
        <View style={styles.markaSayilar}>
          <Text style={styles.markaSayi}>{c.urunler.length}</Text>
          <Text style={styles.markaSayiEtiket}>ürün</Text>
          <Text style={[styles.markaSayi, { marginTop: 6 }]}>{c.gecmis.length}</Text>
          <Text style={styles.markaSayiEtiket}>işlem</Text>
        </View>
      </Giris>

      <Giris sira={2}>
        <Text style={styles.grupBaslik}>Hesap</Text>
        <View style={styles.grup}>
          <AyarSatiri
            ikon="kisi"
            baslik={`Hesabım · ${aktifProfil.ad}`}
            aciklama="Ad, PIN ve dolaplarını yönet."
            onPress={() => router.push('/hesabim')}
          />
          <Ayirici style={styles.ayirici} />
          <AyarSatiri
            ikon="cikis"
            baslik="Hesap değiştir / Çıkış yap"
            aciklama="Giriş ekranına dön."
            onPress={() => {
              void cikisYap();
            }}
          />
        </View>
      </Giris>

      <Giris sira={2}>
        <Text style={styles.grupBaslik}>Bildirimler</Text>
        <View style={styles.grup}>
          <AyarSatiri
            ikon="zil"
            baslik="Telefon bildirim ayarları"
            aciklama="Uygulamanın bildirim izinlerini görüntüle ve değiştir."
            onPress={() => {
              void bildirimAyarlariAc();
            }}
          />
        </View>
        <Text style={styles.not}>
          {"Hatırlatmaları açıp kapatmak için Ana Sayfa'nın altındaki “Son tüketim hatırlatmaları” kartını kullan. " +
            "Expo Go'da sistem ayarları Expo Go'ya ait açılabilir."}
        </Text>
      </Giris>

      <Giris sira={3}>
        <Text style={styles.grupBaslik}>Veri yönetimi</Text>
        <View style={styles.grup}>
          <AyarSatiri
            ikon="indir"
            baslik={c.yedeklemeMesgul ? 'İşlem sürüyor…' : 'Yedek oluştur'}
            aciklama="Stok, geçmiş ve alışveriş listesini JSON dosyası olarak kaydet."
            onPress={() => {
              void c.yedegiPaylas();
            }}
            disabled={islemKilitli}
          />
          <Ayirici style={styles.ayirici} />
          <AyarSatiri
            ikon="geriYukle"
            ton="amber"
            baslik="Yedekten geri yükle"
            aciklama="Mevcut kayıtların üzerine yazılabilir; işlemden önce onay istenir."
            onPress={() => {
              void c.yedektenGeriYukle();
            }}
            disabled={islemKilitli}
          />
        </View>
        {c.yuklemeHatasi && (
          <Text style={[styles.not, { color: renk.kirmiziKoyu }]}>
            Kayıtlar yüklenemediği için yedekleme işlemleri devre dışı.
          </Text>
        )}
      </Giris>

      <Giris sira={4}>
        <Text style={styles.grupBaslik}>Hakkında</Text>
        <View style={[styles.grup, styles.bilgiGrup]}>
          <BilgiSatir etiket="Uygulama" deger="İsrafEtme" />
          <Ayirici />
          <BilgiSatir etiket="Sürüm" deger={surum} />
          <Ayirici />
          <BilgiSatir etiket="Yerel depolama" deger="SQLite KV Store" />
        </View>
        <View style={[styles.grup, { marginTop: bosluk.sm }]}>
          <AyarSatiri
            ikon="bilgi"
            baslik="Fotoğraf kaynakları"
            aciklama="Ürün fotoğraflarının sahipleri ve lisansları."
            onPress={() => router.push('/fotograf-kaynaklari')}
          />
        </View>
      </Giris>

      <Giris sira={5} style={styles.alt}>
        <Ikon ad="yaprak" boyut={16} renk={renk.taze} />
        <Text style={styles.altYazi}>Daha az israf, daha sürdürülebilir bir gelecek.</Text>
      </Giris>
    </Ekran>
  );
}

const styles = StyleSheet.create({
  marka: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.md,
    backgroundColor: renk.orman,
    borderRadius: kose.xl,
    padding: bosluk.lg,
    ...golge.belirgin,
  },
  markaLogo: {
    width: 56,
    height: 56,
    borderTopLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    backgroundColor: renk.ormanAcik,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markaAd: { ...yazi.baslik2, color: renk.metinTers },
  markaSlogan: { ...yazi.kucuk, color: renk.metinTersIkincil },
  markaSayilar: { alignItems: 'flex-end' },
  markaSayi: { fontSize: 18, fontWeight: '800', color: renk.metinTers, fontVariant: ['tabular-nums'] },
  markaSayiEtiket: { fontSize: 11, color: renk.metinTersIkincil },
  grupBaslik: { ...yazi.etiket, color: renk.metinIkincil, marginBottom: bosluk.xs, marginLeft: 4 },
  grup: { backgroundColor: renk.beyaz, borderRadius: kose.lg, overflow: 'hidden', ...golge.yumusak },
  satir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, padding: bosluk.md, minHeight: 68 },
  satirIkon: { width: 40, height: 40, borderRadius: 13, backgroundColor: renk.nane, alignItems: 'center', justifyContent: 'center' },
  satirMetin: { flex: 1, gap: 2 },
  satirBaslik: { fontSize: 15, fontWeight: '700', color: renk.metin },
  satirAciklama: { fontSize: 13, lineHeight: 18, color: renk.metinIkincil },
  ayirici: { marginLeft: 68 },
  not: { fontSize: 12, lineHeight: 18, color: renk.metinSoluk, marginTop: bosluk.xs, marginHorizontal: 4 },
  bilgiGrup: { paddingHorizontal: bosluk.md },
  bilgi: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
  bilgiEtiket: { fontSize: 14, color: renk.metinIkincil },
  bilgiDeger: { fontSize: 14, fontWeight: '700', color: renk.metin },
  alt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: bosluk.md },
  altYazi: { fontSize: 12, color: renk.tazeKoyu, fontWeight: '600' },
});
