
import { isRunningInExpoGo } from 'expo';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { planlariOlustur, type HatirlatmaUrunu as Urun, type Plan } from '@/utils/hatirlatma-plani';
import { verileriDuzenle } from '@/utils/urun-veri-modeli';
import { Buton } from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';

const TERCIH_KEY = 'israfetme_bildirim_aktif_v1';
const KANAL_ID = 'son-tuketim';

// Aktif olmayan profillerin kayıt anahtarları.
export type BildirimKaynagi = { etiket: string; veriAnahtari: string };

type Props = {
  urunler: Urun[];
  yuklendi: boolean;
  profilEtiketi?: string;
  digerKaynaklar?: BildirimKaynagi[];
};

// Diğer profillerin ürünlerini okur; okunamayan profil atlanır.
async function tumUrunleriTopla(
  urunler: Urun[],
  profilEtiketi: string | undefined,
  digerKaynaklar: BildirimKaynagi[]
): Promise<Urun[]> {
  const sonuc: Urun[] = urunler.map((u) => ({ ...u, etiket: profilEtiketi }));
  for (const kaynak of digerKaynaklar) {
    try {
      const kayit = await Storage.getItem(kaynak.veriAnahtari);
      if (kayit === null) continue;
      const veri = verileriDuzenle(JSON.parse(kayit));
      for (const u of veri.urunler) {
        sonuc.push({ id: u.id, ad: u.ad, sonTarih: u.sonTarih, etiket: kaynak.etiket });
      }
    } catch (hata) {
      console.error('Profil bildirimleri okunamadı:', hata);
    }
  }
  return sonuc;
}

// Uygulama açıkken de bildirim gösterilsin.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Android 13+ bildirim izni penceresini ancak bir kanal varsa gösterir.
// Kullanılacak kanalı döndürür; undefined ise Expo'nun varsayılan kanalı kullanılır.
// Expo Go (SDK 58) kanal sağlayıcısını içermediği için orada kanal kurulamaz;
// bu yalnızca denemeyi etkiler, APK kendi kanalını kurar.
async function kanalHazirla(): Promise<string | undefined> {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return undefined;
  try {
    await Notifications.setNotificationChannelAsync(KANAL_ID, {
      name: 'Son tüketim hatırlatmaları',
      importance: AndroidImportance.DEFAULT,
    });
    return KANAL_ID;
  } catch (hata) {
    console.error('Bildirim kanalı oluşturulamadı:', hata);
    return undefined;
  }
}

// Sadece İsrafEtme ürün hatırlatmalarını günceller.
async function planlariEsitle(
  urunler: Urun[],
  etkin: boolean,
  kanalId?: string
): Promise<number> {
  const hedefler = etkin
    ? planlariOlustur(urunler)
    : new Map<string, Plan>();

  const tumBildirimler =
    await Notifications.getAllScheduledNotificationsAsync();

  const mevcutAnahtarlar = new Set<string>();

  // Silinen, tüketilen veya tarihi değişen ürünleri temizle.
  for (const bildirim of tumBildirimler) {
    const veri = bildirim.content.data;

    if (veri?.israfEtmeTur !== 'sonTarih') continue;

    const anahtar =
      typeof veri.anahtar === 'string' ? veri.anahtar : '';

    if (
      !hedefler.has(anahtar) ||
      mevcutAnahtarlar.has(anahtar)
    ) {
      await Notifications.cancelScheduledNotificationAsync(
        bildirim.identifier
      );
    } else {
      mevcutAnahtarlar.add(anahtar);
    }
  }

  // Yeni veya eksik hatırlatmaları oluştur.
  for (const plan of hedefler.values()) {
    if (mevcutAnahtarlar.has(plan.anahtar)) continue;

    let baslik = '🌿 Son tüketim tarihi yaklaşıyor';
    let mesaj = '';

    if (plan.kacGunOnce === 0) {
      baslik = '⚠️ Bugün son gün!';
      mesaj =
        `${plan.urunAdi} ürününün son tüketim tarihi bugün.`;
    } else {
      mesaj =
        `${plan.urunAdi} için ${plan.kacGunOnce} gün kaldı. ` +
        'İsraf etmeden değerlendir!';
    }

    if (plan.etiket) {
      baslik = `${plan.etiket} · ${baslik}`;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: baslik,
        body: mesaj,
        sound: 'default',
        data: {
          israfEtmeTur: 'sonTarih',
          anahtar: plan.anahtar,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: plan.tarih,
        channelId: kanalId,
      },
    });
  }

  return hedefler.size;
}

