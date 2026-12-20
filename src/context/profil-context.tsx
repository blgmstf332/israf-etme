// Cihaz içi profiller ve dolaplar için ortak durum.
import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { kayitKuyrugu } from '@/context/uygulama-context';
import {
  PROFIL_RENKLERI,
  PROFIL_STORAGE_KEY,
  profilleriHazirla,
  varsayilanDolap,
  yeniDolap,
  yeniProfil,
  type Dolap,
  type DolapTuru,
  type Profil,
  type ProfilKaydi,
} from '@/utils/profil-modeli';

// Stok ekranındaki dolap filtresi.
export type DolapFiltresi = 'tumu' | string;

type ProfilContextDegeri = {
  kayit: ProfilKaydi;
  aktifProfil: Profil;
  profiller: Profil[];
  // Aktif profilin dolapları, oluşturulma sırasına göre.
  dolaplar: Dolap[];
  varsayilanDolapId: string;
  dolapFiltresi: DolapFiltresi;
  setDolapFiltresi: (filtre: DolapFiltresi) => void;
  profilSec: (profilId: string) => Promise<void>;
  profilEkle: (ad: string) => Promise<Profil>;
  profilGuncelle: (profilId: string, ad: string, renk: string) => void;
  profilSil: (profilId: string) => Promise<void>;
  dolapEkle: (ad: string, tur: DolapTuru) => Dolap;
  dolapGuncelle: (dolapId: string, ad: string, tur: DolapTuru) => void;
  dolapSil: (dolapId: string) => void;
  // Yedekten gelen dolapları aktif profile ekler (aynı id varsa atlar).
  dolaplariIceAktar: (
    liste: { id: string; ad: string; tur: DolapTuru }[]
  ) => Promise<void>;
};

const ProfilContext = createContext<ProfilContextDegeri | null>(null);

// Profil kaydını ortak yazma kuyruğu üzerinden kaydeder.
function kaydiYaz(kayit: ProfilKaydi): Promise<void> {
  const metin = JSON.stringify(kayit);
  kayitKuyrugu.current = kayitKuyrugu.current
    .catch(() => {})
    .then(() => Storage.setItem(PROFIL_STORAGE_KEY, metin));
  return kayitKuyrugu.current;
}

