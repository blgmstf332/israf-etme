import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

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

export function GecmisIcerik({ c }: { c: Controller }) {
  const router = useRouter();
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
            onPress={() => setSekme(s.id)}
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
            <Text style={styles.sayac}>{filtrelenmisGecmis.length} işlem bulundu</Text>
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
                return (
                  <Animated.View
                    key={kayit.kayitId}
                    entering={FadeInDown.duration(360).delay(Math.min(i, 8) * 45)}
                    layout={LinearTransition}>
                    <Basilabilir
                      onPress={() => router.push({ pathname: '/urun/[id]', params: { id: kayit.id } })}
                      olcek={0.985}
                      style={styles.kayit}
                      accessibilityLabel={`${kayit.ad}, ${tuketildi ? 'tüketildi' : 'israf edildi'}, ${miktariGoster(kayit.miktar)} ${kayit.birim}, ${islemTarihiniGoster(kayit.islemTarihi)}. Ürün hareketlerini aç`}>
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
                          <Text style={styles.kayitAd} numberOfLines={1}>
                            {kayit.ad}
                          </Text>
                          <Text style={styles.kayitTarih}>{islemTarihiniGoster(kayit.islemTarihi)}</Text>
                        </View>
                        <Text style={styles.kayitMeta} numberOfLines={1}>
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
                      <IkonButon
                        ikon="sil"
                        etiket={`${kayit.ad} kaydını sil`}
                        onPress={() => gecmisKaydiSil(kayit.kayitId)}
                        boyut={36}
                        zemin={renk.yuzeyIkincil}
                        ikonRengi={renk.metinIkincil}
                      />
                    </Basilabilir>
                  </Animated.View>
                );
              })}
            </View>
          )}

          {filtrelenmisGecmis.length > 10 && (
            <Buton
              tur="hayalet"
              baslik={tumGecmisiGoster ? 'İlk 10 işlemi göster' : `Tümünü göster (${filtrelenmisGecmis.length})`}
              onPress={() => setTumGecmisiGoster((o) => !o)}
            />
          )}
          {gecmis.length > 0 && (
            <Buton
              tur="ikincil"
              ikon="dosya"
              baslik="Geçmişi CSV olarak paylaş"
              onPress={() => {
                void gecmisiCsvPaylas();
              }}
            />
          )}
          {filtrelenmisGecmis.length > 0 && (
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
                  <Animated.View key={kayit.id} entering={FadeInDown.duration(360).delay(Math.min(i, 8) * 45)}>
                    <View style={styles.kayit}>
                      <View style={[styles.kayitIkon, { backgroundColor: renk.yuzeyIkincil }]}>
                        <Ikon ad="fis" boyut={20} renk={renk.orman} />
                      </View>
                      <View style={styles.kayitBilgi}>
                        <View style={styles.kayitUst}>
                          <Text style={styles.kayitAd} numberOfLines={1}>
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
  kayitIkon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  kayitBilgi: { flex: 1, gap: 2 },
  kayitUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  kayitAd: { flex: 1, fontSize: 15, fontWeight: '700', color: renk.metin },
  kayitTarih: { fontSize: 12, color: renk.metinSoluk, fontVariant: ['tabular-nums'] },
  kayitMeta: { fontSize: 13, color: renk.metinIkincil },
  kayitNeden: { fontSize: 12, color: renk.metinIkincil, fontStyle: 'italic' },
  fiyat: { fontSize: 14, fontWeight: '800', color: renk.orman, fontVariant: ['tabular-nums'] },
});
