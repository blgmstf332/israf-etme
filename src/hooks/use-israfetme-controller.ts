// Bu dosyanın iş mantığı, 26A sonrası çalışan index.tsx dosyasından taşındı.
// Kalıcı veriler UygulamaContext içinde ortak tutulur.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Storage from 'expo-sqlite/kv-store';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useProfil } from '@/context/profil-context';
import { useAktifDolap } from '@/hooks/use-aktif-dolap';
import { useUygulama } from '@/context/uygulama-context';
import { barkoddanUrunBul } from '@/services/barkod-servisi';
import {
  ISRAF_NEDENLERI,
  islemTarihiniGoster,
  kalanGun,
  miktariDuzenle,
  miktariGoster,
  tarihiDuzenle,
  tarihiGoster,
  verileriDuzenle,
  yeniId,
  type Birim,
  type GecmisKaydi,
  type IslemTuru,
  type IsrafNedeni,
  type Kategori,
  type SatinAlmaKaydi,
  type Urun,
  type UygulamaVerisi,
} from '@/utils/urun-veri-modeli';
import { urununDolapId } from '@/utils/profil-modeli';
import {
  eskiPaylasimlariSil,
  yedekDosyasiSec,
  yedekOlustur,
  type YedekDolabi,
} from '@/utils/yedekleme';
import { tahminiTarih } from '@/utils/form-yardimcilari';

export function useIsrafetmeController() {
  const {
  veriler,
  setVeriler,
  yuklendi,
  yuklemeHatasi,
  kayitSirasi,
  alisverisRevizyonu,
  setAlisverisRevizyonu,
} = useUygulama();
  const {
    aktifProfil,
    dolaplar,
    varsayilanDolapId,
    dolapFiltresi,
    setDolapFiltresi,
    dolaplariIceAktar,
    yedekKimlikleri,
  } = useProfil();
  const STORAGE_KEY = aktifProfil.veriAnahtari;
  const ALISVERIS_STORAGE_KEY = aktifProfil.alisverisAnahtari;
  // Yeni ürünün ekleneceği dolap (boşsa varsayılan dolap).
  const [secilenDolapId, setSecilenDolapId] = useState('');
  const eklenecekDolapId =
    secilenDolapId && dolaplar.some((d) => d.id === secilenDolapId)
      ? secilenDolapId
      : dolapFiltresi !== 'tumu'
        ? dolapFiltresi
        : varsayilanDolapId;
  const [duzenlemeDolapId, setDuzenlemeDolapId] = useState('');
  const dolapIdBul = (urun: { dolapId?: string }) =>
    urununDolapId(urun, dolaplar, varsayilanDolapId);
  // Ürün ekleme alanları
  const [urunAdi, setUrunAdi] = useState('');
  // 24. AŞAMA: Barkod okuma
const [barkodAcik, setBarkodAcik] = useState(false);
const [barkodAraniyor, setBarkodAraniyor] =
  useState(false);
const [sonOkunanBarkod, setSonOkunanBarkod] =
  useState('');
// Tarih kategoriye göre mi tahmin edildi? Kullanıcı tarih girince kapanır.
const [tarihTahmini, setTarihTahmini] = useState(false);
  const [tarih, setTarih] = useState('');
  const [kategori, setKategori] = useState<Kategori>('Diğer');
  const [miktar, setMiktar] = useState('1');
  const [birim, setBirim] = useState<Birim>('Adet');
  const [satinAlindi, setSatinAlindi] = useState(false);
  const [satinAlmaTarihi, setSatinAlmaTarihi] = useState(() => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
  });
  const [satinAlmaFiyati, setSatinAlmaFiyati] = useState('');
  const [seciliIslem, setSeciliIslem] = useState<{
  urunId: string;
  islem: IslemTuru;
} | null>(null);
  const [detayUrunId, setDetayUrunId] = useState<string | null>(null);
  // 20. AŞAMA: İşlem geçmişi filtreleri
const [gecmisArama, setGecmisArama] = useState('');

const [gecmisFiltresi, setGecmisFiltresi] =
  useState<'Tümü' | IslemTuru>('Tümü');
  // 21. AŞAMA: İşlem geçmişi için tarih filtresi
const [gecmisTarihFiltresi, setGecmisTarihFiltresi] =
  useState<'Tümü' | 'Son 7 Gün' | 'Son 30 Gün' | 'Bu Ay'>('Tümü');

const [tumGecmisiGoster, setTumGecmisiGoster] =
  useState(false);
  const [aramaMetni, setAramaMetni] = useState('');
  const [kategoriFiltresi, setKategoriFiltresi] =
  useState<Kategori | 'Tümü'>('Tümü');
  const [yalnizcaAcil, setYalnizcaAcil] = useState(false);
