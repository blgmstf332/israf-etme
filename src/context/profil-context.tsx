// Cihaz içi hesaplar (giriş), oturum ve dolaplar için ortak durum.
// Sunucu yok: hesaplar, PIN özetleri ve dolaplar telefonda saklanır.
import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { kuyrugaEkle, kuyruguBekle } from '@/context/uygulama-context';
import {
  MIGRASYON_YEDEK_KEY,
  PROFIL_RENKLERI,
  PROFIL_STORAGE_KEY,
  profilleriHazirla,
  varsayilanDolap,
  yedekDolapKimlikleri,
  yeniDolap,
  yeniProfil,
  type Dolap,
  type DolapTuru,
  type Profil,
  type ProfilKaydi,
} from '@/utils/profil-modeli';
import {
  hataEkle,
  kalanHak,
  kalanKilit,
  kilitleriOku,
  PIN_KILIDI_KEY,
} from '@/utils/pin-kilidi';
import { pinDogrula, pinGecerliMi, pinOzetiOlustur } from '@/utils/sifreleme';
import { ESKI_STORAGE_KEY, STORAGE_KEY } from '@/utils/urun-veri-modeli';

// Aktif dolap: belirli bir dolap ya da 'tumu' (tüm dolaplar).
export type DolapFiltresi = 'tumu' | string;

export type GirisSonucu = { basarili: true } | {
      basarili: false;
      hata: string;
      // Çok fazla hatalı PIN girildiyse yeniden denenebilecek zaman (ms).
      kilitBitis?: number;
    };

type ProfilContextDegeri = {
  aktifProfil: Profil;
  profiller: Profil[];
  // Aktif hesabın dolapları, oluşturulma sırasına göre.
  dolaplar: Dolap[];
  varsayilanDolapId: string;

  // Oturum
  oturumAcik: boolean;
  dolapSecildi: boolean;
  girisYap: (profilId: string, pin: string, hatirla: boolean) => Promise<GirisSonucu>;
  hesapOlustur: (ad: string, pin: string, hatirla: boolean) => Promise<GirisSonucu>;
  cikisYap: () => Promise<void>;

  // Aktif dolap
  dolapFiltresi: DolapFiltresi;
  aktifDolap: Dolap | null;
  dolapSec: (dolapId: DolapFiltresi) => void;
  dolapSecimineDon: () => void;
  // Eski adla uyumluluk
  setDolapFiltresi: (dolapId: DolapFiltresi) => void;

  // Hesap yönetimi (yalnızca oturumu açık hesap)
  profilGuncelle: (ad: string, renk: string) => void;
  pinDegistir: (mevcutPin: string, yeniPin: string | null) => Promise<GirisSonucu>;
  hesabiSil: () => Promise<GirisSonucu>;

  // Dolap yönetimi
  dolapEkle: (ad: string, tur: DolapTuru) => Dolap;
  dolapGuncelle: (dolapId: string, ad: string, tur: DolapTuru) => void;
  dolapSil: (dolapId: string) => void;
  // Yedekteki dolap kimliğinin aktif hesapta kullanılacak karşılığı.
  yedekKimlikleri: (liste: { id: string }[]) => Map<string, string>;
  // Yedekten gelen dolapları aktif hesaba ekler (aynı id varsa atlar).
  dolaplariIceAktar: (liste: { id: string; ad: string; tur: DolapTuru }[]) => Promise<void>;
};

const ProfilContext = createContext<ProfilContextDegeri | null>(null);

// Hesap kaydını ortak yazma kuyruğu üzerinden kaydeder.
function kaydiYaz(kayit: ProfilKaydi): Promise<void> {
  const metin = JSON.stringify(kayit);
  return kuyrugaEkle(() => Storage.setItem(PROFIL_STORAGE_KEY, metin));
}

function profilinDolaplari(kayit: ProfilKaydi, profilId: string): Dolap[] {
  return kayit.dolaplar
    .filter((d) => d.profilId === profilId)
    .sort((a, b) => a.olusturmaTarihi.localeCompare(b.olusturmaTarihi));
}

// Kayıtlı son dolabı doğrular; yoksa tek dolap varsa onu seçer.
function baslangicDolabi(kayit: ProfilKaydi, profil: Profil): DolapFiltresi {
  const dolaplar = profilinDolaplari(kayit, profil.id);
  if (profil.sonDolapId === 'tumu') return 'tumu';
  if (profil.sonDolapId && dolaplar.some((d) => d.id === profil.sonDolapId)) {
    return profil.sonDolapId;
  }
  return dolaplar.length === 1 ? dolaplar[0].id : 'tumu';
}

