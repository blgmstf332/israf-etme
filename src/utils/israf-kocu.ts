/**
 * İsraf Koçu: kullanıcının kendi kayıtlarından kural tabanlı içgörüler üretir.
 *
 * - Eğitilmiş model veya dış veri seti kullanmaz; tamamen çevrimdışıdır.
 * - Olasılık veya tahmin iddiası yoktur: her içgörü, dayandığı sayımı
 *   ("Son 3 kaydın 2'si israf") açıkça gösterir.
 * - Veri az olduğunda eşiklerin altında kalan içgörüler gösterilmez.
 * - Sadece okur; uygulama verisini değiştirmez.
 */
import {
  ISRAF_NEDENLERI,
  kalanGun,
  type GecmisKaydi,
  type IsrafNedeni,
  type Kategori,
  type SatinAlmaKaydi,
  type Urun,
} from './urun-veri-modeli';

// Eşikler: az veriyle yanıltıcı içgörü üretmemek için.
export const KOC_ESIKLERI = {
  /** Koçun kişisel içgörüleri açması için gereken toplam geçmiş kaydı */
  minToplamKayit: 5,
  /** Ürüne özel uyarı için aynı adla gereken kayıt sayısı */
  minUrunKaydi: 3,
  /** Ürüne özel uyarıda incelenen son kayıt sayısı */
  sonKayitPenceresi: 5,
  /** Kategori içgörüsü için kategoride gereken kayıt sayısı */
  minKategoriKaydi: 5,
  /** Uyarı için israf oranı alt sınırı */
  israfOraniSiniri: 0.5,
  /** "Önce bunu tüket" kartı için SKT'ye kalan en fazla gün */
  onceTuketGun: 3,
  /** Geç kalma örüntüsü için gereken israf kaydı */
  minGecKalmaKaydi: 3,
  /** Ana sayfa kartında ürün uyarısı için son israfın en fazla kaç gün önce olduğu */
  kartGuncellikGun: 60,
} as const;

export type KocSeviyesi = 0 | 1 | 2 | 3;

export type OnceTuketOgesi = {
  urun: Urun;
  kalanGun: number;
  /** Bu ürün geçmişte sık israf edildiyse kısa açıklama */
  gecmisUyarisi: string | null;
};

export type UrunUyarisi = {
  anahtar: string;
  ad: string;
  incelenen: number;
  israf: number;
  baskinNeden: IsrafNedeni | null;
  /** Son israf kaydının tarihi (ISO) */
  sonIsrafTarihi: string;
  gerekce: string;
  oneri: string;
};

export type KategoriIcgorusu = {
  kategori: Kategori;
  toplam: number;
  israf: number;
  oran: number;
};

export type AylikOzet = {
  ay: string; // YYYY-MM
  tuketilen: number;
  israf: number;
  oran: number | null;
  israfTutari: number | null; // TL, fiyatı bilinen eşleşmelerden
};

export type AylikRapor = {
  buAy: AylikOzet;
  oncekiAy: AylikOzet | null;
  enCokAtilanlar: { ad: string; adet: number }[];
};

export type GecKalmaIcgorusu = {
  incelenen: number;
  sktSonrasi: number;
  oneri: string;
};

export type KocSonucu = {
  seviye: KocSeviyesi;
  toplamKayit: number;
  /** Kişisel içgörülerin açılması için kalan kayıt (0 ise açık) */
  acilmayaKalan: number;
  onceTuket: OnceTuketOgesi[];
  /** Tarihi geçmiş ürünler; tüketim önerilmez */
  tarihiGecenler: OnceTuketOgesi[];
  urunUyarilari: UrunUyarisi[];
  alisverisUyarilari: UrunUyarisi[];
  kategoriIcgoruleri: KategoriIcgorusu[];
  enSikNeden: { neden: IsrafNedeni; etiket: string; adet: number } | null;
  gecKalma: GecKalmaIcgorusu | null;
  aylikRapor: AylikRapor | null;
};

export type KocGirdisi = {
  urunler: Urun[];
  gecmis: GecmisKaydi[];
  satinAlmalar: SatinAlmaKaydi[];
  /** Alışveriş listesindeki ürün adları */
  alisverisAdlari: string[];
  /** Test edilebilirlik için; verilmezse şimdiki zaman */
  simdi?: Date;
};

/** Ürün adlarını eşleştirmek için sadeleştirir ("  Yoğurt " → "yoğurt"). */
export function urunAnahtari(ad: string): string {
  return ad
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('tr-TR');
}