const [alisverisAcik, setAlisverisAcik] = useState(false);
// 22. AŞAMA: Yedekleme işlemleri
const [yedeklemeMesgul, setYedeklemeMesgul] = useState(false);

// Düzenleme alanları
  const [duzenlenenUrunId, setDuzenlenenUrunId] =
    useState<string | null>(null);
  const [duzenlemeAdi, setDuzenlemeAdi] = useState('');
  const [duzenlemeTarihi, setDuzenlemeTarihi] = useState('');
  const [duzenlemeTahmini, setDuzenlemeTahmini] = useState(false);
  const [duzenlemeKategorisi, setDuzenlemeKategorisi] =
    useState<Kategori>('Diğer');
  const [duzenlemeMiktari, setDuzenlemeMiktari] = useState('1');
  const [duzenlemeBirimi, setDuzenlemeBirimi] =
    useState<Birim>('Adet');
  // Tarihi kullanıcı girdiyse tahmin değildir; tahmin açıkken kategori değişirse yenilenir.
  const tarihGir = (yeni: string) => {
    setTarih(yeni);
    setTarihTahmini(false);
  };
  const tarihBilinmiyor = (secili: boolean) => {
    setTarih(secili ? tahminiTarih(kategori) : '');
    setTarihTahmini(secili);
  };
  const kategoriSec = (yeni: Kategori) => {
    setKategori(yeni);
    if (tarihTahmini) setTarih(tahminiTarih(yeni));
  };
  // Düzenlemede tahmin bugünden değil, ürünün eklendiği günden başlar.
  const duzenlemeTahminiHesapla = (yeniKategori: Kategori) =>
    tahminiTarih(yeniKategori, veriler.urunler.find((u) => u.id === duzenlenenUrunId)?.eklenmeTarihi);
  const duzenlemeTarihiGir = (yeni: string) => {
    setDuzenlemeTarihi(yeni);
    setDuzenlemeTahmini(false);
  };
  const duzenlemeTarihiBilinmiyor = (secili: boolean) => {
    setDuzenlemeTarihi(secili ? duzenlemeTahminiHesapla(duzenlemeKategorisi) : '');
    setDuzenlemeTahmini(secili);
  };
  const duzenlemeKategorisiSec = (yeni: Kategori) => {
    setDuzenlemeKategorisi(yeni);
    if (duzenlemeTahmini && yeni !== duzenlemeKategorisi) setDuzenlemeTarihi(duzenlemeTahminiHesapla(yeni));
  };
  // Ekranlar seçili dolabın kayıtlarını gösterir.
  const aktifDolapVerisi = useAktifDolap();
  const urunler = aktifDolapVerisi.urunler;
  const gecmis = aktifDolapVerisi.gecmis;
  // Ürünleri son tüketim tarihine göre sırala.
    const siraliUrunler = [...urunler].sort((a, b) => {
    const gunA = kalanGun(a.sonTarih);
    const gunB = kalanGun(b.sonTarih);
    if (gunA === null && gunB === null) {
      return a.ad.localeCompare(b.ad, 'tr');
    }
    if (gunA === null) return 1;
    if (gunB === null) return -1;
    return gunA - gunB || a.ad.localeCompare(b.ad, 'tr');
  });
  const gorunenUrunler = siraliUrunler.filter((urun) => {
  const aramaUyuyor = urun.ad
    .toLocaleLowerCase('tr-TR')
    .includes(aramaMetni.trim().toLocaleLowerCase('tr-TR'));
  const kategoriUyuyor =
    kategoriFiltresi === 'Tümü' ||
    urun.kategori === kategoriFiltresi;
  const gun = kalanGun(urun.sonTarih);
  const acilUyuyor =
    !yalnizcaAcil ||
    (gun !== null && gun <= 3);
  return aramaUyuyor && kategoriUyuyor && acilUyuyor;
});
  // YENİ: Basit işlem sayaçları
  const tuketilenSayisi = gecmis.filter(
    (kayit) => kayit.islem === 'tuketildi'
  ).length;
  const israfSayisi = gecmis.filter(
    (kayit) => kayit.islem === 'israf'
  ).length;
  // 21. AŞAMA: Arama, işlem türü ve tarih filtreleme