export function BildirimYoneticisi({
  urunler,
  yuklendi,
  profilEtiketi,
  digerKaynaklar = [],
}: Props) {
  // Kaynak listesi her çizimde yeniden oluşmasın diye metne çevrilir.
  const kaynakImzasi = JSON.stringify(digerKaynaklar);
  const [hazir, setHazir] = useState(false);
  const [etkin, setEtkin] = useState(false);
  const [mesgul, setMesgul] = useState(false);
  const [planSayisi, setPlanSayisi] = useState<number | null>(
    null
  );
  const [hata, setHata] = useState('');

  // Ürün değişiklikleri sırasında işleri sırayla çalıştır.
  const islemSirasi = useRef<Promise<void>>(Promise.resolve());

  // Daha önce kullanıcının verdiği tercihi hatırla.
  useEffect(() => {
    let aktif = true;

    async function tercihiOku() {
      try {
        const kayit = await Storage.getItem(TERCIH_KEY);

        if (!aktif) return;

        setEtkin(kayit === '1');
        setHazir(true);
      } catch (error) {
        console.error('Bildirim tercihi okunamadı:', error);

        if (aktif) {
          setHata('Bildirim ayarı okunamadı.');
        }
      }
    }

    tercihiOku();

    return () => {
      aktif = false;
    };
  }, []);

  // Stok ekleme, düzenleme, silme ve tüketim sonrası
  // planlanmış bildirimleri otomatik eşitle.
  useEffect(() => {
    if (!hazir || !yuklendi) return;

    islemSirasi.current = islemSirasi.current
      .catch(() => {})
      .then(async () => {
        const kanalId = await kanalHazirla();

        if (etkin) {
          const izin = await Notifications.getPermissionsAsync();

          if (!izin.granted) {
            setPlanSayisi(null);
            setHata(
              'Telefonun bildirim izni kapalı. ' +
              'Android ayarlarından izin vermelisin.'
            );
            return;
          }
        }

        const tumUrunler = await tumUrunleriTopla(
          urunler,
          profilEtiketi,
          JSON.parse(kaynakImzasi) as BildirimKaynagi[]
        );
        const sayi = await planlariEsitle(tumUrunler, etkin, kanalId);

        setPlanSayisi(sayi);
        setHata('');
      });

    islemSirasi.current.catch((error) => {
      console.error('Bildirimler planlanamadı:', error);
      setHata('Hatırlatmalar güncellenirken hata oluştu.');
    });
  }, [hazir, yuklendi, urunler, etkin, profilEtiketi, kaynakImzasi]);

  // Bildirim iznini kullanıcı isterse talep et.
  const bildirimleriAc = async () => {
    if (!hazir || !yuklendi || mesgul) return;

    setMesgul(true);

    try {
      await kanalHazirla();

      let izin = await Notifications.getPermissionsAsync();

      if (!izin.granted) {
        izin = await Notifications.requestPermissionsAsync();
      }

      if (!izin.granted) {
        Alert.alert(
          'Bildirim izni gerekli',
          'Hatırlatmalar için Android bildirim iznini açmalısın.'
        );
        return;
      }

      await Storage.setItem(TERCIH_KEY, '1');

      setEtkin(true);
      setHata('');
    } catch (error) {
      console.error('Bildirimler açılamadı:', error);
      Alert.alert('Hata', 'Bildirimler etkinleştirilemedi.');
    } finally {
      setMesgul(false);
    }
  };

  // Yalnızca uygulamamızın ürün hatırlatmalarını kapat.
  const bildirimleriKapat = async () => {
    if (mesgul) return;

    setMesgul(true);

    try {
      await Storage.setItem(TERCIH_KEY, '0');
      setEtkin(false);
      setHata('');

      // Kullanıcının kapanma isteğini hemen uygula.
      await islemSirasi.current.catch(() => {});
      await planlariEsitle([], false);

      setPlanSayisi(0);
    } catch (error) {
      console.error('Bildirimler kapatılamadı:', error);
      Alert.alert('Hata', 'Bildirimler kapatılamadı.');
    } finally {
      setMesgul(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.ust}>
        <View style={[styles.ikon, etkin && { backgroundColor: renk.orman }]}>
          <Ikon ad={etkin ? 'zilAktif' : 'zilKapali'} boyut={22} renk={etkin ? renk.metinTers : renk.metinIkincil} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} accessibilityRole="header">
            Son tüketim hatırlatmaları
          </Text>
          <Text style={[styles.status, { color: etkin ? renk.tazeKoyu : renk.metinSoluk }]}>
            {etkin ? 'Açık' : 'Kapalı'}
            {etkin && planSayisi !== null ? ` · ${planSayisi} hatırlatma planlandı` : ''}
          </Text>
        </View>
      </View>

      <Text style={styles.description}>
        Son tüketim tarihinden 3 gün ve 1 gün önce, bir de son gün saat 09.00 civarında hatırlatma al.
      </Text>

      {hata !== '' && (
        <View style={styles.hataKutu}>
          <Ikon ad="uyari" boyut={16} renk={renk.kirmiziKoyu} />
          <Text style={styles.error}>{hata}</Text>
        </View>
      )}

      <View style={styles.actions}>
        <Buton
          baslik={etkin ? 'Kapat' : 'Hatırlatmaları aç'}
          ikon={etkin ? 'zilKapali' : 'zil'}
          tur={etkin ? 'hayalet' : 'birincil'}
          kucuk
          onPress={etkin ? bildirimleriKapat : bildirimleriAc}
          disabled={!hazir || !yuklendi || mesgul}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm, ...golge.yumusak },
  ust: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  ikon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: renk.yuzeyIkincil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...yazi.baslik3, color: renk.metin },
  status: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  description: { fontSize: 13, lineHeight: 19, color: renk.metinIkincil },
  hataKutu: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    backgroundColor: renk.kirmiziZemin,
    borderRadius: kose.sm,
    padding: 10,
  },
  error: { flex: 1, color: renk.kirmiziKoyu, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: bosluk.xs },
});
