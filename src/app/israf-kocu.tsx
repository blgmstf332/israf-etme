import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import { TARIHI_GECEN_NOTU } from '@/utils/form-yardimcilari';
import { israfKocuHesapla, KOC_ESIKLERI, type AylikOzet, type OnceTuketOgesi } from '@/utils/israf-kocu';
import { miktariGoster } from '@/utils/urun-veri-modeli';
import { useRouter } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { UrunGorseli } from '@/components/urun-gorseli';
import { Basilabilir, BosDurum, Buton, Ekran, Giris, IkonButon, IlerlemeCubugu } from '@/tasarim/bilesenler';
import { Ikon, type IkonAdi } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, tazelikRenkleri, tazelikTuru, yazi } from '@/tasarim/tema';

// Alışveriş listesinden sadece ürün adlarını okur (koç listeyi değiştirmez).
async function alisverisAdlariniOku(anahtar: string): Promise<string[]> {
  try {
    const kayit = await Storage.getItem(anahtar);
    if (!kayit) return [];
    const veri: unknown = JSON.parse(kayit);
    if (!Array.isArray(veri)) return [];
    return veri
      .map((o) => (typeof o === 'object' && o !== null ? (o as { ad?: unknown }).ad : null))
      .filter((ad): ad is string => typeof ad === 'string');
  } catch {
    return [];
  }
}

function yuzde(oran: number | null): string {
  return oran === null ? '-' : `%${Math.round(oran * 100)}`;
}