const filtrelenmisGecmis = [...gecmis]
  .filter((kayit) => {

    // 1. Ürün adına göre arama
    const aramaUyuyor = kayit.ad
      .toLocaleLowerCase('tr-TR')
      .includes(
        gecmisArama.trim().toLocaleLowerCase('tr-TR')
      );

    // 2. Tüketildi / İsraf Edildi filtresi
    const islemUyuyor =
      gecmisFiltresi === 'Tümü' ||
      kayit.islem === gecmisFiltresi;

    // 3. Tarih filtresi
    let tarihUyuyor = true;

    if (gecmisTarihFiltresi !== 'Tümü') {
      const simdi = new Date();
      const islemTarihi = new Date(kayit.islemTarihi);

      // Bugünün gece 00:00 başlangıcı
      const baslangic = new Date(
        simdi.getFullYear(),
        simdi.getMonth(),
        simdi.getDate()
      );

      if (gecmisTarihFiltresi === 'Son 7 Gün') {
        baslangic.setDate(baslangic.getDate() - 6);
      } else if (gecmisTarihFiltresi === 'Son 30 Gün') {
        baslangic.setDate(baslangic.getDate() - 29);
      } else if (gecmisTarihFiltresi === 'Bu Ay') {
        baslangic.setDate(1);
      }

      tarihUyuyor =
        !Number.isNaN(islemTarihi.getTime()) &&
        islemTarihi >= baslangic &&
        islemTarihi <= simdi;
    }

    // Üç koşulun da sağlanması gerekiyor.
    return aramaUyuyor && islemUyuyor && tarihUyuyor;
  })
  .sort(
    (a, b) =>
      new Date(b.islemTarihi).getTime() -
      new Date(a.islemTarihi).getTime()
  );

// Kullanıcının tercihine göre 10 kayıt veya tümünü göster.
const sonIslemler = tumGecmisiGoster
  ? filtrelenmisGecmis
  : filtrelenmisGecmis.slice(0, 10);
// 22. AŞAMA: Yedek oluşturma
const yedegiPaylas = async () => {
  if (!yuklendi || yuklemeHatasi || yedeklemeMesgul) {
    return;
  }

  setYedeklemeMesgul(true);

  try {
    // Önce bekleyen SQLite yazmalarının bitmesini bekle.
    await kayitSirasi.current;

    await yedekOlustur(veriler, ALISVERIS_STORAGE_KEY, {
      ad: aktifProfil.ad,
      dolaplar: dolaplar.map(({ id, ad, tur }) => ({ id, ad, tur })),
    });
  } catch (hata) {
    console.error('Yedekleme hatası:', hata);

    Alert.alert(
      'Yedekleme başarısız',
      'Yedek dosyası oluşturulamadı veya paylaşılamadı.'
    );
  } finally {
    setYedeklemeMesgul(false);
  }
};

// Doğrulanan yedeği uygulamaya uygular.
const yedekVerileriniUygula = async (
  yedekVerileri: UygulamaVerisi,
  yeniAlisverisKaydi: string | null,
  yedektekiDolaplar: YedekDolabi[] = []
) => {
  // Yedek bu telefondaki başka bir hesaptan alınmış olabilir; ürünler kendi dolabında kalsın.
  const kimlikler = yedekKimlikleri(yedektekiDolaplar);
  const uyarla = <T extends { dolapId?: string }>(kayit: T): T =>
    kayit.dolapId ? { ...kayit, dolapId: kimlikler.get(kayit.dolapId) ?? kayit.dolapId } : kayit;
  const yeniVeriler: UygulamaVerisi = {
    urunler: yedekVerileri.urunler.map(uyarla),
    gecmis: yedekVerileri.gecmis.map(uyarla),
    satinAlmalar: yedekVerileri.satinAlmalar.map(uyarla),
  };
  const yedekDolaplari = yedektekiDolaplar.map((d) => ({ ...d, id: kimlikler.get(d.id) ?? d.id }));

  setYedeklemeMesgul(true);

  try {
    // Önce önceki stok yazmalarının tamamlanmasını bekle.
    await kayitSirasi.current;

    // Başarısız olursa geri alabilmek için eski kayıtları sakla.
    const eskiStokKaydi = await Storage.getItem(STORAGE_KEY);
    const eskiAlisverisKaydi = await Storage.getItem(
      ALISVERIS_STORAGE_KEY
    );

    // Null veriyi anahtar silme, diğerlerini yazma olarak uygula.
    const kaydiYaz = async (
      anahtar: string,
      deger: string | null
    ) => {
      if (deger === null) {
        await Storage.removeItem(anahtar);
      } else {
        await Storage.setItem(anahtar, deger);
      }
    };

    try {
      // İlk olarak kalıcı verileri güncelle.
      await kaydiYaz(
        STORAGE_KEY,
        JSON.stringify(yeniVeriler)
      );

      await kaydiYaz(
        ALISVERIS_STORAGE_KEY,
        yeniAlisverisKaydi
      );
    } catch (yazmaHatasi) {
      // Yazma yarıda kalırsa eski verileri geri yüklemeyi dene.
      const geriAlma = await Promise.allSettled([
        kaydiYaz(STORAGE_KEY, eskiStokKaydi),
        kaydiYaz(ALISVERIS_STORAGE_KEY, eskiAlisverisKaydi),
      ]);

      const geriAlmaHatasi = geriAlma.some(
        (sonuc) => sonuc.status === 'rejected'
      );

      if (geriAlmaHatasi) {
        throw new Error(
          'Geri yükleme ve eski kayıtları geri alma işlemi başarısız.'
        );
      }

      throw yazmaHatasi;
    }

    // Yedekteki dolap adlarını koru; eksik dolaplar eklenir.
    await dolaplariIceAktar(yedekDolaplari);

    // Kalıcı kayıtlar başarılıysa ekranı da güncelle.
    setVeriler(yeniVeriler);

    // Alışveriş ekranını yeniden oluşturarak yeni kayıtları okut.
    setAlisverisAcik(false);
    setAlisverisRevizyonu((onceki) => onceki + 1);

    // Açık ürün detayları ve işlem pencerelerini kapat.
    setDetayUrunId(null);
    setSeciliIslem(null);

    Alert.alert(
      'Geri yükleme başarılı',
      'Stok, işlem geçmişi ve alışveriş kayıtları geri yüklendi.'
    );
  } catch (hata) {
    console.error('Geri yükleme hatası:', hata);

    const mesaj =
      hata instanceof Error
        ? hata.message
        : 'Beklenmeyen bir hata oluştu.';

    Alert.alert('Geri yükleme başarısız', mesaj);
  } finally {
    setYedeklemeMesgul(false);
  }
};