// Olay işleyicileri arasında paylaşılan en güncel kayıt.
class SonKayitKutusu {
  private kayit: ProfilKaydi | null = null;
  oku() {
    return this.kayit;
  }
  yaz(kayit: ProfilKaydi) {
    this.kayit = kayit;
  }
}

// PIN'i kalıcı deneme sınırıyla doğrular. Denemeler ortak kuyrukta sırayla işlenir.
async function pinDene(profil: Profil, pin: string): Promise<GirisSonucu> {
  const { pin: kayitli, id } = profil;
  if (!kayitli) return { basarili: true };
  let sonuc: GirisSonucu = { basarili: false, hata: 'PIN doğrulanamadı. Tekrar dene.' };
  await kuyrugaEkle(async () => {
    const kilitler = kilitleriOku(await Storage.getItem(PIN_KILIDI_KEY));
    const simdi = Date.now();
    const bekleme = kalanKilit(kilitler[id], simdi);
    if (bekleme > 0) {
      sonuc = { basarili: false, hata: 'Çok fazla hatalı deneme.', kilitBitis: simdi + bekleme };
      return;
    }
    if (pinDogrula(pin, kayitli)) {
      if (kilitler[id]) {
        delete kilitler[id];
        await Storage.setItem(PIN_KILIDI_KEY, JSON.stringify(kilitler));
      }
      sonuc = { basarili: true };
      return;
    }
    const yeni = hataEkle(kilitler[id], simdi);
    await Storage.setItem(PIN_KILIDI_KEY, JSON.stringify({ ...kilitler, [id]: yeni }));
    sonuc =
      yeni.bitis > simdi
        ? { basarili: false, hata: 'Çok fazla hatalı deneme.', kilitBitis: yeni.bitis }
        : { basarili: false, hata: `PIN hatalı. ${kalanHak(yeni)} hakkın kaldı.` };
  }).catch((err) => {
    console.error('PIN denemesi kaydedilemedi:', err);
  });
  return sonuc;
}

function adAyni(a: string, b: string) {
  return a.toLocaleLowerCase('tr-TR') === b.toLocaleLowerCase('tr-TR');
}