export function ProfilProvider({ children }: PropsWithChildren) {
  const [kayit, setKayit] = useState<ProfilKaydi | null>(null);
  const [hata, setHata] = useState(false);
  const [dolapFiltresi, setDolapFiltresi] = useState<DolapFiltresi>('tumu');

  useEffect(() => {
    let aktif = true;
    profilleriHazirla()
      .then((sonuc) => {
        if (!aktif) return;
        sonKayit.current = sonuc;
        setKayit(sonuc);
      })
      .catch((err) => {
        console.error('Profiller yüklenemedi:', err);
        if (aktif) setHata(true);
      });
    return () => {
      aktif = false;
    };
  }, []);

  // Kaydı hem ekranda hem de kalıcı depoda güncelle.
  // Ardışık değişikliklerin birbirini ezmemesi için en güncel kayıt.
  const sonKayit = useRef<ProfilKaydi | null>(null);
  sonKayit.current = sonKayit.current ?? kayit;

  const guncelle = useCallback(
    (degistir: (onceki: ProfilKaydi) => ProfilKaydi) => {
      const onceki = sonKayit.current;
      if (onceki === null) return Promise.resolve();
      const yeni = degistir(onceki);
      sonKayit.current = yeni;
      setKayit(yeni);
      return kaydiYaz(yeni).catch((err) => {
        console.error('Profiller kaydedilemedi:', err);
        Alert.alert('Hata', 'Profil değişiklikleri kaydedilemedi.');
      });
    },
    []
  );

  const deger = useMemo<ProfilContextDegeri | null>(() => {
    if (kayit === null) return null;

    const aktifProfil =
      kayit.profiller.find((p) => p.id === kayit.aktifProfilId) ??
      kayit.profiller[0];
    const dolaplar = kayit.dolaplar
      .filter((d) => d.profilId === aktifProfil.id)
      .sort((a, b) => a.olusturmaTarihi.localeCompare(b.olusturmaTarihi));
    const varsayilan = varsayilanDolap(kayit, aktifProfil.id);

    return {
      kayit,
      aktifProfil,
      profiller: kayit.profiller,
      dolaplar,
      varsayilanDolapId: varsayilan?.id ?? '',
      dolapFiltresi:
        dolapFiltresi === 'tumu' || dolaplar.some((d) => d.id === dolapFiltresi)
          ? dolapFiltresi
          : 'tumu',
      setDolapFiltresi,

      profilSec: async (profilId) => {
        if (profilId === kayit.aktifProfilId) return;
        // Önce mevcut profilin yazmaları bitsin.
        await kayitKuyrugu.current.catch(() => {});
        setDolapFiltresi('tumu');
        await guncelle((o) => ({ ...o, aktifProfilId: profilId }));
      },

      profilEkle: async (ad) => {
        const renk =
          PROFIL_RENKLERI[kayit.profiller.length % PROFIL_RENKLERI.length];
        const profil = yeniProfil(ad, renk);
        const dolap = yeniDolap(profil.id, 'Buzdolabım', 'buzdolabi');
        await guncelle((o) => ({
          ...o,
          profiller: [...o.profiller, profil],
          dolaplar: [...o.dolaplar, dolap],
        }));
        return profil;
      },

      profilGuncelle: (profilId, ad, renk) => {
        void guncelle((o) => ({
          ...o,
          profiller: o.profiller.map((p) =>
            p.id === profilId ? { ...p, ad, renk } : p
          ),
        }));
      },

      // Aktif olmayan profili ve kayıtlarını siler.
      profilSil: async (profilId) => {
        const profil = kayit.profiller.find((p) => p.id === profilId);
        if (!profil || profilId === kayit.aktifProfilId) return;
        if (kayit.profiller.length <= 1) return;
        await guncelle((o) => ({
          ...o,
          profiller: o.profiller.filter((p) => p.id !== profilId),
          dolaplar: o.dolaplar.filter((d) => d.profilId !== profilId),
        }));
        kayitKuyrugu.current = kayitKuyrugu.current
          .catch(() => {})
          .then(async () => {
            await Storage.removeItem(profil.veriAnahtari);
            await Storage.removeItem(profil.alisverisAnahtari);
          });
        await kayitKuyrugu.current.catch((err) => {
          console.error('Profil verisi silinemedi:', err);
        });
      },

      dolapEkle: (ad, tur) => {
        const dolap = yeniDolap(aktifProfil.id, ad, tur);
        void guncelle((o) => ({ ...o, dolaplar: [...o.dolaplar, dolap] }));
        return dolap;
      },

      dolapGuncelle: (dolapId, ad, tur) => {
        void guncelle((o) => ({
          ...o,
          dolaplar: o.dolaplar.map((d) =>
            d.id === dolapId ? { ...d, ad, tur } : d
          ),
        }));
      },

      // Son dolap silinemez. Silinen dolaptaki ürünler
      // otomatik olarak varsayılan dolapta görünür.
      dolapSil: (dolapId) => {
        if (dolaplar.length <= 1) return;
        void guncelle((o) => ({
          ...o,
          dolaplar: o.dolaplar.filter((d) => d.id !== dolapId),
        }));
      },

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
          return eklenecek.length === 0
            ? o
            : { ...o, dolaplar: [...o.dolaplar, ...eklenecek] };
        });
      },
    };
  }, [kayit, dolapFiltresi, guncelle]);

  if (hata) {
    // Profil kaydı okunamazsa hiçbir veriye yazmadan uyar.
    return (
      <View style={stiller.hata}>
        <Text style={stiller.hataBaslik}>Profiller okunamadı</Text>
        <Text style={stiller.hataMetin}>
          Kayıtlı verilerine dokunulmadı. Uygulamayı kapatıp yeniden aç.
        </Text>
      </View>
    );
  }

  if (deger === null) return null;

  return (
    <ProfilContext.Provider value={deger}>{children}</ProfilContext.Provider>
  );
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
  hataMetin: { fontSize: 15, color: '#4A5A50', textAlign: 'center' },
});