// Kullanıcının seçtiği dosyayı doğrula ve onay iste.
const yedektenGeriYukle = async () => {
  if (!yuklendi || yuklemeHatasi || yedeklemeMesgul) {
    return;
  }

  setYedeklemeMesgul(true);

  try {
    const secilenYedek = await yedekDosyasiSec();

    if (secilenYedek === null) return;

    // Mevcut doğrulama fonksiyonumuzu yeniden kullanıyoruz.
    const dogrulananVeriler = verileriDuzenle(
      secilenYedek.stokVeGecmis
    );

    const mesaj =
      'Bu işlem mevcut stok, işlem geçmişi ve ' +
      'alışveriş listesi kayıtlarının üzerine yazacak.\n\n' +
      'Yedekteki ürün sayısı: ' +
      dogrulananVeriler.urunler.length + '\n' +
      'Yedekteki işlem sayısı: ' +
      dogrulananVeriler.gecmis.length + '\n\n' +
      'Devam etmek istiyor musun?';

    Alert.alert(
      'Yedeği Geri Yükle',
      mesaj,
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Geri Yükle',
          style: 'destructive',
          onPress: () => {
            void yedekVerileriniUygula(
              dogrulananVeriler,
              secilenYedek.alisverisKaydi,
              secilenYedek.dolaplar
            );
          },
        },
      ],
      { cancelable: false }
    );
  } catch (hata) {
    console.error('Yedek dosyası hatası:', hata);

    const mesaj =
      hata instanceof Error
        ? hata.message
        : 'Yedek dosyası okunamadı.';

    Alert.alert('Geçersiz yedek', mesaj);
  } finally {
    setYedeklemeMesgul(false);
  }
};
  // 21. AŞAMA: Filtrelenmiş işlem geçmişini CSV olarak paylaş.