function ayAdi(ay: string): string {
  const [yil, no] = ay.split('-').map(Number);
  return new Date(yil, no - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
}

function kalanMetni(gun: number): string {
  if (gun < 0) return `${-gun} gün geçti`;
  if (gun === 0) return 'Bugün son gün';
  if (gun === 1) return 'Yarın son gün';
  return `${gun} gün kaldı`;
}

function Kart({
  baslik,
  ikon,
  children,
  ton = 'beyaz',
  sira,
}: {
  baslik: string;
  ikon: IkonAdi;
  children: ReactNode;
  ton?: 'beyaz' | 'amber' | 'nane';
  sira: number;
}) {
  const zemin = ton === 'amber' ? renk.amberZemin : ton === 'nane' ? renk.nane : renk.beyaz;
  const ikonZemin = ton === 'beyaz' ? renk.nane : renk.beyaz;
  const ikonRengi = ton === 'amber' ? renk.amberKoyu : renk.orman;
  return (
    <Giris sira={sira} style={[styles.kart, { backgroundColor: zemin }, ton === 'beyaz' && golge.yumusak]}>
      <View style={styles.kartUst} accessible accessibilityRole="header" accessibilityLabel={baslik}>
        <View style={[styles.kartIkon, { backgroundColor: ikonZemin }]}>
          <Ikon ad={ikon} boyut={18} renk={ikonRengi} />
        </View>
        <Text style={styles.kartBaslik}>{baslik}</Text>
      </View>
      {children}
    </Giris>
  );
}

function UrunSatiri({ oge }: { oge: OnceTuketOgesi }) {
  const router = useRouter();
  const { urun, kalanGun, gecmisUyarisi } = oge;
  const r = tazelikRenkleri[tazelikTuru(kalanGun)];
  return (
    <Basilabilir
      style={styles.satir}
      olcek={0.985}
      onPress={() => router.push({ pathname: '/urun/[id]', params: { id: urun.id } })}
      accessibilityLabel={`${urun.ad}, ${kalanMetni(kalanGun)}. Detayları aç`}>
      <UrunGorseli ad={urun.ad} kategori={urun.kategori} boyut={40} />
      <View style={styles.esnek}>
        <Text style={styles.urunAdi}>{urun.ad}</Text>
        <Text style={styles.kucuk}>
          {miktariGoster(urun.miktar)} {urun.birim} · {urun.kategori}
          {urun.tarihTahmini ? ' · tahmini tarih' : ''}
        </Text>
        {gecmisUyarisi && <Text style={styles.uyari}>{gecmisUyarisi}</Text>}
      </View>
      <View style={[styles.rozet, { backgroundColor: r.zemin }]}>
        <Text style={[styles.rozetYazi, { color: r.metin }]}>{kalanMetni(kalanGun)}</Text>
      </View>
    </Basilabilir>
  );
}

function Oneri({ metin }: { metin: string }) {
  return (
    <View style={styles.oneri}>
      <Ikon ad="koc" boyut={15} renk={renk.amberKoyu} />
      <Text style={styles.oneriYazi}>{metin}</Text>
    </View>
  );
}

function AyOzeti({ ozet }: { ozet: AylikOzet }) {
  const toplam = ozet.tuketilen + ozet.israf;
  return (
    <View style={styles.ayKutu}>
      <View style={styles.aySatir}>
        <Text style={styles.ayAdi}>{ayAdi(ozet.ay)}</Text>
        <Text style={styles.ayOran}>{yuzde(ozet.oran)} israf</Text>
      </View>
      <IlerlemeCubugu oran={toplam > 0 ? ozet.israf / toplam : 0} renk={renk.kirmizi} zemin={renk.naneKoyu} yukseklik={6} />
      <Text style={styles.kucuk}>
        Tüketilen {ozet.tuketilen} · İsraf {ozet.israf}
        {ozet.israfTutari !== null ? ` · Fiyatı bilinen israf ${ozet.israfTutari.toLocaleString('tr-TR')} TL` : ''}
      </Text>
    </View>
  );
}

export default function IsrafKocuEkrani() {
  const router = useRouter();
  const { veriler, yuklendi, alisverisRevizyonu } = useUygulama();
  const { aktifProfil } = useProfil();
  const alisverisAnahtari = aktifProfil.alisverisAnahtari;
  const [alisverisAdlari, setAlisverisAdlari] = useState<string[]>([]);

  useEffect(() => {
    let aktif = true;
    void alisverisAdlariniOku(alisverisAnahtari).then((adlar) => {
      if (aktif) setAlisverisAdlari(adlar);
    });
    return () => {
      aktif = false;
    };
  }, [alisverisAnahtari, alisverisRevizyonu]);

  const koc = useMemo(
    () =>
      israfKocuHesapla({
        urunler: veriler.urunler,
        gecmis: veriler.gecmis,
        satinAlmalar: veriler.satinAlmalar,
        alisverisAdlari,
      }),
    [veriler, alisverisAdlari]
  );

  const kisiselIcerikYok =
    koc.acilmayaKalan === 0 &&
    koc.urunUyarilari.length === 0 &&
    koc.kategoriIcgoruleri.length === 0 &&
    !koc.enSikNeden &&
    !koc.gecKalma &&
    !koc.aylikRapor;

  return (
    <Ekran
      ust={
        <View style={styles.ust}>
          <IkonButon
            ikon="geri"
            etiket="Geri dön"
            onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
          />
        </View>
      }>
      <Giris sira={0} style={styles.hero}>
        <View style={styles.heroIkon}>
          <Ikon ad="koc" boyut={30} renk={renk.amber} />
        </View>
        <Text style={styles.heroBaslik} accessibilityRole="header">
          İsraf Koçu
        </Text>
        <Text style={styles.heroAlt}>
          Kendi tüketim ve israf kayıtlarından çıkarılan, telefonunda hesaplanan öneriler.
        </Text>
        <View style={styles.heroRozet}>
          <Ikon ad="kilit" boyut={13} renk={renk.metinTers} />
          <Text style={styles.heroRozetYazi}>Çevrimdışı · Veriler cihazında kalır</Text>
        </View>
      </Giris>

      {!yuklendi ? (
        <BosDurum ikon="koc" baslik="Veriler yükleniyor…" />
      ) : (
        <>
          {koc.tarihiGecenler.length > 0 && (
            <Kart sira={1} baslik="Tarihi geçenler" ikon="uyari" ton="amber">
              <Text style={styles.metin}>{TARIHI_GECEN_NOTU}</Text>
              {koc.tarihiGecenler.map((o) => (
                <UrunSatiri key={o.urun.id} oge={o} />
              ))}
            </Kart>
          )}

          {/* Önce bunu tüket: geçmiş gerektirmez */}
          <Kart sira={1} baslik="Önce bunu tüket" ikon="kum" ton={koc.onceTuket.length > 0 ? 'amber' : 'nane'}>
            {koc.onceTuket.length === 0 ? (
              <Text style={styles.metin}>
                Önümüzdeki {KOC_ESIKLERI.onceTuketGun} gün içinde süresi dolacak ürünün yok.{koc.tarihiGecenler.length === 0 ? ' Harika!' : ''}
              </Text>
            ) : (
              koc.onceTuket.map((o) => <UrunSatiri key={o.urun.id} oge={o} />)
            )}
          </Kart>

          {koc.acilmayaKalan > 0 && (
            <Kart sira={2} baslik="Kişisel öneriler hazırlanıyor" ikon="kilit">
              <Text style={styles.metin}>
                Sana özel öneri için {koc.acilmayaKalan} tüketim veya israf kaydı daha gerekiyor. Ürünleri
                “Tüketildi” ya da “İsraf” olarak işaretledikçe öneriler açılır.
              </Text>
              <IlerlemeCubugu oran={koc.toplamKayit / KOC_ESIKLERI.minToplamKayit} renk={renk.taze} yukseklik={10} />
              <Text style={styles.kucuk}>
                {koc.toplamKayit} / {KOC_ESIKLERI.minToplamKayit} kayıt
              </Text>
            </Kart>
          )}

          {koc.alisverisUyarilari.length > 0 && (
            <Kart sira={3} baslik="Alışveriş listende dikkat" ikon="sepet" ton="amber">
              {koc.alisverisUyarilari.map((u) => (
                <View key={u.anahtar} style={styles.satirDikey}>
                  <Text style={styles.urunAdi}>{u.ad}</Text>
                  <Text style={styles.metin}>{u.gerekce}</Text>
                  <Oneri metin={u.oneri} />
                </View>
              ))}
              <Buton baslik="Alışveriş listesine git" ikon="sepet" kucuk onPress={() => router.dismissTo('/alisveris')} />
            </Kart>
          )}

          {koc.urunUyarilari.length > 0 && (
            <Kart sira={4} baslik="Tekrarlayan israf" ikon="geriDonusum">
              {koc.urunUyarilari.slice(0, 5).map((u) => (
                <View key={u.anahtar} style={styles.satirDikey}>
                  <Text style={styles.urunAdi}>{u.ad}</Text>
                  <Text style={styles.metin}>{u.gerekce}</Text>
                  <Oneri metin={u.oneri} />
                </View>
              ))}
            </Kart>
          )}

          {koc.gecKalma && (
            <Kart sira={5} baslik="Geç fark etme" ikon="saat">
              <Text style={styles.metin}>
                Son {koc.gecKalma.incelenen} israfın {koc.gecKalma.sktSonrasi} tanesi son tüketim tarihinden sonra
                kaydedildi.
              </Text>
              <Oneri metin={koc.gecKalma.oneri} />
            </Kart>
          )}

          {(koc.kategoriIcgoruleri.length > 0 || koc.enSikNeden) && (
            <Kart sira={6} baslik="Kategoriler ve nedenler" ikon="istatistik">
              {koc.kategoriIcgoruleri.slice(0, 3).map((k) => (
                <View key={k.kategori} style={styles.kategori}>
                  <View style={styles.aySatir}>
                    <Text style={styles.metinKalin}>{k.kategori}</Text>
                    <Text style={styles.kucuk}>
                      {k.israf}/{k.toplam} israf · {yuzde(k.oran)}
                    </Text>
                  </View>
                  <IlerlemeCubugu oran={k.oran} renk={renk.kirmizi} yukseklik={6} />
                </View>
              ))}
              {koc.enSikNeden && (
                <Text style={styles.metin}>
                  En sık israf nedenin: <Text style={styles.metinKalin}>{koc.enSikNeden.etiket}</Text> (
                  {koc.enSikNeden.adet} kez)
                </Text>
              )}
            </Kart>
          )}

          {koc.aylikRapor && (
            <Kart sira={7} baslik="Aylık rapor" ikon="takvim">
              <AyOzeti ozet={koc.aylikRapor.buAy} />
              {koc.aylikRapor.oncekiAy && <AyOzeti ozet={koc.aylikRapor.oncekiAy} />}
              {koc.aylikRapor.enCokAtilanlar.length > 0 && (
                <Text style={styles.metin}>
                  Bu ay en çok atılan: {koc.aylikRapor.enCokAtilanlar.map((a) => `${a.ad} (${a.adet})`).join(', ')}
                </Text>
              )}
            </Kart>
          )}

          {kisiselIcerikYok && (
            <Kart sira={8} baslik="Her şey yolunda" ikon="onayDaire" ton="nane">
              <Text style={styles.metin}>Kayıtlarında tekrarlayan bir israf örüntüsü görünmüyor. Böyle devam!</Text>
            </Kart>
          )}

          <Text style={styles.dipnot}>
            Koç yalnızca bu telefonda kaydettiğin verileri sayar; tahmin modeli veya dış veri kullanmaz. Aynı ürünü
            farklı adlarla kaydetmek sonuçları etkiler. Ürüne özel uyarı için en az {KOC_ESIKLERI.minUrunKaydi} kayıt
            gerekir.
          </Text>
        </>
      )}
    </Ekran>
  );
}

const styles = StyleSheet.create({
  esnek: { flex: 1 },
  ust: { paddingHorizontal: bosluk.md, paddingVertical: bosluk.xs },
  hero: { backgroundColor: renk.orman, borderRadius: kose.xl, padding: bosluk.xl, gap: bosluk.xs, ...golge.belirgin },
  heroIkon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: renk.ormanAcik,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: bosluk.xs,
  },
  heroBaslik: { ...yazi.baslik1, color: renk.metinTers },
  heroAlt: { ...yazi.govde, color: renk.metinTersIkincil },
  heroRozet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(247, 246, 240, 0.12)',
    borderRadius: kose.tam,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: bosluk.xs,
  },
  heroRozetYazi: { fontSize: 12, fontWeight: '600', color: renk.metinTers },
  kart: { borderRadius: kose.lg, padding: bosluk.md, gap: bosluk.sm },
  kartUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  kartIkon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  kartBaslik: { ...yazi.baslik3, color: renk.metin, flex: 1 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    backgroundColor: renk.beyaz,
    borderRadius: kose.md,
    padding: bosluk.sm,
  },
  satirDikey: { backgroundColor: renk.krem, borderRadius: kose.md, padding: bosluk.sm, gap: 4 },
  urunAdi: { fontSize: 15, fontWeight: '700', color: renk.metin },
  rozet: { borderRadius: kose.tam, paddingHorizontal: 10, paddingVertical: 5 },
  rozetYazi: { fontSize: 12, fontWeight: '700' },
  metin: { fontSize: 14, color: renk.metin, lineHeight: 20 },
  metinKalin: { fontSize: 14, color: renk.metin, fontWeight: '700' },
  kucuk: { fontSize: 12, color: renk.metinIkincil },
  uyari: { fontSize: 12, color: renk.amberKoyu, lineHeight: 17, marginTop: 2 },
  oneri: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginTop: 2 },
  oneriYazi: { flex: 1, fontSize: 13, color: renk.orman, fontWeight: '700', lineHeight: 18 },
  kategori: { gap: 6 },
  ayKutu: { backgroundColor: renk.nane, borderRadius: kose.md, padding: bosluk.sm, gap: 6 },
  aySatir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: bosluk.xs },
  ayAdi: { fontSize: 14, fontWeight: '800', color: renk.metin, textTransform: 'capitalize' },
  ayOran: { fontSize: 13, fontWeight: '700', color: renk.kirmiziKoyu },
  dipnot: { color: renk.metinSoluk, lineHeight: 17, fontSize: 11, marginTop: bosluk.xs },
});
