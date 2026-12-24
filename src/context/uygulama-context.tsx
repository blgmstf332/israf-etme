import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type PropsWithChildren,
  type SetStateAction,
} from 'react';
import { Alert } from 'react-native';

import {
  ESKI_STORAGE_KEY,
  STORAGE_KEY,
  kayitlariDuzenle,
  verileriDuzenle,
  type UygulamaVerisi,
} from '@/utils/urun-veri-modeli';

type UygulamaContextDegeri = {
  veriler: UygulamaVerisi;
  setVeriler: Dispatch<SetStateAction<UygulamaVerisi>>;
  yuklendi: boolean;
  yuklemeHatasi: boolean;
  kayitSirasi: { current: Promise<void> };
  alisverisRevizyonu: number;
  setAlisverisRevizyonu: Dispatch<SetStateAction<number>>;
};

const UygulamaContext =
  createContext<UygulamaContextDegeri | null>(null);

// Tüm profiller için ortak yazma kuyruğu. Profil değişince sağlayıcı
// yeniden oluşturulsa da bekleyen yazmalar sırayla tamamlanır.
export const kayitKuyrugu: { current: Promise<void> } = {
  current: Promise.resolve(),
};

// Kuyruktaki bütün yazmaların bitmesini bekler (hatalar yutulur).
export function kuyruguBekle(): Promise<void> {
  return kayitKuyrugu.current.catch(() => {});
}

// Kuyruğa yeni bir yazma işi ekler ve o işin sözünü döndürür.
export function kuyrugaEkle(is: () => Promise<void>): Promise<void> {
  kayitKuyrugu.current = kayitKuyrugu.current.catch(() => {}).then(is);
  return kayitKuyrugu.current;
}

type Props = PropsWithChildren<{
  // Aktif profilin stok ve geçmiş anahtarı.
  veriAnahtari?: string;
}>;

export function UygulamaProvider({
  children,
  veriAnahtari = STORAGE_KEY,
}: Props) {
  const [veriler, setVeriler] =
    useState<UygulamaVerisi>({
      urunler: [],
      gecmis: [],
      satinAlmalar: [],
    });

  const [yuklendi, setYuklendi] = useState(false);
  const [yuklemeHatasi, setYuklemeHatasi] =
    useState(false);

  const [alisverisRevizyonu, setAlisverisRevizyonu] = useState(0);

  const kayitSirasi = kayitKuyrugu;

  // Mevcut SQLite anahtarından stok ve geçmiş kayıtlarını oku.
  // Önceki sürümden gelen kayıtlar için geçiş desteğini koru.
  useEffect(() => {
    let aktif = true;

    async function verileriYukle() {
      try {
        // Önceki profilin bekleyen yazmalarını bekle.
        await kayitSirasi.current.catch(() => {});

        const yeniKayit =
          await Storage.getItem(veriAnahtari);

        if (!aktif) return;

        if (yeniKayit !== null) {
          const veri: unknown = JSON.parse(yeniKayit);
          setVeriler(verileriDuzenle(veri));
        } else if (veriAnahtari === STORAGE_KEY) {
          const eskiKayit =
            await Storage.getItem(ESKI_STORAGE_KEY);

          if (!aktif) return;

          const eskiUrunler =
            eskiKayit !== null
              ? kayitlariDuzenle(JSON.parse(eskiKayit))
              : [];

          setVeriler({
            urunler: eskiUrunler,
            gecmis: [],
            satinAlmalar: [],
          });
        }
        // Yeni profillerin kaydı yoksa boş veriyle başlanır.

        setYuklendi(true);
      } catch (hata) {
        if (!aktif) return;

        console.error('Veriler yüklenemedi:', hata);
        setYuklemeHatasi(true);

        Alert.alert(
          'Veri hatası',
          'Kayıtlı veriler okunamadı. Uygulamayı yeniden başlat.'
        );
      }
    }

    void verileriYukle();

    return () => {
      aktif = false;
    };
  }, [kayitSirasi, veriAnahtari]);

  // Mevcut uygulamadaki yazma kuyruğunu koru.
  useEffect(() => {
    if (!yuklendi) return;

    const kaydedilecekVeri = JSON.stringify(veriler);

    kayitSirasi.current = kayitSirasi.current
      .catch(() => {})
      .then(() =>
        Storage.setItem(veriAnahtari, kaydedilecekVeri)
      );

    kayitSirasi.current.catch((hata) => {
      console.error('Veriler kaydedilemedi:', hata);

      Alert.alert(
        'Hata',
        'Değişiklikler kaydedilemedi.'
      );
    });
  }, [kayitSirasi, veriAnahtari, veriler, yuklendi]);

  return (
    <UygulamaContext.Provider
      value={{
        veriler,
        setVeriler,
        yuklendi,
        yuklemeHatasi,
        kayitSirasi,
        alisverisRevizyonu,
        setAlisverisRevizyonu,
      }}
    >
      {children}
    </UygulamaContext.Provider>
  );
}

export function useUygulama() {
  const context = useContext(UygulamaContext);

  if (context === null) {
    throw new Error(
      'useUygulama, UygulamaProvider içerisinde kullanılmalı.'
    );
  }

  return context;
}
