import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import { israfKocuHesapla, KOC_ESIKLERI, type AylikOzet } from '@/utils/israf-kocu';
import { miktariGoster } from '@/utils/urun-veri-modeli';
import { useRouter } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

function Kart({ baslik, children, vurgu }: { baslik: string; children: ReactNode; vurgu?: boolean }) {
  return (
    <View style={[styles.kart, vurgu && styles.kartVurgu]} accessible accessibilityLabel={baslik}>
      <Text style={styles.kartBaslik}>{baslik}</Text>
      {children}
    </View>
  );
}

function AyOzeti({ ozet }: { ozet: AylikOzet }) {
  return (
    <View style={styles.ayKutu}>
      <Text style={styles.ayAdi}>{ayAdi(ozet.ay)}</Text>
      <Text style={styles.metin}>Tüketilen: {ozet.tuketilen} · İsraf: {ozet.israf}</Text>
      <Text style={styles.metin}>İsraf oranı: {yuzde(ozet.oran)}</Text>
      {ozet.israfTutari !== null && (
        <Text style={styles.metin}>Fiyatı bilinen israf: {ozet.israfTutari.toLocaleString('tr-TR')} TL</Text>
      )}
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
    <SafeAreaView style={styles.sayfa} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <TouchableOpacity
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
          style={styles.geri}
          accessibilityRole="button">
          <Text style={styles.geriYazi}>‹ Ana Sayfaya Dön</Text>
        </TouchableOpacity>

        <Text style={styles.baslik} accessibilityRole="header">İsraf Koçu</Text>
        <Text style={styles.altBaslik}>
          Kendi tüketim ve israf kayıtlarından çıkarılan, telefonunda hesaplanan öneriler.
        </Text>

        {!yuklendi ? (
          <Text style={styles.metin}>Veriler yükleniyor…</Text>
        ) : (
          <>
            {/* Önce bunu tüket: geçmiş gerektirmez */}
            <Kart baslik="🍽️ Önce bunu tüket" vurgu={koc.onceTuket.length > 0}>
              {koc.onceTuket.length === 0 ? (
                <Text style={styles.metin}>
                  Önümüzdeki {KOC_ESIKLERI.onceTuketGun} gün içinde süresi dolan ürünün yok. 👏
                </Text>
              ) : (
                koc.onceTuket.map((o) => (
                  <TouchableOpacity
                    key={o.urun.id}
                    style={styles.satir}
                    onPress={() => router.push(`/urun/${o.urun.id}`)}
                    accessibilityRole="button">
                    <View style={styles.satirUst}>
                      <Text style={styles.urunAdi}>{o.urun.ad}</Text>
                      <Text style={[styles.rozet, o.kalanGun < 0 ? styles.rozetKirmizi : styles.rozetTuruncu]}>
                        {kalanMetni(o.kalanGun)}
                      </Text>
                    </View>
                    <Text style={styles.kucuk}>
                      {miktariGoster(o.urun.miktar)} {o.urun.birim} · {o.urun.kategori}
                    </Text>
                    {o.gecmisUyarisi && <Text style={styles.uyari}>⚠️ {o.gecmisUyarisi}</Text>}
                  </TouchableOpacity>
                ))
              )}
            </Kart>

            {koc.acilmayaKalan > 0 && (
              <Kart baslik="🔒 Kişisel öneriler hazırlanıyor">
                <Text style={styles.metin}>
                  Koçun sana özel öneri verebilmesi için {koc.acilmayaKalan} tüketim veya israf kaydı daha
                  gerekiyor. Ürünleri "Tüketildi" ya da "İsraf" olarak işaretledikçe öneriler açılır.
                </Text>
                <View style={styles.ilerlemeArka}>
                  <View
                    style={[
                      styles.ilerleme,
                      { width: `${Math.min(100, (koc.toplamKayit / KOC_ESIKLERI.minToplamKayit) * 100)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.kucuk}>
                  {koc.toplamKayit} / {KOC_ESIKLERI.minToplamKayit} kayıt
                </Text>
              </Kart>
            )}

            {koc.alisverisUyarilari.length > 0 && (
              <Kart baslik="🛒 Alışveriş listende dikkat" vurgu>
                {koc.alisverisUyarilari.map((u) => (
                  <View key={u.anahtar} style={styles.satir}>
                    <Text style={styles.urunAdi}>{u.ad}</Text>
                    <Text style={styles.metin}>{u.gerekce}</Text>
                    <Text style={styles.oneri}>💡 {u.oneri}</Text>
                  </View>
                ))}
                <TouchableOpacity style={styles.buton} onPress={() => router.push('/alisveris')}>
                  <Text style={styles.butonYazi}>Alışveriş Listesine Git ›</Text>
                </TouchableOpacity>
              </Kart>
            )}

            {koc.urunUyarilari.length > 0 && (
              <Kart baslik="🔁 Tekrarlayan israf">
                {koc.urunUyarilari.slice(0, 5).map((u) => (
                  <View key={u.anahtar} style={styles.satir}>
                    <Text style={styles.urunAdi}>{u.ad}</Text>
                    <Text style={styles.metin}>{u.gerekce}</Text>
                    <Text style={styles.oneri}>💡 {u.oneri}</Text>
                  </View>
                ))}
              </Kart>
            )}

            {koc.gecKalma && (
              <Kart baslik="⏰ Geç fark etme">
                <Text style={styles.metin}>
                  Son {koc.gecKalma.incelenen} israfın {koc.gecKalma.sktSonrasi} tanesi son tüketim
                  tarihinden sonra kaydedildi.
                </Text>
                <Text style={styles.oneri}>💡 {koc.gecKalma.oneri}</Text>
              </Kart>
            )}

            {(koc.kategoriIcgoruleri.length > 0 || koc.enSikNeden) && (
              <Kart baslik="📂 Kategoriler ve nedenler">
                {koc.kategoriIcgoruleri.slice(0, 3).map((k) => (
                  <Text key={k.kategori} style={styles.metin}>
                    {k.kategori}: {k.toplam} kaydın {k.israf} tanesi israf ({yuzde(k.oran)})
                  </Text>
                ))}
                {koc.enSikNeden && (
                  <Text style={styles.metin}>
                    En sık israf nedenin: {koc.enSikNeden.etiket} ({koc.enSikNeden.adet} kez)
                  </Text>
                )}
              </Kart>
            )}

            {koc.aylikRapor && (
              <Kart baslik="📅 Aylık rapor">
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
              <Kart baslik="✅ Her şey yolunda">
                <Text style={styles.metin}>
                  Kayıtlarında tekrarlayan bir israf örüntüsü görünmüyor. Böyle devam!
                </Text>
              </Kart>
            )}

            <Text style={styles.dipnot}>
              Koç yalnızca bu telefonda kaydettiğin verileri sayar; tahmin modeli veya dış veri kullanmaz.
              Aynı ürünü farklı adlarla kaydetmek sonuçları etkiler. Ürüne özel uyarı için en az{' '}
              {KOC_ESIKLERI.minUrunKaydi} kayıt gerekir.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: '#F5FAF5' },
  icerik: { padding: 16, paddingBottom: 45, gap: 12 },
  geri: { paddingVertical: 8, alignSelf: 'flex-start' },
  geriYazi: { color: '#20693B', fontWeight: '700', fontSize: 15 },
  baslik: { fontSize: 25, fontWeight: '800', color: '#193E2A' },
  altBaslik: { fontSize: 14, color: '#576860', lineHeight: 20 },
  kart: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#DAE7DF', padding: 15, gap: 9 },
  kartVurgu: { borderColor: '#F4D1A2', backgroundColor: '#FFFBF4' },
  kartBaslik: { fontSize: 17, fontWeight: '800', color: '#253C2A' },
  satir: { backgroundColor: '#F3F7F3', borderRadius: 10, padding: 11, gap: 4 },
  satirUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  urunAdi: { fontSize: 16, fontWeight: '800', color: '#253C2A', flexShrink: 1 },
  rozet: { fontSize: 12, fontWeight: '700', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, overflow: 'hidden' },
  rozetKirmizi: { backgroundColor: '#FDE0DD', color: '#B42318' },
  rozetTuruncu: { backgroundColor: '#FFE5BC', color: '#A56112' },
  metin: { fontSize: 14, color: '#3F4D45', lineHeight: 20 },
  kucuk: { fontSize: 12, color: '#627069' },
  uyari: { fontSize: 13, color: '#A56112', lineHeight: 18 },
  oneri: { fontSize: 13, color: '#165232', fontWeight: '700', lineHeight: 19 },
  ilerlemeArka: { height: 8, borderRadius: 4, backgroundColor: '#E0E9E1', overflow: 'hidden' },
  ilerleme: { height: 8, backgroundColor: '#247A43' },
  ayKutu: { backgroundColor: '#F3F7F3', borderRadius: 10, padding: 11, gap: 2 },
  ayAdi: { fontSize: 14, fontWeight: '800', color: '#2C4836' },
  buton: { backgroundColor: '#247A43', borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  butonYazi: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  dipnot: { color: '#718077', lineHeight: 18, fontSize: 11, marginTop: 8 },
});