const gecmisiCsvPaylas = async () => {
  if (filtrelenmisGecmis.length === 0) {
    Alert.alert(
      'Kayıt bulunamadı',
      'Dışa aktarılacak işlem bulunmuyor.'
    );
    return;
  }

  try {
    const paylasimVar = await Sharing.isAvailableAsync();

    if (!paylasimVar) {
      Alert.alert(
        'Paylaşım kullanılamıyor',
        'Bu cihazda dosya paylaşımı desteklenmiyor.'
      );
      return;
    }

    // CSV alanlarını güvenli ve düzgün biçimde hazırla.
    const csvHucre = (deger: string | number) => {
      const metin = String(deger);

      // Excel'de ürün adlarının formül olarak çalışmasını engelle.
      const guvenliMetin = /^[\s]*[=+\-@]/.test(metin)
        ? "'" + metin
        : metin;

      return '"' + guvenliMetin.replace(/"/g, '""') + '"';
    };

   
const basliklar = [
  'Ürün Adı',
  'İşlem Türü',
  'Miktar',
  'Birim',
  'Kategori',
  'İşlem Tarihi',
  'İsraf Nedeni',
];



const satirlar = filtrelenmisGecmis.map((kayit) => {

  const israfNedeni =
    kayit.islem === 'israf'
      ? ISRAF_NEDENLERI.find(
          (neden) => neden.value === kayit.israfNedeni
        )?.label ?? 'Belirtilmemiş'
      : '';

  const bilgiler = [
    kayit.ad,
    kayit.islem === 'tuketildi'
      ? 'Tüketildi'
      : 'İsraf Edildi',
    miktariGoster(kayit.miktar),
    kayit.birim,
    kayit.kategori,
    islemTarihiniGoster(kayit.islemTarihi),
    israfNedeni,
  ];

  return bilgiler.map(csvHucre).join(';');
});


    // UTF-8 BOM, Türkçe karakterlerin Excel'de doğru
    // görüntülenmesine yardımcı olur.
    const csvIcerigi =
      '\uFEFF' +
      [
        basliklar.map(csvHucre).join(';'),
        ...satirlar,
      ].join('\r\n');

    const dosya = new File(
      Paths.cache,
      `israfetme-gecmis-${Date.now()}.csv`
    );

    eskiPaylasimlariSil();
    dosya.create();
    await dosya.write(csvIcerigi);

    await Sharing.shareAsync(dosya.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'İsrafEtme İşlem Geçmişi',
    });
  } catch (hata) {
    console.error('CSV paylaşım hatası:', hata);

    Alert.alert(
      'Hata',
      'İşlem geçmişi dışa aktarılamadı.'
    );
  }
};
// 24. AŞAMA: Okunan barkoddan ürün adını bul.
const barkodIsle = async (barkod: string) => {
  if (barkodAraniyor) return;

  // Kamera ekranını kapat.
  setBarkodAcik(false);
  setBarkodAraniyor(true);
  setSonOkunanBarkod(barkod);

  try {
    const bulunanUrun = await barkoddanUrunBul(barkod);

    if (bulunanUrun === null) {
      Alert.alert(
        'Ürün Bulunamadı',
        'Barkod okundu ancak ürün adı veri tabanında bulunamadı. ' +
        'Ürün adını manuel girebilirsin.\n\n' +
        'Barkod: ' + barkod
      );
      return;
    }

    // Mevcut ürün ekleme formunu bulunan bilgilerle doldur.
    setUrunAdi(bulunanUrun.ad);
    if (bulunanUrun.miktar !== undefined && bulunanUrun.birim) {
      setMiktar(miktariGoster(bulunanUrun.miktar));
      setBirim(bulunanUrun.birim);
    }
    if (bulunanUrun.kategori) setKategori(bulunanUrun.kategori);

    // Son tüketim tarihi ambalaja özgüdür ve veri tabanında yoktur;
    // tarih boşsa kategoriye göre düzenlenebilir bir öneri yaz.
    const oneriKategorisi = bulunanUrun.kategori ?? kategori;
    let tarihOnerildi = false;
    if (tarih.trim() === '' || tarihTahmini) {
      setTarih(tahminiTarih(oneriKategorisi));
      setTarihTahmini(true);
      tarihOnerildi = true;
    }

    const bulunanlar = [
      bulunanUrun.miktar !== undefined && bulunanUrun.birim
        ? `Miktar: ${miktariGoster(bulunanUrun.miktar)} ${bulunanUrun.birim}`
        : null,
      bulunanUrun.kategori ? `Kategori: ${bulunanUrun.kategori}` : null,
    ].filter(Boolean);

    Alert.alert(
      'Ürün Bulundu',
      bulunanUrun.ad +
        (bulunanlar.length > 0 ? '\n' + bulunanlar.join('\n') : '') +
        (tarihOnerildi
          ? '\n\nSon tüketim tarihi tahmini olarak dolduruldu. Lütfen ambalajdaki tarihle değiştir.'
          : '\n\nSon tüketim tarihini ve miktarı kontrol ederek ürünü ekleyebilirsin.')
    );
  } catch (hata) {
    console.error('Barkod sorgulama hatası:', hata);

    Alert.alert(
      'Bağlantı Hatası',
      'Ürün bilgisi alınamadı. İnternet bağlantını kontrol et ' +
      'veya ürün adını manuel gir.'
    );
  } finally {
    setBarkodAraniyor(false);
  }
};
// Yeni ürün ekle.
  // Başarılıysa true döner (arayüz geri bildirimi için).
  const urunEkle = (): boolean => {
    if (!yuklendi) return false;
    const temizAd = urunAdi.trim();
    const duzenliTarih = tarihiDuzenle(tarih);
    const duzenliMiktar = miktariDuzenle(miktar);
    if (!temizAd || duzenliTarih === null) {
      Alert.alert(
        'Hatalı bilgi',
        'Ürün adını ve geçerli bir tarih gir. Örnek: 25.10.2026'
      );
      return false;
    }
    if (duzenliMiktar === null) {
      Alert.alert(
        'Hatalı miktar',
        'Lütfen doğru formatta miktar giriniz. Örnek: 2 veya 2,5'
      );
      return false;
    }
    const duzenliSatinAlmaTarihi = satinAlindi ? tarihiDuzenle(satinAlmaTarihi) : null;
    if (satinAlindi && (duzenliSatinAlmaTarihi === null ||
      duzenliSatinAlmaTarihi > `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`)) {
      Alert.alert('Hatalı satın alma tarihi', 'Geçerli ve gelecekte olmayan bir satın alma tarihi gir.');
      return false;
    }
    const fiyatMetni = satinAlmaFiyati.trim().replace(',', '.');
    const fiyat = fiyatMetni === '' ? undefined : Number(fiyatMetni);
    if (satinAlindi && fiyat !== undefined &&
      (!/^\d+(?:[.]\d{1,2})?$/.test(fiyatMetni) || !Number.isFinite(fiyat) || fiyat < 0)) {
      Alert.alert('Hatalı fiyat', 'TL fiyatı boş bırak veya örneğin 49,90 gir.');
      return false;
    }
    const yeniUrun: Urun = {
      id: yeniId(),
      ad: temizAd,
      sonTarih: duzenliTarih,
      kategori,
      miktar: duzenliMiktar,
      birim,
      eklenmeTarihi: new Date().toISOString(),
      tarihTahmini: tarihTahmini || undefined,
      dolapId: eklenecekDolapId || undefined,
    };
    const satinAlma: SatinAlmaKaydi | null = satinAlindi && duzenliSatinAlmaTarihi ? {
      id: yeniId(), urunId: yeniUrun.id, ad: temizAd, kategori,
      miktar: duzenliMiktar, birim, satinAlmaTarihi: duzenliSatinAlmaTarihi,
      sonTarih: duzenliTarih, toplamFiyat: fiyat,
      tarihTahmini: tarihTahmini || undefined,
      dolapId: eklenecekDolapId || undefined,
    } : null;
    setVeriler((onceki) => ({
      ...onceki,
      urunler: [...onceki.urunler, yeniUrun],
      satinAlmalar: satinAlma ? [...onceki.satinAlmalar, satinAlma] : onceki.satinAlmalar,
    }));
    setUrunAdi('');
    setTarih('');
    setKategori('Diğer');
    setMiktar('1');
    setBirim('Adet');
    setSatinAlmaFiyati('');
    setSatinAlindi(false);
    setSecilenDolapId('');
    setTarihTahmini(false);
    return true;
  };

  // Ürün silme: İşlem geçmişine eklemez.
  const urunSil = (urunId: string) => {
    Alert.alert(
      'Ürünü Sil',
      'Bu ürün kaydı geçmişe eklenmeden silinecek. Emin misin?',
      [
        {
          text: 'İptal',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            setVeriler((onceki) => ({
              ...onceki,
              urunler: onceki.urunler.filter(
                (urun) => urun.id !== urunId
              ),
            }));
          },
        },
      ]
    );
  };
  // Seçili dolabı boşaltır (tüm dolaplar seçiliyse hepsini).
  // İşlem geçmişine dokunmaz; yeniden alışverişe başlamak içindir.
  const dolabiBosalt = () => {
    const silinecek = new Set(urunler.map((u) => u.id));
    if (silinecek.size === 0) return;
    const yer = aktifDolapVerisi.aktifDolap?.ad ?? 'Tüm dolaplar';
    Alert.alert(
      'Dolabı boşalt',
      `${yer} içindeki ${silinecek.size} ürün silinecek. ` +
        'Tüketildi/israf geçmişin ve istatistiklerin değişmez. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Boşalt',
          style: 'destructive',
          onPress: () => {
            setVeriler((onceki) => ({
              ...onceki,
              urunler: onceki.urunler.filter((u) => !silinecek.has(u.id)),
            }));
          },
        },
      ]
    );
  };

  // Geçmişten kayıt siler. Stoktaki ürünler etkilenmez.
  const gecmisKayitlariniSil = (kayitIdleri: string[], baslik: string) => {
    const silinecek = new Set(kayitIdleri);
    if (silinecek.size === 0) return;
    Alert.alert(
      baslik,
      (silinecek.size === 1 ? 'Bu kayıt' : `${silinecek.size} kayıt`) +
        ' geçmişten silinecek. İstatistikler ve İsraf Koçu önerileri bu kayıtlar olmadan hesaplanır. ' +
        'Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            setVeriler((onceki) => ({
              ...onceki,
              gecmis: onceki.gecmis.filter((k) => !silinecek.has(k.kayitId)),
            }));
          },
        },
      ]
    );
  };
  const gecmisKaydiSil = (kayitId: string) => gecmisKayitlariniSil([kayitId], 'Kaydı sil');
  const gecmisiTemizle = () =>
    gecmisKayitlariniSil(
      filtrelenmisGecmis.map((k) => k.kayitId),
      filtrelenmisGecmis.length === gecmis.length ? 'Tüm geçmişi sil' : 'Listelenen kayıtları sil'
    );

  // YENİ: Ürünü tüketildi veya israf edildi olarak kaydet.
 // Kullanıcı Tüketildi veya İsraf Edildi butonuna basınca
