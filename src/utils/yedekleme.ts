
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Storage from 'expo-sqlite/kv-store';

import { listeyiDuzenle } from '@/utils/alisveris-modeli';
import {
  DOLAP_TURLERI,
  type DolapTuru,
} from '@/utils/profil-modeli';

// Varsayılan (ilk profil) alışveriş anahtarı.
export const ALISVERIS_STORAGE_KEY = 'israfetme_alisveris_v1';

// Yalnızca kendi uygulamamızın yedeklerini kabul edeceğiz.
const YEDEK_TIPI = 'israfetme-tam-yedek';
// 2: profil adı ve dolaplar eklendi. 1 numaralı yedekler okunmaya devam eder.
const YEDEK_SURUMU = 2;
const DESTEKLENEN_SURUMLER = [1, 2];
const MAKSIMUM_DOSYA_BOYUTU = 5 * 1024 * 1024;

export type YedekDolabi = { id: string; ad: string; tur: DolapTuru };

export type YedekIcerigi = {
  stokVeGecmis: unknown;
  alisverisKaydi: string | null;
  profilAdi?: string;
  dolaplar: YedekDolabi[];
};

// Eski yedeklerde dolap yoktur; bozuk kayıtlar atlanır.
function dolaplariOku(veri: unknown): YedekDolabi[] {
  if (!Array.isArray(veri)) return [];
  return veri.flatMap((d: unknown) => {
    const k = (d ?? {}) as Record<string, unknown>;
    if (typeof k.id !== 'string' || typeof k.ad !== 'string') return [];
    if (k.id.length === 0 || k.ad.trim().length === 0) return [];
    const tur = DOLAP_TURLERI.find((t) => t.value === k.tur)?.value ?? 'diger';
    return [{ id: k.id, ad: k.ad.trim().slice(0, 40), tur }];
  });
}

// Alışveriş kaydı orijinal biçimiyle saklanır; ekranın okuyamayacağı
// bir kayıt yedekten geri yüklenmesin diye önce doğrulanır.
export function alisverisKaydiniDogrula(kayit: string | null) {
  if (kayit === null) return;
  listeyiDuzenle(jsonOku(kayit, 'Alışveriş listesi verisi geçersiz.'));
}

function jsonOku(metin: string, hataMesaji: string): unknown {
  try {
    return JSON.parse(metin);
  } catch {
    throw new Error(hataMesaji);
  }
}

// Paylaşım için üretilen dosyalar kişisel kayıt içerir. Paylaşılan uygulama dosyayı
// geç okuyabildiği için hemen değil, bir sonraki paylaşımda silinir.
export function eskiPaylasimlariSil() {
  try {
    for (const oge of Paths.cache.list()) {
      if (oge instanceof File && oge.name.startsWith('israfetme-')) oge.delete();
    }
  } catch (hata) {
    console.error('Eski paylaşım dosyaları silinemedi:', hata);
  }
}

// 1. Yedek dosyası oluştur ve paylaş.
export async function yedekOlustur(
  stokVeGecmis: unknown,
  alisverisAnahtari: string = ALISVERIS_STORAGE_KEY,
  profil?: { ad: string; dolaplar: YedekDolabi[] }
): Promise<void> {
  const paylasimVar = await Sharing.isAvailableAsync();

  if (!paylasimVar) {
    throw new Error('Bu cihazda dosya paylaşımı kullanılamıyor.');
  }

  const alisverisKaydi = await Storage.getItem(alisverisAnahtari);

  alisverisKaydiniDogrula(alisverisKaydi);

  const yedek = {
    tip: YEDEK_TIPI,
    surum: YEDEK_SURUMU,
    olusturulmaTarihi: new Date().toISOString(),
    stokVeGecmis,
    alisverisKaydi,
    profilAdi: profil?.ad,
    dolaplar: profil?.dolaplar ?? [],
  };

  const icerik = JSON.stringify(yedek, null, 2);

  eskiPaylasimlariSil();

  const dosya = new File(
    Paths.cache,
    `israfetme-yedek-${Date.now()}.json`
  );

  dosya.create();
  await dosya.write(icerik);

  await Sharing.shareAsync(dosya.uri, {
    mimeType: 'application/json',
    dialogTitle: 'İsrafEtme Yedeğini Kaydet',
  });
}

// 2. Telefondan yedek seç ve içeriğini oku.
export async function yedekDosyasiSec():
  Promise<YedekIcerigi | null> {

  const sonuc = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });

  // Kullanıcı dosya seçmekten vazgeçti.
  if (sonuc.canceled) return null;

  const secilen = sonuc.assets[0];

  if (
    secilen.size !== undefined &&
    secilen.size > MAKSIMUM_DOSYA_BOYUTU
  ) {
    throw new Error('Yedek dosyası 5 MB sınırını aşıyor.');
  }

  if (!secilen.name.toLowerCase().endsWith('.json')) {
    throw new Error('Lütfen bir JSON yedek dosyası seç.');
  }

  const dosya = new File(secilen.uri);
  let icerik: string;
  try {
    icerik = await dosya.text();
  } finally {
    // Seçicinin önbelleğe aldığı kopyayı bırakma; kullanıcının asıl dosyası durur.
    try {
      dosya.delete();
    } catch (hata) {
      console.error('Yedeğin geçici kopyası silinemedi:', hata);
    }
  }

  if (icerik.length > MAKSIMUM_DOSYA_BOYUTU) {
    throw new Error('Yedek dosyası çok büyük.');
  }

  const okunan = jsonOku(icerik, 'Dosya geçerli bir yedek değil.');

  if (
    typeof okunan !== 'object' ||
    okunan === null ||
    Array.isArray(okunan)
  ) {
    throw new Error('Dosya geçerli bir yedek değil.');
  }

  const yedek = okunan as Record<string, unknown>;

  if (
    yedek.tip !== YEDEK_TIPI ||
    !DESTEKLENEN_SURUMLER.includes(yedek.surum as number)
  ) {
    throw new Error(
      'Bu dosya desteklenen bir İsrafEtme yedeği değil.'
    );
  }

  const alisverisKaydi = yedek.alisverisKaydi;

  if (
    alisverisKaydi !== null &&
    typeof alisverisKaydi !== 'string'
  ) {
    throw new Error('Alışveriş listesi alanı geçersiz.');
  }

  alisverisKaydiniDogrula(alisverisKaydi);

  return {
    stokVeGecmis: yedek.stokVeGecmis,
    alisverisKaydi,
    profilAdi: typeof yedek.profilAdi === 'string' ? yedek.profilAdi : undefined,
    dolaplar: dolaplariOku(yedek.dolaplar),
  };
}
