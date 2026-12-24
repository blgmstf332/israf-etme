import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, LinearTransition } from 'react-native-reanimated';

import type { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import {
  Basilabilir,
  BosDurum,
  Buton,
  Cip,
  CipSirasi,
  Giris,
  GirdiAlani,
  IkonButon,
  ParcaliCubuk,
  SayfaBasligi,
  Sayac,
} from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import { islemTarihiniGoster, ISRAF_NEDENLERI, miktariGoster, tarihiGoster } from '@/utils/urun-veri-modeli';

type Controller = ReturnType<typeof useIsrafetmeController>;

type Secim = {
  // Seçili kayıtların kimlikleri. Boş değilse seçim modu açıktır.
  seciliIdler: string[];
  degistir: (kayitId: string) => void;
  birak: () => void;
};

// Seçim modunda sayfanın üstünde sabit duran çubuk.
export function SecimCubugu({ c, secim }: { c: Controller; secim: Secim & { tumunuSec: () => void } }) {
  const sayi = secim.seciliIdler.length;
  return (
    <Animated.View entering={FadeInUp.duration(180)} style={styles.secimCubugu}>
      <IkonButon ikon="kapat" etiket="Seçimi bırak" onPress={secim.birak} />
      <Text style={styles.secimSayisi} accessibilityLiveRegion="polite" numberOfLines={1}>
        {sayi} seçildi
      </Text>
      {sayi < c.filtrelenmisGecmis.length && (
        <Buton tur="hayalet" kucuk baslik="Tümünü seç" onPress={secim.tumunuSec} />
      )}
      <IkonButon
        ikon="sil"
        etiket={`Seçilen ${sayi} kaydı sil`}
        zemin={renk.kirmiziZemin}
        ikonRengi={renk.kirmiziKoyu}
        onPress={() => c.gecmisKayitlariniSil(secim.seciliIdler, sayi === 1 ? 'Kaydı sil' : 'Seçilen kayıtları sil')}
      />
    </Animated.View>
  );
}

export function GecmisIcerik({ c, secim }: { c: Controller; secim: Secim }) {
  const router = useRouter();
  const secimModu = secim.seciliIdler.length > 0;
  const [sekme, setSekme] = useState<'islemler' | 'satinAlmalar'>('islemler');
  const {
    gecmis,
    gecmisArama,
    setGecmisArama,
    gecmisFiltresi,
    setGecmisFiltresi,
    gecmisTarihFiltresi,
    setGecmisTarihFiltresi,
    filtrelenmisGecmis,
    sonIslemler,
    tumGecmisiGoster,
    setTumGecmisiGoster,
    gecmisiCsvPaylas,
    satinAlmalar,
    tuketilenSayisi,
    israfSayisi,
    gecmisKaydiSil,
    gecmisiTemizle,
  } = c;
  const filtreVar = filtrelenmisGecmis.length !== gecmis.length;

  return (
    <>
      <SayfaBasligi
        ustBaslik="Kayıtlar"
        baslik="Geçmiş"
        sag={
          <IkonButon
            ikon="paylas"
            etiket="Geçmişi CSV olarak paylaş"
            onPress={() => {
              void gecmisiCsvPaylas();
            }}
          />
        }
      />

      {/* Özet: tüketilen ve israf edilen */}
      <Giris sira={1} style={styles.ozet}>
        <View style={styles.ozetSatir}>
          <View style={[styles.ozetKutu, { backgroundColor: renk.nane }]}>
            <Ikon ad="onayDaire" boyut={20} renk={renk.orman} />
            <Sayac deger={tuketilenSayisi} style={[styles.ozetSayi, { color: renk.orman }]} />
            <Text style={styles.ozetEtiket}>Tüketildi</Text>
          </View>
          <View style={[styles.ozetKutu, { backgroundColor: renk.kirmiziZemin }]}>
            <Ikon ad="geriDonusum" boyut={20} renk={renk.kirmiziKoyu} />
            <Sayac deger={israfSayisi} style={[styles.ozetSayi, { color: renk.kirmiziKoyu }]} />
            <Text style={styles.ozetEtiket}>İsraf edildi</Text>
          </View>
        </View>
        {gecmis.length > 0 && (
          <ParcaliCubuk
            yukseklik={6}
            parcalar={[
              { deger: tuketilenSayisi, renk: renk.taze },
              { deger: israfSayisi, renk: renk.kirmizi },
            ]}
          />
        )}
      </Giris>

      {/* İşlemler / Satın almalar */}
      <View style={styles.segment} accessibilityRole="tablist">
        {(
          [
            { id: 'islemler', etiket: `İşlemler · ${gecmis.length}` },
            { id: 'satinAlmalar', etiket: `Satın almalar · ${satinAlmalar.length}` },
          ] as const
        ).map((s) => (
          <Basilabilir
            key={s.id}
            onPress={() => {
              secim.birak();
              setSekme(s.id);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: sekme === s.id }}
            style={[styles.segmentParca, sekme === s.id && styles.segmentSecili]}>
            <Text style={[styles.segmentYazi, sekme === s.id && styles.segmentYaziSecili]}>{s.etiket}</Text>
          </Basilabilir>
        ))}
      </View>

      {sekme === 'islemler' ? (
        <>
          <GirdiAlani
            ikon="ara"
            placeholder="Geçmişte ürün ara"
            value={gecmisArama}
            onChangeText={setGecmisArama}
            accessibilityLabel="Geçmişte ürün ara"
          />
          <CipSirasi style={styles.tasmaCip}>
            {(['Tümü', 'tuketildi', 'israf'] as const).map((f) => (
              <Cip
                key={f}
                etiket={f === 'Tümü' ? 'Tümü' : f === 'tuketildi' ? 'Tüketildi' : 'İsraf'}
                ikon={f === 'tuketildi' ? 'onay' : f === 'israf' ? 'geriDonusum' : undefined}
                secili={gecmisFiltresi === f}
                vurguRengi={f === 'israf' ? renk.kirmiziKoyu : renk.orman}
                onPress={() => setGecmisFiltresi(f)}
              />
            ))}
            <View style={styles.dikeyCizgi} />
            {(['Tümü', 'Son 7 Gün', 'Son 30 Gün', 'Bu Ay'] as const).map((f) => (
              <Cip
                key={`t-${f}`}
                etiket={f === 'Tümü' ? 'Her zaman' : f}
                ikon={f === 'Tümü' ? 'takvim' : undefined}
                secili={gecmisTarihFiltresi === f}
                onPress={() => setGecmisTarihFiltresi(f)}
              />
            ))}
          </CipSirasi>

          {gecmis.length > 0 && (
            <Text style={styles.sayac}>
              {filtrelenmisGecmis.length} işlem bulundu
              {filtrelenmisGecmis.length > 1 && ' · Birden fazlasını silmek için bir kayda basılı tut'}
            </Text>
          )}

          {sonIslemler.length === 0 ? (
            gecmis.length === 0 ? (
              <BosDurum
                ikon="gecmis"
                baslik="Henüz kayıt yok"
                aciklama="Stoktaki ürünleri “Tüketildi” ya da “İsraf” olarak işaretledikçe geçmişin burada oluşur."
                eylem={{ etiket: 'Dolabıma git', onPress: () => router.push('/stok') }}
              />
            ) : (
              <BosDurum ikon="ara" baslik="Eşleşen işlem yok" aciklama="Aramayı veya filtreleri değiştirmeyi dene." />
            )
          ) : (
            <View style={styles.zaman}>
              {sonIslemler.map((kayit, i) => {
                const tuketildi = kayit.islem === 'tuketildi';
                const neden = ISRAF_NEDENLERI.find((n) => n.value === kayit.israfNedeni)?.label;
                const secili = secim.seciliIdler.includes(kayit.kayitId);
                return (
                  <Animated.View
                    key={kayit.kayitId}
                    entering={FadeIn.duration(220).delay(Math.min(i, 6) * 25)}
                    layout={LinearTransition.duration(200)}>
                    <Basilabilir
                      onPress={() =>
                        secimModu
                          ? secim.degistir(kayit.kayitId)
                          : router.push({ pathname: '/urun/[id]', params: { id: kayit.id } })
                      }
                      onLongPress={() => secim.degistir(kayit.kayitId)}
                      olcek={0.985}
                      style={[styles.kayit, secili && styles.kayitSecili]}
                      accessibilityRole={secimModu ? 'checkbox' : 'button'}
                      accessibilityState={secimModu ? { checked: secili } : undefined}
                      accessibilityHint={secimModu ? undefined : 'Birden fazla kayıt seçmek için basılı tut'}
                      accessibilityLabel={`${kayit.ad}, ${tuketildi ? 'tüketildi' : 'israf edildi'}, ${miktariGoster(kayit.miktar)} ${kayit.birim}, ${islemTarihiniGoster(kayit.islemTarihi)}${secimModu ? '' : '. Ürün hareketlerini aç'}`}>
                      <View
                        style={[
                          styles.kayitIkon,
                          { backgroundColor: tuketildi ? renk.nane : renk.kirmiziZemin },
                        ]}>
                        <Ikon
                          ad={tuketildi ? 'onay' : 'geriDonusum'}
                          boyut={20}
                          renk={tuketildi ? renk.orman : renk.kirmiziKoyu}
                        />
                      </View>
                      <View style={styles.kayitBilgi}>
                        <View style={styles.kayitUst}>
                          <Text style={styles.kayitAd} numberOfLines={2}>
                            {kayit.ad}
                          </Text>
                          <Text style={styles.kayitTarih}>{islemTarihiniGoster(kayit.islemTarihi)}</Text>
                        </View>
                        <Text style={styles.kayitMeta} numberOfLines={2}>
                          <Text style={{ color: tuketildi ? renk.tazeKoyu : renk.kirmiziKoyu, fontWeight: '700' }}>
                            {tuketildi ? 'Tüketildi' : 'İsraf'}
                          </Text>
                          {'  ·  '}
                          {miktariGoster(kayit.miktar)} {kayit.birim} · {kayit.kategori}
                        </Text>
                        {!tuketildi && (
                          <Text style={styles.kayitNeden} numberOfLines={2}>
                            Neden: {neden ?? 'Belirtilmemiş'}
                          </Text>
                        )}
                      </View>
                      {secimModu ? (
                        <View style={[styles.secimKutusu, secili && styles.secimKutusuDolu]}>
                          {secili && <Ikon ad="onay" boyut={18} renk={renk.beyaz} />}
                        </View>
                      ) : (
                        <IkonButon
                          ikon="sil"
                          etiket={`${kayit.ad} kaydını sil`}
                          onPress={() => gecmisKaydiSil(kayit.kayitId)}
                          boyut={36}
                          zemin={renk.yuzeyIkincil}
                          ikonRengi={renk.metinIkincil}
                        />
                      )}
                    </Basilabilir>
                  </Animated.View>
                );
              })}
            </View>
          )}

          {/* Seçim sürerken liste kısaltılmaz; seçili kayıtlar gizlenmesin. */}
          {filtrelenmisGecmis.length > 10 && !(secimModu && tumGecmisiGoster) && (
            <Buton
              tur="hayalet"
              baslik={tumGecmisiGoster ? 'İlk 10 işlemi göster' : `Tümünü göster (${filtrelenmisGecmis.length})`}
              onPress={() => setTumGecmisiGoster((o) => !o)}
            />
          )}
          {!secimModu && gecmis.length > 0 && (
            <Buton
              tur="ikincil"
              ikon="dosya"
              baslik="Geçmişi CSV olarak paylaş"
              onPress={() => {
                void gecmisiCsvPaylas();
              }}
            />
          )}
          {!secimModu && filtrelenmisGecmis.length > 0 && (
            <Buton
              tur="tehlike"
              ikon="sil"
              baslik={filtreVar ? `Listelenen ${filtrelenmisGecmis.length} kaydı sil` : 'Tüm geçmişi sil'}
              onPress={gecmisiTemizle}
            />
          )}
        </>
      ) : (
        <>
          <Text style={styles.sayac}>
            En yeni 10 kayıt. Yalnızca ürün eklerken “Satın alma kaydı” açılan ürünler kaydedilir.
          </Text>
          {satinAlmalar.length === 0 ? (
            <BosDurum
              ikon="fis"
              baslik="Satın alma kaydı yok"
              aciklama="Ürün eklerken “Satın alma kaydı” seçeneğini açarsan alışverişlerin burada listelenir."
            />
          ) : (
            <View style={styles.zaman}>
              {[...satinAlmalar]
                .sort((a, b) => b.satinAlmaTarihi.localeCompare(a.satinAlmaTarihi))
                .slice(0, 10)
                .map((kayit, i) => (
                  <Animated.View key={kayit.id} entering={FadeIn.duration(220).delay(Math.min(i, 6) * 25)}>
                    <View style={styles.kayit}>
                      <View style={[styles.kayitIkon, { backgroundColor: renk.yuzeyIkincil }]}>
                        <Ikon ad="fis" boyut={20} renk={renk.orman} />
                      </View>
                      <View style={styles.kayitBilgi}>
                        <View style={styles.kayitUst}>
                          <Text style={styles.kayitAd} numberOfLines={2}>
                            {kayit.ad}
                          </Text>
                          <Text style={styles.fiyat}>
                            {kayit.toplamFiyat === undefined
                              ? 'Fiyat yok'
                              : `${kayit.toplamFiyat.toFixed(2).replace('.', ',')} TL`}
                          </Text>
                        </View>
                        <Text style={styles.kayitMeta}>
                          {tarihiGoster(kayit.satinAlmaTarihi)} · {miktariGoster(kayit.miktar)} {kayit.birim}
                        </Text>
                      </View>
                    </View>
                  </Animated.View>
                ))}
            </View>
          )}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  ozet: { gap: bosluk.sm },
  ozetSatir: { flexDirection: 'row', gap: bosluk.sm },
  ozetKutu: { flex: 1, borderRadius: kose.lg, padding: bosluk.md, gap: 4 },
  ozetSayi: { ...yazi.sayi, fontSize: 34, lineHeight: 38, marginTop: 4 },
  ozetEtiket: { fontSize: 13, fontWeight: '600', color: renk.metinIkincil },
  segment: {
    flexDirection: 'row',
    backgroundColor: renk.yuzeyIkincil,
    borderRadius: kose.md,
    padding: 4,
    gap: 4,
  },
  segmentParca: { flex: 1, minHeight: 42, borderRadius: kose.sm, alignItems: 'center', justifyContent: 'center' },
  segmentSecili: { backgroundColor: renk.beyaz, ...golge.yumusak },
  segmentYazi: { fontSize: 14, fontWeight: '600', color: renk.metinIkincil },
  segmentYaziSecili: { color: renk.orman, fontWeight: '800' },
  tasmaCip: { paddingHorizontal: 0 },
  dikeyCizgi: { width: 1, backgroundColor: renk.cizgi, marginVertical: 8 },
  sayac: { fontSize: 13, color: renk.metinIkincil, fontWeight: '500', lineHeight: 18 },
  zaman: { gap: bosluk.xs },
  kayit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    backgroundColor: renk.beyaz,
    borderRadius: kose.lg,
    padding: bosluk.sm,
    paddingRight: bosluk.md,
    minHeight: 72,
  },
  kayitSecili: { backgroundColor: renk.nane },
  secimKutusu: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: renk.metinSoluk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secimKutusuDolu: { backgroundColor: renk.orman, borderColor: renk.orman },
  secimCubugu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.xs,
    paddingHorizontal: bosluk.sayfa,
    paddingVertical: bosluk.xs,
    backgroundColor: renk.krem,
    borderBottomWidth: 1,
    borderBottomColor: renk.cizgi,
  },
  secimSayisi: { ...yazi.baslik3, flex: 1, color: renk.metin },
  kayitIkon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  kayitBilgi: { flex: 1, gap: 2 },
  kayitUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  kayitAd: { flex: 1, fontSize: 15, fontWeight: '700', color: renk.metin },
  kayitTarih: { fontSize: 12, color: renk.metinSoluk, fontVariant: ['tabular-nums'] },
  kayitMeta: { fontSize: 13, color: renk.metinIkincil },
  kayitNeden: { fontSize: 12, color: renk.metinIkincil, fontStyle: 'italic' },
  fiyat: { fontSize: 14, fontWeight: '800', color: renk.orman, fontVariant: ['tabular-nums'] },
});
