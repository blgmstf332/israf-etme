// Cihaz içi profiller (kullanıcılar) ve dolaplar.
// Sunucu yok: tüm kayıtlar telefondaki kv-store içinde kalır.
import Storage from 'expo-sqlite/kv-store';

import type { PinOzeti } from '@/utils/sifreleme';
import { ESKI_STORAGE_KEY, STORAGE_KEY, yeniId } from '@/utils/urun-veri-modeli';

export const PROFIL_STORAGE_KEY = 'israfetme_profiller_v1';
export const MIGRASYON_YEDEK_KEY = 'israfetme_migrasyon_yedek_v1';

// İlk profil mevcut anahtarları olduğu gibi kullanır; veri taşınmaz.
export const VARSAYILAN_ALISVERIS_KEY = 'israfetme_alisveris_v1';
const BILDIRIM_TERCIH_KEY = 'israfetme_bildirim_aktif_v1';

export const DOLAP_TURLERI = [
  { value: 'buzdolabi', label: 'Buzdolabı', ikon: '🧊' },
  { value: 'dondurucu', label: 'Dondurucu', ikon: '❄️' },
  { value: 'kiler', label: 'Kiler', ikon: '🥫' },
  { value: 'diger', label: 'Diğer', ikon: '📦' },
] as const;

export type DolapTuru = (typeof DOLAP_TURLERI)[number]['value'];

export const PROFIL_RENKLERI = [
  '#2F7D4E',
  '#C46A2B',
  '#3A6EA5',
  '#8E4C9E',
  '#B23A48',
  '#5B6B2F',
] as const;

export type Profil = {
  id: string;
  ad: string;
  renk: string;
  olusturmaTarihi: string;
  veriAnahtari: string;
  alisverisAnahtari: string;
  // Giriş PIN'inin tuzlu özeti. Yoksa hesap PIN'siz açılır.
  pin?: PinOzeti;
  // Girişten sonra en son seçilen dolap ('tumu' = tüm dolaplar).
  sonDolapId?: string;
};

export type Dolap = {
  id: string;
  profilId: string;
  ad: string;
  tur: DolapTuru;
  olusturmaTarihi: string;
};

export type ProfilKaydi = {
  surum: 1;
  aktifProfilId: string;
  profiller: Profil[];
  dolaplar: Dolap[];
  // "Beni hatırla" seçiliyse uygulama bu hesapla açılır.
  hatirlananProfilId?: string;
};

export const PROFIL_ADI_SINIRI = 24;
export const DOLAP_ADI_SINIRI = 24;

export function dolapIkonu(tur: DolapTuru): string {
  return DOLAP_TURLERI.find((t) => t.value === tur)?.ikon ?? '📦';
}

// Tasarım sistemindeki ikon adı (src/tasarim/ikon.tsx).
export function dolapIkonAdi(tur: DolapTuru): 'buzdolabi' | 'dondurucu' | 'kiler' | 'kutu' {
  return tur === 'diger' ? 'kutu' : tur;
}

// Selamlamada kullanılacak ilk ad. Hesap adı kişiye değil bir dolaba aitse
// ("Derin Dondurucu") ya da varsayılan "Ben" ise null döner; kayıt değişmez.
export function selamlamaAdi(hesapAdi: string, dolaplar: Pick<Dolap, 'ad'>[]): string | null {
  const sade = (metin: string) => metin.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
  const ad = sade(hesapAdi);
  if (!ad || ad === 'ben' || dolaplar.some((d) => sade(d.ad) === ad)) return null;
  const dolapKelimesi = ad
    .split(' ')
    .some((k, i) => /^(buzdolab|dolap|dolab|dondurucu)/.test(k) || (i === 0 && k === 'kiler'));
  return dolapKelimesi ? null : hesapAdi.trim().split(/\s+/)[0];
}

// Yeni profillerin kendi anahtarları olur.
export function profilAnahtarlari(profilId: string) {
  return {
    veriAnahtari: `${STORAGE_KEY}__${profilId}`,
    alisverisAnahtari: `${VARSAYILAN_ALISVERIS_KEY}__${profilId}`,
  };
}