export function nedenEtiketi(neden: IsrafNedeni): string {
  return ISRAF_NEDENLERI.find((n) => n.value === neden)?.label ?? 'Diğer';
}

function zaman(iso: string): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

function ayAnahtari(tarih: Date): string {
  const ay = String(tarih.getMonth() + 1).padStart(2, '0');
  return `${tarih.getFullYear()}-${ay}`;
}

function oncekiAyAnahtari(simdi: Date): string {
  return ayAnahtari(new Date(simdi.getFullYear(), simdi.getMonth() - 1, 1));
}

function enSikNedeni(kayitlar: GecmisKaydi[]): IsrafNedeni | null {
  const sayac = new Map<IsrafNedeni, number>();
  for (const k of kayitlar) {
    if (k.islem === 'israf' && k.israfNedeni) {
      sayac.set(k.israfNedeni, (sayac.get(k.israfNedeni) ?? 0) + 1);
    }
  }
  let enIyi: IsrafNedeni | null = null;
  let enCok = 0;
  for (const [neden, adet] of sayac) {
    if (adet > enCok) {
      enIyi = neden;
      enCok = adet;
    }
  }
  return enIyi;
}

function nedeneGoreOneri(neden: IsrafNedeni | null, ad: string): string {
  switch (neden) {
    case 'ambalaj_buyuk':
    case 'fazla_satin_alma':
      return `${ad} için daha küçük paket almayı veya daha seyrek almayı dene.`;
    case 'bozulma':
    case 'yanlis_saklama':
    case 'kalite_kaybi':
      return `${ad} ürününün saklama koşullarını kontrol et ve açtıktan sonra daha erken tüket.`;
    case 'stt_gecti':
    case 'tett_gecti':
      return `${ad} ürününü buzdolabında öne koy; son günlerinde koç seni uyaracak.`;
    case 'fazla_hazirlama':
    case 'artan_yemek':
    case 'cocuk_artigi':
      return `${ad} ile yemek yaparken porsiyonu biraz küçült.`;
    default:
      return `${ad} için bir sonraki alışverişte miktarı azaltmayı dene.`;
  }
}

/** Ürün adı bazında son kayıtlarda israf oranı yüksek olanları bulur. */
export function urunUyarilariniHesapla(gecmis: GecmisKaydi[]): Map<string, UrunUyarisi> {
  const gruplar = new Map<string, GecmisKaydi[]>();
  for (const k of gecmis) {
    const anahtar = urunAnahtari(k.ad);
    if (!anahtar) continue;
    const liste = gruplar.get(anahtar) ?? [];
    liste.push(k);
    gruplar.set(anahtar, liste);
  }

  const sonuc = new Map<string, UrunUyarisi>();
  for (const [anahtar, kayitlar] of gruplar) {
    if (kayitlar.length < KOC_ESIKLERI.minUrunKaydi) continue;

    const son = [...kayitlar]
      .sort((a, b) => zaman(b.islemTarihi) - zaman(a.islemTarihi))
      .slice(0, KOC_ESIKLERI.sonKayitPenceresi);
    const israf = son.filter((k) => k.islem === 'israf').length;
    if (israf / son.length < KOC_ESIKLERI.israfOraniSiniri) continue;

    const ad = son[0].ad.trim();
    const baskinNeden = enSikNedeni(son);
    const nedenMetni = baskinNeden ? ` En sık neden: ${nedenEtiketi(baskinNeden).toLocaleLowerCase('tr-TR')}.` : '';
    sonuc.set(anahtar, {
      anahtar,
      ad,
      incelenen: son.length,
      israf,
      baskinNeden,
      sonIsrafTarihi: son.find((k) => k.islem === 'israf')?.islemTarihi ?? '',
      gerekce: `Son ${son.length} ${ad} kaydının ${israf} tanesi israf oldu.${nedenMetni}`,
      oneri: nedeneGoreOneri(baskinNeden, ad),
    });
  }
  return sonuc;
}

