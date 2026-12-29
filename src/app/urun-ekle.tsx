// Ürün ekleme ve düzenleme ekranı. İş mantığı useIsrafetmeController içinde kalır;
// bu ekran yalnızca form arayüzünü sağlar. ?duzenle=<id> verilirse düzenleme modunda açılır.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BarkodOkuyucu } from '@/components/barkod-okuyucu';
import { gecmisTarihiOnayla, hizliTuketimiHatirlat, TarihBilinmiyor } from '@/components/tarih-bilinmiyor';
import { UrunOnerileri } from '@/components/urun-onerileri';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import { Basilabilir, BosDurum, Buton, Cip, CipSirasi, Giris, GirdiAlani, IkonButon, type GirdiReferansi } from '@/tasarim/bilesenler';
import { Ikon, KATEGORI_IKONLARI } from '@/tasarim/ikon';
import { bosluk, kose, renk, tazelikRenkleri, tazelikTuru, yazi } from '@/tasarim/tema';
import { gunSonrasi, HIZLI_TARIHLER, miktarAdimla, tarihMaskesi, tarihOnizleme } from '@/utils/form-yardimcilari';
import { dolapIkonAdi } from '@/utils/profil-modeli';
import { BIRIMLER, KATEGORILER, kalanGun, miktariDuzenle, tarihiDuzenle } from '@/utils/urun-veri-modeli';