export function yeniProfil(ad: string, renk: string): Profil {
  const id = yeniId();
  return {
    id,
    ad,
    renk,
    olusturmaTarihi: new Date().toISOString(),
    ...profilAnahtarlari(id),
  };
}

export function yeniDolap(
  profilId: string,
  ad: string,
  tur: DolapTuru
): Dolap {
  return {
    id: yeniId(),
    profilId,
    ad,
    tur,
    olusturmaTarihi: new Date().toISOString(),
  };
}

// Profilin varsayılan dolabı: en eski dolap.
// dolapId alanı olmayan eski ürünler bu dolapta sayılır.
export function varsayilanDolap(
  kayit: ProfilKaydi,
  profilId: string
): Dolap | undefined {
  return kayit.dolaplar
    .filter((d) => d.profilId === profilId)
    .sort((a, b) => a.olusturmaTarihi.localeCompare(b.olusturmaTarihi))[0];
}

// Ürünün hangi dolapta olduğunu bulur.
export function urununDolapId(
  urun: { dolapId?: string },
  profilDolaplari: Pick<Dolap, 'id'>[],
  varsayilanDolapId: string | undefined
): string | undefined {
  if (
    urun.dolapId !== undefined &&
    profilDolaplari.some((d) => d.id === urun.dolapId)
  ) {
    return urun.dolapId;
  }
  return varsayilanDolapId;
}

// Yedek, aynı telefondaki başka bir hesaptan geliyorsa dolap kimlikleri çakışır.
// Çakışan dolaplara bu hesaba özgü, her seferinde aynı olan yeni bir kimlik verilir.
export function yedekDolapKimlikleri(
  yedekDolaplari: Pick<Dolap, 'id'>[],
  tumDolaplar: Pick<Dolap, 'id' | 'profilId'>[],
  profilId: string
): Map<string, string> {
  const baskasinin = new Set(tumDolaplar.filter((d) => d.profilId !== profilId).map((d) => d.id));
  return new Map(
    yedekDolaplari.map((d) => [d.id, baskasinin.has(d.id) ? `${d.id}__${profilId}` : d.id])
  );
}

function metinMi(deger: unknown): deger is string {
  return typeof deger === 'string' && deger.length > 0;
}

function pinOku(deger: unknown): PinOzeti | undefined {
  if (typeof deger !== 'object' || deger === null) return undefined;
  const k = deger as Record<string, unknown>;
  return metinMi(k.tuz) && metinMi(k.ozet) ? { tuz: k.tuz, ozet: k.ozet } : undefined;
}