export function ProfilProvider({ children }: PropsWithChildren) {
  const [kayit, setKayit] = useState<ProfilKaydi | null>(null);
  const [hata, setHata] = useState(false);
  const [oturumAcik, setOturumAcik] = useState(false);
  const [dolapSecildi, setDolapSecildi] = useState(false);
  const [dolapFiltresi, setDolapFiltresiState] = useState<DolapFiltresi>('tumu');

  // Ardışık değişikliklerin birbirini ezmemesi için en güncel kayıt.
  // (React durumu değil; yalnızca olay işleyicileri okur ve yazar.)
  const [sonKayit] = useState(() => new SonKayitKutusu());

  useEffect(() => {
    let aktif = true;
    profilleriHazirla()
      .then((sonuc) => {
        if (!aktif) return;
        // "Beni hatırla" açıksa giriş ve dolap seçimi atlanır.
        const hatirlanan = sonuc.profiller.find((p) => p.id === sonuc.hatirlananProfilId);
        const baslangic = hatirlanan ? { ...sonuc, aktifProfilId: hatirlanan.id } : sonuc;
        sonKayit.yaz(baslangic);
        setKayit(baslangic);
        if (hatirlanan) {
          setDolapFiltresiState(baslangicDolabi(baslangic, hatirlanan));
          setOturumAcik(true);
          setDolapSecildi(true);
        }
      })
      .catch((err) => {
        console.error('Hesaplar yüklenemedi:', err);
        if (aktif) setHata(true);
      });
    return () => {
      aktif = false;
    };
  }, [sonKayit]);

  // Kaydı hem ekranda hem de kalıcı depoda güncelle.
  const guncelle = useCallback((degistir: (onceki: ProfilKaydi) => ProfilKaydi) => {
    const onceki = sonKayit.oku();
    if (onceki === null) return Promise.resolve();
    const yeni = degistir(onceki);
    if (yeni === onceki) return Promise.resolve();
    sonKayit.yaz(yeni);
    setKayit(yeni);
    return kaydiYaz(yeni).catch((err) => {
      console.error('Hesaplar kaydedilemedi:', err);
      Alert.alert('Hata', 'Hesap değişiklikleri kaydedilemedi.');
    });
  }, [sonKayit]);

  const deger = useMemo<ProfilContextDegeri | null>(() => {
    if (kayit === null) return null;

    const aktifProfil =
      kayit.profiller.find((p) => p.id === kayit.aktifProfilId) ?? kayit.profiller[0];
    const dolaplar = profilinDolaplari(kayit, aktifProfil.id);
    const varsayilan = varsayilanDolap(kayit, aktifProfil.id);
    const gecerliFiltre: DolapFiltresi =
      dolapFiltresi === 'tumu' || dolaplar.some((d) => d.id === dolapFiltresi) ? dolapFiltresi : 'tumu';

    const oturumuBaslat = async (profilId: string, hatirla: boolean) => {
      // Önceki hesabın bekleyen yazmaları bitsin.
      await kuyruguBekle();
      let guncel: ProfilKaydi | null = null;
      await guncelle((o) => {
        guncel = { ...o, aktifProfilId: profilId, hatirlananProfilId: hatirla ? profilId : undefined };
        return guncel;
      });
      const sonuc = guncel as ProfilKaydi | null;
      const profil = sonuc?.profiller.find((p) => p.id === profilId);
      if (sonuc && profil) setDolapFiltresiState(baslangicDolabi(sonuc, profil));
      setDolapSecildi(false);
      setOturumAcik(true);
    };

    const dolapSec = (dolapId: DolapFiltresi) => {
      setDolapFiltresiState(dolapId);
      setDolapSecildi(true);
      void guncelle((o) => ({
        ...o,
        profiller: o.profiller.map((p) => (p.id === aktifProfil.id ? { ...p, sonDolapId: dolapId } : p)),
      }));
    };

    return {
      aktifProfil,
      profiller: kayit.profiller,
      dolaplar,
      varsayilanDolapId: varsayilan?.id ?? '',

      oturumAcik,
      dolapSecildi,

      girisYap: async (profilId, pin, hatirla) => {
        const profil = kayit.profiller.find((p) => p.id === profilId);
        if (!profil) return { basarili: false, hata: 'Hesap bulunamadı.' };
        const deneme = await pinDene(profil, pin);
        if (!deneme.basarili) return deneme;
        await oturumuBaslat(profilId, hatirla);
        return { basarili: true };
      },

      hesapOlustur: async (ad, pin, hatirla) => {
        const temizAd = ad.trim();
        if (!temizAd) return { basarili: false, hata: 'Adını yaz.' };
        if (kayit.profiller.some((p) => adAyni(p.ad, temizAd))) {
          return { basarili: false, hata: 'Bu adla bir hesap zaten var.' };
        }
        if (!pinGecerliMi(pin)) return { basarili: false, hata: 'PIN 4-6 haneli rakam olmalı.' };
        const renk = PROFIL_RENKLERI[kayit.profiller.length % PROFIL_RENKLERI.length];
        const profil: Profil = { ...yeniProfil(temizAd, renk), pin: pinOzetiOlustur(pin) };
        const dolap = yeniDolap(profil.id, 'Mutfak dolabı', 'buzdolabi');
        await guncelle((o) => ({
          ...o,
          profiller: [...o.profiller, profil],
          dolaplar: [...o.dolaplar, dolap],
        }));
        await oturumuBaslat(profil.id, hatirla);
        return { basarili: true };
      },

      cikisYap: async () => {
        await kuyruguBekle();
        await guncelle((o) => ({ ...o, hatirlananProfilId: undefined }));
        setDolapSecildi(false);
        setOturumAcik(false);
      },

      dolapFiltresi: gecerliFiltre,
      aktifDolap: dolaplar.find((d) => d.id === gecerliFiltre) ?? null,
      dolapSec,
      setDolapFiltresi: dolapSec,
      dolapSecimineDon: () => setDolapSecildi(false),

      profilGuncelle: (ad, renk) => {
        const temizAd = ad.trim();
        if (!temizAd) return;
        void guncelle((o) => ({
          ...o,
          profiller: o.profiller.map((p) => (p.id === aktifProfil.id ? { ...p, ad: temizAd, renk } : p)),
        }));
      },

      pinDegistir: async (mevcutPin, yeniPin) => {
        if (yeniPin !== null && !pinGecerliMi(yeniPin)) {
          return { basarili: false, hata: 'Yeni PIN 4-6 haneli rakam olmalı.' };
        }
        const deneme = await pinDene(aktifProfil, mevcutPin);
        if (!deneme.basarili) return deneme;
        const pin = yeniPin === null ? undefined : pinOzetiOlustur(yeniPin);
        void guncelle((o) => ({
          ...o,
          profiller: o.profiller.map((p) => (p.id === aktifProfil.id ? { ...p, pin } : p)),
        }));
        return { basarili: true };
      },

      // Oturumu açık hesabı ve kayıtlarını siler, sonra girişe döner.
      hesabiSil: async () => {
        if (kayit.profiller.length <= 1) {
          return { basarili: false, hata: 'Son hesap silinemez. Önce başka bir hesap oluştur.' };
        }
        const silinen = aktifProfil;
        const kalan = kayit.profiller.find((p) => p.id !== silinen.id);
        await kuyruguBekle();
        setOturumAcik(false);
        setDolapSecildi(false);
        await guncelle((o) => ({
          ...o,
          aktifProfilId: kalan?.id ?? o.aktifProfilId,
          hatirlananProfilId: undefined,
          profiller: o.profiller.filter((p) => p.id !== silinen.id),
          dolaplar: o.dolaplar.filter((d) => d.profilId !== silinen.id),
        }));
        await kuyrugaEkle(async () => {
          await Storage.removeItem(silinen.veriAnahtari);
          await Storage.removeItem(silinen.alisverisAnahtari);
          // İlk hesabın eski sürümden kalan kopyaları da silinsin.
          if (silinen.veriAnahtari === STORAGE_KEY) {
            await Storage.removeItem(ESKI_STORAGE_KEY);
            await Storage.removeItem(MIGRASYON_YEDEK_KEY);
          }
        }).catch((err) => {
          console.error('Hesap verisi silinemedi:', err);
        });
        return { basarili: true };
      },

      dolapEkle: (ad, tur) => {
        const dolap = yeniDolap(aktifProfil.id, ad.trim(), tur);
        void guncelle((o) => ({ ...o, dolaplar: [...o.dolaplar, dolap] }));
        return dolap;
      },

      dolapGuncelle: (dolapId, ad, tur) => {
        void guncelle((o) => ({
          ...o,
          dolaplar: o.dolaplar.map((d) => (d.id === dolapId ? { ...d, ad: ad.trim(), tur } : d)),
        }));
      },

      // Son dolap silinemez. Silinen dolaptaki ürünler varsayılan dolapta görünür.
      dolapSil: (dolapId) => {
        if (dolaplar.length <= 1) return;
        if (gecerliFiltre === dolapId) setDolapFiltresiState('tumu');
        void guncelle((o) => ({ ...o, dolaplar: o.dolaplar.filter((d) => d.id !== dolapId) }));
      },

      yedekKimlikleri: (liste) => yedekDolapKimlikleri(liste, kayit.dolaplar, aktifProfil.id),

      dolaplariIceAktar: async (liste) => {
        await guncelle((o) => {
          const mevcut = new Set(o.dolaplar.map((d) => d.id));
          const eklenecek = liste
            .filter((d) => !mevcut.has(d.id))
            .map((d, i) => ({
              id: d.id,
              profilId: aktifProfil.id,
              ad: d.ad,
              tur: d.tur,
              // Mevcut varsayılan dolap değişmesin diye sona eklenir.
              olusturmaTarihi: new Date(Date.now() + i).toISOString(),
            }));
          return eklenecek.length === 0 ? o : { ...o, dolaplar: [...o.dolaplar, ...eklenecek] };
        });
      },
    };
  }, [kayit, dolapFiltresi, oturumAcik, dolapSecildi, guncelle]);

  if (hata) {
    // Hesap kaydı okunamazsa hiçbir veriye yazmadan uyar.
    return (
      <View style={stiller.hata}>
        <Text style={stiller.hataBaslik}>Hesaplar okunamadı</Text>
        <Text style={stiller.hataMetin}>Kayıtlı verilerine dokunulmadı. Uygulamayı kapatıp yeniden aç.</Text>
      </View>
    );
  }

  if (deger === null) return null;

  return <ProfilContext.Provider value={deger}>{children}</ProfilContext.Provider>;
}

export function useProfil() {
  const context = useContext(ProfilContext);
  if (context === null) {
    throw new Error('useProfil, ProfilProvider içerisinde kullanılmalı.');
  }
  return context;
}

const stiller = StyleSheet.create({
  hata: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F7F6F0' },
  hataBaslik: { fontSize: 18, fontWeight: '700', color: '#202A24', marginBottom: 8 },
  hataMetin: { fontSize: 15, color: '#5F6E65', textAlign: 'center' },
});