function aylikOzet(
  ay: string,
  gecmis: GecmisKaydi[],
  satinAlmalar: SatinAlmaKaydi[]
): AylikOzet {
  const kayitlar = gecmis.filter((k) => {
    const t = zaman(k.islemTarihi);
    return t > 0 && ayAnahtari(new Date(t)) === ay;
  });
  const israflar = kayitlar.filter((k) => k.islem === 'israf');
  const tuketilen = kayitlar.length - israflar.length;

  // Tutar: israf edilen ürünün kendi satın alma kaydında fiyat varsa,
  // israf edilen miktarın oranı kadar sayılır. Fiyat yoksa hesaba girmez.
  const fiyatlar = new Map<string, SatinAlmaKaydi>();
  for (const s of satinAlmalar) {
    if (typeof s.toplamFiyat === 'number' && s.toplamFiyat > 0 && s.miktar > 0) {
      fiyatlar.set(s.urunId, s);
    }
  }
  let tutar = 0;
  let fiyatliVar = false;
  for (const k of israflar) {
    const s = fiyatlar.get(k.id);
    if (!s || s.birim !== k.birim || s.toplamFiyat === undefined) continue;
    fiyatliVar = true;
    tutar += (s.toplamFiyat * Math.min(k.miktar, s.miktar)) / s.miktar;
  }

  return {
    ay,
    tuketilen,
    israf: israflar.length,
    oran: kayitlar.length > 0 ? israflar.length / kayitlar.length : null,
    israfTutari: fiyatliVar ? Math.round(tutar * 100) / 100 : null,
  };
}

export function israfKocuHesapla(girdi: KocGirdisi): KocSonucu {
  const simdi = girdi.simdi ?? new Date();
  const { urunler, gecmis, satinAlmalar, alisverisAdlari } = girdi;
  const toplamKayit = gecmis.length;
  const kisiselAcik = toplamKayit >= KOC_ESIKLERI.minToplamKayit;

  const urunUyariHaritasi = urunUyarilariniHesapla(gecmis);

  // 1) Önce bunu tüket (geçmiş gerektirmez). Tarihi geçenler ayrı listelenir.
  const yakinlar: OnceTuketOgesi[] = [];
  for (const urun of urunler) {
    const gun = kalanGun(urun.sonTarih);
    if (gun === null || gun > KOC_ESIKLERI.onceTuketGun) continue;
    const uyari = urunUyariHaritasi.get(urunAnahtari(urun.ad));
    yakinlar.push({
      urun,
      kalanGun: gun,
      gecmisUyarisi: uyari ? uyari.gerekce : null,
    });
  }
  yakinlar.sort((a, b) => {
    if (a.kalanGun !== b.kalanGun) return a.kalanGun - b.kalanGun;
    return Number(b.gecmisUyarisi !== null) - Number(a.gecmisUyarisi !== null);
  });
  const onceTuket = yakinlar.filter((o) => o.kalanGun >= 0);
  const tarihiGecenler = yakinlar.filter((o) => o.kalanGun < 0);

  // 2) Ürün uyarıları (en çok israf edilen önce)
  const urunUyarilari = [...urunUyariHaritasi.values()].sort(
    (a, b) => b.israf / b.incelenen - a.israf / a.incelenen || b.israf - a.israf
  );

  // 3) Alışveriş listesi uyarıları
  const listeAnahtarlari = new Set(alisverisAdlari.map(urunAnahtari));
  const alisverisUyarilari = urunUyarilari.filter((u) => listeAnahtarlari.has(u.anahtar));

  // 4) Kategori içgörüleri
  const kategoriIcgoruleri: KategoriIcgorusu[] = [];
  if (kisiselAcik) {
    const sayac = new Map<Kategori, { toplam: number; israf: number }>();
    for (const k of gecmis) {
      const s = sayac.get(k.kategori) ?? { toplam: 0, israf: 0 };
      s.toplam += 1;
      if (k.islem === 'israf') s.israf += 1;
      sayac.set(k.kategori, s);
    }
    for (const [kategori, s] of sayac) {
      if (s.toplam < KOC_ESIKLERI.minKategoriKaydi || s.israf === 0) continue;
      kategoriIcgoruleri.push({ kategori, ...s, oran: s.israf / s.toplam });
    }
    kategoriIcgoruleri.sort((a, b) => b.oran - a.oran);
  }

  // 5) En sık israf nedeni
  let enSikNeden: KocSonucu['enSikNeden'] = null;
  if (kisiselAcik) {
    const neden = enSikNedeni(gecmis);
    if (neden) {
      const adet = gecmis.filter((k) => k.israfNedeni === neden).length;
      enSikNeden = { neden, etiket: nedenEtiketi(neden), adet };
    }
  }

  // 6) Geç kalma örüntüsü: israf, SKT'den sonra mı kaydediliyor?
  let gecKalma: GecKalmaIcgorusu | null = null;
  if (kisiselAcik) {
    const israflar = gecmis.filter((k) => k.islem === 'israf' && zaman(k.islemTarihi) > 0);
    let sktSonrasi = 0;
    let incelenen = 0;
    for (const k of israflar) {
      // Tahmini tarih gerçek son tüketim tarihi değildir; örüntüye katılmaz.
      if (k.tarihTahmini) continue;
      const skt = Date.parse(`${k.sonTarih}T23:59:59`);
      if (Number.isNaN(skt)) continue;
      incelenen += 1;
      if (zaman(k.islemTarihi) > skt) sktSonrasi += 1;
    }
    if (incelenen >= KOC_ESIKLERI.minGecKalmaKaydi && sktSonrasi / incelenen >= 0.5) {
      gecKalma = {
        incelenen,
        sktSonrasi,
        oneri: 'Atılan ürünlerin çoğu son tüketim tarihi geçtikten sonra fark edilmiş. Bildirimleri daha erken almayı ve her gün bu ekrandaki "Önce bunu tüket" listesine bakmayı dene.',
      };
    }
  }

  // 7) Aylık rapor: en az iki farklı ayda kayıt olmalı
  const aylar = new Set(
    gecmis.map((k) => zaman(k.islemTarihi)).filter((t) => t > 0).map((t) => ayAnahtari(new Date(t)))
  );
  let aylikRapor: AylikRapor | null = null;
  const buAyAnahtari = ayAnahtari(simdi);
  if (kisiselAcik && aylar.size >= 2) {
    const buAy = aylikOzet(buAyAnahtari, gecmis, satinAlmalar);
    const oncekiAnahtar = oncekiAyAnahtari(simdi);
    const oncekiAy = aylar.has(oncekiAnahtar)
      ? aylikOzet(oncekiAnahtar, gecmis, satinAlmalar)
      : null;

    const atilan = new Map<string, { ad: string; adet: number }>();
    for (const k of gecmis) {
      const t = zaman(k.islemTarihi);
      if (k.islem !== 'israf' || t === 0 || ayAnahtari(new Date(t)) !== buAyAnahtari) continue;
      const anahtar = urunAnahtari(k.ad);
      const e = atilan.get(anahtar) ?? { ad: k.ad.trim(), adet: 0 };
      e.adet += 1;
      atilan.set(anahtar, e);
    }
    const enCokAtilanlar = [...atilan.values()].sort((a, b) => b.adet - a.adet).slice(0, 3);
    aylikRapor = { buAy, oncekiAy, enCokAtilanlar };
  }

  let seviye: KocSeviyesi = 0;
  if (kisiselAcik) seviye = 1;
  if (urunUyarilari.length > 0) seviye = 2;
  if (aylikRapor) seviye = 3;

  return {
    seviye,
    toplamKayit,
    acilmayaKalan: Math.max(0, KOC_ESIKLERI.minToplamKayit - toplamKayit),
    onceTuket,
    tarihiGecenler,
    urunUyarilari,
    alisverisUyarilari,
    kategoriIcgoruleri,
    enSikNeden,
    gecKalma,
    aylikRapor,
  };
}