// Kayıtlı profil verisini doğrular.
export function profilKaydiniDuzenle(veri: unknown): ProfilKaydi {
  if (typeof veri !== 'object' || veri === null || Array.isArray(veri)) {
    throw new Error('Profil kaydı geçersiz.');
  }
  const n = veri as Record<string, unknown>;
  if (n.surum !== 1 || !Array.isArray(n.profiller) || !Array.isArray(n.dolaplar)) {
    throw new Error('Profil kaydı sürümü desteklenmiyor.');
  }

  const profiller: Profil[] = n.profiller.map((p: unknown) => {
    const k = (p ?? {}) as Record<string, unknown>;
    if (
      !metinMi(k.id) || !metinMi(k.ad) || !metinMi(k.veriAnahtari) ||
      !metinMi(k.alisverisAnahtari)
    ) {
      throw new Error('Profil bilgisi eksik.');
    }
    return {
      id: k.id,
      ad: k.ad,
      renk: metinMi(k.renk) ? k.renk : PROFIL_RENKLERI[0],
      olusturmaTarihi: metinMi(k.olusturmaTarihi) ? k.olusturmaTarihi : new Date(0).toISOString(),
      veriAnahtari: k.veriAnahtari,
      alisverisAnahtari: k.alisverisAnahtari,
      pin: pinOku(k.pin),
      sonDolapId: metinMi(k.sonDolapId) ? k.sonDolapId : undefined,
    };
  });

  if (profiller.length === 0) {
    throw new Error('Kayıtlı profil yok.');
  }

  const profilIdleri = new Set(profiller.map((p) => p.id));
  const dolaplar: Dolap[] = n.dolaplar.flatMap((d: unknown) => {
    const k = (d ?? {}) as Record<string, unknown>;
    if (!metinMi(k.id) || !metinMi(k.profilId) || !metinMi(k.ad)) return [];
    if (!profilIdleri.has(k.profilId)) return [];
    const tur = DOLAP_TURLERI.find((t) => t.value === k.tur)?.value ?? 'diger';
    return [{
      id: k.id,
      profilId: k.profilId,
      ad: k.ad,
      tur,
      olusturmaTarihi: metinMi(k.olusturmaTarihi) ? k.olusturmaTarihi : new Date(0).toISOString(),
    }];
  });

  const aktifProfilId =
    metinMi(n.aktifProfilId) && profilIdleri.has(n.aktifProfilId)
      ? n.aktifProfilId
      : profiller[0].id;

  const kayit: ProfilKaydi = {
    surum: 1,
    aktifProfilId,
    profiller,
    dolaplar,
    hatirlananProfilId:
      metinMi(n.hatirlananProfilId) && profilIdleri.has(n.hatirlananProfilId)
        ? n.hatirlananProfilId
        : undefined,
  };

  // Her profilin en az bir dolabı olsun.
  for (const profil of profiller) {
    if (!varsayilanDolap(kayit, profil.id)) {
      kayit.dolaplar.push(yeniDolap(profil.id, 'Buzdolabım', 'buzdolabi'));
    }
  }

  return kayit;
}

// İlk kurulum kaydı. Mevcut anahtarlar ilk profile bağlanır.
export function ilkProfilKaydi(): ProfilKaydi {
  const profil: Profil = {
    id: yeniId(),
    ad: 'Ben',
    renk: PROFIL_RENKLERI[0],
    olusturmaTarihi: new Date().toISOString(),
    veriAnahtari: STORAGE_KEY,
    alisverisAnahtari: VARSAYILAN_ALISVERIS_KEY,
  };
  return {
    surum: 1,
    aktifProfilId: profil.id,
    profiller: [profil],
    dolaplar: [yeniDolap(profil.id, 'Buzdolabım', 'buzdolabi')],
  };
}

// Kısa anahtar-değer okuma/yazma arayüzü; test için değiştirilebilir.
export type KvDepo = {
  getItem: (anahtar: string) => Promise<string | null>;
  setItem: (anahtar: string, deger: string) => Promise<void>;
};

// Profil kaydını okur; yoksa güvenli migrasyonla oluşturur.
// Idempotent: profil kaydı varsa hiçbir şey yazmaz.
export async function profilleriHazirla(
  depo: KvDepo = Storage
): Promise<ProfilKaydi> {
  const mevcut = await depo.getItem(PROFIL_STORAGE_KEY);
  if (mevcut !== null) {
    return profilKaydiniDuzenle(JSON.parse(mevcut));
  }

  // 1. Mevcut kayıtların ham kopyasını bir kez sakla.
  const yedekVar = await depo.getItem(MIGRASYON_YEDEK_KEY);
  if (yedekVar === null) {
    const anahtarlar = [
      STORAGE_KEY,
      ESKI_STORAGE_KEY,
      VARSAYILAN_ALISVERIS_KEY,
      BILDIRIM_TERCIH_KEY,
    ];
    const kayitlar: Record<string, string | null> = {};
    for (const anahtar of anahtarlar) {
      kayitlar[anahtar] = await depo.getItem(anahtar);
    }
    await depo.setItem(
      MIGRASYON_YEDEK_KEY,
      JSON.stringify({
        olusturmaTarihi: new Date().toISOString(),
        kayitlar,
      })
    );
  }

  // 2. Profil kaydını en son yaz. Yarıda kalırsa işlem tekrarlanır.
  const kayit = ilkProfilKaydi();
  await depo.setItem(PROFIL_STORAGE_KEY, JSON.stringify(kayit));
  return kayit;
}
