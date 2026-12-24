// Alışveriş listesini telefona dosya olarak kaydeder veya metin olarak paylaşır.
import { Directory } from 'expo-file-system';
import { Share } from 'react-native';

import { listeDosyaAdi, listeMetni, type AlisverisUrunu } from '@/utils/alisveris-modeli';

function vazgecildi(hata: unknown): boolean {
  return (hata as { code?: unknown } | null)?.code === 'ERR_PICKER_CANCELLED' || /cancel/i.test(String(hata));
}

// Klasörü kullanıcı seçer; bu yüzden depolama izni gerekmez.
// Kaydedilen dosyanın adını, vazgeçilirse null döndürür.
export async function listeyiTelefonaKaydet(liste: AlisverisUrunu[]): Promise<string | null> {
  let klasor: Directory;
  try {
    klasor = await Directory.pickDirectoryAsync();
  } catch (hata) {
    if (vazgecildi(hata)) return null;
    throw hata;
  }
  const ad = listeDosyaAdi();
  const dosya = klasor.createFile(ad, 'text/plain');
  try {
    await dosya.write(listeMetni(liste));
  } catch (hata) {
    // Yarım kalan boş dosyayı bırakma.
    try {
      dosya.delete();
    } catch {}
    throw hata;
  }
  return ad;
}

export async function listeyiPaylas(liste: AlisverisUrunu[]): Promise<void> {
  await Share.share({ title: 'Alışveriş listem', message: listeMetni(liste) });
}