// miktar giriş penceresini aç.
const urunTamamla = (urun: Urun, islem: IslemTuru) => {
  setSeciliIslem({
    urunId: urun.id,
    islem,
  });
};
// Kullanıcının belirttiği miktarı stoktan düş ve geçmişe kaydet.

const miktarIsleminiKaydet = (
  islenenMiktar: number,
  israfNedeni?: IsrafNedeni
) => {
  if (seciliIslem === null) return;

  if (
    seciliIslem.islem === 'israf' &&
    !israfNedeni
  ) {
    Alert.alert(
      'Eksik bilgi',
      'Lütfen israf nedenini seçin.'
    );
    return;
  }

  const secim = seciliIslem;
  const kayitId = yeniId();
  const islemTarihi = new Date().toISOString();

  setVeriler((onceki) => {
    const aktifUrun = onceki.urunler.find(
      (urun) => urun.id === secim.urunId
    );
    // Ürün silinmişse veya miktar geçersizse işlem yapma.
    if (
      !aktifUrun ||
      !Number.isFinite(islenenMiktar) ||
      islenenMiktar <= 0 ||
      islenenMiktar > aktifUrun.miktar
    ) {
      return onceki;
    }
    // Ondalıklı sayı hesaplarındaki küçük farkları gider.
    // Örn: 0,3 - 0,1 = 0,2
    const kalanMiktar =
      Math.round(
        (aktifUrun.miktar - islenenMiktar) * 1000000
      ) / 1000000;
    // İşlem geçmişine yalnızca işlenen miktarı kaydet.
   
const yeniGecmisKaydi: GecmisKaydi = {
  ...aktifUrun,
  miktar: islenenMiktar,
  kayitId,
  islem: secim.islem,
  islemTarihi,
  israfNedeni:
    secim.islem === 'israf'
      ? israfNedeni
      : undefined,
};

    // Ürün tamamen bittiyse stoktan kaldır.
    // Kısmen kullanıldıysa kalan miktarı güncelle.
    const guncelUrunler =
      kalanMiktar <= 0
        ? onceki.urunler.filter(
            (urun) => urun.id !== aktifUrun.id
          )
        : onceki.urunler.map((urun) =>
            urun.id === aktifUrun.id
              ? { ...urun, miktar: kalanMiktar }
              : urun
          );
    return {
      ...onceki,
      urunler: guncelUrunler,
      gecmis: [
        ...onceki.gecmis,
        yeniGecmisKaydi,
      ],
    };
  });
  // İşlem tamamlandıktan sonra miktar penceresini kapat.
  setSeciliIslem(null);
  if (duzenlenenUrunId === secim.urunId) {
    duzenlemeyiIptal();
  }
};
  // Düzenleme alanını aç.
  const duzenlemeyiBaslat = (urun: Urun) => {
    setDuzenlenenUrunId(urun.id);
    setDuzenlemeAdi(urun.ad);
    setDuzenlemeTarihi(tarihiGoster(urun.sonTarih));
    setDuzenlemeTahmini(urun.tarihTahmini === true);
    setDuzenlemeKategorisi(urun.kategori);
    setDuzenlemeMiktari(miktariGoster(urun.miktar));
    setDuzenlemeBirimi(urun.birim);
    setDuzenlemeDolapId(dolapIdBul(urun) ?? '');
  };
  // Düzenlemeyi iptal et.
  const duzenlemeyiIptal = () => {
    setDuzenlenenUrunId(null);
    setDuzenlemeAdi('');
    setDuzenlemeTarihi('');
    setDuzenlemeTahmini(false);
    setDuzenlemeKategorisi('Diğer');
    setDuzenlemeMiktari('1');
    setDuzenlemeBirimi('Adet');
    setDuzenlemeDolapId('');
  };
  // Düzenlemeyi kaydet.
  // Başarılıysa true döner.
  const duzenlemeyiKaydet = (): boolean => {
    if (!yuklendi || duzenlenenUrunId === null) return false;
    const temizAd = duzenlemeAdi.trim();
    const yeniTarih = tarihiDuzenle(duzenlemeTarihi);
    const yeniMiktar = miktariDuzenle(duzenlemeMiktari);
    if (!temizAd || yeniTarih === null) {
      Alert.alert(
        'Hatalı bilgi',
        'Geçerli bir ürün adı ve tarih gir.'
      );
      return false;
    }
    if (yeniMiktar === null) {
      Alert.alert(
        'Hatalı miktar',
        'Lütfen doğru formatta miktar giriniz. Örnek: 2 veya 2,5'
      );
      return false;
    }
    setVeriler((onceki) => ({
      ...onceki,
      urunler: onceki.urunler.map((urun) =>
        urun.id === duzenlenenUrunId
          ? {
              ...urun,
              ad: temizAd,
              sonTarih: yeniTarih,
              tarihTahmini: duzenlemeTahmini || undefined,
              kategori: duzenlemeKategorisi,
              miktar: yeniMiktar,
              birim: duzenlemeBirimi,
              dolapId: duzenlemeDolapId || urun.dolapId,
            }
          : urun
      ),
    }));
    duzenlemeyiIptal();
    return true;
  };

  return {
    // Profil ve dolaplar
    aktifProfil,
    dolaplar,
    dolapFiltresi,
    setDolapFiltresi,
    eklenecekDolapId,
    setSecilenDolapId,
    duzenlemeDolapId,
    setDuzenlemeDolapId,
    dolapIdBul,
    dolabiBosalt,
    gecmisKaydiSil,
    gecmisKayitlariniSil,
    gecmisiTemizle,
    veriler,
    setVeriler,
    yuklendi,
    yuklemeHatasi,
    alisverisRevizyonu,
    setAlisverisRevizyonu,
    urunAdi,
    setUrunAdi,
    barkodAcik,
    setBarkodAcik,
    barkodAraniyor,
    sonOkunanBarkod,
    tarihTahmini,
    tarihBilinmiyor,
    tarih,
    setTarih: tarihGir,
    kategori,
    setKategori: kategoriSec,
    miktar,
    setMiktar,
    birim,
    setBirim,
    satinAlindi,
    setSatinAlindi,
    satinAlmaTarihi,
    setSatinAlmaTarihi,
    satinAlmaFiyati,
    setSatinAlmaFiyati,
    satinAlmalar: aktifDolapVerisi.satinAlmalar,
    seciliIslem,
    setSeciliIslem,
    detayUrunId,
    setDetayUrunId,
    gecmisArama,
    setGecmisArama,
    gecmisFiltresi,
    setGecmisFiltresi,
    gecmisTarihFiltresi,
    setGecmisTarihFiltresi,
    tumGecmisiGoster,
    setTumGecmisiGoster,
    aramaMetni,
    setAramaMetni,
    kategoriFiltresi,
    setKategoriFiltresi,
    yalnizcaAcil,
    setYalnizcaAcil,
    alisverisAcik,
    setAlisverisAcik,
    yedeklemeMesgul,
    duzenlenenUrunId,
    duzenlemeAdi,
    setDuzenlemeAdi,
    duzenlemeTarihi,
    setDuzenlemeTarihi: duzenlemeTarihiGir,
    duzenlemeTahmini,
    duzenlemeTarihiBilinmiyor,
    duzenlemeKategorisi,
    setDuzenlemeKategorisi: duzenlemeKategorisiSec,
    duzenlemeMiktari,
    setDuzenlemeMiktari,
    duzenlemeBirimi,
    setDuzenlemeBirimi,
    urunler,
    gecmis,
    gorunenUrunler,
    tuketilenSayisi,
    israfSayisi,
    filtrelenmisGecmis,
    sonIslemler,
    yedegiPaylas,
    yedektenGeriYukle,
    gecmisiCsvPaylas,
    barkodIsle,
    urunEkle,
    urunSil,
    urunTamamla,
    miktarIsleminiKaydet,
    duzenlemeyiBaslat,
    duzenlemeyiIptal,
    duzenlemeyiKaydet,
  };
}
