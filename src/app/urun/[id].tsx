import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MiktarIslemiModal } from '@/components/miktar-islemi-modal';
import { UrunGorseli } from '@/components/urun-gorseli';
import { useIsrafetmeController } from '@/hooks/use-israfetme-controller';
import {
  Ayirici,
  BasariBalonu,
  BilgiSatiri,
  BolumBasligi,
  BosDurum,
  Buton,
  Ekran,
  Giris,
  IkonButon,
  useBasariBalonu,
} from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, tazelikRenkleri, tazelikTuru, yazi } from '@/tasarim/tema';
import {
  ISRAF_NEDENLERI,
  islemTarihiniGoster,
  kalanGun,
  miktariGoster,
  sonTarihMetni,
} from '@/utils/urun-veri-modeli';

export default function UrunDetaySayfasi() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useIsrafetmeController();
  const { veriler, yuklendi } = c;
  const balon = useBasariBalonu();

  const stokUrunu = veriler.urunler.find((urun) => urun.id === id);
  const hareketler = veriler.gecmis
    .filter((kayit) => kayit.id === id)
    .sort((a, b) => new Date(b.islemTarihi).getTime() - new Date(a.islemTarihi).getTime());

  // Stoktan tamamen kaldırılan ürünler geçmiş kayıtlarından da açılabilir.
  const urun = stokUrunu ?? hareketler[0] ?? null;
  const gun = urun ? kalanGun(urun.sonTarih) : null;
  const r = tazelikRenkleri[tazelikTuru(gun)];
  const tuketim = hareketler.filter((h) => h.islem === 'tuketildi');
  const israf = hareketler.filter((h) => h.islem === 'israf');

  const ust = (
    <View style={styles.ust}>
      <IkonButon
        ikon="geri"
        etiket="Önceki sayfaya dön"
        onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
      />
      <Text style={styles.ustBaslik}>Ürün detayı</Text>
      {stokUrunu ? (
        <IkonButon
          ikon="duzenle"
          etiket="Ürünü düzenle"
          onPress={() => router.push({ pathname: '/urun-ekle', params: { duzenle: stokUrunu.id } })}
        />
      ) : (
        <View style={{ width: 48 }} />
      )}
    </View>
  );

  if (!yuklendi || !urun) {
    return (
      <SafeAreaView style={styles.sayfa}>
        {ust}
        <BosDurum
          ikon={yuklendi ? 'ara' : 'kutu'}
          baslik={yuklendi ? 'Ürün kaydı bulunamadı' : 'Ürün bilgileri yükleniyor…'}
          aciklama={yuklendi ? 'Ürün silinmiş veya kayıtları değiştirilmiş olabilir.' : undefined}
        />
      </SafeAreaView>
    );
  }

  return (
    <Ekran
      kenarlar={['top', 'left', 'right', 'bottom']}
      ust={ust}
      katman={
        <>
          <MiktarIslemiModal
            urun={c.seciliIslem ? veriler.urunler.find((u) => u.id === c.seciliIslem!.urunId) ?? null : null}
            islem={c.seciliIslem?.islem ?? null}
            onClose={() => c.setSeciliIslem(null)}
            onConfirm={(miktar, neden) => {
              const islem = c.seciliIslem?.islem;
              c.miktarIsleminiKaydet(miktar, neden);
              if (islem === 'tuketildi') balon.goster('Afiyet olsun! Tüketim kaydedildi');
              else if (islem === 'israf' && neden) balon.goster('İsraf kaydedildi');
            }}
          />
          <BasariBalonu mesaj={balon.mesaj} />
        </>
      }>
      {/* Kahraman alanı: durum rengiyle */}
      <Giris sira={0} style={[styles.hero, { backgroundColor: r.zemin }]}>
        <View style={styles.heroUst}>
          <UrunGorseli ad={urun.ad} kategori={urun.kategori} boyut={84} />
          <View style={[styles.durumEtiket, { backgroundColor: renk.beyaz }]}>
            <Ikon ad={stokUrunu ? 'stok' : 'gecmis'} boyut={14} renk={renk.metinIkincil} />
            <Text style={styles.durumEtiketYazi}>{stokUrunu ? 'Stokta' : 'Stokta yok'}</Text>
          </View>
        </View>
        <Text style={styles.heroAd} accessibilityRole="header">
          {urun.ad}
        </Text>
        <Text style={styles.heroKategori}>{urun.kategori}</Text>
        {stokUrunu && (
          <View style={styles.heroAlt}>
            <Text style={[styles.heroGun, { color: r.metin }]}>{gun === null ? '–' : Math.abs(gun)}</Text>
            <Text style={[styles.heroDurum, { color: r.metin }]}>
              {gun === null ? 'tarih geçersiz' : gun < 0 ? 'gün önce geçti' : gun === 0 ? 'bugün son gün' : 'gün kaldı'}
              {urun.tarihTahmini && gun !== null ? ' (tahmini)' : ''}
            </Text>
          </View>
        )}
      </Giris>

      {stokUrunu && (
        <Giris sira={1} style={styles.eylemler}>
          <Buton
            baslik="Tüketildi"
            ikon="onay"
            onPress={() => c.urunTamamla(stokUrunu, 'tuketildi')}
            style={styles.esnek}
          />
          <Buton
            baslik="İsraf"
            ikon="geriDonusum"
            tur="tehlike"
            onPress={() => c.urunTamamla(stokUrunu, 'israf')}
            style={styles.esnek}
          />
        </Giris>
      )}

      <Giris sira={2} style={styles.kart}>
        <BilgiSatiri
          ikon="kutu"
          etiket="Stok miktarı"
          deger={stokUrunu ? `${miktariGoster(stokUrunu.miktar)} ${stokUrunu.birim}` : 'Stokta yok'}
        />
        <Ayirici />
        <BilgiSatiri ikon="takvim" etiket="Son tüketim tarihi" deger={sonTarihMetni(urun)} />
        {urun.tarihTahmini && (
          <Text style={styles.tahminNotu}>
            Gerçek tarih bilinmediği için kategoriye göre tahmin edildi. Ürünün güvenle yenebileceği anlamına gelmez.
          </Text>
        )}
        {urun.eklenmeTarihi && (
          <>
            <Ayirici />
            <BilgiSatiri ikon="ekle" etiket="Eklenme tarihi" deger={islemTarihiniGoster(urun.eklenmeTarihi)} />
          </>
        )}
      </Giris>

      <Giris sira={3}>
        <BolumBasligi baslik="Stok hareketleri" sayi={hareketler.length} />
      </Giris>
      <Giris sira={4} style={styles.ozet}>
        <View style={[styles.ozetKutu, { backgroundColor: renk.nane }]}>
          <Text style={[styles.ozetSayi, { color: renk.orman }]}>{tuketim.length}</Text>
          <Text style={styles.ozetEtiket}>Tüketim işlemi</Text>
        </View>
        <View style={[styles.ozetKutu, { backgroundColor: renk.kirmiziZemin }]}>
          <Text style={[styles.ozetSayi, { color: renk.kirmiziKoyu }]}>{israf.length}</Text>
          <Text style={styles.ozetEtiket}>İsraf işlemi</Text>
        </View>
      </Giris>

      {hareketler.length === 0 ? (
        <Text style={styles.bos}>Bu ürün için henüz bir stok hareketi yok.</Text>
      ) : (
        <View style={styles.zamanCizelgesi}>
          {hareketler.map((h, i) => {
            const tuketildi = h.islem === 'tuketildi';
            const neden = ISRAF_NEDENLERI.find((n) => n.value === h.israfNedeni)?.label;
            return (
              <Animated.View
                key={h.kayitId}
                entering={FadeIn.duration(220).delay(Math.min(i, 6) * 25)}
                style={styles.hareket}>
                <View style={styles.cizgiKolon}>
                  <View style={[styles.nokta, { backgroundColor: tuketildi ? renk.taze : renk.kirmizi }]} />
                  {i < hareketler.length - 1 && <View style={styles.dikey} />}
                </View>
                <View style={styles.hareketKart}>
                  <View style={styles.hareketUst}>
                    <Text style={styles.hareketBaslik}>{tuketildi ? 'Tüketildi' : 'İsraf edildi'}</Text>
                    <Text style={[styles.hareketMiktar, { color: tuketildi ? renk.orman : renk.kirmiziKoyu }]}>
                      {miktariGoster(h.miktar)} {h.birim}
                    </Text>
                  </View>
                  <Text style={styles.hareketTarih}>{islemTarihiniGoster(h.islemTarihi)}</Text>
                  {!tuketildi && neden && <Text style={styles.hareketNeden}>{neden}</Text>}
                </View>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Ekran>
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
  hero: { borderRadius: kose.xl, padding: bosluk.xl, gap: 4 },
  heroUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: bosluk.sm },
  durumEtiket: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: kose.tam,
  },
  durumEtiketYazi: { fontSize: 12, fontWeight: '700', color: renk.metinIkincil },
  heroAd: { ...yazi.baslik1, color: renk.metin },
  heroKategori: { ...yazi.govde, color: renk.metinIkincil },
  heroAlt: { flexDirection: 'row', alignItems: 'baseline', gap: bosluk.sm, marginTop: bosluk.md },
  heroGun: { fontSize: 48, lineHeight: 52, fontWeight: '800', letterSpacing: -2, fontVariant: ['tabular-nums'] },
  heroDurum: { fontSize: 15, fontWeight: '700' },
  eylemler: { flexDirection: 'row', gap: bosluk.sm },
  kart: { backgroundColor: renk.beyaz, borderRadius: kose.lg, paddingHorizontal: bosluk.md, paddingVertical: bosluk.xs, ...golge.yumusak },
  tahminNotu: { fontSize: 12, lineHeight: 17, color: renk.amberKoyu, paddingBottom: bosluk.sm },
  ozet: { flexDirection: 'row', gap: bosluk.sm },
  ozetKutu: { flex: 1, borderRadius: kose.lg, padding: bosluk.md },
  ozetSayi: { ...yazi.sayi },
  ozetEtiket: { fontSize: 12, color: renk.metinIkincil, fontWeight: '600' },
  bos: { ...yazi.kucuk, color: renk.metinIkincil, textAlign: 'center', paddingVertical: bosluk.md },
  zamanCizelgesi: { gap: 0 },
  hareket: { flexDirection: 'row', gap: bosluk.sm },
  cizgiKolon: { width: 16, alignItems: 'center' },
  nokta: { width: 12, height: 12, borderRadius: 6, marginTop: 20, borderWidth: 2, borderColor: renk.krem },
  dikey: { flex: 1, width: 2, backgroundColor: renk.cizgi, marginTop: 2 },
  hareketKart: { flex: 1, backgroundColor: renk.beyaz, borderRadius: kose.md, padding: bosluk.sm, marginBottom: bosluk.xs, gap: 2 },
  hareketUst: { flexDirection: 'row', justifyContent: 'space-between', gap: bosluk.sm },
  hareketBaslik: { fontSize: 14, fontWeight: '700', color: renk.metin },
  hareketMiktar: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  hareketTarih: { fontSize: 12, color: renk.metinSoluk },
  hareketNeden: { fontSize: 12, color: renk.metinIkincil, fontStyle: 'italic' },
});