/**
 * Ana sayfadaki koç kartında sırayla gösterilecek mesajlar.
 * Yalnızca yakın zamanda israf edilen ürünler girer, en yenisi önce gelir.
 * Liste hiçbir zaman boş dönmez.
 */
export function kocKartMesajlari(koc: KocSonucu, simdi: Date = new Date()): string[] {
  if (koc.acilmayaKalan > 0) {
    return [`Kişisel öneriler için ${koc.acilmayaKalan} tüketim veya israf kaydı daha gerekiyor.`];
  }

  const sinir = simdi.getTime() - KOC_ESIKLERI.kartGuncellikGun * 24 * 60 * 60 * 1000;
  const mesajlar = koc.urunUyarilari
    .filter((u) => zaman(u.sonIsrafTarihi) >= sinir)
    .sort((a, b) => zaman(b.sonIsrafTarihi) - zaman(a.sonIsrafTarihi))
    .map((u) => `${u.ad}: ${u.oneri}`);

  if (koc.gecKalma) {
    mesajlar.push(
      `Son ${koc.gecKalma.incelenen} israfın ${koc.gecKalma.sktSonrasi} tanesi son tüketim tarihi geçtikten sonra kaydedildi.`
    );
  }
  const kategori = koc.kategoriIcgoruleri[0];
  if (kategori) {
    mesajlar.push(`${kategori.kategori} kategorisinde ${kategori.toplam} kaydın ${kategori.israf} tanesi israf oldu.`);
  }
  if (koc.enSikNeden) {
    mesajlar.push(`En sık israf nedenin: ${koc.enSikNeden.etiket.toLocaleLowerCase('tr-TR')}.`);
  }
  return mesajlar.length > 0 ? mesajlar : ['Kayıtlarında tekrarlayan bir israf örüntüsü görünmüyor.'];
}