export default function UrunEkleEkrani() {
  const router = useRouter();
  const { duzenle, barkod } = useLocalSearchParams<{ duzenle?: string; barkod?: string }>();
  const c = useIsrafetmeController();
  const duzenlemeModu = typeof duzenle === 'string' && duzenle !== '';
  const duzenlenecek = duzenlemeModu ? c.urunler.find((u) => u.id === duzenle) ?? null : null;

  // Düzenleme modunda mevcut ürün bilgilerini forma bir kez yükle.
  const yuklenenId = useRef<string | null>(null);
  useEffect(() => {
    if (duzenlenecek && yuklenenId.current !== duzenlenecek.id) {
      yuklenenId.current = duzenlenecek.id;
      c.duzenlemeyiBaslat(duzenlenecek);
    }
  }, [duzenlenecek, c]);

  // Ana sayfadaki "Barkod okut" kısayolu: okuyucuyu ekran açılır açılmaz göster.
  const barkodAcildi = useRef(false);
  useEffect(() => {
    if (barkod === '1' && !duzenlemeModu && !barkodAcildi.current) {
      barkodAcildi.current = true;
      c.setBarkodAcik(true);
    }
  }, [barkod, duzenlemeModu, c]);

  const f = duzenlemeModu
    ? {
        ad: c.duzenlemeAdi,
        setAd: c.setDuzenlemeAdi,
        tarih: c.duzenlemeTarihi,
        setTarih: c.setDuzenlemeTarihi,
        tahmini: c.duzenlemeTahmini,
        setBilinmiyor: c.duzenlemeTarihiBilinmiyor,
        kategori: c.duzenlemeKategorisi,
        setKategori: c.setDuzenlemeKategorisi,
        miktar: c.duzenlemeMiktari,
        setMiktar: c.setDuzenlemeMiktari,
        birim: c.duzenlemeBirimi,
        setBirim: c.setDuzenlemeBirimi,
      }
    : {
        ad: c.urunAdi,
        setAd: c.setUrunAdi,
        tarih: c.tarih,
        setTarih: c.setTarih,
        tahmini: c.tarihTahmini,
        setBilinmiyor: c.tarihBilinmiyor,
        kategori: c.kategori,
        setKategori: c.setKategori,
        miktar: c.miktar,
        setMiktar: c.setMiktar,
        birim: c.birim,
        setBirim: c.setBirim,
      };

  const [denendi, setDenendi] = useState(false);
  const [basarili, setBasarili] = useState(false);
  const tarihAlani = useRef<GirdiReferansi>(null);

  const isoTarih = tarihiDuzenle(f.tarih);
  const gun = isoTarih ? kalanGun(isoTarih) : null;
  const tarihTamam = f.tarih.replace(/\D/g, '').length === 8;
  const hataGoster = denendi && !basarili;
  const adHatasi = hataGoster && f.ad.trim() === '' ? 'Ürün adını yaz.' : undefined;
  const tarihHatasi =
    !basarili && (denendi || tarihTamam) && isoTarih === null ? 'Geçerli bir tarih gir. Örnek: 25.10.2026' : undefined;
  const miktarHatasi =
    hataGoster && miktariDuzenle(f.miktar) === null ? 'Miktar 2 veya 2,5 gibi olmalı.' : undefined;

  const kaydet = () => {
    const tamam = duzenlemeModu ? c.duzenlemeyiKaydet() : c.urunEkle();
    if (!tamam) return;
    setBasarili(true);
    setTimeout(() => {
      if (router.canGoBack()) router.back();
      else router.replace('/stok');
      if (!duzenlemeModu && isoTarih !== null) hizliTuketimiHatirlat(isoTarih, f.tahmini);
    }, 950);
  };

  const kaydetmeyiDene = () => {
    setDenendi(true);
    if (f.ad.trim() === '' || isoTarih === null || miktariDuzenle(f.miktar) === null) return;
    // Yeni eklemede geçmiş tarih çoğunlukla yazım hatasıdır; düzenlemede sorulmaz.
    if (duzenlemeModu) kaydet();
    else gecmisTarihiOnayla(isoTarih, kaydet, () => tarihAlani.current?.focus());
  };

  const kapat = () => {
    if (duzenlemeModu) c.duzenlemeyiIptal();
    if (router.canGoBack()) router.back();
    else router.replace('/stok');
  };

  if (duzenlemeModu && c.yuklendi && !duzenlenecek && !basarili) {
    return (
      <SafeAreaView style={styles.sayfa}>
        <BosDurum
          ikon="ara"
          baslik="Ürün bulunamadı"
          aciklama="Bu ürün silinmiş ya da stoktan çıkmış olabilir."
          eylem={{ etiket: 'Geri dön', onPress: kapat }}
        />
      </SafeAreaView>
    );
  }

  const durumRengi = tazelikRenkleri[tazelikTuru(gun)];

  return (
    <SafeAreaView style={styles.sayfa} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.ust}>
        <IkonButon ikon="kapat" etiket="Kapat" onPress={kapat} zemin={renk.beyaz} />
        <Text style={styles.ustBaslik} accessibilityRole="header">
          {duzenlemeModu ? 'Ürünü düzenle' : 'Yeni ürün'}
        </Text>
        <View style={{ width: 48 }} />
      </View>

      <KeyboardAvoidingView style={styles.esnek} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.esnek}
          contentContainerStyle={styles.icerik}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}>
          {/* Ürün adı + barkod */}
          <Giris sira={0} style={styles.bolum}>
            <Text style={styles.soru}>Ne ekliyorsun?</Text>
            <GirdiAlani
              placeholder="Örn: Süt"
              value={f.ad}
              onChangeText={f.setAd}
              hata={adHatasi}
              maxLength={80}
              autoCapitalize="sentences"
              returnKeyType="next"
              accessibilityLabel="Ürün adı"
              sag={
                !duzenlemeModu ? (
                  <Basilabilir
                    onPress={() => c.setBarkodAcik(true)}
                    disabled={c.barkodAraniyor}
                    style={styles.barkodButon}
                    accessibilityLabel="Barkod okutarak ürün adını bul">
                    <Ikon ad="barkod" boyut={18} renk={renk.orman} />
                    <Text style={styles.barkodYazi}>{c.barkodAraniyor ? 'Aranıyor…' : 'Barkod'}</Text>
                  </Basilabilir>
                ) : null
              }
            />
            <UrunOnerileri
              yazilan={f.ad === duzenlenecek?.ad ? '' : f.ad}
              onSec={(urun) => {
                f.setAd(urun.ad);
                f.setKategori(urun.kategori);
                // Kullanıcının girdiği miktarın birimini bozma; yalnızca boş formda öner.
                if (!duzenlemeModu && f.miktar === '1') f.setBirim(urun.birim);
              }}
            />
            {!duzenlemeModu && c.sonOkunanBarkod !== '' && (
              <Text style={styles.ipucu}>Son okunan barkod: {c.sonOkunanBarkod}</Text>
            )}
          </Giris>

          {/* Son tüketim tarihi */}
          <Giris sira={1} style={styles.bolum}>
            <Text style={styles.soru}>Son tüketim tarihi</Text>
            <GirdiAlani
              ref={tarihAlani}
              ikon="takvim"
              placeholder="GG.AA.YYYY"
              value={f.tarih}
              onChangeText={(t) => f.setTarih(tarihMaskesi(t))}
              keyboardType="number-pad"
              maxLength={10}
              hata={tarihHatasi}
              accessibilityLabel="Son tüketim tarihi, gün ay yıl"
            />
            <CipSirasi style={styles.tamGenislikCip}>
              {HIZLI_TARIHLER.map((h) => {
                const deger = gunSonrasi(h.gun);
                return (
                  <Cip key={h.etiket} etiket={h.etiket} secili={!f.tahmini && f.tarih === deger} onPress={() => f.setTarih(deger)} />
                );
              })}
            </CipSirasi>
            <TarihBilinmiyor secili={f.tahmini} kategori={f.kategori} onDegis={f.setBilinmiyor} />
            {isoTarih && (
              <Animated.View
                key={isoTarih}
                entering={FadeIn.duration(250)}
                style={[styles.onizleme, { backgroundColor: durumRengi.zemin }]}>
                <Ikon ad="saat" boyut={16} renk={durumRengi.metin} />
                <Text style={[styles.onizlemeYazi, { color: durumRengi.metin }]}>
                  {f.tahmini ? 'Tahmini · ' : ''}
                  {tarihOnizleme(isoTarih, gun)}
                </Text>
              </Animated.View>
            )}
          </Giris>

          {/* Dolap (birden fazla dolap varsa) */}
          {c.dolaplar.length > 1 && (
            <Giris sira={2} style={styles.bolum}>
              <Text style={styles.soru}>Hangi dolaba?</Text>
              <CipSirasi>
                {c.dolaplar.map((d) => {
                  const seciliDolap = duzenlemeModu ? c.duzenlemeDolapId : c.eklenecekDolapId;
                  return (
                    <Cip
                      key={d.id}
                      etiket={d.ad}
                      ikon={dolapIkonAdi(d.tur)}
                      secili={seciliDolap === d.id}
                      onPress={() => (duzenlemeModu ? c.setDuzenlemeDolapId(d.id) : c.setSecilenDolapId(d.id))}
                    />
                  );
                })}
              </CipSirasi>
            </Giris>
          )}

          {/* Kategori */}
          <Giris sira={2} style={styles.bolum}>
            <Text style={styles.soru}>Kategori</Text>
            <View style={styles.kategoriIzgara}>
              {KATEGORILER.map((k) => {
                const secili = f.kategori === k;
                return (
                  <Basilabilir
                    key={k}
                    onPress={() => f.setKategori(k)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: secili }}
                    accessibilityLabel={k}
                    olcek={0.98}
                    style={[styles.kategoriKutu, secili && styles.kategoriSecili]}>
                    <Ikon ad={KATEGORI_IKONLARI[k]} boyut={24} renk={secili ? renk.metinTers : renk.orman} />
                    <Text style={[styles.kategoriYazi, secili && styles.kategoriYaziSecili]} numberOfLines={2}>
                      {k}
                    </Text>
                  </Basilabilir>
                );
              })}
            </View>
          </Giris>

          {/* Miktar ve birim */}
          <Giris sira={3} style={styles.bolum}>
            <Text style={styles.soru}>Miktar</Text>
            <View style={styles.miktarSatiri}>
              <IkonButon
                ikon="eksi"
                etiket="Miktarı azalt"
                onPress={() => f.setMiktar(miktarAdimla(f.miktar, f.birim, -1))}
                zemin={renk.nane}
                boyut={54}
              />
              <GirdiAlani
                value={f.miktar}
                onChangeText={f.setMiktar}
                keyboardType="decimal-pad"
                placeholder="1"
                accessibilityLabel="Miktar"
                style={styles.esnek}
                selectTextOnFocus
                textAlign="center"
              />
              <IkonButon
                ikon="ekle"
                etiket="Miktarı artır"
                onPress={() => f.setMiktar(miktarAdimla(f.miktar, f.birim, 1))}
                zemin={renk.nane}
                boyut={54}
              />
            </View>
            {miktarHatasi && <Text style={styles.hata}>{miktarHatasi}</Text>}
            <View style={styles.segment} accessibilityRole="radiogroup">
              {BIRIMLER.map((b) => {
                const secili = f.birim === b;
                return (
                  <Basilabilir
                    key={b}
                    onPress={() => f.setBirim(b)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: secili }}
                    accessibilityLabel={`Birim ${b}`}
                    style={[styles.segmentParca, secili && styles.segmentSecili]}>
                    <Text style={[styles.segmentYazi, secili && styles.segmentYaziSecili]}>{b}</Text>
                  </Basilabilir>
                );
              })}
            </View>
          </Giris>

          {/* İsteğe bağlı satın alma kaydı (yalnızca yeni ürün) */}
          {!duzenlemeModu && (
            <Giris sira={4} style={[styles.bolum, styles.satinAlma]}>
              <View style={styles.satinAlmaUst}>
                <View style={styles.satinAlmaIkon}>
                  <Ikon ad="fis" boyut={20} renk={renk.orman} />
                </View>
                <View style={styles.esnek}>
                  <Text style={styles.satinAlmaBaslik}>Satın alma kaydı</Text>
                  <Text style={styles.ipucu}>Bu ürünü satın aldıysan alışveriş geçmişine ekle.</Text>
                </View>
                <Switch
                  value={c.satinAlindi}
                  onValueChange={c.setSatinAlindi}
                  trackColor={{ false: renk.cizgi, true: renk.taze }}
                  thumbColor={c.satinAlindi ? renk.orman : renk.beyaz}
                  accessibilityLabel="Bu ürünü satın aldım, alışveriş kaydı oluştur"
                />
              </View>
              {c.satinAlindi && (
                <Animated.View entering={FadeInDown.duration(260)} style={styles.satinAlmaAlanlar}>
                  <GirdiAlani
                    etiket="Satın alma tarihi"
                    ikon="takvim"
                    placeholder="GG.AA.YYYY"
                    value={c.satinAlmaTarihi}
                    onChangeText={(t) => c.setSatinAlmaTarihi(tarihMaskesi(t))}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                  <GirdiAlani
                    etiket="Toplam fiyat (TL, isteğe bağlı)"
                    placeholder="Örn: 49,90"
                    value={c.satinAlmaFiyati}
                    onChangeText={c.setSatinAlmaFiyati}
                    keyboardType="decimal-pad"
                    ipucu="Ad, miktar ve birim yukarıdaki formdan alınır."
                  />
                </Animated.View>
              )}
            </Giris>
          )}
        </ScrollView>

        <View style={styles.alt}>
          <Buton
            baslik={!c.yuklendi ? 'Veriler yükleniyor…' : duzenlemeModu ? 'Değişiklikleri kaydet' : 'Dolaba ekle'}
            ikon={duzenlemeModu ? 'onay' : 'ekle'}
            onPress={kaydetmeyiDene}
            disabled={!c.yuklendi || basarili}
          />
        </View>
      </KeyboardAvoidingView>

      {!duzenlemeModu && (
        <BarkodOkuyucu
          visible={c.barkodAcik}
          onClose={() => c.setBarkodAcik(false)}
          onScanned={(barkod) => {
            void c.barkodIsle(barkod);
          }}
        />
      )}

      {basarili && (
        <Animated.View entering={FadeIn.duration(180)} style={styles.basariOrtu} pointerEvents="none">
          <Animated.View entering={FadeIn.duration(220)} style={styles.basariDaire}>
            <Ikon ad="onay" boyut={48} renk={renk.metinTers} />
          </Animated.View>
          <Animated.Text entering={FadeInDown.delay(150)} style={styles.basariYazi} accessibilityLiveRegion="assertive">
            {duzenlemeModu ? 'Kaydedildi' : 'Dolaba eklendi'}
          </Animated.Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.krem },
  esnek: { flex: 1 },
  ust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: bosluk.md,
    paddingVertical: bosluk.xs,
  },
  ustBaslik: { ...yazi.baslik3, color: renk.metin },
  icerik: { paddingHorizontal: bosluk.sayfa, paddingTop: bosluk.xs, paddingBottom: bosluk.xxl, gap: bosluk.xl },
  bolum: { gap: bosluk.sm },
  soru: { ...yazi.baslik2, color: renk.metin },
  ipucu: { fontSize: 12, color: renk.metinIkincil, lineHeight: 17 },
  hata: { fontSize: 13, color: renk.kirmiziKoyu, fontWeight: '600' },
  barkodButon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: renk.nane,
    borderRadius: kose.tam,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  barkodYazi: { color: renk.orman, fontWeight: '700', fontSize: 13 },
  tamGenislikCip: { paddingHorizontal: 0 },
  onizleme: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: kose.md,
  },
  onizlemeYazi: { fontSize: 13, fontWeight: '700', flex: 1 },
  kategoriIzgara: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.xs },
  kategoriKutu: {
    width: '31.8%',
    flexGrow: 1,
    minHeight: 84,
    borderRadius: kose.md,
    backgroundColor: renk.beyaz,
    borderWidth: 1,
    borderColor: renk.cizgi,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 6,
  },
  kategoriSecili: { backgroundColor: renk.orman, borderColor: renk.orman },
  kategoriYazi: { fontSize: 12, fontWeight: '600', color: renk.metin, textAlign: 'center' },
  kategoriYaziSecili: { color: renk.metinTers },
  miktarSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  segment: {
    flexDirection: 'row',
    backgroundColor: renk.yuzeyIkincil,
    borderRadius: kose.md,
    padding: 4,
    gap: 4,
  },
  segmentParca: { flex: 1, minHeight: 42, borderRadius: kose.sm, alignItems: 'center', justifyContent: 'center' },
  segmentSecili: { backgroundColor: renk.beyaz },
  segmentYazi: { fontSize: 14, fontWeight: '600', color: renk.metinIkincil },
  segmentYaziSecili: { color: renk.orman, fontWeight: '800' },
  satinAlma: { backgroundColor: renk.beyaz, borderRadius: kose.lg, padding: bosluk.md },
  satinAlmaUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  satinAlmaIkon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  satinAlmaBaslik: { fontSize: 15, fontWeight: '700', color: renk.metin },
  satinAlmaAlanlar: { gap: bosluk.sm, marginTop: bosluk.xs },
  alt: {
    paddingHorizontal: bosluk.sayfa,
    paddingTop: bosluk.sm,
    paddingBottom: bosluk.sm,
    backgroundColor: renk.krem,
    borderTopWidth: 1,
    borderTopColor: renk.cizgiYumusak,
  },
  basariOrtu: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(247, 246, 240, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: bosluk.md,
  },
  basariDaire: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: renk.orman,
    alignItems: 'center',
    justifyContent: 'center',
  },
  basariYazi: { ...yazi.baslik2, color: renk.orman },
});
